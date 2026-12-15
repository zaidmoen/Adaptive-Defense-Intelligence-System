# V4 research engine prototype

## ChronoIndex (Scala)
Exact top-k fixed-length temporal similarity retrieval over bounded integer telemetry. Block-sum fingerprints, hierarchical bounding boxes, best-first traversal, safe lower bounds and exact squared Euclidean verification; ties use ascending window offset. By Cauchy-Schwarz, squared block-sum difference divided by block length lower-bounds squared pointwise distance. Integer division rounds down, preserving admissibility. This is a project-specific combination of known indexing techniques, not a claim of a novel global algorithm. No Boolean retrieval.

```sh
cd chronoindex
sbt 'Test / runMain chronoindex.Verify' 'runMain chronoindex.Main'
```

The benchmark uses deterministic synthetic numeric telemetry; no Spark cluster or million-event result is claimed. It counts exact candidate verifications, not wall-clock speed. The Scala index is a standalone research module and is not integrated with the browser or simulation pipeline yet.

## Generic puzzle navigation
Landmark BFS distances on the undirected traversable topology provide an admissible consistent lower bound for positive integer entry costs. A* uses the maximum of that bound and Manhattan distance; stale queue entries are skipped. A bounded exact-route cache is optional. Dijkstra is the reference implementation. This lab is isolated from the fictional combat simulation; its paths and decision policies are unchanged.

```sh
python -m unittest tests.test_puzzle_navigation -v
python -m research.benchmark_navigation
```

The benchmark reports node expansion counts, excluding landmark preprocessing. Hierarchical A*, dynamic replanning and bidirectional search are future experiments, not implemented.

## Replay
V3 random access remains a standalone API. V4 selects the smaller snapshot or delta representation between periodic checkpoints. Existing fixtures and format are compatible. Browser playback still uses eager validation; end-to-end FPS, latency and heap benchmarks remain pending.
