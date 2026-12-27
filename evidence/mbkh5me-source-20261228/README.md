# BL025 child MBKH-5ME — closed OFF historical geometry / P0 candidate (not registered)
## Source identity and scope
- Manufacturer current standard left-hinge product: https://maruzen-kitchen.co.jp/product/bakery-machine/bakery-oven/item-bakery_090/
- Manufacturer 2026.7 catalog printed p28 (PDF page29): https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=29 ; exact MBKH-5ME standard photograph and listed dimensions.
- Original manufacturer 2017.2 approved equipment drawing No.06938, third-party-hosted historical document: https://www.epoch88.com/wp-content/item_spec/MBKH-5ME(L).pdf ; p1 standard left hinge, p2 L reverse distinct SKU. No source image/drawing is embedded or redistributed. Current specification revisions and installation field survey remain unknown.
- Historical drawing nominal casing W700 D800 H880 mm; front handle projection35 mm yields closed fixed reference700×835×880. Coordinates mm X[-350,350], Y[-435,400], Z[0,880]; front is -Y. Rear flexible cords/hoses not included. Historical opened door projection525 beyond face (depth1325 source arithmetic), not modeled/approved clearance.
- Source foot pitch590×651, front/rear94/55, transverse55/55; FL150 raised body. Door H642, sill40, cap45, chain877 vs H880; explicit remaining3mm source chain difference represented as a seam estimate; do not assert all door absolute subdimensions authoritative. Source interior490×715×550, eight tray positions pitch65, tray400×300×16 or400×600×8. Approximate absolute rail height/shape, hinge/foot radii/handle section, window and glass thickness5mm, color and optical proxy are bounded exterior-reference derivations, not manufacturer tolerances. No internal controls/functions/thermal or loading simulation.
- SUS430 No4 body/top and red control panel, reinforced glass, SUS304 feet (drawing). Visual proxy glass alpha0.22 is not measured optical behavior. OFF/closed red-right/hinge-left only; no invented button labels, logos, display data or registration. 
- Price manufacturer current ¥568,000 tax-ex reference only; exclude from estimate until explicitly admitted. Current listing breaker5A differs from catalog/historical15A: preserve both, do not resolve or assert installation. Listed 1ph200V/0.45kW/95kg source-reference only; no electrical recommendation.
## Ledger admission boundary
Latest asset ledger 157 assets, 57 issues (64 physical child-inclusive backlog rows), BL025 child four original proofer reservations1000×850: nominal residual300/50mm, historical closed residual300/15mm, opened depth arithmetic negative475mm. Existing MBKH-4E separate 770×645×1000 nominal and fixed depth680; no replacement/automatic fulfillment. Three unframed assembly reservations remain unplaced. Manufacturer MBCO-4ME+MBKH-5ME stacking combination nominal700×800×1410; standalone 580+880=1460 differs50. No auto stacking or foot removal. Previous MBCO-4ME nominal raw generated/appearance HOLD, rail support mismatch remains. 
Current repo ledger assets/catalog/business-asset-backlog.csv SHA25606bf447fdd420629d9db9b0798da4c5fe2843cedb20a3cb805d6a9ba39fd0da0. Prior evidence/20261227-0044/static-and-independent-proofs/M-series-dossier.md and M-series-priority-model-QA.md explicitly historical exact drawing blocker; new approved drawing resolves nominal geometry source only. Bounded dedup of 2527 ZIP central directories: 2486 valid/41 invalid, no direct filename/member normalized MBKH5ME; no exact local names. This is not proof of universal nonexistence in unavailable/corrupt archives.
## Frozen source and preflight
|file|git blob|SHA256|
|---|---|---|
|geometry.py|f555a8c4561d6f01c13f679c477e9f9463fa4b70|6bdcc9639ef299959d2276a6d4782f0e4f1a0a39ad14846d906e2407c3ff087a|
|generate.py|9c0d3b9317bdeef894b5b7fea03dcf1561583d5d|ce914828007ac895ca9cb7cf6046d5fefbd3b41ecbe00f7fc06f313dd20a4038|
|verify.py|484885aeb41f47b5a3b48d384be3339e78749383|5ce2845fb9e7027a8f020c663eec08a535711dabda5439c91407c1828868dc54|
|static-receipt.json|996d57f44875f4356057bdf6659af3bb9d7d8e5b|cc493791e479be6e57aca56385fe6fa5244e1cc2ea99f516a144c03ad6060e47|
|render_studio_one.py|87776e3db2a72e2481a2b6472ee08be9cf1846d3|4ebe7d11b64e0cfd8434d3abd67caa674bbb1473e72530a65e0f163d421d96c5|

Static PASS only: Near992tri/37components/32 rays, Mid768/37/32, Far376/19/16, 5 materials; closed manifold per role, outward orientation positive volume, true glass-frame opening + glass, 4 feet support FL0, 8 rail pairs Near/Mid (Far omitted). Frame/glass AABB intersection has explicit inset proof. Static projection min100.81px front and73.23px oblique. Raw Blender pending. Once root grants CPU1, RAM≥4096MiB and storage≥80MB, restore exact five source files at /tmp/mbkh5me-source-20261228, verify SHA256, then:
```sh
cd /tmp/mbkh5me-source-20261228
python verify.py --static
blender -b -t 1 --python-exit-code 1 --python generate.py -- /tmp/mbkh5me-actual-NEW --closed-reference-only
python verify.py /tmp/mbkh5me-actual-NEW > /tmp/mbkh5me-actual-NEW/raw-receipt.json
```
First strict HOLD stops. Geometry/source unchanged. Raw accepted only if exact source identity, per-LOD vertices/triangles, transforms, material roles, budget, manifold/normals and all independent rays pass. Only after technical PASS and new slot grant, render per actual exact source script arguments front/oblique, raw near GLB and receipt, 640×640/32spp CPU1, fixed seed and light, no photo texture. Compare whole silhouette, glass opening, left hinge/right control and handle, four supports, sill/cap, rails; actual image quality independently HOLD if not persuasive. Camera margins min64px. This is CG comparison, not current optical/installation validation. No registry, app placement, automatic fulfillment, operation, price estimate, physical support approval, or source geometry update. 
