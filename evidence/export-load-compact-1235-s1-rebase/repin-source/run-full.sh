#!/bin/bash
# Root grant only; no other Vite/heavy runner. Source isolation, no adoption.
set -euo pipefail
D=/tmp/export-load-compact-1235-repin-source
BASE=/tmp/export-load-compact-1235-s1-private
verify(){ test "$(sha256sum "$D/verify-stage.py"|cut -d' ' -f1)" = c9002f139ea563cc1a93cb35e5d2c7c334440895665a59a1b37d3c8fdac572c5; python -B "$D/verify-stage.py" "$BASE"; }
mem(){ test "$(awk '/MemAvailable/{print $2}' /proc/meminfo)" -ge 4194304; }
verify; cd "$BASE";test ! -e dist
for p in /tmp/export-load-compact-1235-{docs,full-tsc,full-node-tsc,full,full-build}.log; do test ! -e "$p"; done
mem; node scripts/check-doc-links.mjs > /tmp/export-load-compact-1235-docs.log 2>&1
mem; ./node_modules/.bin/tsc --noEmit -p tsconfig.app.json > /tmp/export-load-compact-1235-full-tsc.log 2>&1
mem; ./node_modules/.bin/tsc --noEmit -p tsconfig.node.json > /tmp/export-load-compact-1235-full-node-tsc.log 2>&1
mem; ./node_modules/.bin/vitest run --exclude 'evidence/**' src scripts --maxWorkers=1 > /tmp/export-load-compact-1235-full.log 2>&1
grep -Eq '463 passed \(463\)' /tmp/export-load-compact-1235-full.log
grep -Eq '4807 passed \(4807\)' /tmp/export-load-compact-1235-full.log
mem; ./node_modules/.bin/vite build > /tmp/export-load-compact-1235-full-build.log 2>&1
verify
