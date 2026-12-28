#!/bin/bash
# Root explicit grant only; adopted exact base, private source stage. No Vite.
set -euo pipefail
BASE="$1"
OUT="$2"
VERIFY=/tmp/inspector-diagram-measurement-verify-stage.py
python -B "$VERIFY" "$BASE" "$OUT"
cd "$OUT"
LOG=/tmp/inspector-diagram-measurement-${OUT##*/}
test ! -e "$LOG-target.log" && test ! -e "$LOG-tsc.log"
awk '/MemAvailable/{print $2;if($2<4194304)exit 1}' /proc/meminfo
./node_modules/.bin/vitest run --maxWorkers=1 --exclude 'evidence/**' src/components/InspectorDiagramMeasurementDisclosure.test.tsx src/components/Inspector.test.tsx src/components/InspectorBasicPlacementOrder.test.tsx src/components/FixturePairMeasurementThumbnail.test.tsx src/components/ReadonlyPanels.test.tsx src/lib/fixturePlacement.test.ts src/App.test.ts src/components/CheckoutPlacementPreviewPanel.test.tsx src/components/PlanningReservationReference.test.tsx src/lib/sar350PlacementTrial.test.ts src/lib/planSvgDenseScheduleLegibility.test.ts > "$LOG-target.log" 2>&1
awk '/MemAvailable/{print $2;if($2<4194304)exit 1}' /proc/meminfo
./node_modules/.bin/tsc --noEmit -p tsconfig.app.json > "$LOG-tsc.log" 2>&1
python -B "$VERIFY" "$BASE" "$OUT"
