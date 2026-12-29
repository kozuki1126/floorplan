from pathlib import Path
import hashlib,json,re
D=Path(__file__).resolve().parent
W=Path('/workspace/scratch/ccdb7c42ce26/generated-equipment-v3-1481-work')
B=W/'candidate-private'
Q=Path('/workspace/scratch/ccdb7c42ce26/floor-point-compact-touch1454-work')
A=Q/'candidate-private'
def m(p):
 b=p.read_bytes();return {'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'git':hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()}
def H(s):return hashlib.sha256(s.encode()).hexdigest()
def txt(p):return p.read_bytes().decode()
paths=[
 'src/AppFloorPointPilot.tsx','src/AppFloorPointPilot.test.tsx',
 'src/components/Editor2DFloorPointPilot.tsx','src/components/FloorPointPlacementPilotControls.tsx',
 'src/lib/floorPointPlacementIntentV1.ts','src/lib/floorPointPlacementIntentV1.test.ts',
 'src/lib/floorPointNudgeIntentV1.ts','src/lib/floorPointNudgeIntentV1.test.tsx',
 'src/lib/floorPointKeyboardAnchorPrivateBuildV1.ts','src/lib/floorPointKeyboardAnchorV1.ts',
 'src/lib/floorPointImePrivateBuildV1.ts','src/lib/floorPointImeBoundaryV1.ts',
 'src/lib/floorPointCompactTouchPrivateBuildV1.ts','src/lib/floorPointCompactTouchV1.ts',
 'src/lib/floorPointExtendedPrivateBuildV2.ts','src/components/InspectorFloorPointPilot.tsx',
 'src/lib/fixtureAutoPlacement.ts','src/lib/geometry.ts',
 'src/components/SurfaceQuickRotationControls.tsx','src/components/SurfaceQuickRotationControls.test.tsx']
rows={k:dict(current=m(B/k),previous1458=m(A/k))for k in paths}
for k,v in rows.items():v['exact']=v['current']==v['previous1458']
assert all(v['exact']for v in rows.values()),[k for k,v in rows.items()if not v['exact']]
source=json.loads((W/'stage.json').read_text())['source'];assert source==[1481,'193fb97b5eee1d721d95b3c05c59f2080f5d1b669751855ba430249e924f530c']
# Exact reversible private modifiers, no imports/execution.
fns={'app':'src/AppFloorPointPilot.tsx','editor':'src/components/Editor2DFloorPointPilot.tsx','controls':'src/components/FloorPointPlacementPilotControls.tsx','intent':'src/lib/floorPointPlacementIntentV1.ts','inspector':'src/components/InspectorFloorPointPilot.tsx'}
def transform(s,module,edits):
 t=s
 a=json.loads(re.search(r'(?:export )?const '+edits+r'=(\[.*?\]) as const;',txt(B/module),re.S)[1])
 for e in a:
  assert t.count(e['before'])==1 and e['after'] not in t;t=t.replace(e['before'],e['after'],1)
 r=t
 for e in reversed(a):assert r.count(e['after'])==1;r=r.replace(e['after'],e['before'],1)
 assert r==s
 return t
profiles={}
for name in ['floor','keyboard','ime','compact','compact-extended']:
 x={key:txt(B/k)for key,k in fns.items()}
 if name!='floor':
  x['editor']=transform(x['editor'],'src/lib/floorPointKeyboardAnchorPrivateBuildV1.ts','EDITOR_EDITS')
  x['controls']=transform(x['controls'],'src/lib/floorPointKeyboardAnchorPrivateBuildV1.ts','CONTROL_EDITS')
 if name=='compact-extended':
  x['intent']=transform(x['intent'],'src/lib/floorPointExtendedPrivateBuildV2.ts','FLOOR_POINT_INTENT_EDITS_V2')
  x['inspector']=transform(x['inspector'],'src/lib/floorPointExtendedPrivateBuildV2.ts','FLOOR_POINT_INSPECTOR_EDITS_V2')
 if name in ('ime','compact','compact-extended'):
  for key,edit in [('app','APP_EDITS'),('editor','EDITOR_EDITS'),('controls','CONTROL_EDITS')]:
   x[key]=transform(x[key],'src/lib/floorPointImePrivateBuildV1.ts',edit)
 if name in ('compact','compact-extended'):
  for key,edit in [('editor','EDITOR_EDITS'),('controls','CONTROLS_EDITS')]:
   x[key]=transform(x[key],'src/lib/floorPointCompactTouchPrivateBuildV1.ts',edit)
 assert 'nextFloorPointQuarterTurn(draft.rotation)' in x['app']
 assert 'draft.lease.epoch,draft.point,rotation)'in x['app']
 assert 'floorPointRotateShortcut(event)){floorPointPilot.onRotate();return;}'in x['editor']
 assert 'aria-keyshortcuts="R"' in x['controls'] and '>90°回転</button>'in x['controls'] and '施工・通路未確認'in x['controls']
 assert 'rotate(${session.rotation} ${cx} ${cy})' in x['controls']
 assert 'const fresh=previewFloorPointPlacement(lease,doc,epoch,shown.point,shown.ghost.rotation);'in x['intent']
 assert 'if(checked.fixture.x!==x/10000||checked.fixture.y!==y/10000||checked.fixture.rotation!==rotation' in x['intent']
 if name.startswith('compact'):
  assert 'minHeight:44,minWidth:44' in x['controls']
  assert 'disabled={compositionActive} onClick={()=>{if(!compositionRef.current)session.onRotate();}}>90°回転' in x['controls']
  for key in fns:
   prev=Q/('typecheck-'+name)/fns[key];assert txt(prev)==x[key]
 # Root's latest actual static receipt verifies prior output byte exact, not browser.
 p=W/f'build-{name}.json';r=json.loads(p.read_text());i=json.loads((W/f'build-{name}-independent.json').read_text())
 assert r['actualExit']==0 and r['source']==source and r['logSHA']==m(W/f'build-{name}.log')['sha256']
 assert i['terminal']=='PASS_BUILD_BOUNDARY_ONLY'and i['priorOutputsExact']and i['noBrowserClaim']
 profiles[name]={'transformedSourceSHA':{k:H(v)for k,v in x.items()},'latest1481StaticReceipt':m(p),'latest1481StaticIndependentReceipt':m(W/f'build-{name}-independent.json'),'priorOutputsExact':True,'browserActual':False}
# Preserve known actual test provenance; exact source/test files above, no re-execution.
prior={}
for k,n in [('target',61),('compact-mode-target',61),('compact-extended-mode-target',35)]:
 j=json.loads((Q/f'{k}.json').read_text());log=(Q/f'{k}.log').read_text();assert j['actualExit']==0 and j['source'][0]==1458 and re.search(r'Tests\s+'+str(n)+r' passed',log)
 prior[k]={'tests':n,'receipt':m(Q/f'{k}.json'),'log':m(Q/f'{k}.log')}
out={'terminal':'ALREADY_IMPLEMENTED_ROTATION_SOURCE_AUDIT_ONLY','source':source,'earlier1458Source':[1458,'8f5a7a07bc2c4026b908744c3b9306d71822c6b241717ee5edface897f9511d2'],'identicalSourceAndTestFiles':rows,'profiles':profiles,'priorActualTargetReceipts':prior,'priorActual1458Git':'d13a3f6fa52ed0e44b27327b51ab7cc9b9701365','latestRootReportedAdopted':True,'noNewRuntimeNeeded':True,'noNewTestsOrBrowser':True,'defaultFlagOff':True,'completeActiveBrowserAdmission':False}
(D/'audit.json').write_text(json.dumps(out,indent=2)+'\n')
print(out['terminal'],'exact',len(rows),'profiles',list(profiles))
