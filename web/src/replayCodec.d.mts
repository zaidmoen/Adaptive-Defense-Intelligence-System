export function packReplay(replay: unknown, interval?: number): unknown;
export function unpackReplay(value: unknown): unknown;

export function createReplayReader(value: unknown, capacity?: number): { header: unknown; length: number; getFrame(index: number): unknown; stats(): { decodedEntries: number; hits: number; misses: number; cachedFrames: number }; clear(): void };
