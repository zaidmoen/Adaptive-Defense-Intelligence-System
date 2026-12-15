# AEGIS

[![CI](https://github.com/zaidmoen/Adaptive-Defense-Intelligence-System/actions/workflows/ci.yml/badge.svg)](https://github.com/zaidmoen/Adaptive-Defense-Intelligence-System/actions/workflows/ci.yml)
![Python](https://img.shields.io/badge/Python-3.12+-3776AB?logo=python&logoColor=white)
![Scala](https://img.shields.io/badge/Scala-2.13-DC322F?logo=scala&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-94A3B8)

AEGIS is a game replay viewer and a collection of search experiments. I built it to explore two questions. How much of a time series can I skip while still finding the five closest matches? And how much of a recorded game do I need to reconstruct just to display one frame?

On 40 synthetic queries, **ChronoIndex cut exact distance calculations from 478,760 to 13,582 (97.16% fewer)**. All 40 queries returned the same five matches in the same order as exhaustive search.

The replay viewer tackles the second question. In one 121-frame recording, jumping to a frame took **15.78 reconstructed entries on average**. Across all four recordings, every one of the **415 frames** matched the original.

These benchmarks measure work and payload size. They don't measure elapsed time.

[Quick start](#quick-start) · [ChronoIndex](#chronoindex) · [Replay benchmarks](#replay-benchmarks) · [Pathfinding](#pathfinding) · [Architecture](#architecture) · [Verification](#verification)

![AEGIS replay console showing a recorded game, playback controls, timeline and event log](docs/preview.png)

## Quick start

### Explore a recording

The bundled recordings run locally with **Node.js 22+** and npm. You can leave Python and Scala uninstalled for this part.

```sh
git clone https://github.com/zaidmoen/Adaptive-Defense-Intelligence-System.git
cd Adaptive-Defense-Intelligence-System/web
npm ci
npm run dev
```

Open the URL Vite prints. Pick a recording, pause playback and drag the timeline to inspect a frame. The telemetry panel shows the loaded payload size, the equivalent full JSON size and the time spent validating the recording.

On Windows, use `npm.cmd` if PowerShell blocks `npm.ps1`.

### Generate a replay (optional)

Requires **Python 3.12+**. From the repository root:

```sh
python -m aegis.cli --scenario siege --policy selective --seed 17 --ticks 120 --output results/siege.json
```

Use **Import replay** in the console to open the generated JSON.

## ChronoIndex

Given a sequence of numbers and a query window, [ChronoIndex](chronoindex/src/main/scala/chronoindex/ChronoIndex.scala) finds the closest windows by squared Euclidean distance. Earlier offsets win ties.

### Try a search by hand

With **JDK 17** and **sbt** installed, run these commands from the repository root. The project pins sbt 1.10.7.

```sh
cd chronoindex
sbt "Test / runMain chronoindex.Verify" "runMain chronoindex.Main"
```

The [benchmark](chronoindex/src/main/scala/chronoindex/Main.scala) checks the full ordered result for every query. To try a smaller example, save these four lines as `telemetry.txt` inside `chronoindex/`:

```text
1
2
1
2
```

From that directory, search for the two closest matches to the first pair:

```sh
sbt "runMain chronoindex.Main telemetry.txt 2 1 0 2"
```

The first two result rows are `0,0` and `2,0`. Both windows contain `[1, 2]`, so both have distance zero. The query itself counts as a match.

The arguments are the input file, window length, block length, zero-based query offset and number of results. Use one integer per line between −1,000,000 and 1,000,000. The window length must be between 2 and 256 and divisible by the positive block length.

### How pruning works

ChronoIndex splits each window into blocks and sums the values in each block. For the benchmark, this turns 32 samples into an eight-number fingerprint. The index groups those fingerprints into a tree of bounding boxes.

The Cauchy–Schwarz inequality gives a lower bound on the distance to any window in a box. Once the search has five matches, it can skip an entire box if its lower bound exceeds the fifth-best distance. **Equality matters** here. A window with the same distance and an earlier offset could still change the ranking.

### Search benchmark

The seeded generator creates a stepped series with small random variations. Each query comes from that same series. With 12,000 samples and a window length of 32, exhaustive search checks 11,969 windows per query.

| Metric | Result |
| --- | ---: |
| Synthetic integer samples | 12,000 |
| Window length / fingerprint block length | 32 / 4 |
| Queries / top-k | 40 / 5 |
| Exhaustive exact candidate evaluations | 478,760 |
| Indexed exact candidate evaluations | 13,582 |
| Candidate evaluation reduction | **97.16%** |
| Exact ranked results | Matched exhaustive baseline on all 40 queries |

The count excludes index construction and lower-bound calculations. How much the index can skip depends on the data.

## Replay benchmarks

The encoder stores periodic snapshots and uses deltas when they save space. A Web Worker validates the whole recording before playback. When you seek, the reader starts at a checkpoint and reconstructs the requested frame. An eight-frame LRU cache keeps recently viewed frames available.

### Payload size

| Recorded fixture | Frames | Original bytes | Encoded bytes | Reduction |
| --- | ---: | ---: | ---: | ---: |
| Ridge / isolated | 79 | 312,665 | 130,803 | 58.17% |
| Ridge / periodic | 116 | 388,580 | 160,105 | 58.80% |
| Ridge / selective | 121 | 390,529 | 157,966 | 59.55% |
| Stress / selective | 99 | 1,006,308 | 387,494 | **61.49%** |

All four serialized replays round-trip to their original data. Comparison uses compact UTF-8 JSON before HTTP compression, not total deployment size.

### Jumping to a frame with an empty cache

| Fixture | Eager entries | Mean cold-seek entries | Reconstruction work reduction |
| --- | ---: | ---: | ---: |
| Ridge / isolated | 79 | 14.89 | 81.16% |
| Ridge / periodic | 116 | 15.47 | 86.67% |
| Ridge / selective | 121 | 15.78 | **86.96%** |
| Stress / selective | 99 | 16.06 | 83.78% |

With the default checkpoint interval, an independent cold seek reconstructs at most 32 entries. The eight-frame LRU bounds cached reconstructed references, not total process memory. This comparison excludes parsing, checkpoint indexing and validation.

[Compression methodology](docs/replay-performance-v2.md) · [Random access methodology](docs/replay-random-access-v3.md)

## Pathfinding

I also compared three algorithms on synthetic weighted grids. All three found routes with the same costs.

| Algorithm | Expanded nodes across 40 queries |
| --- | ---: |
| Dijkstra | 110,568 |
| Manhattan A* | 69,702 |
| Landmark-enhanced A* | 69,391 |

Adding landmarks saved just **311 expansions (0.45%)** over Manhattan A* across 40 queries. That count excludes the work needed to precompute the landmarks.

## Architecture

```mermaid
flowchart LR
    P["Python simulation"] --> J["Versioned JSON replay"]
    J --> C["Adaptive snapshot / delta codec"]
    C --> W["Web Worker: full validation"]
    W --> R["Indexed lazy reader + LRU"]
    R --> UI["React / PixiJS research console"]
    T["Numeric telemetry file"] --> S["Scala ChronoIndex"]
    S --> K["Exact ranked Top-K results"]
    X["Synthetic tile puzzles"] --> N["Independent navigation lab"]
    S --> B["Reproducible benchmarks"]
    N --> B
    C --> B
    R --> B
```

ChronoIndex and the generic navigation lab are standalone research modules; neither is connected to the recorded simulation's decision logic.

[Architecture notes](docs/ARCHITECTURE.md) · [Replay format](docs/REPLAY.md) · [Research design](docs/research-engines-v4.md)

## Verification

Run the Python tests and navigation benchmark from the repository root with Python 3.12+.

```sh
python -m unittest discover -v
python -m research.benchmark_navigation
```

From `web/`:

```sh
npm ci
npm run build
npm run benchmark:seek
```

The build runs the replay tests and compression benchmark before compiling the console. The [CI workflow](.github/workflows/ci.yml) also runs the seek benchmark, Python checks and [Scala verification](chronoindex/src/test/scala/chronoindex/Verify.scala). See [ChronoIndex](#chronoindex) for the Scala commands.

## Repository layout

```text
aegis/         Python simulation and replay generation
chronoindex/   Scala temporal similarity index and verification
research/      Independent synthetic puzzle-navigation experiments
web/           React / TypeScript / PixiJS console and replay codec
tests/         Python regression tests
docs/          Research assumptions and benchmark methodology
.github/       Automated validation workflow
```

## Research scope

AEGIS is an exploratory fictional RTS simulation and algorithm laboratory, not an operational defense system. The simulation tracks individual identities but moves and makes decisions at squad level. Formation offsets are visual, maps are fixed within a run, and the observer displays recorded ground truth. There is no trained policy or claim of weapon realism.

The current release does not include Spark/distributed analytics, a browser-integrated ChronoIndex service, dynamic or hierarchical routing, or measured end-to-end FPS, heap and latency improvements. Read the [research protocol](docs/RESEARCH.md) for model assumptions and limitations.

## License

[MIT](LICENSE). Selected visual assets from [Kenney Tiny Battle](https://kenney.nl/assets/tiny-battle) are CC0; asset credits are retained in `web/public/assets/kenney-tiny-battle/`. Dependencies retain their own licenses.
