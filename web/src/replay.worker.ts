import { unpackReplay } from "./replayCodec.mjs";
import { validate } from "./types";
self.onmessage = (event: MessageEvent<string>) => {
  try {
    const start = performance.now();
    const raw = JSON.parse(event.data);
    const replay = validate(unpackReplay(raw));
    const decodeMs = performance.now() - start;
    const {frames, ...header} = replay;
    // Validate the full data off-thread, then transfer only the packed form for lazy playback.
    self.postMessage({ payload: raw.format === "aegis-delta-v1" ? raw : replay, header, lastTick: frames[frames.length-1].tick, stats: { bytes: new TextEncoder().encode(event.data).length, fullBytes: new TextEncoder().encode(JSON.stringify(replay)).length, format: raw.format === "aegis-delta-v1" ? "delta v1" : "full JSON", decodeMs } });
  } catch (error) { self.postMessage({ error: error instanceof Error ? error.message : String(error) }); }
};
