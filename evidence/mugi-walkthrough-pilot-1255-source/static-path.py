"""Source geometry camera path diagnostic, no renderer; current raw and optional CG-only package boxes explicit."""
from pathlib import Path
import json,hashlib,runpy,contextlib,io,math,itertools
import numpy as np
P=Path(__file__).resolve().parent;H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
s=P/'mugi-pilot.floorplan-walkthrough.json';m=P/'camera-math-actual.json'
assert H(s)=='7d7c2a097f05a182a91478cdfb296bb4dbbc019a4f47d3f7bbb57745cd870047'and H(m)=='85b0e8eb581c425085a45b938a3bb024306229d247af6e55f7d6c0f2d6dd287d'
plan=json.loads(s.read_text());mathr=json.loads(m.read_text());assert mathr['terminal']=='SOURCE_CAMERA_MATH_PASS_NO_PACKAGE_ADMISSION'
q=Path('/tmp/mugi-current1255-packaged-stock-source/static-current-support.py');assert H(q)=='b3ee4156e337b1758149111c2f76fe9cf356e73683e7bb68a721b1880c53a816'
with contextlib.redirect_stdout(io.StringIO()):g=runpy.run_path(str(q))
first=g['first'];props=g['props'];assert len(g['t'])==100902 and len(props)==48
native=json.loads(Path('/tmp/mugi-xfx-reference-prereg/bakery-D-xfx-OFF-reference.floorplan.json').read_text());raw=json.loads(Path('/tmp/offline-cg-result-mugi-current1255-v1/worker/receipt.json').read_text())
ids={f['id']for f in native['fixtures']if f['placementMode']=='floor'};fixtures=[(q['id'],np.array(q['worldAabbM']['min']),np.array(q['worldAabbM']['max']))for q in raw['fixtureRows']if q['id']in ids];assert len(fixtures)==17
pb=[(q['id'],np.array(q['boxGlTF'][0]),np.array(q['boxGlTF'][1]))for q in props]
def raybox(o,d,lo,hi,limit):
 low=0.;high=limit
 for k in range(3):
  if abs(d[k])<1e-12:
   if o[k]<lo[k] or o[k]>hi[k]:return False
  else:
   x,y=sorted(((lo[k]-o[k])/d[k],(hi[k]-o[k])/d[k]));low=max(low,x);high=min(high,y)
   if low>high:return False
 return True
def position(p):return np.array([p['xMm']/1000-4.8,1.62,p['yMm']/1000-6.4])
def target(p):return np.array([p['xMm']/1000-4.8,p['flMm']/1000,p['yMm']/1000-6.4])
def sample(shot,frac):
 a,b=shot['position']['keys'];u,v=shot['aim']['track']['keys']
 e=position(a)*(1-frac)+position(b)*frac;t=target(u)*(1-frac)+target(v)*frac;f=(t-e)/np.linalg.norm(t-e);rt=np.cross(f,[0,1,0]);rt/=np.linalg.norm(rt);up=np.cross(rt,f)
 hf=18/shot['lens']['focalLengthMm'];vf=hf*9/16
 # Floor fixture conservative horizontal bbox radius, independent from actual eye-to-surface gate.
 distances=[]
 for id,lo,hi in fixtures:distances.append((float(np.linalg.norm(np.maximum(np.maximum(lo[[0,2]]-e[[0,2]],e[[0,2]]-hi[[0,2]]),0))),id))
 # Authored wall source geometry, nominal wall segments; no path through any wall, no physical egress claim.
 x,y=e[0]+4.8,e[2]+6.4;wallMargins=[]
 for w in native['walls']:
  a=np.array([w['start']['x'],w['start']['y']]);b=np.array([w['end']['x'],w['end']['y']]);p=np.array([x,y]);v=b-a;u0=max(0,min(1,float((p-a)@v/(v@v))));wallMargins.append(float(np.linalg.norm(p-(a+u0*v)))-w['thickness']/2)
 nearest=min(min(distances)[0],min(wallMargins))
 near=[]
 for xx,yy in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]:
  d=f+rt*hf*xx+up*vf*yy;d/=np.linalg.norm(d)
  near.append({'raw':first(e,d,.35),'propBox':any(raybox(e,d,lo,hi,.35)for _,lo,hi in pb)})
 return {'eyeGltfM':e.tolist(),'targetGltfM':t.tolist(),'floorFixtureClosestNominal':min(distances),'wallClosestNominalM':min(wallMargins),'horizontalNominalMarginM':nearest,'near5':near,'pass':nearest>=.23 and all(q['raw']is None and not q['propBox']for q in near)}
rows=[];parts=[]
for shot in plan['shots']:
 a,b=map(position,shot['position']['keys']);n=max(1,math.ceil(np.linalg.norm(b-a)/.05));samples=[sample(shot,j/n)for j in range(n+1)]
 segmentHits=[];maxstep=0.
 for aa,bb in zip(samples,samples[1:]):
  x=np.array(aa['eyeGltfM']);y=np.array(bb['eyeGltfM']);delta=y-x;l=float(np.linalg.norm(delta));maxstep=max(maxstep,l)
  if l>0:
   d=delta/l;segmentHits.append({'raw':first(x,d,l),'propBox':any(raybox(x,d,lo,hi,l)for _,lo,hi in pb)})
 ok=all(x['pass']for x in samples) and all(x['raw']is None and not x['propBox']for x in segmentHits) and maxstep<=.05+1e-8
 rows.append({'id':shot['id'],'samples':samples,'segmentHits':segmentHits,'maxStepM':maxstep,'minimumNominalHorizontalMarginM':min(x['horizontalNominalMarginM']for x in samples),'pass':ok})
# No interpolation across cut, validate exact source frame math via explicit sample points.
for frame in mathr['frames']:
 shot=next(x for x in plan['shots']if x['id']==frame['shotId']);local=frame['localFrame']/4;rs=sample(shot,local/shot['durationSeconds']);assert np.max(abs(np.array(rs['eyeGltfM'])-np.array(frame['gltfEyeM'])))<1e-10
 parts.append({'index':frame['index'],'shotId':frame['shotId'],'pass':rs['pass'],'actualRender':False,'sourceFirstNear5':rs['near5']})
# Editorial plan is source-correct; actual Blender combined source+prop BVH and visible targets still mandatory.
res={'terminal':'MUGI_PILOT_STATIC_PATH_AND_FRAME_MATH_PASS_ONLY'if all(x['pass']for x in rows+parts)else'HOLD_MUGI_PILOT_STATIC_PATH','nativeSha':H('/tmp/mugi-xfx-reference-prereg/bakery-D-xfx-OFF-reference.floorplan.json'),'currentPrivateRawSha':raw['output']['fileSha'],'sidecarSHA':H(s),'cameraMathSHA':H(m),'frameCount':24,'continuousWithinShotOnly':rows,'all24FrameStatic':parts,'noInterpolationAcrossCuts':True,'sourcePropsSeparateCGOnly':True,'scope':'raw source triangle rays and conservative declared prop boxes, sampled nominal floor/wall footprint, not actual imported Blender, operation, accessibility or physical glass/door certification','packageAdmission':False,'rendererAdmission':False,'videoAdmission':False,'qualityAdmission':False}
o=P/'static-path-actual.json';assert not o.exists();o.write_text(json.dumps(res,ensure_ascii=False,indent=2)+'\n')
print(res['terminal'],[(x['id'],len(x['samples']),len(x['segmentHits']),x['maxStepM'],x['minimumNominalHorizontalMarginM'],x['pass'])for x in rows])
