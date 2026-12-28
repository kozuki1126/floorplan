"""YORU exterior fixed source-node camera geometry gate, prereg after actual raw provenance, before rendering."""
import sys,pathlib,json,hashlib,importlib.util,numpy as np,math
P=pathlib.Path;raw,out=map(P,sys.argv[1:]);assert not out.exists()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
V=P('/tmp/n180-current-raw.py');assert sha(V)=='3baa94ed94c3627828bab1b76c5890b3c828b76a74a7d13f317d875fd99ce77d'
spec=importlib.util.spec_from_file_location('prior',V);v=importlib.util.module_from_spec(spec);spec.loader.exec_module(v)
assert sha(raw)=='c90854a77ed1aecea150de9edd110ce649a58f59b0b1b56e711099f4bc0f3d5f'
j,b=v.read(raw);walked=list(v.walk(j,v.scene_roots(j)));assert len(walked)==965
rows=[]
for i,n,m,p in walked:
 if 'mesh'not in n:continue
 for q in j['meshes'][n['mesh']]['primitives']:
  assert q.get('mode',4)==4
  pv=v.trans(v.accessor(j,b,q['attributes']['POSITION']).astype(float),m);ix=v.accessor(j,b,q['indices']).ravel()if 'indices'in q else np.arange(len(pv))
  rows.append((i,n.get('name'),n.get('extras',{}),q.get('material'),pv[ix].reshape(-1,3,3)))
assert sum(len(x[-1])for x in rows)==130536
# Revised source geometry camera BEFORE actual exterior gate: 40mm at 11.5m; original y20m clipped full W8000.
eye=np.array([0,1.62,23-5.75]);target=np.array([0,1.4,11.5-5.75]);f=target-eye;f/=np.linalg.norm(f);right=np.cross(f,[0,1,0]);right/=np.linalg.norm(right);up=np.cross(right,f)
checks=[(169,'Opening_DoorSlidingLeaf_0','opening-fictional-ramen-yoru-entry'),(298,'Facade_SignGlyph_facade-signage-11fej6x1bufi2i_glyph_5_52','facade-signage-11fej6x1bufi2i:glyph:5:52')]
assert j['nodes'][165]['extras']['selectableId']=='opening-fictional-ramen-yoru-entry' and 169 in j['nodes'][165]['children']
witness=[]
for node,name,owner in checks:
 rr=[x for x in rows if x[0]==node and x[1]==name];assert len(rr)==1
 ni,nm,e,mat,tr=rr[0]
 if node==298:assert e['facadeElementId']==owner and e['facadeRole']=='signage-glyph'
 norm=np.cross(tr[:,1]-tr[:,0],tr[:,2]-tr[:,0]);area=np.linalg.norm(norm,axis=1)/2;cent=tr.mean(1)
 eligible=[i for i in range(len(tr))if area[i]>1e-10 and norm[i,2]/(2*area[i])>=.5]
 assert eligible
 idx=sorted(eligible,key=lambda k:(-float(area[k]),k))[0];point=cent[idx];d=point-eye;length=np.linalg.norm(d);direction=d/length;hits=[]
 for i,n,e,m,tt in rows:
  t=v.ray(tt,eye,direction)
  if math.isfinite(t)and t<=length+1e-6:hits.append((float(t),i,n,m))
 hits.sort();first=[x for x in hits if x[0]<=hits[0][0]+1e-6]if hits else []
 marker=bool(first and all(x[1]==node for x in first)and abs(first[0][0]-length)<=1e-6)
 z=d@f;ndc=[float(d@right/z*40/18),float(d@up/z*40/(18*360/640))]
 witness.append({'node':node,'sourceOwner':owner,'role':name,'triangle':idx,'targetPlanMmFL':[(point[0]+4)*1000,(point[2]+5.75)*1000,point[1]*1000],'firstMarkerPass':marker,'ndc':ndc,'screenMarginPass':z>0 and max(map(abs,ndc))<=.8,'fullSceneFirstHits':first})
r={'terminal':'PASS_YORU_X_FIXED_CAMERA_RAW_WITNESSES_ONLY'if all(q['firstMarkerPass']and q['screenMarginPass']for q in witness)else'HOLD_YORU_X_FIXED_CAMERA_SOURCE_MARKER','sourceRawSha':sha(raw),'eyePlanMmFL':[4000,23000,1620],'targetPlanMmFL':[4000,11500,1400],'lensMm':40,'witnesses':witness,'limitations':['Fictional source sign glyph and door leaf geometry only; no optical transmission, operation, physical site or render claim.','If marker fails preserve HOLD; no posthoc target/camera change.']}
out.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print(r['terminal'])
