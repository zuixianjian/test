import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

function outboxError(status, message) {
  return Object.assign(new Error(message), { status });
}

export function createRelayOutbox(directory) {
  const active = new Map();
  return async function sendOnce(id, message, send) {
    // Match the IDs issued by the plugin, and prevent a request from naming a file outside the outbox.
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) throw outboxError(400, 'Invalid messageId');
    const path = join(directory, `${id}.json`);
    const fingerprint = createHash('sha256').update(JSON.stringify(message)).digest('hex');
    const running = active.get(id);
    if (running) {
      if (running.fingerprint !== fingerprint) throw outboxError(409, '邮件内容已变化，正在发送的邮件需要先等待回执。');
      return running.result;
    }
    const result = (async () => {
      await mkdir(directory, { recursive: true });
      try {
        await writeFile(path, JSON.stringify({ fingerprint, status: 'sending' }), { flag: 'wx', mode: 0o600 });
      } catch (error) {
        if (error.code !== 'EEXIST') throw error;
        const previous = JSON.parse(await readFile(path, 'utf8'));
        if (previous.fingerprint !== fingerprint) throw outboxError(409, '同一封邮件已提交过不同内容，请在信箱核对，避免重复发送。');
        if (previous.status === 'sent') return previous.receipt;
        throw outboxError(409, '上次 SMTP 发信结果未确认。请先查收件箱与中继日志，再处理此邮件。');
      }

      let receipt;
      try {
        receipt = await send();
      } catch (error) {
        // A definite SMTP rejection or connection failure before delivery can be retried.
        if (['EAUTH', 'ECONNECTION', 'EDNS', 'EENVELOPE'].includes(error.code) ||
            (error.responseCode >= 400 && error.responseCode < 600)) await unlink(path);
        throw error;
      }
      const temporary = `${path}.pending`;
      await writeFile(temporary, JSON.stringify({ fingerprint, status: 'sent', receipt }), { mode: 0o600 });
      await rename(temporary, path);
      return receipt;
    })();
    active.set(id, { fingerprint, result });
    try { return await result; }
    finally { active.delete(id); }
  };
}
