# MUGI-HD RR3: independent early-bounce sampling diagnostic (not executed)
Only Cycles 4.3.2 min_light_bounces 0→3 changes in B. Fixed 16spp, seed17, CPU1, 640x360, AgX, no denoise/adaptive/guiding, max6/diffuse3/glossy3/transmission4, original exact D and 48 props, 15 lights, t6.5 camera, no site/source/material/geometry change. Prior D+48props B is the historical dressed image, NOT the prior undressed A0. All three new arms are dressed. Exact historical decoded RGB A0 and A1, same source native/props/light/camera fingerprints, native same-render 32-bit linear RGB EXR also A0/A1 decoded exact; no guide filter or clamp.

Installed cycles properties.py default min_light_bounces=0 describes higher minimum bounce count as potentially reducing early termination noise with render cost. Official source v4.3.2:
- https://github.com/blender/blender/blob/v4.3.2/intern/cycles/blender/sync.cpp : sync_integrator maps min_light_bounces to min_bounce
- https://github.com/blender/blender/blob/v4.3.2/intern/cycles/scene/integrator.cpp : kernel minimum is configured +1; maxima independent
- https://github.com/blender/blender/blob/v4.3.2/intern/cycles/kernel/integrator/path_state.h : continuation_probability returns 1 in regular bounce minimum period; afterwards weighted throughput probability; transparent minimum separate
- https://github.com/blender/blender/blob/v4.3.2/intern/cycles/kernel/integrator/shade_surface.h : surviving path throughput divided by continuation probability.
Thus same intended truncated light transport, different Monte Carlo termination/cost. Hypothesis: fewer early paths terminate, reducing enclosed-shop diffuse grain at a modest cost. Not guaranteed. No higher resolution, light/material adjustment, denoising, albedo guide or photo placeholder.

Frozen ROI half-open rects and historical measurements in prereg.json. Flat luma highpass=(center - four-neighbor mean); MAD about median, not true Monte Carlo variance. Each MAD B/A0 <=.8, |mean delta|<=3DN, white fraction <.01. Three edge locations frozen from prior source-witness 960x540→same-camera 640x360 geometric scaling, and historical dressed B actual; this is image edge audit, not a new per-pixel 640 ray attribution. Signed column gradient peak B/A0 >=.8, sign retained, peak <=1px displacement. Glass highlight mean <=3DN. Ratio elapsed B/(mean A0/A1) <=1.6; per-flat MAD²*time ratio <=1 (engineering proxy only, not physical variance or clean SLO if concurrent). All gates must pass; any fail HOLD. No threshold relaxation or rerun on failure. Raw 32-bit EXR header and finite nonnegative RGB independently audited, no clamp. If these pass, separate second-seed pair seed29 required before any adoption decision; not on first grant.

Even if PASS, existing technical-only HD props result (generic brown small objects, weak shape/color/textures) remains visual HOLD; physical sampling does not fix product silhouette/material/material provenance. Prior invalid-guide, beauty-only, crop512 ceiling +3.47DN HOLD retained. No claim real products/stock/installation/physical light units, render readiness/AAA, or app adoption.

Future exact recipe (only root heavy grant, available RAM >=4096MiB, /tmp >=120MiB):
P=/tmp/mugi-HD-RR3-prereg; D=/tmp/mugi-xfx-reference-actual/B; SRC=/tmp/mugi-xfx-reference-prereg/bakery-D-xfx-OFF-reference.floorplan.json; O=/tmp/mugi-HD-RR3-actual
test ! -e "$O"
blender -b -t 1 --python-exit-code 23 --python "$P/rr3_studio.py" -- "$SRC" "$D/cg-passive.glb" "$D/passive-direct-raw.json" "$D/passive-architecture-raw.json" "$D/cg-passive-ceiling-raw.json" /tmp/mugi-xfx-scale-alternate-actual/terminal.json /tmp/mugi-xfx-reference-prereg/source-proof.json /tmp/mugi-ceiling-still-actual/receipt.json /tmp/mugi-aisle-clip-actual "$O" > "$O-render.log" 2>&1
python "$P/compare.py" "$O" > "$O-compare.log" 2>&1

Wrapper AST and 6 exact source splices verified only; no Blender invocation, no actual candidate. Renderer/EXR may fail closed. Stop first actual HOLD, preserve logs/PNG/EXR/receipts. No root or app edits.
