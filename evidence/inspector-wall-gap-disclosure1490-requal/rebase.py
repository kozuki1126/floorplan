from pathlib import Path
import hashlib,json,shutil,re
D=Path(__file__).resolve().parent;O=Path('/tmp/inspector-wall-gap-disclosure1481-prereg');P=D/'payload'
A=Path('/workspace/scratch/ccdb7c42ce26/generated-equipment-v3-1481-work/candidate-private')
W=Path('/workspace/scratch/ccdb7c42ce26/hibiki-h1-private-export-v1-1490-work')
B=W/'candidate'
def H(b):return hashlib.sha256(b).hexdigest()
def meta(p):
 b=p.read_bytes();return {'bytes':len(b),'sha256':H(b),'git':hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()}
def inv(r,sub):return {p.relative_to(r).as_posix():[p.stat().st_size,H(p.read_bytes())]for p in (r/sub).rglob('*')if p.is_file()and not p.is_symlink()and '__pycache__' not in p.parts}
def fp(d):return [len(d),H(''.join(k+'\0'+str(n)+'\0'+h+'\n'for k,(n,h)in sorted(d.items())).encode())]
def edits(s,rows):
 t=s
 for a,b in rows:assert t.count(a)==1 and b not in t;t=t.replace(a,b,1)
 back=t
 for a,b in reversed(rows):assert back.count(b)==1;back=back.replace(b,a,1)
 assert back==s;return t
old=inv(A,'src');base=inv(B,'src');scripts=fp(inv(B,'scripts'))
assert fp(old)==[1481,'193fb97b5eee1d721d95b3c05c59f2080f5d1b669751855ba430249e924f530c']
assert fp(base)==[1490,'ea17acde35c89824d353ea64f852ba20e5059807c33d40ca2f989f2c9678ba0c']and scripts==[76,'600e39c5c1518ff6e9074ce458be8bb94b91c707801cbab1d4e71c212c15bb8c']
assert all(base[k]==v for k,v in old.items());h1={k:meta(B/k)for k in set(base)-set(old)};assert len(h1)==9 and all('HibikiHierarchy' in k or 'hibikiHierarchy' in k for k in h1)
previous=json.loads((O/'source-proof.json').read_text());proof=json.loads((O/'transform-proof.json').read_text())
rows={}
for k,r in previous['sourceEntries'].items():
 if k=='vite.config.ts':continue
 assert r['old'] is None and not (B/k).exists() and meta(O/'payload'/k)==r['new']
 p=P/k;p.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(O/'payload'/k,p);rows[k]={'old':None,'new':meta(p)}
assert len(rows)==4
# Extract the exact two former Vite anchors, then apply to latest H1-added Vite only.
baseV=(B/'vite.config.ts').read_bytes().decode();oldV=(A/'vite.config.ts').read_bytes().decode();oldCandidateV=(O/'payload/vite.config.ts').read_bytes().decode()
assert meta(B/'vite.config.ts')['git']=='261fe0e35d44ae911cd508f891f18d8a4c368ace'
a="import {resolveFloorPointCompactTouchBuildV1,transformFloorPointCompactEditorV1,transformFloorPointCompactControlsV1} from './src/lib/floorPointCompactTouchPrivateBuildV1';"
b=" if(path===floorPointKeyboardControlsPath)return {code:transformFloorPointCompactControlsV1(code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};"
V=[(a,a+"\nimport {transformInspectorCompactWallGapV1} from './src/lib/inspectorCompactWallGapBuildV1';"),(b,b+"\n if(path===floorPointInspectorPath)return {code:transformInspectorCompactWallGapV1(code,createHash('sha256').update(code,'utf8').digest('hex'),floorPointExtended),map:null};")]
assert edits(oldV,V)==oldCandidateV
newV=edits(baseV,V);(P/'vite.config.ts').write_bytes(newV.encode());rows['vite.config.ts']={'old':meta(B/'vite.config.ts'),'new':meta(P/'vite.config.ts')}
# All H1 resolver/controller paths retain exact source, including H1 plugin routing and define.
h1lines=[line for line in baseV.splitlines() if 'hibikiHierarchyReferencePrivate' in line or 'hibikiHierarchyReferencePrivateBuildV1' in line]
assert len(h1lines)==5 and all(newV.count(line)==baseV.count(line)for line in h1lines)
# Independent reversible materialization on both exact Inspector input profiles (no TS).
I='src/components/InspectorFloorPointPilot.tsx';src=(B/I).read_bytes().decode();assert H(src.encode())==proof['baseInspectorSHA']
extrows=json.loads(re.search(r'(?:export )?const FLOOR_POINT_INSPECTOR_EDITS_V2=(\[.*?\]) as const;',(B/'src/lib/floorPointExtendedPrivateBuildV2.ts').read_text(),re.S)[1])
extended=edits(src,[(r['before'],r['after'])for r in extrows]);assert H(extended.encode())==proof['extendedInspectorSHA']
wallrows=json.loads(re.search(r'export const WALL_GAP_EDITS_V1=(\[.*?\]) as const;',(P/'src/lib/inspectorCompactWallGapBuildV1.ts').read_text(),re.S)[1])
for mode,source,key in [('compact',src,'compactInspectorSHA'),('compact-extended',extended,'compactExtendedInspectorSHA')]:
 t=edits(source,[(r['before'],r['after'])for r in wallrows]);assert H(t.encode())==proof[key]
 assert (O/'transformed-preview'/mode/I).read_bytes()==t.encode()
# Candidate inventory only, no staging. All inherited source and script files exact by construction.
cand={**base,**{k:[v['new']['bytes'],v['new']['sha256']]for k,v in rows.items()if k.startswith('src/')}}
new=fp(cand);assert new[0]==1494 and all(cand[k]==v for k,v in base.items())
# The H1 safe matrix stores exact data for current adopted source; future comparison uses these receipts, not prior images or stale Vite.
matrix=Path('/tmp/hibiki-h1-private-export-v1-1490-safe-matrix/plan.json')
m={'terminal':'SOURCE_ONLY_REBASE_COMPACT_WALL_GAP1490','adoptedCommit':'0f4076bd9673c22459366ba7c28fa31f3b5e690a','baseSource':fp(base),'candidateSource':new,'scripts':scripts,'sourceEntries':rows,'h1NineAdditionsExact':h1,'h1RoutingLinesExact':h1lines,'baseVite':meta(B/'vite.config.ts'),'candidateVite':meta(P/'vite.config.ts'),'allPriorSourceBytesEqual':True,'twoCompactTransformsExactPrevious':{k:proof[k]for k in ['baseInspectorSHA','extendedInspectorSHA','compactInspectorSHA','compactExtendedInspectorSHA']},'existingAppAndExportPanelSource':{k:meta(B/k)for k in ['src/App.tsx','src/components/ExportPanel.tsx','src/AppFloorPointPilot.tsx','src/components/Inspector.tsx']},'expectedOnlyCompactTwoModesChange':True,'noNewFlag':True,'prior1490SafeMatrixPlan':meta(matrix),'earlierSourceManifest':'faff08bc50c162e7e60f78e6deaa0d07834c5a8e','noActualTestsOrBrowser':True,'noAdoption':True}
(D/'source-proof.json').write_text(json.dumps(m,indent=2)+'\n')
print('candidate',new,'vite',m['candidateVite'],'h1 exact9',len(h1))
