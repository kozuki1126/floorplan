#!/bin/bash
# Execute ONLY after root grants no concurrent heavy Blender and MemAvailable >=4GiB.
set -euo pipefail
BASE=/workspace/scratch/ccdb7c42ce26/dense-schedule-pair-runtime-1242
OUT=/workspace/scratch/ccdb7c42ce26/view-saved-glb-group-candidate-1244
VERIFY=/tmp/view-saved-glb-group-1244-verify-stage.py
python -B "$VERIFY" "$OUT"
cd "$OUT"
test ! -e /tmp/view-saved-glb-group-1244-target.log && test ! -e /tmp/view-saved-glb-group-1244-tsc.log
awk '/MemAvailable/{print $2;if($2<4194304)exit 1}' /proc/meminfo
./node_modules/.bin/vitest run --maxWorkers=1 --exclude 'evidence/**' src/components/ViewPanelSavedGlbGroup.test.ts src/components/ViewPanel.test.ts src/components/ModelAssetLibraryRow.test.tsx src/components/ViewPanelViewingTemplatePriority.test.tsx src/components/ViewPanelLevelAttributes.test.tsx src/components/ViewPanelLayerGrid.test.tsx src/components/ViewSectionBoxControls.test.tsx src/components/ReadonlyPanels.test.tsx src/App.test.ts src/components/CheckoutPlacementPreviewPanel.test.tsx src/lib/checkoutPlacementTrial.test.ts src/lib/sar350PlacementTrial.test.ts src/lib/planSvgDenseScheduleLegibility.test.ts > /tmp/view-saved-glb-group-1244-target.log 2>&1
awk '/MemAvailable/{print $2;if($2<4194304)exit 1}' /proc/meminfo
./node_modules/.bin/tsc --noEmit -p tsconfig.app.json > /tmp/view-saved-glb-group-1244-tsc.log 2>&1
python -B "$VERIFY" "$OUT"
