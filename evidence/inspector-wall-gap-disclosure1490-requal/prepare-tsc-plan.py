from pathlib import Path as P
import hashlib,json,re
D=P(__file__).resolve().parent;C=P('/tmp/inspector-wall-gap-disclosure1494-initial-actual/candidate');W=C.parent
def H(b):return hashlib.sha256(b).hexdigest()
def meta(p):
 b=p.read_bytes();return {'bytes':len(b),'sha256':H(b),'git':hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()}
def inv(r,sub):return {p.relative_to(r).as_posix():[p.stat().st_size,H(p.read_bytes())]for p in (r/sub).rglob('*')if p.is_file()and not p.is_symlink()}
def fp(d):return [len(d),H(''.join(k+'\0'+str(n)+'\0'+h+'\n'for k,(n,h)in sorted(d.items())).encode())]
src=inv(C,'src');source=fp(src);scripts=fp(inv(C,'scripts'));assert source==[1494,'6ef0e6286a24d345d95ec52edc8e42db0926a5120f835586e1ff1b16d0819659']and scripts==[76,'600e39c5c1518ff6e9074ce458be8bb94b91c707801cbab1d4e71c212c15bb8c']
proof=json.loads((D/'source-proof.json').read_text())
assert meta(W/'initial-final.json')['git']=='9c423a545beac661b5fe5d47ac21e1d7ac364543'
def stage_steps(mode):
 steps=[]
 if mode=='compact-extended':
  steps += [('src/lib/floorPointPlacementIntentV1.ts','src/lib/floorPointExtendedPrivateBuildV2.ts','FLOOR_POINT_INTENT_SOURCE_SHA_V2','FLOOR_POINT_INTENT_EDITS_V2'),('src/components/InspectorFloorPointPilot.tsx','src/lib/floorPointExtendedPrivateBuildV2.ts','FLOOR_POINT_INSPECTOR_SOURCE_SHA_V2','FLOOR_POINT_INSPECTOR_EDITS_V2')]
 steps += [('src/components/Editor2DFloorPointPilot.tsx','src/lib/floorPointKeyboardAnchorPrivateBuildV1.ts','FLOOR_POINT_KEYBOARD_EDITOR_SHA_V1','EDITOR_EDITS'),('src/components/FloorPointPlacementPilotControls.tsx','src/lib/floorPointKeyboardAnchorPrivateBuildV1.ts','FLOOR_POINT_KEYBOARD_CONTROLS_SHA_V1','CONTROL_EDITS'),('src/AppFloorPointPilot.tsx','src/lib/floorPointImePrivateBuildV1.ts','FLOOR_POINT_IME_APP_SHA_V1','APP_EDITS'),('src/components/Editor2DFloorPointPilot.tsx','src/lib/floorPointImePrivateBuildV1.ts','FLOOR_POINT_IME_EDITOR_SHA_V1','EDITOR_EDITS'),('src/components/FloorPointPlacementPilotControls.tsx','src/lib/floorPointImePrivateBuildV1.ts','FLOOR_POINT_IME_CONTROLS_SHA_V1','CONTROL_EDITS'),('src/components/Editor2DFloorPointPilot.tsx','src/lib/floorPointCompactTouchPrivateBuildV1.ts','FLOOR_POINT_COMPACT_EDITOR_SHA_V1','EDITOR_EDITS'),('src/components/FloorPointPlacementPilotControls.tsx','src/lib/floorPointCompactTouchPrivateBuildV1.ts','FLOOR_POINT_COMPACT_CONTROLS_SHA_V1','CONTROLS_EDITS'),('src/components/InspectorFloorPointPilot.tsx','src/lib/inspectorCompactWallGapBuildV1.ts','WALL_GAP_COMPACT_EXTENDED_INSPECTOR_SHA_V1'if mode=='compact-extended'else'WALL_GAP_COMPACT_INSPECTOR_SHA_V1','WALL_GAP_EDITS_V1')]
 return steps
profiles={}
for mode in ('compact','compact-extended'):
 texts={};rows=[]
 for file,module,pin,key in stage_steps(mode):
  s=texts.get(file,(C/file).read_bytes().decode());m=(C/module).read_text();expected=re.search(r'export const '+pin+r"='([0-9a-f]{64})';",m)[1];assert H(s.encode())==expected
  edits=json.loads(re.search(r'(?:export )?const '+key+r'=(\[.*?\]) as const;',m,re.S)[1]);t=s
  for e in edits:assert t.count(e['before'])==1 and e['after']not in t;t=t.replace(e['before'],e['after'],1)
  back=t
  for e in reversed(edits):assert back.count(e['after'])==1;back=back.replace(e['after'],e['before'],1)
  assert back==s;texts[file]=t
  rows.append({'file':file,'module':module,'moduleMeta':meta(C/module),'pinConstant':pin,'edits':key,'inputSHA':expected,'outputSHA':H(t.encode()),'count':len(edits)})
 replacement={k:[len(t.encode()),H(t.encode())]for k,t in texts.items()}
 k='compactExtendedInspectorSHA'if mode=='compact-extended'else'compactInspectorSHA'
 assert replacement['src/components/InspectorFloorPointPilot.tsx'][1]==proof['twoCompactTransformsExactPrevious'][k]
 Q=P('/workspace/scratch/ccdb7c42ce26/floor-point-compact-touch1454-work')/('typecheck-'+mode)
 for k,v in replacement.items():
  if k.endswith('InspectorFloorPointPilot.tsx'):continue
  assert meta(Q/k)['sha256']==v[1] # inherited exact previous1458 physical TSC source
 profiles[mode]={'steps':rows,'changedFiles':replacement,'transformedSource':fp({**src,**replacement})}
p={'terminal':'SOURCE_ONLY_1494_FOUR_TSC_PLAN','source':source,'scripts':scripts,'initialActualManifestGit':'1f64903306f83ac1a0c315684e2998f5e6b840bc','initialFinalReceipt':meta(W/'initial-final.json'),'initialSourceStageReceipt':meta(W/'stage.json'),'rootAuditSvgOriginalUnchanged':json.loads((W/'initial-final.json').read_text())['rootAuditSvgOriginalUnchanged'],'sourceProofSHA':meta(D/'source-proof.json')['sha256'],'initialRunnerSHA':meta(D/'run-initial.py')['sha256'],'profiles':profiles,'expectedDefaultTsc':['app','node'],'expectedTransformedTsc':['compact','compact-extended'],'requiredMemKiB':4194304,'workspaceMinBytes':419430400,'tmpPreStageMinBytes':471859200,'tmpAfterStageMinBytes':419430400,'noActualTscRun':True,'noStageRun':True,'noBrowser':True,'noAdoption':True}
(D/'tsc-plan.json').write_text(json.dumps(p,indent=2)+'\n')
print({k:v['transformedSource']for k,v in profiles.items()})
print('planSHA',meta(D/'tsc-plan.json')['sha256'])
