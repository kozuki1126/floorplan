import ast,collections,hashlib,json,struct,sys
from pathlib import Path as P
import numpy as np
H=lambda b:hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
root=P('/tmp/offline-cg-result-localmart-raw-industry-1255');raw=(root/'worker/offline-diagnostic.glb').read_bytes();rr=(root/'worker/receipt.json').read_bytes();canonical=P('/tmp/offline-cg-result-localmart-phase0-industry-1255/worker/canonical-source.json').read_bytes();native=P('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo/evidence/fictional-retail-tenant-convenience-20261227/localmart.floorplan.json').read_bytes()
expected=['5158e3c69ebd9ab2c08adc28e720efc1a5e73ed304c815fc4c4737d6619c468b','e58c36e9e5a4ec146a794b362c3099368c031b5e8803a9a7ad124409b3242ca1','71c0b53f8dfe0a62960cdffbc367381b9b32fcc7e16e83951a697e21097ac068','c386f9cf7ae453360be704bf6ed663dd489e4d9380c2030c9fa6ed41715988c0']
need([H(x)for x in [raw,rr,canonical,native]]==expected,'exact source quartet')
r=json.loads(rr);doc=json.loads(native);need(r['terminal']=='LOCALMART_PHASE1_RAW_DISCOVERY_ONLY_NOT_ADMITTED'and r['sourceInventory']['files']==1255 and r['sourceInventory']['sha256']=='f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb','source receipt')
# Canonical source deliberately normalizes view-only state, not physical content.
c=json.loads(canonical);need(doc['updatedAt']=='2026-12-27T09:40:00.000Z'and c['updatedAt']=='1970-01-01T00:00:00.000Z','exact timestamp normalization')
need(doc['viewSettings']['exposure']==1.08 and c['viewSettings']['exposure']==1,'exact exposure normalization')
need(doc['viewSettings']['sectionBox']=={'enabled':False,'maxX':100,'maxY':20,'maxZ':100,'minX':-100,'minY':-1,'minZ':-100} and c['viewSettings']['sectionBox']=={'enabled':False,'maxX':1000,'maxY':1000,'maxZ':1000,'minX':-1000,'minY':-1000,'minZ':-1000},'exact disabled section box normalization')
cc=json.loads(native);cc['updatedAt']=c['updatedAt'];cc['viewSettings']['exposure']=c['viewSettings']['exposure'];cc['viewSettings']['sectionBox']=c['viewSettings']['sectionBox'];need(cc==c,'all other native canonical parsed fields exact')
driver=P('/tmp/render_industry_source_stills_hibiki.py').read_bytes();need(H(driver)=='7987daac13deb5caf08f4a6aff2ebd27ad510ebfd543e7c95ffa13ff32776ad8','exact parser source')
ctx=dict(np=np,json=json,struct=struct,collections=collections,need=need,bounds=lambda v:[v.min(axis=0).tolist(),v.max(axis=0).tolist()],EPS=2e-5)
exec(compile(ast.Module(body=[x for x in ast.parse(driver.decode()).body if isinstance(x,ast.FunctionDef) and x.name in ('quat','localmat','owner_props','glb_raw','raw_ray')],type_ignores=[]),'source-only-raw-parser','exec'),ctx)
j,n,t,l,pts=ctx['glb_raw'](raw)
ids={x['id']for x in doc['fixtures']};need(ids=={x['id']for x in r['fixtureRows']}and len(ids)==21 and len(r['assetRoster'])==10,'exact fixture/asset roster')
fixture=[];assetMap={x['id']:x for x in r['assetRoster']}
for q in r['fixtureRows']:
 a=t[l==q['id']];bb=[a.min(axis=(0,1)).tolist(),a.max(axis=(0,1)).tolist()];mn=q['worldAabbM']['min'];mx=q['worldAabbM']['max'];expectedbb=[mn[0],-mx[2],mn[1],mx[0],-mn[2],mx[1]]
 need(max(abs(x-y)for x,y in zip(sum(bb,[]),expectedbb))<=1e-4 and len(a)==q['triangleCount'],'source fixture raw AABB / triangles '+q['id'])
 need(assetMap[q['asset']]['sha']==q['sha'],'source asset SHA')
 fixture.append({'id':q['id'],'assetSha':q['sha'],'triangles':len(a),'boundsM':bb})

shots=[('LOCALMART-sales-whole',[5213,7600,1620],[5765,550,1130],28,'Central source customer aisle, registered gondolas and rear cold case; empty shelf/ceiling absent'),('LOCALMART-chilled-context',[5213,3400,1620],[5765,550,850],28,'Prior V2 full cold case composition, source OFF/empty; cooling not assessed'),('LOCALMART-storefront',[5400,24000,1620],[5400,9600,1650],40,'Original exterior reference camera, closed source entrance and façade only, no site/roof')]
def world(p):return np.array([p[0]/1000-5.4,4.8-p[1]/1000,p[2]/1000])
def plan(p):return [(p[0]+5.4)*1000,(4.8-p[1])*1000,p[2]*1000]
result=[]
for id,eye,aim,lens,note in shots:
 e=world(eye);f=world(aim)-e;f/=np.linalg.norm(f);right=np.cross(f,[0,0,1]);right/=np.linalg.norm(right);up=np.cross(right,f);scale=18/lens
 near=[ctx['raw_ray'](t,l,e,f+x*scale*right+y*scale*9/16*up,.35)for x,y in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]]
 need(all(x is None for x in near),'near rays clear '+id)
 grid=[]
 for x,y in [(x,y)for y in [-.66,0,.66]for x in [-.8,-.4,0,.4,.8]]:
  q=ctx['raw_ray'](t,l,e,f+x*scale*right+y*scale*9/16*up)
  grid.append({'ndc':[x,y],'rawFirstHit':q})
 targets=[]
 candidates=[q for q in grid if q['rawFirstHit'] and q['rawFirstHit']['uniqueSourceOwner']]
 for q in candidates:
  z=q['rawFirstHit']; own=z['uniqueSourceOwner']
  valid=(own.startswith('fx-mart-') if 'storefront' not in id else (own.startswith('opening-') or own.startswith('facade-') or 'facade' in own))
  if valid and own not in [a['ownerId']for a in targets]:targets.append({'ownerId':own,'pointPlanMmFL':plan(z['pointM']),'ndc':q['ndc'],'rawFirstHit':z})
 need(len(targets)>=1,'unique target '+id);targets=targets[:5]
 extent={}
 for k in {x['ownerId']for x in targets}:
  vv=t[l==k].reshape(-1,3)-e;dd=vv@f
  if np.min(dd)>0:
   nx=vv@right/(dd*scale);ny=vv@up/(dd*scale*9/16);extent[k]=[float(nx.min()),float(nx.max()),float(ny.min()),float(ny.max())]
 result.append({'id':id,'label':note,'levelId':'level_ground','eyePlanMmFL':eye,'aimPlanMmFL':aim,'lensMm':lens,'sourceCameraContext':note,'rawNear5':near,'grid':grid,'targets':targets,'sourceOwnerProjectionNdc':extent})
print(json.dumps({'terminal':'LOCALMART_CURRENT1255_FIXED_RAW_CAMERA_WITNESS_ONLY','sourceRawSha':H(raw),'sourceIndependentReceiptSha':'086380531731fd3e8ce073c792ee508f91722f044764b2588e693e6fd199ae58','eyePlanMmFL':shots[0][1],'targetPlanMmFL':shots[0][2],'lensMm':shots[0][3],'shots':result,'allShotsExact':True,'noRouteOrSafetyAdmission':True,'noSourceMutation':True},ensure_ascii=False))
