"""Independent upper-canopy PLANT3 from PLANT2 HOLD, source only."""
import pathlib,json,hashlib,math,collections, numpy as np
D=pathlib.Path(__file__).parent;P=pathlib.Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
OLD=P('/tmp/east-court-PLANT1-source/static.json');assert H(OLD)=='531f88c2717e41fdb2dec5be4f5f05ee3aa2a378659ec9d0ecd88d1aba603b4d'
HOLD2=P('/tmp/east-court-PLANT2-source/static.json');assert H(HOLD2)=='902ee956ab447fa5a6e71424a168cf836371d948ae43ff0d599b240f7ba0a04f' and json.loads(HOLD2.read_text())['terminal']=='HOLD_PLANT2_STATIC_FULLNESS'
S=json.loads(OLD.read_text());assert all(H(p)==h for p,h in S['sourcePins'].items())
actual=P('/tmp/east-court-PLANT1-studio-render-actual/receipt.json');actualP=P('/tmp/east-court-PLANT1-studio-render-actual/studio-preflight.json');assert H(actualP)=='e7289704de20710bb2aa98bd5bf96b904b6b90b1163a72266a78bf0d183a2740'
A=json.loads(actual.read_text());assert A['terminal']=='PLANT1_ISOLATED_STUDIO_IMAGES_CAPTURED_VISUAL_REVIEW_REQUIRED'
for q in A['frames']:assert H(actual.parent/q['path'])==q['sha256']
centers=S['centersNativeMmAndStemHeight'];roles={q['role'].split('plant1-')[1]:{'v':[],'t':[],'parts':[],'material':q['material']}for q in S['roles']}
env=[]
for i in range(6):
 q=np.array([q['boundsNativeMm']for x in S['roles']for q in x['parts']if q['tag'].startswith(f'plant{i}-')]);env.append([q[:,0].min(0),q[:,1].max(0)])
def unit(x):return x/np.linalg.norm(x)
def add(k,v,t,tag,i=None):
 q=roles[k];p=np.array(v,float);T=np.array(t,int);n=len(q['v']);assert np.min(np.linalg.norm(np.cross(p[T[:,1]]-p[T[:,0]],p[T[:,2]]-p[T[:,0]]),axis=1))>1e-5
 lo,hi=p.min(0),p.max(0)
 if i is not None:assert np.all(lo>=env[i][0]-1e-7)and np.all(hi<=env[i][1]+1e-7),(tag,lo,hi,env[i])
 q['v']+=p.tolist();q['t']+=(T+n).tolist();q['parts'].append({'tag':tag,'start':n,'vertices':len(p),'triangles':len(T),'boundsNativeMm':[lo.tolist(),hi.tolist()]})
# preserve soil exactly (native conversion + winding from old).
soil=next(q for q in S['roles']if q['role'].endswith('-soil'));v=np.array(soil['verticesGltfMm']);v=np.stack([v[:,0]+4500,v[:,2]+5750,v[:,1]],1);add('soil',v,np.array(soil['triangles'])[:,[0,2,1]],'bed')
def stem(i,tag,pts,radii):
 V=[];T=[]
 for k,(p,r)in enumerate(zip(pts,radii)):
  # For primary root/curved stems use horizontal rings; all other branches tangent rings.
  if tag.endswith('-primary') or k==0:
   u=np.array([1.,0,0]);v=np.array([0.,1,0])
  else:
   tangent=unit(pts[-1]-pts[0]);u=unit(np.cross(tangent,np.array([0.,0,1])));v=unit(np.cross(tangent,u))
  for j in range(6):
   a=2*math.pi*j/6;V.append(p+r*(u*math.cos(a)+v*math.sin(a)))
 for k in range(len(pts)-1):
  for j in range(6):
   a,b,c,d=k*6+j,k*6+(j+1)%6,(k+1)*6+(j+1)%6,(k+1)*6+j;T.extend([(a,b,c),(a,c,d)])
 last=6*(len(pts)-1);T.extend((0,j+1,j)for j in range(1,5));T.extend((last,last+j,last+j+1)for j in range(1,5))
 a,b,c=np.array(V)[np.array(T)[:,0]],np.array(V)[np.array(T)[:,1]],np.array(V)[np.array(T)[:,2]]
 if np.einsum('ij,ij->i',a,np.cross(b,c)).sum()<0:T=[(a,c,b)for a,b,c in T]
 ed=collections.Counter((a,b)for t in T for a,b in zip(t,t[1:]+t[:1]));assert all(v0==1 and ed[b,a]==1 for (a,b),v0 in ed.items())
 add('stem',V,T,tag,i)
def interp(pts,f):
 a=min(1,int(f*2));t=f*2-a;return pts[a]*(1-t)+pts[a+1]*t
def clip_offset(root,offset,i,pad=0):
 lo,hi=env[i];a=1.
 for j in range(3):
  if offset[j]>0:a=min(a,(hi[j]-pad-root[j])/offset[j])
  if offset[j]<0:a=min(a,(lo[j]+pad-root[j])/offset[j])
 return root+offset*max(0,min(1,a))
def leaf(i,tag,root,angle,length,width,pitch,roll,young):
 h=unit(np.array([math.cos(angle),math.sin(angle),pitch]));side=unit(np.cross([0,0,1],h));normal=unit(np.cross(h,side));side=unit(side*math.cos(roll)+normal*math.sin(roll));normal=unit(np.cross(h,side))
 # asymmetric oval/pointed blade with a folded central rib and downward tip, directional branch-defined orientation.
 offsets=np.array([[0,0,0],h*length*.28-side*width*.38-normal*3,h*length*.28+normal*5,h*length*.28+side*width*.43-normal*3,h*length*.67-side*width*.35-normal*3,h*length*.67+normal*4,h*length*.67+side*width*.31-normal*3,h*length-normal*length*.13])
 sc=1.
 for d in offsets:
  q=clip_offset(root,d,i);s=np.linalg.norm(q-root)/np.linalg.norm(d)if np.linalg.norm(d)>0 else 1;sc=min(sc,s)
 assert sc>=.38,(tag,sc)
 V=root+offsets*sc;T=[(0,1,2),(0,2,3),(1,4,5),(1,5,2),(2,5,6),(2,6,3),(4,7,5),(5,7,6)]
 add('leaf-young'if young else'leaf-deep',V,T,tag,i)
for i,(cx,cy,height) in enumerate(centers):
 root=np.array([cx,cy,-100.])
 for s in range(5):
  # staggered 5 primary branch directions, arch-like upper reach, irregular secondary branch angles.
  a=i*.673+s*2*math.pi/5+.19*math.sin(i+s*1.7);u=np.array([math.cos(a),math.sin(a),0.])
  q0=root+u*(9+4*math.sin(s+i));ht=height*(.90+.085*(.5+.5*math.sin(i*1.27+s*2.11)));reach=125+70*(.5+.5*math.cos(s*1.31+i))
  q1=q0+u*reach*.45+np.array([0,0,ht*.47]);q2=q0+u*reach+np.array([0,0,ht]);pts=[q0,q1,q2]
  stem(i,f'plant{i}-branch{s}-primary',pts,[8,4.6,2.2])
  # four trunk leaves varied by elevation and orientation.
  for k,f in enumerate([.25,.40,.62,.84]):
   rr=interp(pts,f);angle=a+(-1)**k*(.95+.15*math.sin(i+s+k));leaf(i,f'plant{i}-branch{s}-primary-leaf{k}',rr,angle,148+12*math.sin(i+s+k),72+8*math.cos(s+k),-.24+.40*math.sin(k*1.31+i),.34*math.sin(i+s+k), (i+s+k)%7==0)
  for b,f in enumerate([.34,.55,.86]):
   rr=interp(pts,f);theta=a+(-1)**(b+s)*(1.10+.35*math.sin(i+s+b*2.1));w=np.array([math.cos(theta),math.sin(theta),0.]);length=165+45*(.5+.5*math.cos(i*1.51+s+b))
   rise=65+65*math.sin(b+s*.9+i) if b<2 else 137+28*math.sin(s*.9+i);vv=w*length+np.array([0,0,rise]);tip=clip_offset(rr,vv,i,45 if b==2 else 65);mid=rr+(tip-rr)*.52+np.array([0,0,16]);branch=[rr,mid,tip];stem(i,f'plant{i}-branch{s}-lateral{b}',branch,[3.5,2.5,1.3])
   for k,t in enumerate([.15,.28,.43,.56,.69,.82]):
    lr=interp(branch,t);ang=theta+(-1)**k*(.65+(.35*math.sin(i+s+b+k)));pitch=.18*math.sin(i+s+b)+.45*math.sin(k*1.29+b);roll=.52*math.sin(k*1.01+s+i+b)
    leaf(i,f'plant{i}-branch{s}-lateral{b}-leaf{k}',lr,ang,155+23*math.sin(k+s+b+i),79+12*math.cos(i*.9+s+b+k),pitch,roll,(i+s+b+k)%7==0)
out=[]
for k,q in roles.items():
 V=np.array(q['v']);T=np.array(q['t']);gltf=np.stack([V[:,0]-4500,V[:,2],V[:,1]-5750],1)
 out.append({'role':'court-east-plant3-'+k,'material':q['material'],'verticesGltfMm':gltf.tolist(),'triangles':T[:,[0,2,1]].tolist(),'boundsNativeMm':[V.min(0).tolist(),V.max(0).tolist()],'parts':q['parts']})
assert next(q for q in out if q['role'].endswith('soil'))['verticesGltfMm']==soil['verticesGltfMm'] and next(q for q in out if q['role'].endswith('soil'))['triangles']==soil['triangles']
# Same exact source 54 axial witness, native triangle intersection.
def native_tri(roles):
 tri=[]
 for q in roles:
  if q['role'].endswith('soil'):continue
  v=np.array(q['verticesGltfMm']);v=np.stack([v[:,0]+4500,v[:,2]+5750,v[:,1]],axis=1);tri.extend(v[np.array(q['triangles'])])
 return np.array(tri)
tri=native_tri(out);triKinds=np.concatenate([np.full(len(q['triangles']),q['role'],dtype=object)for q in out if not q['role'].endswith('soil')])
def hit(y,z):
 A,B,C=tri[:,0],tri[:,1],tri[:,2];u=B-A;v=C-A;h=np.cross([1.,0,0],v);det=np.einsum('ij,ij->i',u,h);valid=abs(det)>1e-9;f=np.zeros_like(det);f[valid]=1/det[valid];s=np.array([9080.,y,z])-A;uu=f*np.einsum('ij,ij->i',s,h);q=np.cross(s,u);vv=f*q[:,0];d=f*np.einsum('ij,ij->i',v,q);ok=valid&(uu>=0)&(vv>=0)&(uu+vv<=1)&(d>=0);return (None,None) if not np.any(ok)else (float(d[ok].min()+9080),str(triKinds[np.where(ok)[0][np.argmin(d[ok])]]))
rays=[{**q,'plant3FirstXmm':h[0],'plant3FirstRole':h[1]}for q in S['rays']for h in [hit(q['stationMm'],q['flMm'])]];higher=[q for q in rays if q['flMm']>1250];lower=[q for q in rays if q['flMm']<=1250]
# Exact perspective-correct native scene source geometry raster proxy, 640x360 center rays, no images/selections.
poses=json.loads(actualP.read_text())['poses']
def raster(roles,p):
 W,H=640,360;depth=np.full((H,W),-np.inf);owner=np.zeros((H,W),np.uint8);e=np.array(p['eye']);f=unit(np.array(p['target'])-e);right=unit(np.cross(f,[0,0,1]));up=np.cross(right,f)
 for q in roles:
  v=np.array(q['verticesGltfMm'])[:,[0,2,1]]/1000;v[:,1]*=-1;d=v-e;z=d@f;assert np.min(z)>.35;inv=1/z;xy=np.stack([(.5+(d@right)/z*p['lens']/36)*W,(.5-(d@up)/z*p['lens']/36*16/9)*H],1);k=2 if 'leaf-'in q['role']else(1 if q['role'].endswith('stem')else 3)
  for t in np.array(q['triangles']):
   a,b,c=xy[t];lo=np.maximum(np.ceil(np.min([a,b,c],axis=0)-.5).astype(int),0);hi=np.minimum(np.floor(np.max([a,b,c],axis=0)-.5).astype(int),[W-1,H-1])
   if np.any(hi<lo):continue
   yy,xx=np.mgrid[lo[1]:hi[1]+1,lo[0]:hi[0]+1];u=b-a;v=c-a;det=u[0]*v[1]-u[1]*v[0]
   if abs(det)<1e-12:continue
   dx=xx+.5-a[0];dy=yy+.5-a[1];s=(dx*v[1]-dy*v[0])/det;t0=(u[0]*dy-u[1]*dx)/det;zz=(1-s-t0)*inv[t[0]]+s*inv[t[1]]+t0*inv[t[2]];sel=(s>=0)&(t0>=0)&(s+t0<=1)&(zz>depth[yy,xx]);depth[yy[sel],xx[sel]]=zz[sel];owner[yy[sel],xx[sel]]=k
 return {'leaf':int((owner==2).sum()),'stem':int((owner==1).sum()),'soil':int((owner==3).sum())}
measure={}
for k,p in poses.items():
 a=raster(S['roles'],p['pose']);b=raster(out,p['pose']);measure[k]={'PLANT1':a,'PLANT3':b,'leafCoverageRatio':b['leaf']/a['leaf'],'stemCoverageRatio':b['stem']/a['stem'],'oldLeafShareOfPlant':a['leaf']/(a['leaf']+a['stem']),'newLeafShareOfPlant':b['leaf']/(b['leaf']+b['stem'])}
counts={'triangles':sum(len(q['triangles'])for q in out),'stems':sum(len(q['parts'])for q in out if q['role'].endswith('stem')),'leaves':sum(len(q['parts'])for q in out if 'leaf-'in q['role']),'upperBlocked':sum(q['plant3FirstXmm']is not None for q in higher),'lowerHits':sum(q['plant3FirstXmm']is not None for q in lower)}
gates={'rootBedExact':True,'insideOriginalSixEnvelopes':True,'budget12000':counts['triangles']<=12000,'upper36Exact':len(higher)==36 and counts['upperBlocked']==0,'lowerViewGuard':5<=counts['lowerHits']<=12,'wholeLeafCover1p6':measure['whole']['leafCoverageRatio']>=1.6,'detailLeafCover1p6':measure['detail']['leafCoverageRatio']>=1.6,'leafShareBoth':all(q['newLeafShareOfPlant']>=.75 and q['newLeafShareOfPlant']>q['oldLeafShareOfPlant']for q in measure.values())}
R={'terminal':'PASS_PLANT3_STATIC_FULLNESS_REFERENCE_ONLY'if all(gates.values())else'HOLD_PLANT3_STATIC_FULLNESS','sourcePLANT1SHA':H(OLD),'sourcePriorPLANT2HOLD_SHA':H(HOLD2),'sourceActualPLANT1ReceiptSHA':H(actual),'sourceActualCamerasSHA':H(actualP),'sourcePins':S['sourcePins'],'originalSixEnvelopesNativeMm':[[a.tolist(),b.tolist()]for a,b in env],'centersNativeMmAndStemHeight':centers,'bedBoundsNativeMm':S['bedBoundsNativeMm'],'roles':out,'rays':rays,'counts':counts,'coverage':measure,'gates':gates,'scope':'new hypothetical CG-only differentiated upper crown geometry, same material roles/soil/root positions/envelopes; source raster proxy only, no actual render/optics/species/site/quality claim'}
(D/'static.json').write_text(json.dumps(R,ensure_ascii=False,separators=(',',':'))+'\n');print(R['terminal'],counts,measure,gates)
