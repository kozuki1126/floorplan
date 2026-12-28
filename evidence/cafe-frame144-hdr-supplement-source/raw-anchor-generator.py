"""Raw geometry-derived supplemental frame144 anchors; no image data or render.
Reads exact raw source/pose, derives physical candidate seam/contact/table points.
All projected points (incl outside/behind) are retained; actual BVH visibility still required."""
import json,struct,hashlib,sys,math
from pathlib import Path
import numpy as np
SCENE='88ba7c09f2f5820cac7f1ffb84ff758eb904099a9132c6bcd7a6124c9d8defc0';POSE='c91f3e31fcba6aaec51d03ff8409e9c59a0fe997b901d1393e086ba15a194bff'
p,q=map(Path,sys.argv[1:3]);raw=p.read_bytes();pr=q.read_bytes();assert hashlib.sha256(raw).hexdigest()==SCENE and hashlib.sha256(pr).hexdigest()==POSE
n=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+n]);buf=raw[28+n:];nodes=j['nodes'];parents={ch:i for i,x in enumerate(nodes)for ch in x.get('children',[])};C=np.array([[1,0,0],[0,0,-1],[0,1,0]],dtype=np.float64);wm={}
def matrix(i):
 if i not in wm:
  x=nodes[i];assert not any(k in x for k in ('translation','rotation','scale'))
  m=np.array(x.get('matrix',[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),dtype=np.float64).reshape(4,4).T;wm[i]=matrix(parents[i])@m if i in parents else m
 return wm[i]
def prop(i,k):
 while True:
  x=nodes[i].get('extras',{})
  if k in x:return x[k]
  if i not in parents:return None
  i=parents[i]
def points(i):
 nd=nodes[i];rows=[]
 for ps in j['meshes'][nd['mesh']]['primitives']:
  if ps.get('mode',4)!=4:continue
  a=j['accessors'][ps['attributes']['POSITION']];v=j['bufferViews'][a['bufferView']];assert a['componentType']==5126 and a['type']=='VEC3' and v['buffer']==0 and not a.get('sparse')
  off=v.get('byteOffset',0)+a.get('byteOffset',0);rows.append(np.ndarray((a['count'],3),dtype='<f4',buffer=buf,offset=off,strides=(v.get('byteStride',12),4)).astype(np.float64))
 p=np.concatenate(rows);m=matrix(i);return (p@m[:3,:3].T+m[:3,3])@C.T
def box(i):
 p=points(i);return p.min(0),p.max(0)
pose=json.loads(pr)['frames'][144];assert pose['lens']['focalLengthMm']==24 and pose['lens']['sensorWidthMm']==36
eye=np.array(pose['blenderEyeM']);f=np.array(pose['blenderForward']);up=np.array(pose['blenderUp']);right=np.cross(f,up);hf=.75;vf=hf*360/640
def project(p):
 p=np.array(p);d=p-eye;z=float(d@f)
 if z<=pose['lens']['nearClipM']:return {'worldM':p.tolist(),'depthM':z,'pixelXY':None,'inside':False}
 x,y=320+320*float(d@right)/(z*hf),180-180*float(d@up)/(z*vf);return {'worldM':p.tolist(),'depthM':z,'pixelXY':[x,y],'inside':0<=x<640 and 0<=y<360}
def row(i):
 lo,hi=box(i);return {'nodeIndex':i,'name':nodes[i].get('name'),'sourceId':prop(i,'selectableId'),'sourceRole':prop(i,'selectableType')or 'unclassified','bboxM':[lo.tolist(),hi.tolist()]}
ceil=855;assert prop(ceil,'selectableId')=='ceiling-fictional-cafe-P0-service-reference-v1';cl,ch=box(ceil);assert abs(cl[2]-2.74)<1e-6
seams=[]
# Fixed upper east-wall cells directly above the five previously source-verified wall cells.
for i in [54,59,64,69,74]:
 nd=nodes[i];r=nd['extras']['facadeShellCellRectMm'];lo,hi=box(i);assert nd['name'].startswith('Wall_Right_Cell_') and abs(lo[0]-4.42)<1e-6 and lo[2]<cl[2]<hi[2] and r['yMm']==1682
 # Three physically fixed stations across each cell's width; same seam z and x.
 for frac in [.25,.5,.75]:
  y=float(lo[1]+frac*(hi[1]-lo[1]));p=np.array([lo[0],y,cl[2]])
  # Projected point defines local ray target; actual source side sample positions
  # use vertical scan +/-2px around nearest projected pixel center, independent of raw PNG.
  c=project(p);xy=c['pixelXY'];k=[int(math.floor(x))for x in xy] if xy else None
  seams.append({'wall':row(i),'ceiling':row(ceil),'fraction':frac,'seam':c,'sampleAboveBelow':[[k[0],k[1]-2],[k[0],k[1]+2]]if k else None})
contacts=[]
for i in [1197,1211]:
 assert nodes[i]['name']=='Material_batch_Black_bumper' and prop(i,'selectableId') in ('fixture-fictional-cafe-morning-light-seat3-c0s','fixture-fictional-cafe-morning-light-seat3-c1s')
 p=points(i);lo,hi=box(i);centre=(lo+hi)/2
 # Four disjoint source foot quadrants; group vertices only by raw XY geometry,
 # no pixel data or after-filter selection. Surface mid-height and outward
 # adjacent floor reference 40mm beyond foot AABB along radial direction.
 for sx in [-1,1]:
  for sy in [-1,1]:
   Q=p[((p[:,0]-centre[0])*sx>0)&((p[:,1]-centre[1])*sy>0)];assert len(Q)>0
   L,U=Q.min(0),Q.max(0);assert U[0]-L[0]<.08 and U[1]-L[1]<.08 and U[2]-L[2]<.08
   foot=(L+U)/2;rad=np.array([sx,sy,0.])/math.sqrt(2);floor=foot.copy();floor[:2]=np.where(rad[:2]>0,U[:2],L[:2])+rad[:2]*.04;floor[2]=box(2)[1][2]
   contacts.append({'bumper':row(i),'quadrant':[sx,sy],'vertexCount':len(Q),'footBoundsM':[L.tolist(),U.tolist()],'foot':project(foot),'nearFloor':project(floor),'floor':row(2)})
table=1183;assert prop(table,'selectableId')=='fixture-fictional-cafe-morning-light-seat2-t';lo,hi=box(table);anchors=[]
for u in [.3,.5,.7]:
 for v in [.3,.5,.7]:
  x=lo[0]+u*(hi[0]-lo[0]);y=lo[1]+v*(hi[1]-lo[1]);p=project([x,y,hi[2]]);anchors.append({'tabletop':row(table),'fractionUV':[u,v],'point':p,'box9x9':[math.floor(p['pixelXY'][0])-4,math.floor(p['pixelXY'][1])-4,math.floor(p['pixelXY'][0])+5,math.floor(p['pixelXY'][1])+5] if p['pixelXY'] else None})
receipt={'terminal':'SOURCE_GEOMETRY_ANCHOR_PROJECTION_ONLY','sceneSha256':SCENE,'poseSha256':POSE,'frame':144,'scope':'raw source-derived physical seam, bumper/floor and tabletop fixed candidates; actual BVH supplemental proof required; no old V3 HOLD reclassification or filter admission','seamCandidates':seams,'contactCandidates':contacts,'tabletopCandidates':anchors,'rules':{'seam':'all 15 fixed source anchor records; >=3 confirmed ceiling/declared exact wall source on opposite projected sides, signed luminance edge retained independently; no source claim from old apparent ceiling line','contact':'all 8 quadrants; actual BVH bumper and floor point plus 3x3 homogeneous neighborhoods, >=2 disjoint valid pairs else HOLD','tabletop':'all 9 world points actual 9x9 same source target and disjoint, >=3 else HOLD; no underlying physical BRDF claim','oldV3':'preserve old failed line and contact/tone receipt. Source-independent old line remains separate spatial brightness control; old unsupported contact/foreground whole criterion remains HOLD regardless of supplemental result'},'rendererAdmission':False,'videoAdmission':False,'qualityAdmission':False}
print(json.dumps(receipt,indent=2))
