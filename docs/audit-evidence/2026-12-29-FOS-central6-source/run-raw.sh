#!/usr/bin/env bash
set -euo pipefail
# Root-only exact private source. No runtime or shared-source modifications.
BASE=/tmp/offline-cg-source-localmart-xfx12-industry-1255
STAGE=/workspace/scratch/ccdb7c42ce26/fos6-custom-raw-1255-v1
IN=/tmp/fos6-raw-input-v1
OUT=/tmp/localmart-fos6-raw-v1
LOG=/tmp/localmart-fos6-raw-v1-command.log
AUDIT=/tmp/localmart-fos6-raw-v1-independent-audit.json
CAD_AUDIT=/tmp/localmart-fos6-cad-v1-audit-v2.json
fail(){ printf 'FOS6 RAW HOLD: %s\n' "$*" >&2; exit 2; }
fresh(){ [[ ! -e "$1" && ! -L "$1" ]] || fail "existing output $1"; }
regular(){ [[ -f "$1" && ! -L "$1" && "$(realpath "$1")" == "$1" ]] || fail "nonregular/symlink $1"; }
pin(){ regular "$1"; [[ "$(sha256sum "$1" | cut -d' ' -f1)" == "$2" ]] || fail "SHA $1"; }
gitpin(){ regular "$1"; [[ "$(git hash-object -- "$1")" == "$2" ]] || fail "Git blob $1"; }
memgate(){ local avail; avail=$(awk '$1=="MemAvailable:"{print $2}' /proc/meminfo); [[ "$avail" =~ ^[0-9]+$ && "$avail" -ge 4194304 ]]; }
boundedmem(){ local i; for((i=0;i<=90;i+=3));do if memgate;then return 0;fi; [[ "$i" -eq 90 ]] || sleep 3;done;fail "MemAvailable<4GiB after bounded90s"; }
for p in "$STAGE" "$OUT" "$AUDIT" "$LOG";do fresh "$p";done
[[ -d "$BASE" && ! -L "$BASE" && "$(realpath "$BASE")" == "$BASE" && -d "$IN" && ! -L "$IN" && "$(realpath "$IN")" == "$IN" ]] || fail "private regular frozen/input roots"
boundedmem
free=$(df -Pk "$(dirname "$STAGE")" | awk 'NR==2{print $4}'); [[ "$free" -ge 1048576 ]] || fail "workspace free less than1GiB"
tmpfree=$(df -Pk /tmp | awk 'NR==2{print $4}'); [[ "$tmpfree" -ge 262144 ]] || fail "/tmp free less than256MiB"
gitpin "$IN/localmartFos6CustomRaw.worker.ts" ee0412f28662225148cdf8a20e78e1c526fbff01
gitpin "$IN/vitest.localmart-fos6-raw.config.ts" dd320e6d13100c5314ea1bcaae99389088d0a48f
gitpin "$IN/localmart-fos6-raw-compare.py" f8ceb15bd181246bd51c7c4070ebad0ef05601df
gitpin "$IN/cad-audit-v2.json" 34fa804e8b34e7fb6a4404ece91df7e91f1e35ff
if [[ ! -e "$CAD_AUDIT" && ! -L "$CAD_AUDIT" ]];then cp --no-clobber "$IN/cad-audit-v2.json" "$CAD_AUDIT";fi
pin "$CAD_AUDIT" 64f2ae4d1869ea18cc09aaf21a7f9e22dd3754869b86f02d2236949698a37e7f
pin /tmp/localmart-fos6-cad-v1/receipt.json 66361d5fda311f2e526480fb8006d472ab3b69049af9338b23be8f67f234c542
pin /tmp/localmart-fos6-variant-v1.floorplan.json 7933813b078442ffeb6623f5dcc39f2ef2f07116be09251c7de7bebbce005f25
pin /tmp/localmart-fos6-variant-v1-expected-canonical.json 4806f9d58bf1dccc73e6372500a7c1c00d0727f84e24dca30c7de62682fddd0d
pin /tmp/localmart-xfx12-industry-1255.floorplan.json 29fd6955f3e94f915dd76383e03dd050028fd39de8c7d4cbf42217c5e850b4e7
pin /tmp/localmart-xfx12-raw-v2/canonical-source.json 4171a157c4703e3cff8413a77e83a20b3adaa348d76cce6731785f19c5c05629
pin /tmp/localmart-xfx12-raw-v2/receipt.json 24526567ed46de6bece7acc15fe88fe6615cf54e00bcab9a072a4298f60881a5
pin /tmp/localmart-xfx12-raw-v2/offline-diagnostic.glb 0d75ab973016cc892fe5bdfe5f55c029b017653ebd27f01dfaf15ef90f56808b
pin /tmp/localmart-xfx12-off-raw-v2-compare.json 383f6ef80247a34660f428a23235d38a0c257b70301482a113a2173bca249e54
pin /tmp/fos-double-actual-v1/fos-double-near.glb 0745b2915d4b186dfc26d07ee5c377213918470489ea6cc22481fa8ad3708efc
pin /tmp/fos-double-actual-v1/raw-independent-receipt.json f59ceab99ba9436e606ead172f0205b4fa7ac3e60a9ccd842be34c176e046c53
pin "$BASE/scripts/offline-cg/contract.mjs" 4b6d7957e97b475aa330cc12f057fe070c1085d6b05873a5006f913f6cd4466d
pin "$BASE/package.json" 33b31a6c080d951a017c884a384c7fb3aa26b8d8868bfeca867697dcb4599882
export FP_BASE="$BASE"
node --input-type=module -e 'const r=process.env.FP_BASE;const {verifySource,verifyBackend}=await import("file://"+r+"/scripts/offline-cg/contract.mjs");console.log(JSON.stringify({inventory:verifySource(r),backend:verifyBackend(r)}))'
mkdir "$STAGE" "$OUT"
cp -a --reflink=auto "$BASE/src" "$BASE/scripts" "$STAGE/"
for f in package.json package-lock.json index.html vite.config.ts tsconfig.json tsconfig.app.json tsconfig.node.json README.md;do regular "$BASE/$f"; cp --reflink=auto "$BASE/$f" "$STAGE/$f";done
DEPS=$(realpath "$BASE/node_modules");[[ -d "$DEPS" && ! -L "$DEPS" ]] || fail "dependency root"
cp -a --reflink=auto "$DEPS" "$STAGE/node_modules"
for f in localmartFos6CustomRaw.worker.ts vitest.localmart-fos6-raw.config.ts;do fresh "$STAGE/scripts/offline-cg/$f";cp "$IN/$f" "$STAGE/scripts/offline-cg/$f";done
gitpin "$STAGE/scripts/offline-cg/localmartFos6CustomRaw.worker.ts" ee0412f28662225148cdf8a20e78e1c526fbff01
gitpin "$STAGE/scripts/offline-cg/vitest.localmart-fos6-raw.config.ts" dd320e6d13100c5314ea1bcaae99389088d0a48f
export FP_FOS6_RAW_STAGE="$STAGE"
cd "$STAGE"
node --input-type=module -e 'const r=process.cwd();const {verifySource,verifyBackend}=await import("./scripts/offline-cg/contract.mjs");console.log(JSON.stringify({inventory:verifySource(r),backend:verifyBackend(r)}))'
CPU=$(awk '$1=="Cpus_allowed_list:"{print $2}' /proc/self/status | sed 's/[-,].*$//');[[ "$CPU" =~ ^[0-9]+$ ]] || fail "CPU identity"
for arm in A0 B A1;do
 boundedmem
 export FP_FOS6_RAW_ARM="$arm" FP_FOS6_RAW_OUT="$OUT/$arm"
 fresh "$FP_FOS6_RAW_OUT"
 printf '\n[%s] actual FOS6 raw source arm\n' "$arm" | tee -a "$LOG"
 set +e
 env OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1 timeout 160s nice -n 12 taskset -c "$CPU" node node_modules/vitest/vitest.mjs run --config scripts/offline-cg/vitest.localmart-fos6-raw.config.ts --maxWorkers=1 2>&1 | tee -a "$LOG"
 rc=${PIPESTATUS[0]};set -e
 [[ "$rc" -eq 0 ]] || fail "actual $arm terminal $rc; retain preceding arms and first HOLD"
done
node --input-type=module -e 'const r=process.cwd();const {verifySource}=await import("./scripts/offline-cg/contract.mjs");console.log(JSON.stringify(verifySource(r)))'
boundedmem
nice -n 12 taskset -c "$CPU" python "$IN/localmart-fos6-raw-compare.py" "$OUT" "$AUDIT" || fail "independent strict raw graph HOLD; no render"
printf 'FOS6_RAW_A0_B_A1_STRICT_REFERENCE_PASS_ONLY\n'
