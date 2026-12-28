"""Separate source-only story and camera proposal; no actual render/Blender/native writes."""
import json,hashlib,runpy,contextlib,io,math,itertools
from pathlib import Path
import numpy as np
P=Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
d=P('/tmp/mugi-rimg-sales-bread1-source');a=P('/tmp/mugi-rimg-sales-bread1-V2-actual')
assert H(d/'static-support-V2.py')=='1c45fa9ad7eeea1f95e80288464ac4254dbc5919da3a10330af700c7cf28f06d'
assert H(a/'receipt.json')=='aac04d8129ca0afd26aad8bfae8ad1462aca9e553ad770ed33cad987645934cc'
assert H(a/'B.png')=='a5890d058ed765c2b5491ebb08ebf75f4002737f76ddd97d57e97915695d6975' and H(a/'source-owner-masks.npz')=='e2f09d10b51f32c0495f9678772a9be6de5fe7b255d2b521442aa536337f4105'
r=json.loads((a/'receipt.json').read_text());assert r['terminal']=='PASS_BREAD1_V2_LOCAL_ONLY_WHOLE_VISUAL_REVIEW' and r['A0A1DecodedExact']
with contextlib.redirect_stdout(io.StringIO()):g=runpy.run_path(str(d/'static-support-V2.py'))
first=g['first'];T=g['t'];owners=g['owners'];mats=g['mats'];props=g['props'];assert len(T)==102162 and len(props)==32
project=json.loads(P('/tmp/mugi-bl039-link-v1.floorplan.json').read_text())
pre='fixture-fictional-bakery-mugi-20261227-'
keys=['bread-b','bread-c','cash','entry','production-view'];ids={k:pre+k if k in keys[:3]else 'opening-fictional-bakery-mugi-20261227-'+k for k in keys}
boxes={}
for k,n in ids.items():
 a0=T[owners==n];assert len(a0);v=a0.reshape(-1,3);boxes[k]=np.array(list(itertools.product(*zip(v.min(0),v.max(0)))))
nativefloor=[f for f in project['fixtures']if f['placementMode']=='floor']
fb=[]
for f in nativefloor:
 q=T[owners==f['id']].reshape(-1,3);assert len(q);fb.append((f['id'],q[:,[0,2]].min(0),q[:,[0,2]].max(0)))
# No parameter search; fixed independently to cover entry→shelf view→return to checkout, distinct from old C1.
def pose(label,x,y,tx,ty,tz,lens):
 return dict(role=label,eyePlanM=[x,y,1.62],aimPlanM=[tx,ty,tz],lensMm=lens)
old=g['cam'];entry=pose('entry survey (inside closed entrance; no traversal)',4.85,11.85,4.9,7.5,1.32,24.)
hero=pose('sales diagonal toward both display racks and checkout',2.30,10.60,5.25,8.46,1.31,20.)
exit=pose('checkout and entry return view',4.60,9.30,7.0,11.65,1.32,24.)
def axes(p):
 e=np.array([p['eyePlanM'][0]-4.8,p['eyePlanM'][2],p['eyePlanM'][1]-6.4]);u0=np.array([p['aimPlanM'][0]-4.8,p['aimPlanM'][2],p['aimPlanM'][1]-6.4]);f=u0-e;f/=np.linalg.norm(f);rt=np.cross(f,(0,1,0));rt/=np.linalg.norm(rt);u=np.cross(rt,f);return e,f,rt,u,36/(2*p['lensMm'])
def proj(p,v):
 e,f,rt,u,h=axes(p);d=v-e;z=d@f
 if z.min()<=.35:return {'eligible':False,'depthMin':float(z.min())}
 pts=np.c_[.5+d@rt/(z*2*h),.5+d@u/(z*2*h*9/16)];lo,hi=pts.min(0),pts.max(0)
 return {'eligible':True,'box':[lo.tolist(),hi.tolist()],'area':float(np.prod(np.maximum(np.minimum(hi,1)-np.maximum(lo,0),0))), 'full2p5':bool(np.all(lo>=.025)&np.all(hi<=.975))}
def metrics(p):
 e,f,rt,u,h=axes(p);counts={k:0 for k in keys};floor=0
 for y in range(18):
  for x in range(32):
   di=f+rt*((2*(x+.5)/32-1)*h)+u*((1-2*(y+.5)/18)*h*9/16);q=first(e,di,50)
   if q:
    floor+=q['mesh']=='Shell_Floor'
    for k,n in ids.items():counts[k]+=q['owner']==n
 vis=[]
 for q in props:
  a,b=np.array(q['boxGlTF']);c=(a+b)/2;c[2]=b[2];d=c-e;z=d@f
  if z<=.35:continue
  uv=[.5+d@rt/(z*2*h),.5+d@u/(z*2*h*9/16)]
  if all(0<=k<=1 for k in uv)and first(e,d,np.linalg.norm(d)-.003)is None:vis.append(q['id'])
 return dict(ownerRayCounts=counts,floorRayCount=int(floor),sourceRays=576,propCentroidsSourceClear=vis,boxes={k:proj(p,v)for k,v in boxes.items()})
def path(p,q):
 ra=[];pa=np.array(p['eyePlanM']);pb=np.array(q['eyePlanM']);a,b=np.array(p['aimPlanM']),np.array(q['aimPlanM']);length=float(np.linalg.norm(pb-pa)); N=math.ceil(length/.1)
 for i in range(N+1):
  k=i/N;eye=pa+(pb-pa)*k;aim=a+(b-a)*k; m=pose('path sample',eye[0],eye[1],aim[0],aim[1],aim[2],p['lensMm']+(q['lensMm']-p['lensMm'])*k);e,f,rt,u,h=axes(m)
  dist=min(np.linalg.norm(np.maximum(np.maximum(lo-e[[0,2]],e[[0,2]]-hi),0))for _,lo,hi in fb)
  margin=min(eye[0]-.08,9.52-eye[0],eye[1]-.08,12.72-eye[1]);hits=[first(e,f+rt*dx*h+u*dy*h*9/16,.35)for dx,dy in ((0,0),(-1,-1),(-1,1),(1,-1),(1,1))]
  ra.append({'eye':eye.tolist(),'fixtureAabbMarginM':float(dist),'nominalWallM':float(margin),'near5Clear':not any(hits)})
 return {'distanceM':length,'sampleCount':len(ra),'samples':ra,'allClear':all(x['fixtureAabbMarginM']>=.23 and x['nominalWallM']>=.23 and x['near5Clear']for x in ra)}
M=[metrics(p)for p in (old,entry,hero,exit)];P1=path(entry,hero);P2=path(hero,exit)
o,e,h,x=M
# Source-photo-independent semantic and composition criteria; no optical claims.
G={'entrySurveyBAndC':e['ownerRayCounts']['bread-b']>=6 and e['ownerRayCounts']['bread-c']>=6,'heroThreeOwners':all(h['ownerRayCounts'][k]>=6 for k in keys[:3]),'heroAllThreeFull':all(h['boxes'][k].get('full2p5',False)for k in keys[:3]),'heroFloorReduced15Percent':h['floorRayCount']<=.85*o['floorRayCount'],'heroCentroidsNoLoss':len(h['propCentroidsSourceClear'])>=len(o['propCentroidsSourceClear']),'returnCheckoutAndEntry':x['ownerRayCounts']['cash']>=6 and x['ownerRayCounts']['entry']>=6,'pathsNearAndAabbClear':P1['allClear']and P2['allClear']}
print(json.dumps(dict(terminal='PASS_STATIC_MUGI_BREAD_STORY_COMPOSITION_ONLY'if all(G.values())else'HOLD_STATIC_MUGI_BREAD_STORY_COMPOSITION',rawSHA=r['rawSHA'],breadActualReceiptSHA=H(P('/tmp/mugi-rimg-sales-bread1-V2-actual/receipt.json')),poses=[old,entry,hero,exit],metrics=M,paths=[P1,P2],gates=G,scope='source GLB straight-ray and projected AABB only, prop centroid not actual silhouette; no physical access, native change, camera traversal through doors, or video claim. Future actual combined BVH required.'),indent=2))
