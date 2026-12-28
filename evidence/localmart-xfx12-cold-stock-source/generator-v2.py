#!/usr/bin/env python3
"""Private LOCAL MART source-only cold shelf merchandise: no native change, no load/cooling/inventory/price admission."""
import ast,hashlib,json,struct,collections
from pathlib import Path as P
import numpy as np
H=lambda b:hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
def exact(p,h):
 b=P(p).read_bytes();need(H(b)==h,'pin '+str(p));return b
D='/tmp/localmart-xfx12-raw-v2/'
raw=exact(D+'offline-diagnostic.glb','0d75ab973016cc892fe5bdfe5f55c029b017653ebd27f01dfaf15ef90f56808b')
native=exact('/tmp/localmart-xfx12-industry-1255.floorplan.json','29fd6955f3e94f915dd76383e03dd050028fd39de8c7d4cbf42217c5e850b4e7')
g=exact('/tmp/render_industry_source_stills_hibiki.py','7987daac13deb5caf08f4a6aff2ebd27ad510ebfd543e7c95ffa13ff32776ad8')
plan=exact('/tmp/localmart-xfx12-actor-plan-v2.json','f51b341a57096f7065be31a6d2a7fad782aa27b0755f4dab1c5dd36e54a0f094')
proof=exact('/tmp/localmart-xfx12-off-raw-v2-compare.json','383f6ef80247a34660f428a23235d38a0c257b70301482a113a2173bca249e54')
need(json.loads(proof)['terminal']=='LOCALMART_1255_XFX12_OFF_RAW_GRAPH_EXACT_PASS_ONLY','independent exact raw')
ctx=dict(np=np,json=json,struct=struct,collections=collections,need=need,bounds=lambda v:[v.min(axis=0).tolist(),v.max(axis=0).tolist()],EPS=2e-5)
exec(compile(ast.Module(body=[x for x in ast.parse(g.decode()).body if isinstance(x,ast.FunctionDef)and x.name in ('quat','localmat','owner_props','glb_raw','raw_ray')],type_ignores=[]),'raw','exec'),ctx)
j,n,t,l,p=ctx['glb_raw'](raw);need(len(t)==103406,'raw triangles exact'); mn=t.min(axis=1);mx=t.max(axis=1)
owners=[f'fx-mart-chilled{i}'for i in range(1,7)]
d=json.loads(native);need({a['id']for a in d['fixtures']if a.get('model')=='SAR-350TVC'}==set(owners),'exact 6 original cases only')
eye=np.array([5.213-5.4,4.8-7.6,1.620]);aim=np.array([5.765-5.4,4.8-.55,1.130])
palette=['#5A8777','#F3E7C9','#BE7656','#DCD4A3','#536A8B','#8C5D75','#B5C1A5','#C99058']
rows=[];tiers=[];visible=[]
for f,owner in enumerate(owners):
 a=t[l==owner];need(len(a)==1242,'exact owner source geometry');cx=float((a[:,:,0].min()+a[:,:,0].max())/2)
 for i,z0 in enumerate((.710,.920,1.130)):
  # Actual top planes; full tray horizontal support extent is validated at all proposed prop corner witnesses.
  zz=np.max(np.abs(a[:,:,2]-z0),axis=1)<2e-5;plane=a[zz];need(len(plane)==2,'exact shelf top plane two triangles')
  lo,hi=ctx['bounds'](plane.reshape(-1,3));z=float(np.median(plane[:,:,2]));need(abs(lo[0]-(cx-.420))<2e-5 and abs(hi[0]-(cx+.420))<2e-5 and abs(lo[1]-4.1055)<2e-5 and abs(hi[1]-4.4055)<2e-5,'exact source shelf plane 840×300')
  tiers.append({'owner':owner,'tier':i+1,'FLm':z,'sourcePlaneBoundsM':[lo,hi],'topTriangleCount':2})
  for k in range(7):
   # Two distinct closed fictional package profiles; 7 facings per tier, restrained group color.
   shape='bottle' if (k//2+f+i)%3==0 else 'carton';w=.064 if shape=='bottle' else .074;depth=.064 if shape=='bottle'else .070;ht=[.124,.140,.150][(k//2+f+i)%3] if shape=='carton'else .150
   x=cx-.300+k*.100;y=4.185+(.015 if k%2 else 0)
   low=np.array([x-w/2,y-depth/2,z]);high=np.array([x+w/2,y+depth/2,z+ht]);
   need(not (np.all(mx>low+.0002,axis=1)&np.all(mn<high-.0002,axis=1)).any(),'strict all raw triangle AABB intrusion')
   witnesses=[]
   for px,py in [(x,y),(low[0]+.006,low[1]+.006),(low[0]+.006,high[1]-.006),(high[0]-.006,low[1]+.006),(high[0]-.006,high[1]-.006)]:
    e=np.array([px,py,z+.002]);hitids=(mn[:,0]<=px+1e-8)&(mx[:,0]>=px-1e-8)&(mn[:,1]<=py+1e-8)&(mx[:,1]>=py-1e-8)&(mn[:,2]<=e[2])&(mx[:,2]>=e[2]-.01)
    h=ctx['raw_ray'](t[hitids],l[hitids],e,[0,0,-1],.01);need(h and h['uniqueSourceOwner']==owner and abs(h['pointM'][2]-z)<2e-5,'source shelf support witness')
    witnesses.append([px,py,z])
   q={'id':f'cg-only-package-{f+1}-{i+1}-{k+1}','ownerFixtureId':owner,'tier':i+1,'shape':shape,'minM':low.tolist(),'maxM':high.tolist(),'supportWitnessM':witnesses,'frontAxis':'-Y','labelSRGB':palette[(f*2+i+k//2)%len(palette)]}
   for old in rows:need(not np.all(np.minimum(high,old['maxM'])-np.maximum(low,old['minM'])>0),'no product AABB overlap')
   rows.append(q)
   pt=(low+high)/2;pt[1]=low[1]+.001;dr=pt-eye;hit=ctx['raw_ray'](t,l,eye,dr,np.linalg.norm(dr)-.002)
   if hit is None:visible.append(q['id'])
need(len(rows)==126 and len(tiers)==18 and len(visible)>=12,'bounded 6 cases x 3 shelves x 7, at least 12 unobstructed raw center tests')
r={'schema':'localmart-fictional-cg-cold-stock-v1','sourceRawSha':H(raw),'sourceNativeSha':H(native),'sourcePlanSha':H(plan),'scope':'fictional sealed cartons/bottles render only; no real products or pricing, no native inventory, placement, fixture quantities, procurement, load, food hygiene, temperature, operations or installation claim; no gondola mount or false shelves; all 6 cases existing actual source','tiers':tiers,'props':rows,'rawVisibleCenterIds':visible,'supportWitnessCount':630,'rawSourceTriangles':len(t)}
print(json.dumps(r,separators=(',',':'),ensure_ascii=False)+'\n',end='')
