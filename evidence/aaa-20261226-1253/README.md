# W1 Worker floor texture — standalone exact parity and timed HOLD

Runtime remains unchanged. In the real pinned Chromium, four 512×512 raw maps matched legacy HTMLCanvas, OffscreenCanvas Worker and copied main-thread bytes exactly. The timed experiment used three fresh A/B/A pairs (nine runs), with all 36 role maps exact.

- Main occupied median: 85.2 ms → 22.5 ms (−73.6%).
- B max synchronous segment 7.7 ms; observed B LongTask count zero in all three runs.
- Full elapsed median: 85.2 ms → 134.6 ms (+58.0%); all three exceeded the pair threshold. HOLD; not integrated. No further W1 tuning.
- Known handoff allocation 6 MiB is not a measured peak. No app, GPU, native Windows or whole-scene performance claim.

Evidence: [source](./w1-static-source.zip), [parity receipt](./w1-parity-receipt.json), [lossless parity raw](./w1-parity-raw.zip), [timed evidence](./w1-timed-HOLD.zip).
