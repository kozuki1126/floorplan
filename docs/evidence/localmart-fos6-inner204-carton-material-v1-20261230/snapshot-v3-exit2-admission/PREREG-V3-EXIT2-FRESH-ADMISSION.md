# FOS6 V3 materialization exit2 read-only artifact admission
Actual V3 materializer reported process exit2; never relabel as successful zero exit. Actual receipt terminal MATERIALIZED_FOS6_CARTON_B_SNAPSHOT_PENDING_FRESH_REOPEN, saved Zstandard compressed .blend 4,022,135B SHA7ba6bfc886ccb38873082a0336584c66ec91c5f7c828616594a4354e99d72f24, receipt daf560e0ddc71838d3f67564d5c13a31c613a794500a1346b7adad6068af37d6 and raw log8bf1725a183de5bf7a51497e379f1fff772c0f12bf464d53389090a1cc3db8a5. No error, saved source post-guard exact; all28 static fields and material SHA reproduce actual V2; all2040 support and14400 historical actual first-hit owner/distance witnesses, zero mismatches; source/baseline contract differ only target material SHA and exactly42 carton roster material slot names (24 slate/18 ochre); 1,393 roster objects, 345 packed images17,241,028B. Inherited original V1 final exit predicate accepts only PASS/CAPTURED, so computed exit code2 for MATERIALIZED terminal, not a failed scene check. Independent read-only artifact receipt verifies all above and pin, preserves process status HOLD and requires actual fresh-reopen source/geometry/packed material/rig/camera and resource verification before any render. No stage1 rerun necessary to prove these bytes, no gate weakened. V3 fresh renderer immutable exact existing body gated by pinned admission wrapper; all original 4.5M/300MiB, snapshot digest, live two target slots, full material/owner/geometry contracts, independent image gates unchanged. No renderer/quality/native or whole-store claim until actual per-arm/independent result.
Root command:
cd /tmp/fos6-inner204-material-v1
ROOT=/workspace/scratch/ccdb7c42ce26/fos6-carton-material-snapshot-v3
export FOS6_CARTON_MATERIALIZATION_SHA=daf560e0ddc71838d3f67564d5c13a31c613a794500a1346b7adad6068af37d6
for arm in A0 B A1; do
 [ "$(awk '/MemAvailable/{print $2}' /proc/meminfo)" -ge 4500000 ] || exit 2
 blender -b "$ROOT/materialized-scene/fos6-204-carton-B-reference.blend" -t 1 --python-exit-code 23 --python snapshot-fresh-render-v3-admitted.py -- "$arm" > "snapshot-fresh-v3-${arm}.log" 2>&1 || exit 2
done
python snapshot-independent-v3.py
