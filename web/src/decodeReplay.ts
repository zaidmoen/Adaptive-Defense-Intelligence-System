import type { Replay } from "./types";
export type DecodedReplay = { replay: Replay; stats: { bytes: number; fullBytes: number; format: string; decodeMs: number } };
export function decodeReplay(text: string, signal: AbortSignal): Promise<DecodedReplay> {
  return new Promise((resolve, reject) => {
    const abortError = () => new DOMException("Replay loading cancelled", "AbortError");
    if (signal.aborted) { reject(abortError()); return; }
    if (text.length > 40 * 1024 * 1024) { reject(Error("Replay limit is 40 MB")); return; }
    const worker = new Worker(new URL("./replay.worker.ts", import.meta.url), { type: "module" });
    const cleanup = () => { worker.terminate(); signal.removeEventListener("abort", abort); };
    const abort = () => { cleanup(); reject(abortError()); };
    signal.addEventListener("abort", abort, { once: true });
    worker.onmessage = (e: MessageEvent<DecodedReplay | {error: string}>) => { cleanup(); if ("error" in e.data) reject(Error(e.data.error)); else resolve(e.data); };
    worker.onerror = (e) => { cleanup(); reject(Error(e.message || "Replay worker failed")); };
    worker.onmessageerror = () => { cleanup(); reject(Error("Replay worker response could not be decoded")); };
    try { worker.postMessage(text); } catch (error) { cleanup(); reject(error); }
  });
}
