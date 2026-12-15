<div align="center">

# A E G I S

### Simulation · Temporal Retrieval · Performance Engineering

A multi-engine research prototype for efficient recorded game simulation playback,<br/>
exact temporal similarity retrieval and reproducible algorithm experiments.

[![CI](https://github.com/zaidmoen/Adaptive-Defense-Intelligence-System/actions/workflows/ci.yml/badge.svg)](https://github.com/zaidmoen/Adaptive-Defense-Intelligence-System/actions/workflows/ci.yml)
![Python](https://img.shields.io/badge/Python-3.12+-3776AB?logo=python&logoColor=white)
![Scala](https://img.shields.io/badge/Scala-2.13-DC322F?logo=scala&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-94A3B8)

[Quick start](#quick-start) · [Architecture](#architecture) · [Benchmarks](#benchmark-results) · [ChronoIndex](#chronoindex) · [Research scope](#research-scope)

</div>

---

## Engineering highlights

| **61.49%** | **86.96%** | **97.16%** | **415 / 415** |
| :---: | :---: | :---: | :---: |
| Smaller replay payload | Less cold-seek reconstruction work | Fewer exact candidate verifications | Recorded frames verified |

These are **separate, reproducible measurements**, not end-to-end speedups. The first two are best observed results across four bundled replay fixtures. The third is from a seeded synthetic temporal-retrieval workload. The fourth records lossless equality verification.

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

| Component | Responsibilities |
| --- | --- |
| Simulation core | Seeded fictional game scenarios and versioned replay generation |
| Replay engine | Adaptive lossless encoding, checkpoint indexing, lazy frame reconstruction and bounded caching |
| Research console | Responsive playback, recorded state inspection, event log and measured payload comparison |
| ChronoIndex | Hierarchical temporal fingerprint indexing and exact similarity retrieval in Scala |
| Navigation research | Independent weighted tile-puzzle experiments against reference algorithms |
| Verification | Regression tests, exhaustive retrieval baselines and automated CI |

## Benchmark results

### 01 / Replay compression

| Recorded fixture | Frames | Original bytes | Encoded bytes | Reduction |
| --- | ---: | ---: | ---: | ---: |
| Ridge / isolated | 79 | 312,665 | 130,803 | 58.17% |
| Ridge / periodic | 116 | 388,580 | 160,105 | 58.80% |
| Ridge / selective | 121 | 390,529 | 157,966 | 59.55% |
| Stress / selective | 99 | 1,006,308 | 387,494 | **61.49%** |

All four serialized replays round-trip to their original data. Comparison uses compact UTF-8 JSON before HTTP compression, not total deployment size.

### 02 / Indexed frame access

| Fixture | Eager entries | Mean cold-seek entries | Reconstruction work reduction |
| --- | ---: | ---: | ---: |
| Ridge / isolated | 79 | 14.89 | 81.16% |
| Ridge / periodic | 116 | 15.47 | 86.67% |
| Ridge / selective | 121 | 15.78 | **86.96%** |
| Stress / selective | 99 | 16.06 | 83.78% |

With the default checkpoint interval, an independent cold seek reconstructs at most 32 entries. The eight-frame LRU bounds cached reconstructed references, not total process memory. This comparison excludes parsing, checkpoint indexing and validation.

### 03 / ChronoIndex temporal retrieval

| Metric | Result |
| --- | ---: |
| Synthetic integer samples | 12,000 |
| Window length / fingerprint block length | 32 / 4 |
| Queries / top-k | 40 / 5 |
| Exhaustive exact candidate evaluations | 478,760 |
| Indexed exact candidate evaluations | 13,582 |
| Candidate evaluation reduction | **97.16%** |
| Exact ranked results | Matched exhaustive baseline on all 40 queries |

The seeded benchmark checks complete ordered result equality. Candidate counts exclude index construction and bound evaluation; they do not establish elapsed-time speedup or production-scale throughput.

### 04 / Independent puzzle navigation experiment

| Algorithm | Expanded nodes across 40 queries |
| --- | ---: |
| Dijkstra | 110,568 |
| Manhattan A* | 69,702 |
| Landmark-enhanced A* | 69,391 |

All tested route costs matched. The landmark variant reduced expansions by only 0.45% relative to Manhattan A* on this synthetic workload (37.24% relative to Dijkstra), excluding preprocessing. This is a modest experimental result, not a claim of a universally superior algorithm.

**Evidence:** [Successful Python, TypeScript and Scala CI run](https://github.com/zaidmoen/Adaptive-Defense-Intelligence-System/actions/runs/49579313996) · [Compression methodology](docs/replay-performance-v2.md) · [Random-access methodology](docs/replay-random-access-v3.md) · [V4 research design](docs/research-engines-v4.md).

## ChronoIndex

ChronoIndex is an exact, ranked subsequence retrieval index implemented in Scala 2.13. Instead of Boolean keyword matching, it finds fixed-length numeric windows similar to a query window.

```text
Numeric time series
  -> overlapping windows
  -> block-sum fingerprints
  -> hierarchical bounding boxes
  -> best-first candidate pruning
  -> exact squared-distance verification
  -> stable top-k results
```

The block-sum lower bound follows from Cauchy-Schwarz; pruning uses a strict comparison to preserve distance ties. This is a project-specific combination of established techniques, not a verified new research algorithm. Results are ranked by squared Euclidean distance, then ascending offset.

## Research console

The React and PixiJS interface supports four bundled replay presets, JSON import, a cartographic viewport, frame-by-frame timeline navigation, playback speed controls, a state inspector and a recorded event log. Its telemetry panel displays actual loaded bytes, compact full-JSON bytes and worker validation time.

The V4 delta playback path validates the full dataset in a worker before transferring the packed representation to a lazy reader. Full JSON imports remain supported. No Python or Scala server is needed for the bundled replay viewer.

## Quick start

### Run the web console

Requires **Node.js 22+** and npm.

```powershell
git clone https://github.com/zaidmoen/Adaptive-Defense-Intelligence-System.git
cd Adaptive-Defense-Intelligence-System
cd web
npm.cmd ci
npm.cmd run dev
```

Open the local URL printed by Vite (normally http://localhost:5173). On macOS and Linux, use `npm` instead of `npm.cmd`. Run the npm commands inside `web/`, where the package manifest and lockfile reside.

### Generate a replay (optional)

Requires **Python 3.12+**. From the repository root:

```sh
python -m aegis.cli --scenario siege --policy selective --seed 17 --ticks 120 --output results/siege.json
```

Use **Import replay** in the console to open the generated JSON.

### Run ChronoIndex (optional)

Requires **JDK 17** and **sbt 1.10.7**. From the repository root:

```sh
cd chronoindex
sbt "Test / runMain chronoindex.Verify" "runMain chronoindex.Main"
```

For custom telemetry, provide a file with one bounded integer per line:

```sh
sbt "runMain chronoindex.Main telemetry.txt 32 4 0 5"
```

Arguments: file, window length, fingerprint block length, query offset, and k.

## Reproduce the benchmarks

From the repository root:

```sh
python -m unittest discover -v
python -m research.benchmark_navigation
```

From `web/`:

```sh
npm ci
node --test scripts/replay-codec.test.mjs scripts/replay-random-access.test.mjs
npm run benchmark:replay
npm run benchmark:seek
```

The [CI workflow](.github/workflows/ci.yml) checks the Python suite, frontend build and replay benchmarks, and Scala exact retrieval verification. The linked successful run includes all three jobs.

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

---

<div align="center">

**AEGIS** · Research through implementation, verification and measurement.

</div>
