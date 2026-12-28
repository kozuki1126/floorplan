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

eye=np.array([4450,5000,1620.]);aim=np.array([200,4850,1020.]);w=lambda p:np.array([p[0]/1000-3.6,4.8-p[1]/1000,p[2]/1000]);e=w(eye);f=w(aim)-e;f/=np.linalg.norm(f);right=np.cross(f,[0,0,1]);right/=np.linalg.norm(right);up=np.cross(right,f)
scale=18/35;grid=[]
for x,y in [(x,y)for y in [-.66,0,.66]for x in [-.8,-.4,0,.4,.8]]:
 z=ctx['raw_ray'](tris,labels,e,f+x*scale*right+y*scale*9/16*up);grid.append({'ndc':[x,y],'rawFirstHit':z})
near=[ctx['raw_ray'](tris,labels,e,f+x*scale*right+y*scale*9/16*up,.35)for x,y in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]]
targets=[]
for q in grid:
 z=q['rawFirstHit']
 if z and z['uniqueSourceOwner'] and 'books-left' in z['uniqueSourceOwner'] and z['uniqueSourceOwner'] not in [v['ownerId'] for v in targets]:
  x,y,zp=z['pointM'];targets.append({'ownerId':z['uniqueSourceOwner'],'pointPlanMmFL':[(x+3.6)*1000,(4.8-y)*1000,zp*1000],'ndc':q['ndc'],'rawFirstHit':z})
ext={}
for id in sorted(set(labels)):
 if 'books-left' not in id:continue
 v=tris[labels==id].reshape(-1,3)-e;d=v@f;nx=(v@right)/(d*scale);ny=(v@up)/(d*scale*9/16); ext[id]=[float(nx.min()),float(nx.max()),float(ny.min()),float(ny.max())]
print(json.dumps({'eye':eye.tolist(),'aim':aim.tolist(),'near':near,'grid':grid,'targets':targets,'fullFixtureNdc':ext}))
