from pathlib import Path as P
import hashlib,json,re
H=lambda b:hashlib.sha256(b).hexdigest()
def sig(b):return [len(b),H(b)]
def git(b):return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
def inv(r):return {str(p.relative_to(r)):sig(p.read_bytes())for p in (r/'src').rglob('*')if p.is_file()}
def invsha(a):return H(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(a.items())).encode())
base=P('/tmp/offline-cg-source-package-combined-final-1287')
w5=P('/tmp/w5-v4-app-1296-v3-actual')
asset=P('/tmp/offline-cg-source-package-planning-asset-cause-1290')
rot=P('/tmp/offline-cg-source-package-surface-quick-rotation-1289')
a=inv(base);w=inv(w5);b=inv(asset);c=inv(rot)
assert [len(a),invsha(a)]==[1287,'cb5735dc4843102efa78d20a476dae45be90b6575db68f209afe230944688012']
assert [len(w),invsha(w)]==[1296,'c2041baa4033ae9bb332b021a99487b6169c5d3c5a150f41c0d510dde4fda540']
assert [len(b),invsha(b)]==[1290,'947b83ebe3a7478bf7ecdf36ebe7691c717cf1dd6b713219bfb1cb6704695ebf']
assert [len(c),invsha(c)]==[1289,'b32ef5b4b527d0c989a4fc69b57c7260a7a5c3c9e16caa9e6c8befde2b6d1692']
F='src/components/SurfaceQuickRotationControls.test.tsx'
raw=(rot/F).read_bytes();mark=b"    for(const patch of [{id:'another'}";assert raw.count(mark)==1
corrected=raw.replace(mark,b"    if(child.height==null)throw new Error('test fixture height missing');\n"+mark,1)
assert sig(corrected)==[4791,'794b8065f16ec8dfd4bbb114259375db6e34b827c32da46ef31389edc1145431'] and git(corrected)=='b91d0f0e4d6c60cba4afd4f3dc10b77f67548fcc'
c={**c,F:sig(corrected)};assert invsha(c)=='b1a63d1f794488fcde150a08e25e97368445dbe915ca2dbf3a22b1d9c16b5adc'
deltas=[];rows=[]
for root,source in [(w5,w),(asset,b),(rot,c)]:
 assert set(a)<=set(source)
 delta={k:source[k]for k in source if source[k]!=a.get(k)};deltas.append(delta)
 for path,post in sorted(delta.items()):
  raw=corrected if path==F else (root/path).read_bytes();assert sig(raw)==post
  rows.append({'path':path,'base':a.get(path),'post':post,'gitBlob':git(raw),'source':str(root),'testOnlyCorrection':path==F})
assert [len(d)for d in deltas]==[12,4,4]
assert not set(deltas[0])&set(deltas[1]) and not set(deltas[0])&set(deltas[2]) and not set(deltas[1])&set(deltas[2])
combined={**a,**deltas[0],**deltas[1],**deltas[2]}
assert [len(combined),invsha(combined)]==[1301,'02c4a3ceaee07684840346838303fb757c45f0d4ed3fac51579728fa6d28458b']
for n in ['App.tsx','AppFloorPointPilot.tsx']:
 src=(w5/'src'/n).read_text();assert src.count('<PlanningReservationPanel')==2 and src.count('mbcoDocument={documentValue}')>=2
assert (w5/'vite.config.ts').read_bytes()==(base/'vite.config.ts').read_bytes()
assert H((w5/'vite.config.ts').read_bytes())=='d0e2d0e8481220e5b1213c0d55b0002178d28b74154c58615a11d7fe03b4b9f6'
wr=json.loads((w5/'w5-v4-result.json').read_bytes());assert wr['terminal']=='W5_V4_APP_V3_TARGET_TSC_PASS_ONLY'
targets=list(dict.fromkeys(['src/components/PlanningAssetCauseReadout.test.tsx','src/components/PlanningReservationReference.test.tsx','src/lib/planningReservationReference.test.ts','src/lib/floorPointPlacementIntentV1.test.ts','src/lib/fixtureModelStatus.test.ts','src/lib/businessSampleDocument.test.ts','src/components/SurfaceQuickRotationControls.test.tsx','src/components/Inspector.test.tsx','src/components/InspectorBasicPlacementOrder.test.tsx','src/lib/fixturePlacement.test.ts']+[x for x in wr['steps'][0]['command']if x.startswith('src/')]));assert len(targets)==22
print(json.dumps({'terminal':'SOURCE_ONLY_VIRTUAL_W5_NORMAL_COMBINED','base':[len(a),invsha(a)],'w5':[len(w),invsha(w)],'asset':[len(b),invsha(b)],'rotationV2':[len(c),invsha(c)],'normalCombined':[len(combined),invsha(combined)],'overlap':[],'paths':rows,'targetUnion':targets,'expectedFull':[493,4992],'firstHoldPreservationGit':'50e058b02e22fc044c477444dcd10ac4241e25af','w5NormalTargetActualOnly':True,'rotationV2ActualPending':True,'alternateW5WiringSeparate':True,'sourceOnly':True},indent=2))
