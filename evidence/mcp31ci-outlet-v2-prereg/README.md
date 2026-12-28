# MCP31CI outlet exterior role V2 material-only localized prereg
2026-12-28 JST. Old raw manifest ccd344c0f338a0a7dc7442045bbfe4f886d3742a and actual studio manifest5188c3863dd0d415da1fce0f0156a99e4a31c033 immutable; original whole visual HOLD. Front image SHA167d04f48dcb978298152c0ee96073a6474360d743087a411f479bce935edd4e, rear d05d7d89799d3d3bf630013fee97999cadf9101e7f29dc4760df2b634ce3493e. Front printer recognizable, gray base, rounded body, actual recessed outlet, OFF controls; monochrome gray/matte and excessive belt seams. Rear prominent erroneously black stripe from original paper_outlet_backwall material over external sides and rear. Actual Gen2 manufacturer exploded rear graphic https://www.star-m.jp/products/s_print/oml/mcprint3_gen2/manual/illust/MCP31St_BackView.png (official Gen2 part names https://www.star-m.jp/products/s_print/oml/mcprint3_gen2/manual/ja/basicOperations/partNames.htm) removable continuous rear cover, no exterior stripe and ports obscured when closed. Source closed black front oblique https://star-m.jp/wp-content/uploads/mc-print3_03.jpg shows continuous side. No images repurposed or redistributed.
One variable: original mat_for only assigns existing charcoal_moulded_housing PBR to paper_outlet_backwall vertical external triangles excluding inward-facing recess Y=-61.5. Front recess face, horizontal boundary faces and all other triangles retain original material. Original geometry build lists equal for all3LOD, no source color, roughness/reflectance, vertices, normals, roles/base/lever/controls changes. Fine interlayer geometry seams separately unresolved (not welded). Same W132×D140×H125, 1392/816/472 tri,20/20/18 closed components,5draw/material,76 rays. Changed material-only triangles near38/mid22/far14. Static independent actual source scope PASS. 
Raw comparator old exact actual and new expected GLBs independently compares exact float positions/normals and cyclic triangle orientation, material dictionaries exact, only 38/22/14 named exterior facets D→H at FL100.7..105.1, no inward-facing Y=-61.5, all raw/reference role rays exact. No weakening on first HOLD.
Rear only actual A0 historical pinned exact rear.png; B V2 and fresh A1 original same fixed source, camera(-.28,.5,.31), target(0,0,.0625), ortho.25, 640²64spp CPU1 OFF denoise, seed310132, AgX-.25, identical rig. A0/A1 decoded RGBA and IDAT/all nonvolatile PNG chunks exact; only five verified Blender tEXt provenance fields Date, RenderTime, cycles.ViewLayer.total_time, cycles.ViewLayer.render_time, cycles.ViewLayer.synchronization_time may differ. CRC checked; no pixel masks. B alpha exact. Five predeclared 3×3 patches z102.9 target/z108,98 adjacent old shell, rearL(299,302)/(299,290)/(299,313) original contrast25.572DN; rearC(232,287)/(232,275)/(232,299)26.323; rearR(165,272)/(165,260)/(165,284)27.287; sideNear(424,289)/(424,277)/(424,300)12.1455; sideFar(499,236)/(499,224)/(499,247)10.715. B gain≥12DN each rear, ≥5 each side, abs residual contrast<=50% original and 2 adjacent controls abs delta<=3DN each. Additional6 fixed controls patches lower rear(232,423), lower side(467,394), top(320,173), gray base(236,510), bg(30,30),(600,100), each <=3DN median delta. Raw exact independently covers all geometry. Front not rendered here; front raw material/geometry/rays exact. Local scoped PASS only, whole visual/physical/installation/operation/registration HOLD. First strict HOLD preserve, no arbitrary retry.
Source exact:
geometry.py Gitc09d92991e971f08c0fb11f3509202e129f8966e SHA256 5df6a5d23ae1a10b38c79bf0d5ddcce916753c9ad097719d02a0743c47b8bde8
generate.py Git5ff085ce25a9476972fb8d420533506ccca547eb SHA256 0e709479aefa648711a0218c102a606000dfe3810abefb800987c275f4b91521
verify.py Git4f028e17f1dfb3698e798979db46a3fdbe372119 SHA256 0a921123de77f5cd179f0c1ea5fd02e4409161476b44e889dd94d8523bedf1b7
render_studio_one.py Git120a0398aacd62899c0d51219cdbe26c5a5c135a SHA256 507db33f1f53a622630364f5f5307966982c34230f659bdd55b5ed8a42ecfee0
compare_raw.py Git70485d011ec0935ead803dfaa194ea517d1ff1cb SHA256 3438b66a7228614e762aeab7112757ea97e62b9c5f115cfe209ff8613b88b892
compare_visual.py Git5e7a38a1e3b4a08e00978f1c122c9b4a46520a71 SHA256 00a30befdd5d6d531dbdfdd2c02165ba0ddbd5b562931c393dac50d6318e5b91
Restore /tmp/mcp31ci-outlet-v2-source, CPU1 after root grant/memory>=4096MiB/disk>=80MB. 
cd /tmp/mcp31ci-outlet-v2-source
A=/tmp/mcp31ci-actual-20261228
B=/tmp/mcp31ci-outlet-v2-actual-NEW
python -B verify.py --static
blender -b -t 1 --python-exit-code 1 --python generate.py -- "$B" --closed-off-no-internals
python -B verify.py "$B" > "$B/raw-receipt.json"
python -B compare_raw.py "$A" "$B" > "$B/raw-compare.json"
# after exact raw PASS and separate studio grant:
G="$B/star-mcprint3-MCP31CI-BK-JP-CLOSED-OFF-OUTLET-ROLE-V2-UNADOPTED-near.glb"
G0="$A/star-mcprint3-MCP31CI-BK-JP-CLOSED-OFF-REFERENCE-UNADOPTED-near.glb"
blender -b -t 1 --python-exit-code 1 --python render_studio_one.py -- rear "$G" "$B/raw-receipt.json" "$B/B.png"
blender -b -t 1 --python-exit-code 1 --python /tmp/mcp31ci-source/render_studio_one.py -- rear "$G0" "$A/raw-receipt.json" "$B/A1.png"
python -B compare_visual.py "$A/rear.png" "$B/B.png" "$B/A1.png" "$B/raw-compare.json" > "$B/visual-receipt.json"
Actual not run by author. No registry or new native geometry.
