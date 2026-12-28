# MUGI glass true guide sample-count-only diagnostic (source only)
Original actual full B64 960×540 guide HOLD (696 of 1,555,200 components,233 px), original 64/512 crop convergence HOLD (ceiling mean+3.46768DN>3), beauty-only OIDN prior HOLDs retained. Read-only exact crop evidence Git8818c78d99b7014d99853732c17159493eeb2d09, source5370f30499201b41c928bc1af55631d8c98758dd. All 233 invalid first-hit glass material200 node837/mesh815 (2760 glass pixels,8.442%); adjacent metal frame mesh819 600/0. Current EXR averaged guide only, no per-sample telemetry. No proven material transport cause. No clamp/no guide correction.

One variable sample count across fresh A0/B/A1: same historical crop x240:360,y155:190, full camera extent960×540, 64/512/64 cycles CPU1 seed17, adaptive/denoise off, same 15 lights/source camera/geometry/material/fingerprints original. Previous crop had denoising_store_passes already; now only emit actual same three identity compositor output sockets in ALL arms (beauty Image, Denoising Albedo, Denoising Normal) ZIP FLOAT32 EXR, independent 120×35 crop dimensions. No fake/derived guides, preserve source geometry/rays all two historic regions even though only glass capture. Compare each actual crop PNG decoded exact same historical same-spp crop, A0/A1 all three float guide bytes exact, beauty finite >=0, normal finite [-1,1], albedo finite [0,1], no tolerance/no normalization. Report invalid counts/max/owner/overlap of full B64 historic mask; if crop64 fails to reproduce invalid, HOLD no local hypothesis inference; if B512 still has any invalid components, HOLD cannot supply OIDN. Only if A0 reproduces and B zero, local crop guide range PASS; full scene guides not approved. Separate full 512 render cost/budget decision required; never use crop-local guide acceptance as full or OIDN input.

Restore:
- /tmp/mugi-glass-true-guide-crop-driver-v1.py Git59ef7febec54491c011dbfde01e9dae1f81fd5e6 SHA0832f09434df68dc7845bb07e09bd933d9afea0ffdc157dbfdb415bb26a71d2f (Python AST and original in-memory wrapper composition PASS, no actual).
- /tmp/mugi-glass-true-guide-crop-audit-v1.py Git06a4ccaa4250973bc72dd5f7c008a904c68705ae SHA5d3d7d6047158ada144b144e4a7fcb75b7b3d223dc6a2c574a1685d52cc2c42c (AST PASS, no actual).
- original exact crop source /tmp/mugi-xfx-crop-convergence-v2-prereg/studio.py SHAbfc92d0a33c1496ad1207b36fd1988cbe947dcb6e2b466116801eb73b51cd723; original raw/camera/guard support files remain intact.

Explicit root-only command after CPU/memory slot, prior capture render timings glass6.218+30.343+6.173s, entire runtime with import/strict guards unknown; bound timeout180s, start MemAvailable≥4GiB, stop own process <2GiB per root monitor, no parallel memory-critical work. No run now:
```bash
set -euo pipefail
awk '/MemAvailable/ {print;exit !($2>=4194304)}' /proc/meminfo
D=/tmp/mugi-xfx-reference-actual/B
P=/tmp/mugi-xfx-reference-prereg/bakery-D-xfx-OFF-reference.floorplan.json
O=/tmp/mugi-glass-true-guide-crop-actual-v1
test ! -e "$O"
python /tmp/scene-memory-source-v1/rss-monitor.py /tmp/mugi-glass-true-guide-crop-proc-v1 180 nice -n 12 blender -b -t 1 --python-exit-code 23 --python /tmp/mugi-glass-true-guide-crop-driver-v1.py -- "$P" "$D/cg-passive.glb" "$D/passive-direct-raw.json" "$D/passive-architecture-raw.json" "$D/cg-passive-ceiling-raw.json" /tmp/mugi-xfx-scale-alternate-actual/terminal.json /tmp/mugi-xfx-reference-prereg/source-proof.json /tmp/mugi-ceiling-still-actual/receipt.json /tmp/mugi-aisle-clip-actual /tmp/mugi-xfx-presentation-actual /tmp/mugi-xfx-B64-guide-actual "$O"
python /tmp/mugi-glass-true-guide-crop-audit-v1.py "$O" /tmp/mugi-glass-true-guide-crop-audit-v1.json
```
If file compositor output extent differs or other source/EXR/rollback failed, preserve first HOLD and don't retry/reframe threshold. No OIDN use. Next if persistent systematic outlier: separate renderer-version/closure research or source-specific alternate no-denoise higher-spp with independent accepted source scene and full image gate; do not conflate old crop ceiling mean HOLD, source appearance, or source history. 
