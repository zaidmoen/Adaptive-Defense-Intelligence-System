# Replay engine v2 — measured storage comparison

Checkpoint + squad-field deltas, interval 32, compact UTF-8 JSON vs compact UTF-8 JSON. Four existing recorded game replays, no simulation changes. Each packed document was serialized, parsed, decoded, and compared recursively to the original in the connector execution environment (key order ignored, array order retained).

| Replay | Frames | Full bytes | Delta bytes | Reduction | Size ratio |
|---|---:|---:|---:|---:|---:|
| ridge-isolated | 79 | 312665 | 130803 | 58.17% | 2.39x |
| ridge-periodic | 116 | 388580 | 160105 | 58.80% | 2.43x |
| ridge-selective | 121 | 390529 | 157966 | 59.55% | 2.47x |
| stress-selective | 99 | 1006308 | 387494 | 61.49% | 2.60x |

Reproduce with Node.js 22+: from `web/`, run `node scripts/replay-benchmark.mjs` and `node --test scripts/replay-codec.test.mjs`. To pack a file: `node scripts/replay-benchmark.mjs input.json output.delta.json`. Import either format into the replay lab. The original full JSON fixtures are retained for reproducibility. npm dev/build generates lossless delta assets, and the viewer loads those assets by default. The build runs the codec tests and fixture round-trip benchmark. The original fixtures are still present in the public directory; the measured reduction concerns the individual loaded payload, not the entire deployed bundle.

Browser changes: worker parsing and validation; indexed event lookups; static terrain texture cache; render only when frame or visible controls change. The viewer still materializes decoded frame metadata and uses structural sharing for unchanged squad objects. No measured FPS, GPU, heap or elapsed-time speedup is claimed; browser and CI verification remain required. This is a fictional game replay viewer, not a change to simulation decision policies.
