"""Read-only registration eligibility and exact roles for generated FOS double model, no catalog mutation."""
import hashlib,json,pathlib,struct,csv
P=pathlib.Path;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
R=P('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo');T=P('/tmp');A=T/'fos-double-actual-v1'
pins={'assets/catalog/asset-ledger.csv':'000e405b6db84dd77c8b966c7c4c92d5ad164e8ff5a6692c9dd9e90df83ec369','assets/catalog/business-asset-backlog.csv':'06bf447fdd420629d9db9b0798da4c5fe2843cedb20a3cb805d6a9ba39fd0da0','src/data/fixtureAssets.ts':'e902d2b30a80d5d0a90e8f3e8108a624145e415d3226632cf4788597369a9dd2','src/lib/builtinAssets.ts':'379bd089d9e70086f924d68a82351277479cddc68f0323b985f28848d2f1c733','src/lib/verifiedImportRegistry.ts':'ac85554e046e645436c9800f9dfba11145546da1706b48897d4000a036ed6d8b','src/lib/rcs612nTrialContract.ts':'785c7be3f4ecd0524081f193b7ebc5778b275cfb0abeb8c151ab92bf01deb4d1'}
for f,h in pins.items():assert H(R/f)==h,f
raw=A/'raw-independent-receipt.json';studio=T/'fos-double-studio-v1/studio-independent-receipt.json'
assert H(raw)=='f59ceab99ba9436e606ead172f0205b4fa7ac3e60a9ccd842be34c176e046c53' and H(studio)=='6eca1dc81b59d5a1755ee2008858ea15a2fddaaf336dc4d3509773915629961f'
r=json.loads(raw.read_bytes());s=json.loads(studio.read_bytes());assert r['terminal']=='FOS_DOUBLE_9999_8181rk1512_RAW_REFERENCE_PASS_ONLY' and s['terminal']=='FOS_DOUBLE_STUDIO_TECHNICAL_PASS_ONLY_HUMAN_REVIEW_PENDING'
assert r['nominalMm']==[1200,880,1500]and r['estimatedLevelsFLmm']==[100,650,1200] and r['sourcePlateMm']=={'upper':[1190,360],'base':[1190,410]}
preset='rakudana-fos-1200-880-1500-double-4shelf-isolated-reference';shape='gondola-double-four-shelves-isolated-reference';sku='9999-8181rk1512'
for f in ('src/data/fixtureAssets.ts','src/lib/builtinAssets.ts','src/lib/verifiedImportRegistry.ts'):
 t=(R/f).read_text();assert preset not in t and sku not in t and shape not in t
with (R/'assets/catalog/asset-ledger.csv').open(newline='')as f:q=list(csv.DictReader(f));assert not any(sku in x['preset_model']or x['preset_id']==preset for x in q);assert any(x['preset_id']=='rakudana-fos-900-470-1500-single-2shelf'for x in q)
with (R/'assets/catalog/business-asset-backlog.csv').open(newline='')as f:b=list(csv.DictReader(f));assert not any(sku in x['candidate_model']for x in b);assert any(x['backlog_id']=='BL-027'for x in b)
lods={}
for name in ('near','mid','far'):
 p=A/('fos-double-'+name+'.glb');e=r['lods'][name];bb=p.read_bytes();assert H(p)==e['sha256'] and len(bb)==e['bytes']
 magic,v,n=struct.unpack_from('<III',bb,0);assert (magic,v,n)==(0x46546c67,2,len(bb));nn,ty=struct.unpack_from('<II',bb,12);assert ty==0x4e4f534a;j=json.loads(bb[20:20+nn]);bn,bt=struct.unpack_from('<II',bb,20+nn);assert bt==0x004e4942 and 28+nn+bn==len(bb)
 assert set(j)=={'asset','scene','scenes','nodes','materials','meshes','accessors','bufferViews','buffers'} and len(j['nodes'])==6 and len(j['materials'])==len(j['meshes'])==5
 root=j['nodes'][5];assert j['scene']==0 and j['scenes']==[{'name':'Scene','nodes':[5]}] and root=={'children':[0,1,2,3,4],'extras':{'sku':sku,'scope':'catalogue nominal reference; no mounting, load, adjustment or support verified','lod':name,'nominalMm':[1200,880,1500]},'name':'FOS_DOUBLE_REFERENCE_9999-8181rk1512'}
 roles=[]
 for node in j['nodes'][:5]:
  role=node['extras']['role'];assert node['extras']['sourceSKU']==sku and role in e['roles']
  assert 'matrix'not in node and 'translation'not in node and 'rotation'not in node and 'scale'not in node
  mesh=j['meshes'][node['mesh']];assert len(mesh['primitives'])==1;pr=mesh['primitives'][0];assert pr.get('mode',4)==4 and set(pr['attributes'])=={'POSITION','NORMAL'}
  tri=j['accessors'][pr['indices']]['count']//3;mat=j['materials'][pr['material']];assert set(mat)=={'doubleSided','name','pbrMetallicRoughness'} and mat['doubleSided']is True
  pbr=mat['pbrMetallicRoughness'];assert set(pbr)=={'baseColorFactor','metallicFactor','roughnessFactor'}and pbr['baseColorFactor'][3]==1 and tri==e['roles'][role]['triangles']
  roles.append({'name':mat['name'],'role':role,'tri':tri,'rgb':pbr['baseColorFactor'][:3],'metal':pbr['metallicFactor'],'rough':pbr['roughnessFactor']})
 assert {x['role']for x in roles}=={'bracket','deck','frame','panel','rail'}and sum(x['tri']for x in roles)==e['triangles'] and e['draws']==5
 lods[name]={'sha256':e['sha256'],'bytes':e['bytes'],'roles':roles,'triangles':e['triangles'],'draws':e['draws'],'admission':'candidate-near-only-pending'if name=='near'else 'raw-evidence-only'}
out={'terminal':'PASS_FOS_DOUBLE_EXISTING_BYTES_AND_ISOLATED_ADMISSION_PLAN_ONLY','sourcePins':pins,'sourceSKUHistorical':sku,'referencePresetIdProposed':preset,'shapeKeyProposed':shape,'catalogRuntimeRegistered':False,'backlogExistingCount':len(b),'ledgerExistingCount':len(q),'sourceGeometryReview':'technical raw pass, studio appearance HOLD, private six sample geometry local pass','modelGenerationNeeded':False,'nominalMm':r['nominalMm'],'realOccupiedMm':None,'referencePriceExTaxYen':None,'referencePriceTaxIncYen':26900,'referencePriceObservedJst':'2026-12-29','priceBudgetAdmitted':False,'estimatedShelfFLmm':[100,650,1200],'sourcePlateMm':r['sourcePlateMm'],'sourceArchiveGit':'dde30ed23b710c8c06fad05966ac601956f6d36f','sourceStudioArchiveGit':'0f69e61f2acc87ffd38efd74f2d3c5fec78bb3c4','rawReceiptSha256':H(raw),'studioReceiptSha256':H(studio),'lods':lods,'supportSurfaceAdmission':False,'wholeAppearanceAdmission':False,'runtimeAdmission':False,'automaticPlacement':False,'ledgerActuallyChanged':False,'nextRoute':'isolated Near-only visual-HOLD reference; no Fast/Far, no public adoption; all feature tests, raw/CAD/normal exports independently required'}
print(json.dumps(out,ensure_ascii=False,sort_keys=True,indent=2))
