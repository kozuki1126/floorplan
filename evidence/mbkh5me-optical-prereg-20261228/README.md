# MBKH-5ME CG-only optical closure diagnostic (source-only prereg)
Original 3LOD raw historical closed geometry PASS (archive manifest 3a90f5c970deaeee5a3d1247c35305d2b6f831a0). Front/oblique actual whole visual HOLD unchanged, archives 66bb1cc47677950b06e625ac1328239f1398fb28 and 9f0f855d16f69f0b7f24ab33448792eec045ccf6. Manufacturer official https://maruzen-kitchen.co.jp/product/bakery-machine/bakery-oven/item-bakery_090/ and 2026.7 catalog https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=29; manufacturer original 2017.2 approval drawing No.06938 p1 via https://www.epoch88.com/wp-content/item_spec/MBKH-5ME(L).pdf indicates reinforced glass. Neither source establishes glass thickness, IOR, roughness, spectral tint, lighting, photo exposure or true transmission. No original image reproduced. Existing 5mm source model glass is authored estimate. 

Raw GLB near SHA85d92e81289e066a552ab6268e6fb383906dbde2984e0518905c4f1f1cd04d14, 992tri/5draw, material glass_proxy doubleSided:true, alphaMode:BLEND, baseColorFactor [.8299999833,.8799999952,.8999999762,.2199999988], metallic0, roughness .1400000006, no KHR transmission. This is blended raster appearance proxy, not dielectric closure. Actual front has 0 through-glass-only rail sample rays due aperture and rail X geometry; criterion that eight shelf rails should be visible in front is invalid. Preserve front visual HOLD for glass/steel/control/finish, don't claim all rails should be visible. Actual oblique admits six left rail levels 216 un-refracted source sample rays through glass only (42,42,42,42,30,18), top two and right rails geometrically blocked. The candidate uses one CG surface-closure swap from imported Principled blend proxy to explicit GGX dielectric, exact inherited RGB roughness0.14 and imported default IOR1.5 (assumed not measured). Existing shader nodes and all other materials remain. No arbitrary alpha tuning, geometry/window/rail/feet/framing/light/palette/LOD/GLB asset/export changes. No design mode, installation, price, inventory or registry effects. CG-only isolated output actual source GLB untouched.

## Fixed source and commands
|Local restore file|Git blob|SHA256|
|---|---|---|
|roi.json|b929ab244ca7f25f897d7d7167bfb7c779e8625a|e74f340addce385ae62174bdca6ffd7a8bdc683675463e244593522afda2e83a|
|ray_gate.py|633fd58626bdd5d67835e7d55953f4f080d101cf|1bf88c859735ef1aa1d7fa707eea94a2ac04e0c8010ec549fda8e8478b605946|
|ray-receipt.json|ae09fbd6b2cbbdde9175347755bc56ce1a53ddd8|2ca4597c6a4a8249b377001f1d81b329b5832b94a7f055785c2790d40fd5e55e|
|render_optical.py|70e4ad0c10cf099354b16b910f8a1573c60becd5|5655ce8183a221105e90a5d1669217c708d38dc07edccf887059032b3d6d113d|
|baseline.py|d4ce4f9e79840a64833d6bf5faceb030d274eee9|81a046ed6525995096374bb914cd2ab175d66937f307ddac9ca4063de29745fe|
|compare.py|02e5aa27021e3ef6751c9e9fec429cb0730ddedf|46aa0897a1afebd234ad2ee33890ea109f5296e8c0c5bbf3cb5c2510b6c1c1ab|

Restore these in a new isolated folder and copy exact original render_studio_one.py Git87776e3db2a72e2481a2b6472ee08be9cf1846d3 SHA4ebe7d11b64e0cfd8434d3abd67caa674bbb1473e72530a65e0f163d421d96c5 alongside render_optical.py. Original geometry.py from previous source and raw receipt SHA9b3aedfb60a973d4d2ca827a8ab2dcaadf20c487d3c1f3424d49a0d30854ceb0. Prior actual oblique SHA c8b2381b1edf7bb05cbe033b7eecde23c105545af15d6051e14abb8955d6b143. 
```sh
S=/tmp/mbkh-optical-source
O=/tmp/mbkh-optical-actual-NEW
R=/tmp/mbkh5me-actual-NEW
G=$R/maruzen-mbkh5me-standard-closed-handle835-reference-UNADOPTED-near.glb
python -B "$S/ray_gate.py" /tmp/mbkh5me-source-20261228 "$S/roi.json" "$R/oblique.png"
# explicit CPU grant, >=4096MiB RAM and >=80MB disk, fresh mkdir $O
blender -b -t1 --python-exit-code 1 --python "$S/render_optical.py" -- A0 "$G" "$R/raw-receipt.json" "$O/A0.png"
python "$S/baseline.py" "$R/oblique.png" "$O/A0.png"
# only if actual A0 exact repeat PASS:
blender -b -t1 --python-exit-code 1 --python "$S/render_optical.py" -- B "$G" "$R/raw-receipt.json" "$O/B.png"
blender -b -t1 --python-exit-code 1 --python "$S/render_optical.py" -- A1 "$G" "$R/raw-receipt.json" "$O/A1.png"
python "$S/compare.py" "$S/roi.json" "$R/oblique.png" "$O/A0.png" "$O/B.png" "$O/A1.png"
```
Static ray ROI preflight PASS; actual shader import/source gate and render not yet executed. Fixed camera/light/geometry/seed6938/640²32spp, denoiseOFF. A0/A1 image content exact historical RGBA including IDAT chunks, all PNG chunks/order except five specific known provenance tEXt values Date,RenderTime,cycles.ViewLayer.total_time,cycles.ViewLayer.render_time,cycles.ViewLayer.synchronization_time. No other exclusions, no pixel masks. 
Frozen geometry direct unrefracted ray pixel coordinates (zero-based x,y) have 29,29,29,29,19,9 center/±4px neighboring liner sample triplets. Old luma abs contrast medians 2.2874,1.5,2.4278,1.8937,2.0,1.9639 DN. All six local tests: candidate median abs contrast≥A0+3DN, |signed median|≥3DN, ≥70% same sign among fixed rail vs neighboring liner samples. Refraction may move apparent rail by a pixel; this predeclared direct source metric is conservative and cannot prove calibrated optical position. If fail, preserve HOLD, no shifted/post-hoc ROI or threshold decrease. No additional target clipping, RGB mean absolute change≥3DN, full alpha unchanged, controls 9×9 source ray proven background, top cap, side shell, red panel median abs RGB≤1DN and p95≤2DN. Strict machine local PASS only permits independent human visual comparison, not whole appearance, real glass metrics, equipment operations, source registration, or price/installation claim.
