# Replay random-access reader — V3 experiment

The V2 codec now exposes a lazy indexed reader for trusted immutable packed replays. It finds the nearest checkpoint, reconstructs only the necessary entries, and retains a bounded LRU cache (default 8 reconstructed frames). The eager decoder remains supported and shares the patch application implementation. The existing browser viewer still uses eager validation; the new reader is an independent API, not yet the browser's playback path.

## Measured reconstruction work

Every frame in all four recorded fixtures was compared with the original JSON, using independent cold reads and reverse-order cached reads. For a cold single-frame request, compare the number of entries reconstructed with the existing eager decoder, which reconstructs every frame. Checkpoint indexing/validation and JSON parsing are excluded from this operation count; this is not a wall-clock, total memory or FPS measurement.

| Fixture | Frames | Worst cold entries | Mean cold entries | Mean reconstruction work reduction |
|---|---:|---:|---:|---:|
| ridge-isolated | 79 | 32 | 14.89 | 81.16% |
| ridge-periodic | 116 | 32 | 15.47 | 86.67% |
| ridge-selective | 121 | 32 | 15.78 | 86.96% |
| stress-selective | 99 | 32 | 16.06 | 83.78% |

Run from web/: `node --test scripts/replay-random-access.test.mjs` and `node scripts/replay-random-access-benchmark.mjs`. The reader validates checkpoints when indexed and patches when accessed; untrusted replay files still need complete semantic validation. Capacity counts cached reconstructed frame references, not the input data or total heap. No simulation behavior is modified.
