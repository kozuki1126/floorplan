# D exact repin: 2fps draft benchmark (source-only)
Current coherent D actual source is now verified. Separate path /tmp/cg-draft2-D-source-only; old CEIL1 fallback remains untouched. Same camera/schedule/9-light rig/CPU4spp 320×180/OFF as prior DRAFT2 plan. Only exact source-specific pin/fixture/BVH and additional public proof changed: D project530069e4…, CG75c0f3c9…, raw a6c789a6…, historical D still a083581c… image6aaa6332…, source fingerprint a19a6fc8…, 39 native fixtures,13 sources, 199494 tri, exact raw CEIL12tri11f3ab6e…, orientation six root rotations a1f0d2ab…, public triplet terminal2195bdb2… (A0=A1 prior, B exact raw). Same old lighting plan SHA22e2989… referenced as illustrative rig, no source auto substitution. Render only after explicit exclusive grant. 
```
R=/tmp/cg-draft2-D-source-only
blender -b -t 1 --python-exit-code 23 --python "$R/draft2_render.py" -- /tmp/cafe-D-combined-source/cafe-D-v1-ceiling-OFFlights-N180.floorplan.json /tmp/cafe-D-combined-actual/B/cg-visible-include.glb /tmp/cafe-D-combined-actual/B/cg-direct-raw.json /tmp/cg-draft2-D-actual /tmp/cafe-D-combined-actual/studio/walkthrough-receipt.json benchmark
python "$R/draft2_audit.py" /tmp/cg-draft2-D-actual "$R/path.py" benchmark
```
Source-only AST PASS, exact schedule receipt SHA29e9f09c… matching fallback, no actual render or video. No claims of final quality/denoise/safe movement. 3 initial indices [0,11,25] only, stop genuine HOLD. Remaining 23 only after independent exact manifest review and root grant. 
