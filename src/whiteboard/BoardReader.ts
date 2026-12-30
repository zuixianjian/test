import { parseBoard } from "../vendor/infinite-whiteboard/model/board";
import { DEFAULT_SETTINGS, ScreenPoint } from "../vendor/infinite-whiteboard/model/types";
import { visitElement } from "../vendor/infinite-whiteboard/model/element-visitor";
import type { NotePreview } from "../vendor/infinite-whiteboard/assets/note-excerpt";
import { drawImageElement, drawStrokeElement, resolveBrushForStroke } from "../vendor/infinite-whiteboard/rendering/canvas-painter";
import { drawCalligraphyStroke, isCalligraphyBrush } from "../vendor/infinite-whiteboard/rendering/ink-engine";
import { drawNoteCardElement, drawShapeElement, drawTextElement } from "../vendor/infinite-whiteboard/rendering/element-painter";
import { adaptStrokeForDarkCanvas } from "../vendor/infinite-whiteboard/rendering/dark-theme-colors";
import { drawPaperBackground, isDarkPaper, isObsidianDarkTheme } from "../vendor/infinite-whiteboard/rendering/paper-background";
import { hitTestElement, orthogonalConnectorPolylines, unionBounds } from "../vendor/infinite-whiteboard/selection/geometry";

interface BoardResources {
  imageUrl?(path: string): string;
  note?(path: string): Promise<NotePreview | undefined>;
  renderNote?(path: string, content: HTMLElement, signal: AbortSignal): Promise<void>;
}

export function mountBoardReader(host: HTMLElement, raw: string, resources: BoardResources = {}): () => void {
  const board = parseBoard(raw);
  const settings = DEFAULT_SETTINGS;
  const bounds = unionBounds(board.elements);
  const connectors = orthogonalConnectorPolylines(board.elements);
  const paths = new Map();
  const images = new Map<string, HTMLImageElement>();
  const notes = new Map<string, NotePreview>();
  const noteCards = board.elements.filter(item => item.type === "note").reverse();
  const pointers = new Map<number, ScreenPoint>();
  let camera = { ...board.camera }, frame = 0, disposed = false;
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-label", "只读画布");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("当前设备无法显示画布。");

  const controls = document.createElement("div");
  const surface = document.createElement("div");
  controls.className = "island-board-reader-controls";
  const output = document.createElement("output");
  output.setAttribute("aria-label", "缩放比例");
  const button = (label: string, run: () => void) => {
    const el = document.createElement("button");
    el.type = "button";
    el.textContent = label;
    el.addEventListener("click", run);
    return el;
  };
  const zoomCenter = (factor: number) => zoom({ x: canvas.clientWidth / 2, y: canvas.clientHeight / 2 }, factor);
  controls.append(button("缩小", () => zoomCenter(0.8)), output, button("放大", () => zoomCenter(1.25)), button("适合内容", fit));
  host.classList.add("island-board-reader");
  surface.append(canvas, controls);
  host.replaceChildren(surface);

  let noteRead: AbortController | undefined;
  const noteAt = ({ x, y }: ScreenPoint) => {
    const world = { x: (x - camera.x) / camera.zoom, y: (y - camera.y) / camera.zoom };
    return noteCards.find(card => hitTestElement(card, world, 4 / camera.zoom));
  };
  const openNote = (path: string, title = path.split("/").at(-1)?.replace(/\.md$/i, "") || path) => {
    if (!resources.renderNote || noteRead) return;
    const controller = new AbortController();
    noteRead = controller;
    const panel = document.createElement("section");
    panel.className = "island-board-note";
    const header = document.createElement("div");
    header.className = "island-board-note-header";
    const heading = document.createElement("h3");
    heading.textContent = notes.get(path)?.title || title;
    const close = () => {
      controller.abort();
      noteRead = undefined;
      panel.remove();
      surface.hidden = false;
      canvas.focus({ preventScroll: true });
      repaint();
    };
    const back = button("返回画板", close);
    back.className = "growth-button growth-secondary";
    header.append(back, heading);
    const body = document.createElement("div");
    body.className = "island-board-note-body markdown-rendered";
    body.textContent = "正在读取笔记…";
    panel.append(header, body);
    panel.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        event.stopPropagation();
        event.preventDefault();
        close();
      }
    });
    surface.hidden = true;
    host.append(panel);
    back.focus({ preventScroll: true });
    void resources.renderNote(path, body, controller.signal).catch(() => {
      if (!controller.signal.aborted) body.textContent = "笔记无法读取，请确认原笔记仍在知识库中。";
    });
  };
  canvas.tabIndex = -1;

  const draw = () => {
    frame = 0;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(width * dpr), h = Math.round(height * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const hostDark = isObsidianDarkTheme(), dark = isDarkPaper(settings.paper, hostDark);
    drawPaperBackground(ctx, width, height, camera, settings.paper, hostDark);
    ctx.save();
    ctx.translate(camera.x, camera.y);
    ctx.scale(camera.zoom, camera.zoom);
    for (const element of board.elements) {
      visitElement(element, {
        stroke: stroke => {
          const ink = adaptStrokeForDarkCanvas(stroke, dark);
          const brush = resolveBrushForStroke(ink, settings);
          if (isCalligraphyBrush(brush)) drawCalligraphyStroke(ctx, ink, brush, true, paths, null);
          else drawStrokeElement(ctx, ink, settings, true, paths, null);
        },
        image: item => drawImageElement(ctx, item, images.get(item.path)),
        text: item => drawTextElement(ctx, item, false, dark),
        shape: item => drawShapeElement(ctx, item, false, connectors.get(item.id) ?? null, dark),
        note: item => drawNoteCardElement(ctx, item, notes.get(item.path), dark)
      });
    }
    ctx.restore();
    output.textContent = Math.round(camera.zoom * 100) + "%";
  };
  function repaint() {
    if (!frame && !disposed) frame = requestAnimationFrame(draw);
  }
  function fit() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (bounds && w && h) {
      const zoom = Math.min(1.5, Math.max(0.1, Math.min((w - 40) / Math.max(1, bounds.maxX - bounds.minX), (h - 40) / Math.max(1, bounds.maxY - bounds.minY))));
      camera = { zoom, x: (w - (bounds.minX + bounds.maxX) * zoom) / 2, y: (h - (bounds.minY + bounds.maxY) * zoom) / 2 };
    }
    repaint();
  }
  function zoom(anchor: ScreenPoint, factor: number) {
    const previous = camera.zoom;
    camera.zoom = Math.min(8, Math.max(0.1, previous * factor));
    camera.x = anchor.x - (anchor.x - camera.x) * camera.zoom / previous;
    camera.y = anchor.y - (anchor.y - camera.y) * camera.zoom / previous;
    repaint();
  }
  const point = (event: MouseEvent) => {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };
  const tapDistance = 8;
  let tap: { pointerId: number; origin: ScreenPoint } | undefined;
  canvas.onpointerdown = event => {
    if (event.button !== 0 || pointers.size >= 2) return;
    canvas.setPointerCapture(event.pointerId);
    const origin = point(event);
    tap = pointers.size === 0 ? { pointerId: event.pointerId, origin } : undefined;
    pointers.set(event.pointerId, origin);
  };
  canvas.onpointermove = event => {
    const previous = pointers.get(event.pointerId);
    const next = point(event);
    if (!previous) {
      canvas.style.cursor = resources.renderNote && noteAt(next) ? "pointer" : "";
      return;
    }
    if (tap?.pointerId === event.pointerId) {
      if (Math.hypot(next.x - tap.origin.x, next.y - tap.origin.y) <= tapDistance) return;
      tap = undefined;
    }
    const other = [...pointers.entries()].find(([id]) => id !== event.pointerId)?.[1];
    if (other) {
      const factor = Math.hypot(next.x - other.x, next.y - other.y) / Math.max(1, Math.hypot(previous.x - other.x, previous.y - other.y));
      zoom({ x: (previous.x + other.x) / 2, y: (previous.y + other.y) / 2 }, factor);
    }
    camera.x += (next.x - previous.x) / pointers.size;
    camera.y += (next.y - previous.y) / pointers.size;
    pointers.set(event.pointerId, next);
    repaint();
  };
  const end = (event: PointerEvent) => {
    pointers.delete(event.pointerId);
    const start = tap?.pointerId === event.pointerId ? tap.origin : undefined;
    if (start) tap = undefined;
    if (!start || event.type !== "pointerup") return;
    const end = point(event);
    if (Math.hypot(end.x - start.x, end.y - start.y) > tapDistance) return;
    const card = noteAt(start);
    if (card && noteAt(end)?.id === card.id) openNote(card.path, card.title);
  };
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = end;
  canvas.onpointerleave = () => { canvas.style.cursor = ""; };
  canvas.addEventListener("wheel", event => {
    event.preventDefault();
    zoom(point(event), event.deltaY > 0 ? 0.9 : 1.1);
  }, { passive: false });
  const observer = new ResizeObserver(repaint);
  observer.observe(canvas);
  fit();

  for (const path of new Set(board.elements.flatMap(item => item.type === "image" ? [item.path] : []))) {
    const url = resources.imageUrl?.(path);
    if (!url) continue;
    const image = new Image();
    image.onload = repaint;
    image.src = url;
    images.set(path, image);
  }
  for (const path of new Set(board.elements.flatMap(item => item.type === "note" ? [item.path] : []))) {
    void resources.note?.(path).then(note => {
      if (!disposed && note) { notes.set(path, note); repaint(); }
    }).catch(() => undefined);
  }

  return () => {
    disposed = true;
    noteRead?.abort();
    observer.disconnect();
    cancelAnimationFrame(frame);
    for (const image of images.values()) { image.onload = null; image.removeAttribute("src"); }
    host.replaceChildren();
  };
}
