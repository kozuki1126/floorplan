import pathlib,json,struct,hashlib,math,itertools
import numpy as np
from scipy.spatial.transform import Rotation
P=pathlib.Path;D=P(__file__).parent;h=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
raw=P('/tmp/offline-cg-result-xfx3-off-passive-v1/worker/offline-diagnostic.glb');old=P('/tmp/cafe-cinematic48-SITE3-render-actual');site=P('/tmp/cafe-cinematic48-SITE3-source/descriptor.json');st=P('/tmp/cafe-cinematic48-SITE2-source/static.json')
assert h(raw)=='88ba7c09f2f5820cac7f1ffb84ff758eb904099a9132c6bcd7a6124c9d8defc0'and h(old/'receipt.json')=='7fc4b49aa1de6e565c247203f4721cd68d8b6e238b848e1d03cab14d0818e333'and h(old/'B.png')=='2eeb12f5b768f46527f45aafbdaeb97957d2708866650101dba66d6499b478de'and h(old/'context-geometry.json')=='071e02564f8274cd61dcddc3cdc9f8464b8554ea4de05a8eaa4ee0473698c72a'and h(site)=='9124a88799e6c1dd6aba4ce0d332c083b5f1d17d5f16224920e4815db670f501'
r=json.loads((old/'receipt.json').read_text());cg=json.loads((old/'context-geometry.json').read_text());assert r['terminal']=='PASS_SITE3_ACTUAL_CONTEXT_LOCAL_REFERENCE_VISUAL_REVIEW_REQUIRED' and r['A0A1DecodedExact'] and all(cg['gates'].values())
# Fixed design-space camera, no new image-based choice: x outside left side exterior footprint, ~26.64° from frontal, aim toward source shell midpoint/front.
eye=np.array([-7.2,1.62,19.7]);target=np.array([-.25,1.4,3.2]);fw=target-eye;fw/=np.linalg.norm(fw);right=np.cross(fw,[0,1,0]);right/=np.linalg.norm(right);up=np.cross(right,fw);C=np.array([[1,0,0],[0,0,-1],[0,1,0]],float)
rot=np.column_stack((C@right,C@up,-C@fw));qq=Rotation.from_matrix(rot).as_quat();quat=[float(qq[3]),*map(float,qq[:3])];hf=18/40;vf=10.125/40
lens={'sensorFit':'HORIZONTAL','focalLengthMm':40.,'sensorWidthMm':36.,'sensorHeightEquivalentMm':20.25,'nearClipM':.05,'horizontalFovDeg':math.degrees(2*math.atan(hf)),'verticalFovDeg':math.degrees(2*math.atan(vf)),'aspect':{'width':16,'height':9},'pixelAspect':1}
pose={'index':48,'shotId':'whole-facade-oblique40-private','gltfEyeM':eye.tolist(),'gltfForward':fw.tolist(),'blenderEyeM':(C@eye).tolist(),'blenderForward':(C@fw).tolist(),'blenderUp':(C@up).tolist(),'blenderCameraBasisRows':rot.tolist(),'blenderQuaternionWXYZ':quat,'aim':{'kind':'target','gltfTargetM':target.tolist(),'blenderTargetM':(C@target).tolist()},'lens':lens,'scope':'one independent exterior still, not original timeline edit'}
b=raw.read_bytes();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);buf=b[28+n:];nodes=j['nodes'];par={k:i for i,o in enumerate(nodes)for k in o.get('children',[])};wm={};mc={}
def mat(i):
 if i not in wm:
  o=nodes[i];assert not any(k in o for k in ('translation','rotation','scale'));m=np.array(o.get('matrix',[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),float).reshape(4,4).T;wm[i]=mat(par[i])@m if i in par else m
 return wm[i]
def prop(i,k):
 while True:
  o=nodes[i].get('extras',{})
  if k in o:return o[k]
  if i not in par:return None
  i=par[i]
def arr(k):
 a=j['accessors'][k];v=j['bufferViews'][a['bufferView']];dt={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']];cnt={'SCALAR':1,'VEC3':3}[a['type']];item=np.dtype(dt).itemsize;return np.ndarray((a['count'],cnt),dtype=dt,buffer=buf,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',item*cnt),item))
def mesh(k):
 if k not in mc:
  tt=[]
  for pr in j['meshes'][k]['primitives']:
   if pr.get('mode',4)!=4:continue
   v=arr(pr['attributes']['POSITION']).astype(float);ix=arr(pr['indices']).ravel()if 'indices'in pr else np.arange(len(v));tt.append(v[ix].reshape(-1,3,3))
  mc[k]=np.concatenate(tt)if tt else np.empty((0,3,3))
 return mc[k]
tri=[];owners=[];targetTris={};group={'all':[],'sign':[],'entry':[],'side':[]};shell=[]
for i,o in enumerate(nodes):
 if 'mesh'not in o:continue
 q=mesh(o['mesh'])
 if not len(q):continue
 m=mat(i);v=q@m[:3,:3].T+m[:3,3];tri.append(v);owners.extend([i]*len(v));group['all'].append(v.reshape(-1,3));name=o.get('name','');role=prop(i,'facadeRole');sid=prop(i,'sourceOpeningId')or prop(i,'selectableId')
 if role in ('signage-glyph','signage-glyph-return','sign-band','sign-reveal'):group['sign'].append(v.reshape(-1,3))
 if sid=='opening-fictional-cafe-morning-light-entry':group['entry'].append(v.reshape(-1,3))
 if o.get('extras',{}).get('exteriorShellSolid')and o['extras'].get('shellEdgeIndex')==3:shell.append(i);group['side'].append(v.reshape(-1,3))
 if role=='signage-glyph' or (sid=='opening-fictional-cafe-morning-light-entry' and prop(i,'openingDoorLeaf')is True) or i in shell:
  targetTris[i]=v
T=np.concatenate(tri);own=np.array(owners);assert len(T)==191286 and len(shell)==43
def project(v):
 v=np.concatenate(v)if isinstance(v,list)else v;d=v-eye;z=d@fw;assert z.min()>.05;xy=np.column_stack((.5+.5*(d@right)/(z*hf),.5-.5*(d@up)/(z*vf)));return {'box':np.array([xy.min(0),xy.max(0)]).tolist(),'minDepthM':float(z.min()),'widthFraction':float(xy[:,0].max()-xy[:,0].min())}
g={k:project(v)for k,v in group.items()};assert all(min(x['box'][0])>=.06 and max(x['box'][1])<=.94 for x in g.values()) and .70<=g['all']['widthFraction']<=.90 and g['sign']['widthFraction']>=.55 and g['entry']['widthFraction']>=.12 and g['side']['widthFraction']>=.10
# Finite exact raw surface first-hit. Geometry candidate points chosen without rendered RGB: largest front face triangle per glyph and each door leaf; side shell six representative depth positions.
v0=T[:,0];e1=T[:,1]-v0;e2=T[:,2]-v0
def ray(e,d,maxdist=1000):
 pv=np.cross(d,e2);det=np.einsum('ij,ij->i',e1,pv);good=abs(det)>1e-10;inv=np.zeros_like(det);inv[good]=1/det[good];tv=e-v0;u=np.einsum('ij,ij->i',tv,pv)*inv;q=np.cross(tv,e1);v=np.einsum('ij,j->i',q,d)*inv;t=np.einsum('ij,ij->i',e2,q)*inv;valid=good&(u>=-1e-9)&(v>=-1e-9)&(u+v<=1+1e-9)&(t>1e-6)&(t<=maxdist)
 if not np.any(valid):return None
 i=int(np.argmin(np.where(valid,t,np.inf)));ni=int(own[i]);o=nodes[ni];return {'node':ni,'name':o.get('name'),'role':prop(ni,'facadeRole'),'sourceOpeningId':prop(ni,'sourceOpeningId'),'shellEdgeIndex':o.get('extras',{}).get('shellEdgeIndex'),'pointM':(e+d*t[i]).tolist(),'distanceM':float(t[i])}
def surface(q,axis,side):
 w=q[:,:,axis];ext=w.max()if side>0 else w.min();sel=np.all((side*(ext-w))<.001,axis=1);t=q[sel];assert len(t)>0;ar=np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1);return t[np.argmax(ar)].mean(0)
rays=[];sideCandidates=[]
for i,q in targetTris.items():
 if i in shell:
  x=surface(q,0,-1);sideCandidates.append((i,x));continue
 x=surface(q,2,1);d=x-eye;L=float(np.linalg.norm(d));hit=ray(eye,d/L,L+.03);assert hit
 cat='sign'if prop(i,'facadeRole')=='signage-glyph'else'entry';ok=hit['node']==i or (cat=='sign'and hit['role']in ('signage-glyph','signage-glyph-return'))or(cat=='entry'and hit['sourceOpeningId']=='opening-fictional-cafe-morning-light-entry')
 rays.append({'group':cat,'targetNode':i,'targetPointM':x.tolist(),'hit':hit,'targetRoleVisible':bool(ok)})
for z in [-5,-3,-1,1,3,5]:
 i,x=min(sideCandidates,key=lambda v:abs(v[1][2]-z)+abs(v[1][1]-1.4)*.4);d=x-eye;L=float(np.linalg.norm(d));hit=ray(eye,d/L,L+.03);assert hit
 # side actual first-hit X position and depth, not a generic foreground object or front plane.
 q=np.array(hit['pointM']);ok=q[0]<-4.3 and q[2]<5.4 and (hit['shellEdgeIndex']==3 or hit['role']in ('glazing','bay-panel','assembly-spandrel','assembly-reveal','assembly-frame-jamb','assembly-frame-head','assembly-frame-sill','assembly-gasket','envelope-plinth','plinth','corner-closure'))
 rays.append({'group':'side','targetNode':i,'targetPointM':x.tolist(),'hit':hit,'targetRoleVisible':bool(ok)})
counts={k:sum(q['targetRoleVisible']for q in rays if q['group']==k)for k in ['sign','entry','side']};assert sum(q['group']=='sign'for q in rays)==12 and sum(q['group']=='entry'for q in rays)==2
depth=[q['hit']['pointM'][2]for q in rays if q['group']=='side'and q['targetRoleVisible']]
gates={'allSourceFraming':True,'signGlyphFinite':counts['sign']==12,'entryLeafFinite':counts['entry']==2,'sideDepthFinite':counts['side']>=4 and max(depth)-min(depth)>=5,'noSiteTargetOcclusionHalfspace':all(q['hit']['pointM'][1]>-.012 for q in rays),'fixedEyeHeight':eye[1]==1.62}
# nearest whole source AABB, context all top<=-12, near 0.35 corners above context.
B=np.array(json.loads(st.read_text())['rawAllBoundsMm'])/1000;nearest=float(np.linalg.norm(np.maximum(np.maximum(B[0]-eye,eye-B[1]),0)));near=[eye+.35*(fw+a*hf*right+b*vf*up)for a,b in itertools.product([-1,1],repeat=2)]
gates['clearance']=nearest>=.35 and min(q[1]for q in near)>-.012
rec={'terminal':'PASS_SITE3_OBLIQUE40_RAW_CAMERA_REFERENCE_ONLY'if all(gates.values())else'HOLD_SITE3_OBLIQUE40_RAW_CAMERA_REFERENCE','gates':{k:bool(v)for k,v in gates.items()},'pose':pose,'sourceGLBSHA':h(raw),'historicalSite3ReceiptSHA':h(old/'receipt.json'),'historicalSite3ImageSHA':h(old/'B.png'),'siteDescriptorSHA':h(site),'rawSourceTriangles':len(T),'leftShellCells':len(shell),'sourceProjection':g,'rawFiniteRays':rays,'visibleCounts':counts,'visibleSideDepthSpanM':max(depth)-min(depth),'sourceAabbEyeClearanceM':nearest,'nearMinFLM':min(q[1]for q in near),'frontalAngleDegrees':math.degrees(math.atan(abs(eye[0])/(eye[2]-5.75))),'scope':'static raw geometric camera-only, not actual Blender/appearance/physical site or video; prior visual HOLD preserved'}
(D/'static.json').write_text(json.dumps(rec,indent=2,default=lambda x:x.item())+'\n');(D/'pose.json').write_text(json.dumps(pose,indent=2)+'\n');print(rec['terminal'],gates,counts,g,rec['visibleSideDepthSpanM'])
