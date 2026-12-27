# MBCO-4ME isolated optical G — new image-content control protocol (source prereg)
Original strict raw-PNG camera A0/A1 HOLD is permanent. Exact repeat actual same decoded 768² RGBA, every IDAT payload identical, all other chunks except 5 timing/date records identical. This separately preregistered scope does NOT reclassify original raw failure. Full raw files preserved. Current nominal visual B improved full framing, but guard/rails still unreadable despite actual raw four-glass crossings; see prior camera HOLD archive d27fdc2bfd6aa56f9af2b595ccddc4416fcbd041. No source calibrated glass, occupancy, operation, placement, price, fulfillment or normal catalog acceptance.

## New exact image-content contract
Validate PNG signature, every chunk length and CRC, complete IEND/no trailing bytes, exact chunk order, exact all payloads/CRC except explicitly 5 unique tEXt provenance keys (same position, key, valid format; no others permitted): Date, RenderTime, cycles.ViewLayer.total_time, cycles.ViewLayer.render_time, cycles.ViewLayer.synchronization_time. Historical A0/A1 source actual five field deltas recorded; original raw SHA mismatch stays HOLD. Require exact each compressed IDAT payload and chunk count, exact *every* decoded RGBA byte (no mask/ROI/tolerance). Report all raw SHA and provenance differences; no rewriting original PNG, no normalized raw claim. Non-provenance mutation rejected in static negative check. This content contract is only for fresh B0/B1 repeated image, not manufacturer picture equality.
 
## Actual sequence and pins
B0 fresh corrected camera (old frozen B already observed SHA 64fde8dd1314b282b2749093de0eb1268d9885dafdf2d837ff4f7c87180b632d, independently require fresh B0 image-content identical before G). Then G same camera and fixed source, *only* in-memory glass Transmission Weight .88→1.0; old source exact blender file SHA14e52d77ecdca9834df959faee7d3b3bfcaaf5256c6bdb323e2e30530cbd5c12. Physically plausible clear dielectric test (Fresnel still reflects, not physical 100% transmittance), no alpha change, no roughness/IOR/base/light/geometry or renderer changes. Then B1 fresh B same source, exact image-content B0/B1. Both camera scripts from previous prereg (unchanged SHA):
camera_B.py ef4cbd73044bb07aea0caf67ab2722c02c701161730bd7f953d0dd3d12690748
glass_G.py fb15c2561bc0256990509f503a06524d37cc99929368cf6eedbfaa6cf6b203bc
All actual camera readback conservative/actual margins≥76.8 and ±1px raw projection, body/roles unchanged. 768²64spp seed713 fixed CPU1 AgX denoise OFF. B0/G/B1 all unique outputs; stop first genuine failure, no repeated retries or threshold changes. Gate free MemAvailable≥4096MiB before every render; do not start during other root exclusive heavy. Output folder fresh.

    B=/tmp/mbco4me-optical-content-actual-NEW
    mkdir "$B"
    S=/tmp/mbco4me-raw-actual-2308/maruzen-mbco-4me-standard-nominal-reference-UNADOPTED-near.blend
    P=/tmp/mbco4me-camera-glass-prereg-20261228
    C=/tmp/mbco4me-optical-content-prereg-20261228/content_control.py
    blender -b -t 1 --python "$P/camera_B.py" -- "$S" "$B/B0.png"
    python "$C" B0 "$B/B0.png"     # must pass before G
    blender -b -t 1 --python "$P/glass_G.py" -- "$S" "$B/G.png"
    blender -b -t 1 --python "$P/camera_B.py" -- "$S" "$B/B1.png"
    python "$C" final "$B/B0.png" "$B/G.png" "$B/B1.png"

G must affect decoded pixels (if zero, independent HOLD). Fixed guard center + four left rail anchor/flank patches, three non-target control patches, existing source geometry and exact ray positions registered prior. Report encoded RGB luma local contrast only as diagnostic, no calibrated transmittance or formal acceptance threshold. Whole image visual review specifically whether actual guard/rails clearer than B0; severe glare/ghosts/unclear material can remain HOLD. No arbitrary darkening, source photo texture, fake control/brand, no normal adoption. If G content control fails or visual not useful, retain both and do not rerender same method. Next separate root decision not automatic.
