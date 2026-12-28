#!/bin/bash
# Root explicitly grants exclusive target testing after heavy GPU/CPU lanes clear.
set -euo pipefail
OUT=/workspace/scratch/ccdb7c42ce26/view-saved-glb-group-sar-ui-candidate-1246
VERIFY=/tmp/view-saved-glb-group-sar-ui-1246-verify.py
python -B "$VERIFY"
cd "$OUT"
test ! -e /tmp/view-saved-glb-group-sar-ui-1246-target.log && test ! -e /tmp/view-saved-glb-group-sar-ui-1246-tsc.log
awk '/MemAvailable/{print $2;if($2<4194304)exit 1}' /proc/meminfo
./node_modules/.bin/vitest run --maxWorkers=1 --exclude 'evidence/**' src/components/ViewPanelSavedGlbGroup.test.ts src/components/ViewPanel.test.ts src/components/ModelAssetLibraryRow.test.tsx src/components/ViewPanelViewingTemplatePriority.test.tsx src/components/ViewPanelLevelAttributes.test.tsx src/components/ViewPanelLayerGrid.test.tsx src/components/ViewSectionBoxControls.test.tsx src/components/ReadonlyPanels.test.tsx src/App.test.ts src/components/CheckoutPlacementPreviewPanel.test.tsx src/lib/checkoutPlacementTrial.test.ts src/lib/sar350PlacementTrial.test.ts src/lib/planSvgDenseScheduleLegibility.test.ts src/components/Sar350PlacementPreviewPanel.test.tsx src/components/PlanningReservationReference.test.tsx > /tmp/view-saved-glb-group-sar-ui-1246-target.log 2>&1
awk '/MemAvailable/{print $2;if($2<4194304)exit 1}' /proc/meminfo
./node_modules/.bin/tsc --noEmit -p tsconfig.app.json > /tmp/view-saved-glb-group-sar-ui-1246-tsc.log 2>&1
python -B "$VERIFY"
