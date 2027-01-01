const DAY_MS = 86400000;
export const MAX_INBOUND_ATTACHMENT_BYTES = 15 * 1024 * 1024;

function readInteger(value) {
  return /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) ? Number(value) : null;
}

export function inboxWindow(query, uidValidity, uidNext, days, now = Date.now()) {
  const validity = String(uidValidity);
  if (query.cursor) {
    const [after, high, start, received, cursorValidity, extra] = String(query.cursor).split('.');
    const numbers = [after, high, start, received].map(readInteger);
    if (extra !== undefined || cursorValidity !== validity || numbers.some(value => value === null) ||
        numbers[0] >= numbers[1] || numbers[1] >= uidNext || numbers[2] > numbers[3] || numbers[3] > now + 300000) {
      throw Object.assign(new Error('收件箱续页已失效，请重新收取邮件。'), { status: 409 });
    }
    return {after:numbers[0],high:numbers[1],since:numbers[2],fetchedAt:numbers[3],validity};
  }
  const parsed = Date.parse(String(query.since || ''));
  const since = Math.max(0, Number.isFinite(parsed) && parsed <= now + 300000
    ? Math.min(parsed, now) - DAY_MS : now - days * DAY_MS);
  return {after:0,high:uidNext-1,since,fetchedAt:now,validity};
}

export function nextInboxCursor(window, uid) {
  return [uid, window.high, window.since, window.fetchedAt, window.validity].join('.');
}

export function inboxCandidateUids(uids, window, limit) {
  return uids.filter(uid => uid > window.after && uid <= window.high).sort((a, b) => a - b).slice(0, limit + 1);
}

export function describeInboxAttachment(attachment, index) {
  const mime = String(attachment.contentType || '').toLowerCase();
  const size = attachment.content?.length || 0;
  const name = String(attachment.filename || '未命名附件').slice(0, 180);
  const media = /^(?:image\/(?:jpeg|png|webp|gif|bmp|avif)|video\/(?:mp4|quicktime|webm)|audio\/(?:mpeg|mp4|wav|x-wav|ogg|aac|webm))$/.test(mime);
  return {index,name,mime,size,available:media&&size>0&&size<=MAX_INBOUND_ATTACHMENT_BYTES,
    reason:!media?'此格式请在原邮件中查看':size>MAX_INBOUND_ATTACHMENT_BYTES?'超过 15 MB，请在原邮件中查看':size===0?'原附件为空':''};
}
