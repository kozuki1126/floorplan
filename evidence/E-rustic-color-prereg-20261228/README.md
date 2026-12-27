# Rustic 61-830-3-1 one-variable color transfer correction prereg
Source-only, no Blender/model/texture/render executed. Original raw source/material-scope PASS and visual HOLD permanently preserved. Actual white top and oversimplified grain remain distinct appearance problems, not automatically fixed by encoding. No source photo RGB sampling or calibration.

## Exact actual evidence, not conjecture
Original generated PNG SHA9bfb32cff47ae9fe77f2cd982686d12a0b1965eef994e1f3c579a4c127656047, 512² RGB. Reproduce original random seed, mathematical grain, palette and float32 array assignment exactly and reverse rows (Blender bottom-up buffer to PNG top-down). Quantized actual encoded PNG all262144 pixels byte-equal to *linear numeric values* of source sRGB-like RGB (decoded RGB SHA72c6089642b83144ec9cb3a4fa03814e584b6b979470d24ad7faf639bc24d192), vs original intended encoded sRGB values all262144 different, max74, mean abs64.82, median actual112/55/19/intended177/128/76. Expected intended RGB SHA6096ea2c99f79fe68ebc91724e7bfbea9508243d05d8f013e49b6458e2f54518. Source generator had converted to linear(s) then placed into nonfloat sRGB image. Empirical actual path preserves those numbers in PNG => wrong encoded base color for intended values. [Khronos glTF 2.0 official PBR](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html) baseColorTexture RGB is sRGB encoded. This is a deterministic transfer error in our original pipeline, not a measured manufacturer color discrepancy. Source family rustic appearance qualitative from official product/customer/finish card, no RGB equality, no arbitrary brighter/darker choice.

## Candidate only one assignment changed
Original build .py SHA53d9c761… one source line pix.extend([linear(x)...]) -> clamp original intended RGB [max(0,min(1,x))...], no other source palette/pattern/random constants, grain geometry, image resolution, PBR definitions, UVs, source geometry, lights or renderer changes. Original patch_rustic_glb.py and verify_rustic.py byte-identical copies. Candidate future actual PNG decoded RGB must exactly equal intended SHA (zero differences); reject any new transfer drift. All three new GLBs independently pass normal original geometry/material scope verifier; compare old vs new exact GLB JSON except image buffer length/buffer byte length, full nonimage raw BIN prefix identical incl all original geometry and UVs, one embedded image payload actual exact; geometry/material/role graph unchanged, ≤1MiB. Source old files preserved; only fresh output directory. 
Future exclusive CPU1 granted:
    S=/tmp/E-rustic-color-prereg-20261228
    O=/tmp/E-rustic-color-actual-NEW
    blender -b -t 1 --python "$S/build_rustic_encoded.py" -- "$O" --rustic-reference-only
    python "$S/verify_rustic.py" "$O" > "$O/raw-receipt.json"
    python "$S/verify_encoding.py" "$O" > "$O/encoding-receipt.json"
Stop first HOLD, no altered threshold.

## Independent fixed camera appearance diagnostic after raw correction gate
A0 frozen prior actual customer image c7f9df17…; corrected C fresh existing studio_customer.py same 640²32spp seed6183031, old A1 fresh identical from old raw. Exact old A0/A1 all IDAT and decoded RGBA bytes; only 5 known Blender tEXt provenance fields Date/RenderTime/cycles.ViewLayer.total_time/render_time/synchronization_time with exact sequence/key/format allowed to vary, validate CRC all; retain raw hash no mask or tolerance. Baked source geometry and camera margins exact. Report all original fixed ROIs front/top/side, background and shadow controls, RGB medians/encoded luma/MAD/near-white fractions. Correct transfer could worsen brightness or leave top white; no automatic visual approval. Real source photo (warm rustic, top visible pattern) qualitatively compare independently. 
    V=/tmp/E-rustic-color-studio-NEW
    mkdir "$V"
    P=/tmp/E-rustic-studio-prereg-20261228/studio_customer.py
    G=storeexpress-61-830-3-1-rustic-cutaway-h900-reference-UNADOPTED-near.glb
    blender -b -t 1 --python "$P" -- "$O/$G" "$O/raw-receipt.json" "$V/C.png"
    blender -b -t 1 --python "$P" -- "/tmp/E-rustic-cutaway-model-1631/$G" /tmp/E-rustic-cutaway-model-1631/raw-receipt.json "$V/A1.png"
    python "$S/compare_studio.py" "$V/A1.png" "$V/C.png" "$O/encoding-receipt.json"
Original visual HOLD remains; texture correction is mathematical intent, not physical source finish. Separate later grain anti-periodicity change only after exact encoding raw and appearance diagnostic. Do NOT simultaneously alter seed, wave frequencies, plank variation, roughness/lighting or color. If white top persists, isolate directional lighting/specular or material response separately; no hidden source color changes.

## TSR separate next priority
TSR t3+6+3 raw geometry PASS already exact; current glass still alpha BLEND .075 one-sided proxy. Official source glass t5 front plus 3+6+3 sides/rear supports future distinct clear dielectric semantic experiment, not alpha .035 invisibility. After rustic encoding scope, separate near raw JSON glass material representation (opaque alpha1 + KHR_materials_transmission factor1, preserved base RGB and roughness/source geometry; exact closed pane normals/source points, physically approximate IOR). No geometric changes, all original BIN and non-glass material definitions exact; no claim measured optical coating/IOR, no automatic Far multilayer optics; actual front/rear fixed source view and controls. This lane remains source-only concept, not authorized actual or registry normal.
