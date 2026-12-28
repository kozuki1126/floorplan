import json,hashlib,math,random,ast,struct,collections,sys
from pathlib import Path
import numpy as np
P=Path; H=lambda b:hashlib.sha256(b).hexdigest()
RAW=P('/tmp/shiori-1255-A-raw/offline-diagnostic.glb');NATIVE=P('/tmp/shiori-margin.project.json');DRIVER=P('/tmp/render_industry_source_stills_hibiki.py')
def need(x,m):
 if not x: raise ValueError(m)
need(H(RAW.read_bytes())=='490f2e51d8baba49d4bc35397fa97b86ebbc8a6c143481dff94bb4324d021176','raw exact')
need(H(NATIVE.read_bytes())=='19af52d43eafdd823fb705c86f57bf4bd0a8bde8314811933e0cb625a7f526bc','native exact')
need(H(DRIVER.read_bytes())=='7987daac13deb5caf08f4a6aff2ebd27ad510ebfd543e7c95ffa13ff32776ad8','parser exact')
ctx=dict(np=np,json=json,struct=struct,collections=collections,need=need,bounds=lambda v:[v.min(axis=0).tolist(),v.max(axis=0).tolist()],EPS=2e-5)
exec(compile(ast.Module(body=[x for x in ast.parse(DRIVER.read_text()).body if isinstance(x,ast.FunctionDef) and x.name in ('quat','localmat','owner_props','glb_raw','raw_ray')],type_ignores=[]),'source-raw-parser','exec'),ctx)
j,n,tris,labels,pts=ctx['glb_raw'](RAW.read_bytes());need(len(tris)==102384,'triangle count')
mins=tris.min(axis=1);maxs=tris.max(axis=1)
rng=random.Random(20261228); rows=[]; proofs=[]
palette=['#3C574D','#A77B47','#854D50','#DDD5BD','#547282','#59616B','#B49873','#E2DFC9','#56685C','#9B6355']
for f in json.loads(NATIVE.read_bytes())['fixtures']:
 if f['model']!='BILLY 005.220.47 / white': continue
 owner=f['id']; own=tris[labels==owner]; need(len(own)>0,'owner exact')
 mn=own.min(axis=(0,1));mx=own.max(axis=(0,1))
 need(np.max(np.abs(mx-mn-np.array([.28,.8,2.02])))<2e-6,'source fixture bounds')
 sign=1 if f['rotation']==90 else -1; need(f['rotation'] in [90,270],'orientation')
 front=mx[0] if sign==1 else mn[0]; ypos0=mn[1]
 for level,z in enumerate([.1,.42,.74,1.06,1.38,1.7]):
  # two groups separated by a generous break; no full-capacity claim
  count=rng.randint(12,15); cursor=ypos0+.065+rng.uniform(0,.015); front_offset=rng.uniform(.037,.046)
  for i in range(count):
   thickness=rng.uniform(.019,.041);depth=rng.uniform(.145,.186);h=rng.uniform(.172,.265)
   if i==count//2:cursor+=rng.uniform(.055,.085)
   # row-oriented books; front alignment slightly varied, book depths no overlap with back
   facing=front-sign*(front_offset+rng.uniform(-.005,.005)); back=facing-sign*depth
   lo=np.array([min(facing,back),cursor,z+.001]);hi=np.array([max(facing,back),cursor+thickness,z+.001+h])
   lo=np.round(lo,6);hi=np.round(hi,6)
   need(lo[1]>=mn[1]+.04 and hi[1]<=mx[1]-.04 and hi[2]<=z+.297,'interior opening margin')
   # conservative AABB of EVERY raw triangle, no raw component excluded, 0.2mm epsilon against numeric jitter
   overlap=np.all(maxs>lo+.0002,axis=1)&np.all(mins<hi-.0002,axis=1)
   need(not overlap.any(),'raw triangle AABB intrusion '+owner+' '+str(level)+' '+str(i))
   # witness on shelf at 4 corners + center; nearest from 2mm above base down, support only geometry witness not load
   witnesses=[]
   for a,b in [(0.15,.15),(.85,.15),(.15,.85),(.85,.85),(.5,.5)]:
    x=lo[0]+(hi[0]-lo[0])*a;y=lo[1]+(hi[1]-lo[1])*b
    rr=ctx['raw_ray'](tris,labels,[x,y,lo[2]+.002],[0,0,-1],.01)
    need(rr and rr['uniqueSourceOwner']==owner and abs(rr['pointM'][2]-z)<2e-6,'support geometric witness')
    witnesses.append([x,y,rr['pointM'][2]])
   for q in rows:
    a=np.array(q['minM']);b=np.array(q['maxM'])
    need(not np.all(np.minimum(b,hi)-np.maximum(a,lo)>0),'stock-stock overlap')
   rows.append({'id':f'CG_ONLY_BOOK_{owner.split("books-")[-1]}_{level}_{i:02d}','ownerFixtureId':owner,'tier':level,'minM':lo.tolist(),'maxM':hi.tolist(),'frontSignX':sign,'coverSRGB':palette[rng.randrange(len(palette))],'band':rng.choice([0,0,0,1,2]),'supportWitnessM':witnesses})
   cursor=hi[1]+rng.uniform(.003,.008)
print(json.dumps({'schema':'shiori-fictional-cg-book-stock-v1','scope':'CG-only original fictional book color/shape props; no SKU/price/count/design/operation/anchor/load admission','sourceRawSha':H(RAW.read_bytes()),'sourceNativeSha':H(NATIVE.read_bytes()),'rawTriangles':len(tris),'tierCount':30,'ownerCount':5,'props':rows},separators=(',',':')))
