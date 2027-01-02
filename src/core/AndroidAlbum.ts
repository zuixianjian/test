type AlbumKind = "image" | "video";
type PickedMedia = { name?: string; url?: string };
type AlbumReply = { files?: PickedMedia[]; failed?: unknown[] };
type NativeAlbum = { pickPhotos?(options: { titles: { importing: string }; dark: boolean }): Promise<AlbumReply> };
type CapacitorAlbumHost = {
  getPlatform?(): string;
  Plugins?: { Keyboard?: NativeAlbum };
  registerPlugin?(name: string): NativeAlbum;
  convertFileSrc?(path: string): string;
  PluginHeaders?: { name: string; methods?: { name: string }[] }[];
};

function capacitorAlbumHost() {
  return (window as Window & { Capacitor?: CapacitorAlbumHost }).Capacitor;
}

export function isAndroidAlbumHost(): boolean {
  return capacitorAlbumHost()?.getPlatform?.() === "android" || /\bAndroid\b/i.test(navigator.userAgent);
}

const albumMediaTypes: Record<string, string> = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp",
  gif: "image/gif", heic: "image/heic", heif: "image/heif", bmp: "image/bmp", avif: "image/avif",
  mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", m4v: "video/mp4",
  "3gp": "video/3gpp", mkv: "video/x-matroska",
  mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg",
  aac: "audio/aac", amr: "audio/amr", opus: "audio/opus", flac: "audio/flac", "3ga": "audio/3gpp"
};

export function normalizePickedMediaFile(file: File): File {
  const mime = albumMediaTypes[file.name.split(".").pop()?.toLowerCase() ?? ""];
  return mime && (!file.type || file.type === "application/octet-stream")
    ? new File([file], file.name, { type: mime, lastModified: file.lastModified })
    : file;
}

/** Use Obsidian Android's editor Photos action. The host exposes a shared
 * album without a MIME argument, so apply the requested type after selection.
 */
export async function importFromAndroidAlbum(
  kind: AlbumKind,
  importFile: (file: File) => void | Promise<void>,
  { maxSize = 200 * 1024 * 1024, limit = Infinity, active = () => true } = {}
): Promise<{ imported: number; skipped: number }> {
  const host = capacitorAlbumHost();
  const keyboardHeader = host?.PluginHeaders?.find(plugin => plugin.name === "Keyboard");
  const unavailable = "当前 Obsidian 版本没有相册入口，请更新 Obsidian 应用后再试。";
  if (keyboardHeader && !keyboardHeader.methods?.some(method => method.name === "pickPhotos")) throw new Error(unavailable);
  const keyboard = host?.Plugins?.Keyboard?.pickPhotos ? host.Plugins.Keyboard : host?.registerPlugin?.("Keyboard");
  if (typeof keyboard?.pickPhotos !== "function") throw new Error(unavailable);
  let result: AlbumReply;
  try {
    result = await keyboard.pickPhotos({ titles: { importing: "正在读取相册原件…" }, dark: document.body.classList.contains("theme-dark") });
  } catch (error) {
    const reason = error as { code?: string; message?: string };
    if (/cancel/i.test(reason?.code ?? "") || /cancelled|canceled/i.test(reason?.message ?? "")) return { imported: 0, skipped: 0 };
    if (/unimplemented|unavailable/i.test(reason?.code ?? "") || /not implemented/i.test(reason?.message ?? "")) throw new Error(unavailable);
    throw new Error("无法打开系统相册，请重试。");
  }
  let imported = 0;
  let skipped = result?.failed?.length ?? 0;
  const localOrigin = new URL(host.convertFileSrc?.("file:///") ?? window.location.href).origin;
  for (const item of result?.files ?? []) {
    if (!active() || imported >= limit) break;
    const name = item.name?.split(/[\\/]/).pop() ?? "";
    const hintedType = albumMediaTypes[name.split(".").pop()?.toLowerCase() ?? ""];
    if (!name || !item.url || (hintedType && !hintedType.startsWith(kind + "/"))) {
      skipped++;
      continue;
    }
    const resource = new URL(host.convertFileSrc?.(item.url) ?? item.url, window.location.href);
    // Obsidian serves the selected originals through its local WebView handler.
    if (!/^https?:$/.test(resource.protocol) || resource.origin !== localOrigin ||
        !/^\/_capacitor_(file|content)_\//.test(resource.pathname)) {
      skipped++;
      continue;
    }
    const response = await fetch(resource.href);
    if (!response.ok) throw new Error("无法读取选中的相册原件，请重选。");
    const length = Number(response.headers.get("content-length"));
    if (length > maxSize) throw new Error(`相册原件超过 ${maxSize / (1024 * 1024)} MB，请选择较小的文件。`);
    const blob = await response.blob();
    if (!active()) break;
    if (blob.size > maxSize) throw new Error(`相册原件超过 ${maxSize / (1024 * 1024)} MB，请选择较小的文件。`);
    const file = normalizePickedMediaFile(new File([blob], name, { type: blob.type }));
    if (!file.type.startsWith(kind + "/")) {
      skipped++;
      continue;
    }
    await importFile(file);
    imported++;
  }
  return { imported, skipped };
}
