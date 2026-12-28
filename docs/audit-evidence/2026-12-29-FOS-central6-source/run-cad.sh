#!/usr/bin/env bash
set -euo pipefail
# Root-only; no app/runtime changes. All inputs must first be restored under exact staging paths.
BASE=/tmp/offline-cg-source-localmart-xfx12-industry-1255
STAGE=/workspace/scratch/ccdb7c42ce26/fos6-custom-cad-1255-v1
IN=/tmp/fos6-cad-input-v1
OUT=/tmp/localmart-fos6-cad-v1
AUDIT=/tmp/localmart-fos6-cad-v1-audit.json
LOG=/tmp/localmart-fos6-cad-v1-command.log
NATIVE=/tmp/localmart-fos6-variant-v1.floorplan.json
EXPECTED=/tmp/localmart-fos6-variant-v1-expected-canonical.json
PROOF=/tmp/localmart-fos6-variant-v1-source-proof.json
COMPARE=/tmp/localmart-fos6-cad-compare.py
fail(){ printf 'FOS6 private custom source/CAD HOLD: %s\n' "$*" >&2; exit 2; }
fresh(){ [[ ! -e "$1" && ! -L "$1" ]] || fail "existing output $1"; }
regular(){ [[ -f "$1" && ! -L "$1" && "$(realpath "$1")" == "$1" ]] || fail "nonregular or symlink input $1"; }
pin(){ regular "$1"; [[ "$(sha256sum "$1" | cut -d' ' -f1)" == "$2" ]] || fail "SHA $1"; }
gitpin(){ regular "$1"; [[ "$(git hash-object -- "$1")" == "$2" ]] || fail "Git blob $1"; }
memgate(){ local avail; avail=$(awk '$1=="MemAvailable:"{print $2}' /proc/meminfo); [[ "$avail" =~ ^[0-9]+$ && "$avail" -ge 4194304 ]] || fail "MemAvailable less than4GiB ($avail KiB)"; }
for p in "$STAGE" "$OUT" "$AUDIT" "$LOG" "$NATIVE" "$EXPECTED" "$PROOF" "$COMPARE";do fresh "$p";done
[[ -d "$BASE" && ! -L "$BASE" && "$(realpath "$BASE")" == "$BASE" && -d "$IN" && ! -L "$IN" && "$(realpath "$IN")" == "$IN" ]] || fail "private regular frozen/input roots"
memgate
free=$(df -Pk "$(dirname "$STAGE")" | awk 'NR==2{print $4}'); [[ "$free" -ge 1048576 ]] || fail "workspace free less than1GiB"
tmpfree=$(df -Pk /tmp | awk 'NR==2{print $4}'); [[ "$tmpfree" -ge 262144 ]] || fail "/tmp free less than256MiB"
gitpin "$IN/native.floorplan.json" b88e94e043e3bc17de3bfb5d38b8cbc5c3ea5835
gitpin "$IN/expected-canonical.json" 192516ea7e5a8171bd5b3e89cb19c100c6632b83
gitpin "$IN/source-proof.json" 4bb90fd8dd819f7b132b8a6fbf074ab497ed6abb
gitpin "$IN/localmartFos6CustomNativeCad.worker.ts" 84fc16ce908bf9da22ed28a0e02546ebf7586998
gitpin "$IN/vitest.localmart-fos6.config.ts" c081bb485c1a9b027ffd4116a498ea2b3861b040
gitpin "$IN/localmart-fos6-cad-compare.py" 0520996c3b7fcbf993abe9867a40e1547ab8f691
pin "$IN/native.floorplan.json" 7933813b078442ffeb6623f5dcc39f2ef2f07116be09251c7de7bebbce005f25
pin "$IN/expected-canonical.json" 4806f9d58bf1dccc73e6372500a7c1c00d0727f84e24dca30c7de62682fddd0d
pin /tmp/localmart-xfx12-industry-1255.floorplan.json 29fd6955f3e94f915dd76383e03dd050028fd39de8c7d4cbf42217c5e850b4e7
pin /tmp/localmart-xfx12-raw-v2/canonical-source.json 4171a157c4703e3cff8413a77e83a20b3adaa348d76cce6731785f19c5c05629
pin /tmp/localmart-xfx12-raw-v2/receipt.json 24526567ed46de6bece7acc15fe88fe6615cf54e00bcab9a072a4298f60881a5
pin /tmp/fos-double-actual-v1/fos-double-near.glb 0745b2915d4b186dfc26d07ee5c377213918470489ea6cc22481fa8ad3708efc
pin /tmp/fos-double-actual-v1/raw-independent-receipt.json f59ceab99ba9436e606ead172f0205b4fa7ac3e60a9ccd842be34c176e046c53
pin /tmp/localmart-xfx12-cad-v1/B/fixtures.csv 93666ae9a9b93d0df9aba6ac4265b4b5a723549768ff1336f8feacd0ff628f29
pin /tmp/localmart-xfx12-cad-v1/B/native.json 9c0415339e3e34e31a72f08839ec429cdf1674806eff62edf32add72b644cb16
pin /tmp/localmart-xfx12-cad-v1/B/plan.dxf 13afdb407b4edec569c4106141cabf7157882657179a3b9e310384d89539fe29
pin /tmp/localmart-xfx12-cad-v1/B/plan.svg 4ab050f504cb1333bd3668b9ba8d2b82bebf7cea63494f1c46b67fe374d08956
pin /tmp/localmart-xfx12-cad-v1/B/zones.csv 4d1e4ffec533ff434722b57cb63900c935f1d2189b37b661236bac1d83136214
pin "$BASE/scripts/offline-cg/contract.mjs" 4b6d7957e97b475aa330cc12f057fe070c1085d6b05873a5006f913f6cd4466d
pin "$BASE/package.json" 33b31a6c080d951a017c884a384c7fb3aa26b8d8868bfeca867697dcb4599882
export FP_BASE="$BASE"
node --input-type=module -e 'const r=process.env.FP_BASE;const {verifySource,verifyBackend}=await import("file://"+r+"/scripts/offline-cg/contract.mjs");console.log(JSON.stringify({inventory:verifySource(r),backend:verifyBackend(r)}))'
# Regular private copy; no hardlinks/symlinks to current source or dependency caches. No copying mutable public/assets/docs symlinks (CAD uses src only).
mkdir "$STAGE"
cp -a --reflink=auto "$BASE/src" "$BASE/scripts" "$STAGE/"
for f in package.json package-lock.json index.html vite.config.ts tsconfig.json tsconfig.app.json tsconfig.node.json README.md;do regular "$BASE/$f"; cp --reflink=auto "$BASE/$f" "$STAGE/$f";done
DEPS=$(realpath "$BASE/node_modules")
[[ -d "$DEPS" && ! -L "$DEPS" ]] || fail "dependency root"
cp -a --reflink=auto "$DEPS" "$STAGE/node_modules"
for f in "$STAGE/scripts/offline-cg/localmartFos6CustomNativeCad.worker.ts" "$STAGE/scripts/offline-cg/vitest.localmart-fos6.config.ts";do fresh "$f";done
cp "$IN/localmartFos6CustomNativeCad.worker.ts" "$STAGE/scripts/offline-cg/"
cp "$IN/vitest.localmart-fos6.config.ts" "$STAGE/scripts/offline-cg/"
cp "$IN/native.floorplan.json" "$NATIVE";cp "$IN/expected-canonical.json" "$EXPECTED";cp "$IN/source-proof.json" "$PROOF";cp "$IN/localmart-fos6-cad-compare.py" "$COMPARE"
gitpin "$STAGE/scripts/offline-cg/localmartFos6CustomNativeCad.worker.ts" 84fc16ce908bf9da22ed28a0e02546ebf7586998
gitpin "$STAGE/scripts/offline-cg/vitest.localmart-fos6.config.ts" c081bb485c1a9b027ffd4116a498ea2b3861b040
gitpin "$COMPARE" 0520996c3b7fcbf993abe9867a40e1547ab8f691
export FP_FOS6_OWNER_STAGE="$STAGE" FP_FOS6_CAD_OUT="$OUT"
cd "$STAGE"
node --input-type=module -e 'const r=process.cwd();const {verifySource,verifyBackend}=await import("./scripts/offline-cg/contract.mjs");console.log(JSON.stringify({inventory:verifySource(r),backend:verifyBackend(r)}))'
memgate
CPU=$(awk '$1=="Cpus_allowed_list:"{print $2}' /proc/self/status | sed 's/[-,].*$//')
[[ "$CPU" =~ ^[0-9]+$ ]] || fail "single CPU identity"
set +e
env OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1 timeout 160s nice -n 12 taskset -c "$CPU" node node_modules/vitest/vitest.mjs run --config scripts/offline-cg/vitest.localmart-fos6.config.ts --maxWorkers=1 2>&1 | tee "$LOG"
rc=${PIPESTATUS[0]};set -e
[[ "$rc" -eq 0 ]] || fail "actual parser/CAD terminal $rc; preserve original log/output"
node --input-type=module -e 'const r=process.cwd();const {verifySource}=await import("./scripts/offline-cg/contract.mjs");console.log(JSON.stringify(verifySource(r)))'
nice -n 12 taskset -c "$CPU" python "$COMPARE" "$OUT" "$AUDIT" || fail "independent strict CAD HOLD; no raw or render"
printf 'FOS6_PRIVATE_CUSTOM_GLTF_NATIVE_CAD_STRICT_PASS_ONLY\n'
