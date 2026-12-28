#!/usr/bin/env bash
# Only root grants actual target execution after resource release.
set -euo pipefail
cd /workspace/scratch/ccdb7c42ce26/view1246-combined-phase1A-inspector-fs63-1255
P=/tmp/view1246-combined1255-target
for f in "$P-ingress4.log" "$P-rest22.log" "$P-app-tsc.log"; do
  test ! -e "$f" || { echo "FIRST-RESULT RESERVED: $f" >&2; exit 2; }
done
verify() {
python - <<'PY'
import pathlib,hashlib
w=pathlib.Path('/workspace/scratch/ccdb7c42ce26')
def inventory(r):
 a={p.relative_to(r).as_posix():(p.stat().st_size,hashlib.sha256(p.read_bytes()).hexdigest()) for p in (r/'src').rglob('*') if p.is_file()}
 return [len(a),hashlib.sha256(''.join(f'{p}\0{n}\0{h}\n' for p,(n,h) in sorted(a.items())).encode()).hexdigest()]
stage=pathlib.Path.cwd(); root=w/'floorplan-recovered-repo'
assert inventory(stage)==[1255,'08b659b9ea7253d0d5eb585aa42c33987e243dcf60d618243585d3b46eb1d149']
assert inventory(root)==[1246,'ab84a7273a5b8ab6354532a3bf6ef8faebf175bb61a0af5241925e3f7a07bc01']
for p,h in {'scripts/offline-cg/contract.mjs':'d84938a60b1140d0da782770668591158d2a02af29814d7e431cbd7684c84141','scripts/offline-cg/README.md':'3f05ada3bd4304c6a9b0f1f8d74dfb26a7c692fe93c72b633a4c89402e9edc15','package-lock.json':'2fa1935afbdf4d32802e55b05903a842f7284c5221ff5027ba5d80be0291ef5d'}.items():
 assert hashlib.sha256((stage/p).read_bytes()).hexdigest()==hashlib.sha256((root/p).read_bytes()).hexdigest()==h,p
assert not (stage/'dist').exists()
PY
}
verify
./node_modules/.bin/vitest run --maxWorkers=1 --exclude 'evidence/**' src/lib/ceilingMountIngressProtection.test.ts src/lib/storage.test.ts src/components/ProtectedCeilingMountRecoveryPanel.test.tsx src/App.test.ts > "$P-ingress4.log" 2>&1
verify
./node_modules/.bin/vitest run --maxWorkers=1 --exclude 'evidence/**' src/components/ViewPanelSavedGlbGroup.test.ts src/components/ViewPanel.test.ts src/components/ModelAssetLibraryRow.test.tsx src/components/ViewPanelViewingTemplatePriority.test.tsx src/components/ViewPanelLevelAttributes.test.tsx src/components/ViewPanelLayerGrid.test.tsx src/components/ViewSectionBoxControls.test.tsx src/components/ReadonlyPanels.test.tsx src/components/CheckoutPlacementPreviewPanel.test.tsx src/lib/checkoutPlacementTrial.test.ts src/lib/sar350PlacementTrial.test.ts src/lib/planSvgDenseScheduleLegibility.test.ts src/components/Sar350PlacementPreviewPanel.test.tsx src/components/PlanningReservationReference.test.tsx src/lib/fs63FreezerComparison.test.tsx src/lib/mrsHighReservationComparison.test.ts src/components/MrsHighReservationComparisonPanel.test.tsx src/components/InspectorDiagramMeasurementDisclosure.test.tsx src/components/Inspector.test.tsx src/components/InspectorBasicPlacementOrder.test.tsx src/components/FixturePairMeasurementThumbnail.test.tsx src/lib/fixturePlacement.test.ts > "$P-rest22.log" 2>&1
verify
./node_modules/.bin/tsc --noEmit -p tsconfig.app.json > "$P-app-tsc.log" 2>&1
verify
printf '%s\n' 'TARGET26_AND_APP_TSC_PASS_SOURCE_EXACT_ONLY'
