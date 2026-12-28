import ast,hashlib,json,struct,collections,sys
from pathlib import Path as P
import numpy as np
H=lambda b:hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
root=P('/tmp/offline-cg-result-localmart-ceil1-1255-b');raw=(root/'worker/offline-diagnostic.glb').read_bytes();rr=(root/'worker/receipt.json').read_bytes();native=P('/tmp/localmart-ceil1-industry-1255.floorplan.json').read_bytes()
need([H(raw),H(rr),H(native)]==['f6bf8cddde747d8de7af071253bf454c702316c63cf562915e715fd5e7d97dbf','266d46b6ccdaa2be3d9c978fda94efab0fce87d67520b9d973e498427f60de4e','65ac124202139d34ff6a516cdc28ddf3b2662f7e0be87c667bfb72d0a923cc6a'],'exact B actual raw/native/receipt')
r=json.loads(rr);doc=json.loads(native);need(r['terminal']=='LOCALMART_CEIL1_RAW_ARM_REFERENCE_ONLY_NOT_ADMITTED'and r['canonicalSha']=='5c1eee47134d7ef826283c9540f33eaa2a96b1fd8a8ef1dd9f23f07aa9184d61' and r['nativeInverseExact'],'actual B native and canonical')
need(r['sourceInventory']['sha256']=='f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb'and r['sourceInventory']['files']==1255,'current source')
driver=P('/tmp/render_industry_source_stills_hibiki.py').read_bytes();need(H(driver)=='7987daac13deb5caf08f4a6aff2ebd27ad510ebfd543e7c95ffa13ff32776ad8','exact parser')
ctx=dict(np=np,json=json,struct=struct,collections=collections,need=need,bounds=lambda v:[v.min(axis=0).tolist(),v.max(axis=0).tolist()],EPS=2e-5)
exec(compile(ast.Module(body=[x for x in ast.parse(driver.decode()).body if isinstance(x,ast.FunctionDef) and x.name in ('quat','localmat','owner_props','glb_raw','raw_ray')],type_ignores=[]),'source-raw-parser','exec'),ctx)
j,n,t,l,pts=ctx['glb_raw'](raw)
need(len(t)==86702 and len(n)==976 and sum(x['lineSegments']for x in n.values())==48,'exact actual raw delta')
ids={x['id']for x in doc['fixtures']};need(ids=={x['id']for x in r['fixtureRows']}and len(ids)==21 and len(r['assetRoster'])==10,'source fixture/asset roster')
ar=P('/tmp/localmart-industry1255-raw-independent.json').read_bytes();need(H(ar)=='086380531731fd3e8ce073c792ee508f91722f044764b2588e693e6fd199ae58','A actual independent receipt')
aRows={x['id']:x for x in json.loads(ar)['fixtures']};rows=[]
for q in r['fixtureRows']:
 v=t[l==q['id']];bb=[v.min(axis=(0,1)).tolist(),v.max(axis=(0,1)).tolist()];row={'id':q['id'],'assetSha':q['sha'],'triangles':len(v),'boundsM':bb};need(row==aRows[q['id']],'all fixture bounds/tris/asset source exact '+q['id']);rows.append(row)
ce='ceiling-mart-fitout-reference-ceil1';v=t[l==ce];need(len(v)==12,'new ceiling triangles only');bb=[v.min(axis=(0,1)).tolist(),v.max(axis=(0,1)).tolist()];need(max(abs(a-b)for a,b in zip(sum(bb,[]),[-5.4,-4.8,2.64,5.4,4.8,2.7]))<1e-5,'source ceiling exact xyz')
# All visual camera identities original; only B source ceiling changes ray scene. Source duplicate inverse not added.
a0=P('/tmp/localmart-industry1255-camera.json').read_bytes();need(H(a0)=='3f21f8fb0c21e51e7baf07b33321a53a39904e86382d2d6d11e3f429d7381c67','A source camera proof');ac=json.loads(a0);orig=ac['shots'][0];need(orig['id']=='LOCALMART-sales-whole','exact original sales shot')
eye=orig['eyePlanMmFL'];aim=orig['aimPlanMmFL'];lens=orig['lensMm'];world=lambda p:np.array([p[0]/1000-5.4,4.8-p[1]/1000,p[2]/1000])
e=world(eye);f=world(aim)-e;f/=np.linalg.norm(f);right=np.cross(f,[0,0,1]);right/=np.linalg.norm(right);up=np.cross(right,f);scale=18/lens
near=[ctx['raw_ray'](t,l,e,f+x*scale*right+y*scale*9/16*up,.35)for x,y in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]]
need(all(x is None for x in near),'near rays clear')
grid=[]
for q in orig['grid']:
 x,y=q['ndc'];ans=ctx['raw_ray'](t,l,e,f+x*scale*right+y*scale*9/16*up);grid.append({'ndc':[x,y],'rawFirstHit':ans,'originalAFirstHit':q['rawFirstHit']})
targets=[]
for tar in orig['targets']:
 p=world(tar['pointPlanMmFL']);d=p-e;ans=ctx['raw_ray'](t,l,e,d,np.linalg.norm(d)+.03);need(ans and ans['uniqueSourceOwner']==tar['ownerId']and np.linalg.norm(np.array(ans['pointM'])-np.array(tar['rawFirstHit']['pointM']))<2e-5,'original source owner ray exact');targets.append({**tar,'rawFirstHit':ans})
shot={**orig,'rawNear5':near,'grid':grid,'targets':targets}
out={'terminal':'LOCALMART_1255_CEIL1_B_RAW_INDEPENDENT_SOURCE_GEOMETRY_ONLY','sourceRawSha':H(raw),'sourceNativeSha':H(native),'canonicalSha':r['canonicalSha'],'sourceRawReceiptSha':H(rr),'physicalTriangles':len(t),'rawLineSegments':48,'nodesWithMesh':len(n),'fixtures':rows,'ceiling':{'id':ce,'triangles':12,'boundsM':bb,'sourceMaterial':'mat_ceiling_white'},'AIndependentReceiptSha':H(ar),'noNativeRendererQualityAdmission':True}
cam={'terminal':'LOCALMART_1255_CEIL1_B_FIXED_SALES_CAMERA_ONLY','sourceRawSha':H(raw),'sourceIndependentReceiptSha':'5692e7e8cd5bdd57ab72a0139795b7f6b1082af4fb65599550ec460b8971d700','eyePlanMmFL':eye,'targetPlanMmFL':aim,'lensMm':lens,'shots':[shot],'allShotsExact':True,'originalAProofSHA':H(a0),'sameCameraTargetSourceWitnesses':True,'noRouteOrSafetyAdmission':True}
print(json.dumps({'raw':out,'camera':cam},ensure_ascii=False))
