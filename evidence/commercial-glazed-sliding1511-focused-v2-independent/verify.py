from pathlib import Path as P
import hashlib,json,re,math,os
D=P(__file__).resolve().parent;A=P('/tmp/commercial-glazed-sliding1511-focused-v2-actual');V=P('/tmp/commercial-glazed-sliding1511-focused-v2-prereg');H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
r=json.loads((A/'receipt.json').read_text());g=json.loads((A/'geometry.json').read_text());p=json.loads((V/'plan.json').read_text());l=(A/'actual.log').read_text()
assert r['terminal']=='HOLD_FOCUSED_PHYSICAL_THREEPREVIEW_ONLY' and r['actualExit']==0
for k,f in [('logSHA256',A/'actual.log'),('geometrySHA256',A/'geometry.json'),('planSHA256',V/'plan.json')]:assert H(f)==r[k]
for f,h in p['pins'].items():assert H(P(f))==h
# Only display SGR escapes are removed. Retain exact original log and wrapper HOLD.
clean,n=re.subn(r'\x1b\[[0-9;]*m','',l);assert n>0 and '\x1b' not in clean
assert len(re.findall(r'^\s*Test Files\s+1 passed \(1\)\s*$',clean,re.M))==1 and len(re.findall(r'^\s*Tests\s+1 passed \(1\)\s*$',clean,re.M))==1
assert 'failed' not in clean.lower() and 'error' not in clean.lower()
assert r['before']['source']==r['after']['source']==p['physicalSource'] and r['before']['workspaceObservedFreeBytes']==r['after']['workspaceObservedFreeBytes'] and r['workspaceReadOnlyMount'] and r['fullOriginal400MiBGateUnchanged']
assert r['argv'][0]=='/usr/bin/bwrap' and r['argv'][1:5]==['--die-with-parent','--ro-bind','/','/']
assert r['argv'][11:14]==['--bind',str(A),str(A)] and r['argv'].count('--bind')==1
for phase in ['before','after']:assert r[phase]['memKiB']>=4194304 and r[phase]['tmpFreeBytes']>=400*1024**2
for k in ['fullWorkerActual','ordinaryRawActual','collisionSimulationActual','browserActual','glbActual','blenderActual']:assert r[k] is False
assert g['terminal']=='EAST34_FOCUSED_PHYSICAL_THREEPREVIEW_ONLY' and g['sourceSHA256']==p['pins']['/tmp/cafe-asset-lane/east34.floorplan.json'] and g['sourceNominalM']==[1.6,2.1,0] and g['id']=='opening-fictional-cafe-morning-light-entry'
for k in ['authoredExteriorGapExact','closedOpeningPlanGeometryExact','legacyAbsentAndClearedExact']:assert g[k] is True
assert g['nonLeafMeshesExact']==6
assert [z['leaf'] for z in g['geometry']]==[0,1]
roles=['left-stile','right-stile','top-rail','bottom-rail','glass-plane','pull-face-positive','pull-face-negative']; eps=1e-6; out=[]
for z in g['geometry']:
 a,b=z['legacyBox'],z['referenceBox'];delta=[math.dist(a[i],b[i]) for i in range(2)];assert max(delta)<eps
 assert [m['role']for m in z['meshes']]==roles
 worst=0; bbox=[]
 for m in z['meshes']:
  lo,hi=m['worldBounds'];assert all(math.isfinite(v)for v in lo+hi);assert all(lo[i]<=hi[i] for i in range(3));worst=max(worst,max(a[0][i]-lo[i] for i in range(3)),max(hi[i]-a[1][i] for i in range(3)))
  assert m['geometry']==('PlaneGeometry'if m['role']=='glass-plane'else'BoxGeometry')
  if m['role']=='glass-plane':assert hi[2]==lo[2]
  bbox.append((lo,hi))
 assert worst<=eps
 for i in range(3):assert min(x[0][i]for x in bbox)==b[0][i] and max(x[1][i]for x in bbox)==b[1][i]
 out.append({'leaf':z['leaf'],'legacyEnvelopeMm':[(a[1][i]-a[0][i])*1000 for i in range(3)],'referenceEnvelopeMm':[(b[1][i]-b[0][i])*1000 for i in range(3)],'endpointDistanceM':delta,'maxPartBeyondOldEnvelopeM':worst,'roles':roles})
assert out[0]['leaf']==0 and out[1]['leaf']==1
receipt={'terminal':'PASS_INDEPENDENT_FOCUSED_ACTUAL_THREEPREVIEW_GEOMETRY_ONLY','originalWrapperTerminal':r['terminal'],'originalWrapperHeldOnlyUncoloredRegex':True,'actualProcessExit':0,'sgrDisplayEscapesRemoved':n,'filesPassed':1,'testsPassed':1,'originalLogSHA256':H(A/'actual.log'),'originalReceiptSHA256':H(A/'receipt.json'),'geometrySHA256':H(A/'geometry.json'),'preregSHA256':H(V/'plan.json'),'allSourcePinsDirectExact':len(p['pins']),'workspaceFreeBytesBeforeAfter':[r[x]['workspaceObservedFreeBytes'] for x in ['before','after']],'workspaceReadOnlyMount':True,'source':r['after']['source'],'nominalOpeningMm':[1600,2100,0],'legacyAndClearedExact':True,'unchangedNonLeafMeshes':6,'authoredGapAndClosedOpeningPlanExact':True,'measuredLeaves':out,'scope':'Actual in-memory ThreePreview meshes, not browser/GLB/Blender or physical/collision certification; full original worker gate retained','noAdoption':True}
for name,data in [('actual-strip-sgr.log',clean.encode()),('independent.json',(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n').encode())]:
 with(D/name).open('xb')as f:f.write(data);f.flush();os.fsync(f.fileno())
print(receipt['terminal']);print(json.dumps(out,ensure_ascii=False))
