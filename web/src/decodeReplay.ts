import type { Replay, ReplayTimeline, Frame } from "./types";
import { createReplayReader } from "./replayCodec.mjs";
type Stats = { bytes: number; fullBytes: number; format: string; decodeMs: number };
type Wire = { payload: unknown; header: Omit<Replay,"frames">; lastTick: number; stats: Stats };
export type DecodedReplay = { replay: ReplayTimeline; stats: Stats };
export function makeTimeline(wire: Wire): ReplayTimeline {
  if (wire.stats.format === "delta v1") {
    const reader = createReplayReader(wire.payload, 8);
    return { ...wire.header, lastTick: wire.lastTick, frameCount: reader.length,
      getFrame: (index) => reader.getFrame(index) as Frame };
  }
  const full = wire.payload as Replay;
  return { ...wire.header, lastTick: wire.lastTick, frameCount: full.frames.length,
    getFrame: (index) => full.frames[index] };
}
export function decodeReplay(text: string, signal: AbortSignal): Promise<DecodedReplay> {
  return new Promise((resolve, reject) => {
    const abortError = () => new DOMException("Replay loading cancelled", "AbortError");
    if (signal.aborted) { reject(abortError()); return; }
    if (text.length > 40 * 1024 * 1024) { reject(Error("Replay limit is 40 MB")); return; }
    const worker = new Worker(new URL("./replay.worker.ts", import.meta.url), { type: "module" });
    const cleanup = () => { worker.terminate(); signal.removeEventListener("abort", abort); };
    const abort = () => { cleanup(); reject(abortError()); };
    signal.addEventListener("abort", abort, { once: true });
    worker.onmessage = (e: MessageEvent<Wire | {error: string}>) => {
      cleanup();
      if ("error" in e.data) { reject(Error(e.data.error)); return; }
      try { resolve({ replay: makeTimeline(e.data), stats: e.data.stats }); }
      catch (error) { reject(error); }
    };
    worker.onerror = (e) => { cleanup(); reject(Error(e.message || "Replay worker failed")); };
    worker.onmessageerror = () => { cleanup(); reject(Error("Replay worker response could not be decoded")); };
    try { worker.postMessage(text); } catch (error) { cleanup(); reject(error); }
  });
}
