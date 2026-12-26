"""Frozen CPU screen oracle. No raster data, no renderer, no actual-light permission.
25 subpixel samples classify source geometry, not exact GPU AA. Keep uncertainty.
"""
from pathlib import Path
import argparse,hashlib,json,math,struct
import numpy as np
from PIL import Image
P=argparse.ArgumentParser();P.add_argument('--root',required=True,type=Path);P.add_argument('--source',required=True,type=Path);P.add_argument('--m10-receipt',required=True,type=Path);P.add_argument('--out',required=True,type=Path);a=P.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
assert sha(a.m10_receipt)=='9d6fd86c22fa26087b113c1171b391cb3b8aa2957aae0f4cb482e95ec7b1073c'
old=json.loads(a.m10_receipt.read_text())['proof'];s=json.loads(a.source.read_text());camera=s['camera'];W,H=s['width'],s['height']
assert (W,H)==(960,540) and s['inputSHA']=='37403ad3b724d9d1215e4c2f455176d6d8be8d70c04b0bbd3b5b36706b89f2ac'
assert s['sourceUnchanged'] and not s['rendererAllocated'] and not s['lightAllocated']
assert s['rowCount']==17 and s['triangleCount']==896 and [x['role'] for x in s['rows']]==old['allocated']['B']['roles']
assert camera['eye']==old['camera']['eye'] and camera['matrixWorld']==old['camera']['matrixWorld'] and camera['projection']==old['camera']['projection']
assert camera['matrixWorld'][:12]==[1,0,0,0,0,1,0,0,0,0,1,0]
O=np.array(camera['eye']);PX,PY=camera['projection'][0],camera['projection'][5];NEAR,FAR=camera['near'],camera['far'];assert 0<NEAR<FAR<=100
L=np.array(s['lig']['emitter']);target=np.array(s['lig']['aim']);axis=(target-L)/np.linalg.norm(target-L)
assert np.array_equal(L,[5.3,3.3845,10]) and np.array_equal(target,[5.3,1.8845,10.9]);assert s['lig']['rangeMm']==2250 and s['lig']['halfAngleDeg']==20 and s['lig']['relativeIntensity']==35 and s['lig']['colorHex']=='#fff5e9'
R=2.25;COS=math.cos(math.radians(20));TIE=1e-5;EPS=1e-8
# Independently decode exact registered Far bytes, compare raw geometry for every role.
raw={};assets=[
 ('authored-bl007','storeexpress-61-830-2-1-white-cutaway-h900-reference-v0.1.0-far.glb','7c017e1125ccaf7f0e663d959675a641accf9cbfc354e3693bc18832323e83c1',496,[4.8,1.2345,10.3]),
 ('authored-bl004','storeexpress-61-26-5-1-white-board-single-v0.1.0-far.glb','f48ddae2314eb708f4b21d6e6efef4bae4f31b1bb3c8fa9894f8363ff3b70bba',340,[6.113,1.2345,9.589])]
for fid,f,h,n,center in assets:
 p=a.root/'src/assets/builtin'/f;assert sha(p)==h
 b=p.read_bytes();magic,version,total,jl,jkind=struct.unpack_from('<5I',b);assert (magic,version,total,jkind)==(0x46546c67,2,len(b),0x4e4f534a)
 j=json.loads(b[20:20+jl]);bl,bt=struct.unpack_from('<2I',b,20+jl);assert bt==0x004e4942 and 28+jl+bl==len(b);buf=b[28+jl:]
 assert all(not any(k in node for k in ('matrix','translation','scale','rotation')) for node in j['nodes'])
 def get(i,typ,dt,arity):
  q=j['accessors'][i];v=j['bufferViews'][q['bufferView']];dtype=np.dtype(dt)
  assert q['type']==typ and not q.get('sparse') and not q.get('normalized') and v.get('byteStride',dtype.itemsize*arity)==dtype.itemsize*arity
  return np.frombuffer(buf,dtype=dtype,count=q['count']*arity,offset=v.get('byteOffset',0)+q.get('byteOffset',0)).astype(float)
 nt=0
 for m in j['meshes']:
  assert len(m['primitives'])==1;p=m['primitives'][0];mat=j['materials'][p['material']];assert mat['doubleSided'] and mat.get('alphaMode','OPAQUE')=='OPAQUE'
  pos=get(p['attributes']['POSITION'],'VEC3','<f4',3);norm=get(p['attributes']['NORMAL'],'VEC3','<f4',3);idx=get(p['indices'],'SCALAR','<u2',1)
  raw['fixture-reference:'+fid+':'+mat['name']]=(pos,norm,idx,np.array(center),h)
  nt+=len(idx)//3
 assert nt==n
assert len(raw)==8
TR=[];VN=[];RO=[];SIDE=[];names=[];pbr=[];offset=[]
for i,row in enumerate(s['rows']):
 role=row['role'];names.append(role);pos=np.array(row['positions']);idx=np.array(row['indices'],int);M=np.array(row['matrixWorld']).reshape(4,4,order='F')
 assert len(idx)%3==0 and np.all(np.isfinite(pos)) and min(idx)>=0 and max(idx)<len(pos)//3
 assert not row['castShadow'] and not row['receiveShadow']
 if role in raw:
  rp,rn,ri,center,h=raw[role];assert np.array_equal(pos,rp) and np.array_equal(np.array(row['normals']),rn) and np.array_equal(idx,ri) and np.max(abs(M[:3,3]-center))<1e-12 and np.array_equal(M[:3,:3],np.eye(3)) and row['sourceSha256']==h
  assert row['material']=='MeshStandardMaterial' and row['side']==2 and not row['polygonOffset']
  pbr.append(i)
 else:
  assert row['material']=='MeshBasicMaterial' and row['side']==0 and np.array_equal(M,np.eye(4));assert row['polygonOffset']==(role=='sign-overlay')
 P0=pos.reshape(-1,3)@M[:3,:3].T+M[:3,3]
 verts=P0[idx.reshape(-1,3)];TR.extend(verts);RO.extend([i]*len(verts));SIDE.extend([row['side']]*len(verts));offset.extend([row['polygonOffset']]*len(verts))
 if row['normals'] is not None:
  norm=np.array(row['normals']).reshape(-1,3)@M[:3,:3].T
  VN.extend(norm[idx.reshape(-1,3)])
 else:
  v=np.cross(verts[:,1]-verts[:,0],verts[:,2]-verts[:,0]);v/=np.linalg.norm(v,axis=1)[:,None];VN.extend(np.repeat(v[:,None,:],3,axis=1))
T=np.array(TR);N=np.array(VN);roles=np.array(RO);side=np.array(SIDE);offs=np.array(offset);A=T[:,0];E1=T[:,1]-A;E2=T[:,2]-A
assert T.shape==(896,3,3) and np.isfinite(N).all() and np.all(np.linalg.norm(np.cross(E1,E2),axis=1)>1e-12)
# Independent spatial ray class, exact source geometry; conservative fixed thresholds.
def ray(origin,dirs,tri):
 p=np.cross(dirs,E2[tri]);d=p@E1[tri];delta=origin-A[tri]
 with np.errstate(divide='ignore',invalid='ignore'):
  u=(p@delta)/d;q=np.cross(delta,E1[tri]);v=(dirs@q)/d;t=(E2[tri]@q)/d
 ok=(abs(d)>1e-11)&(u>=-EPS)&(v>=-EPS)&(u+v<=1+EPS)
 return ok,t,u,v,d
def box_pixels(tri):
 v=T[tri]-O
 z=-v[:,2]
 if z.max()<NEAR or z.min()>FAR:return None
 if z.min()<=NEAR:return 0,W,0,H # conservative near-plane triangle
 xy=np.stack([(v[:,0]*PX/z+1)*W/2,(1-v[:,1]*PY/z)*H/2],1)
 # one full pixel outward for all real AA locations, not estimated after B.
 l=max(0,math.floor(xy[:,0].min())-1);r=min(W,math.ceil(xy[:,0].max())+1);t=max(0,math.floor(xy[:,1].min())-1);b=min(H,math.ceil(xy[:,1].max())+1)
 return (l,r,t,b) if l<r and t<b else None
boxes=[box_pixels(i)for i in range(len(T))]
# Conservative possible-change outside control. Any native triangle intersecting
# the already admitted cone AABB gets its full projected bound; never shrink from B.
lo=np.array(s['lig']['coneBounds']['min']);hi=np.array(s['lig']['coneBounds']['max']);outside=np.ones((H,W),bool)
for i,box in enumerate(boxes):
 if box and roles[i] in pbr and np.all(T[i].min(0)<=hi+EPS) and np.all(T[i].max(0)>=lo-EPS):
  l,r,t,b=box;outside[t:b,l:r]=False
# Codes: background/flat, native outside cone, positive front/source first hit,
# occluded, backface, uncertain. Stable means all 25 samples same class+role.
BG,OUT,POS,OCC,BACK,UNKNOWN=range(6)
def classify(sx,sy):
 depth=np.full((H,W),np.inf);hit=np.full((H,W),-1,int);uu=np.zeros((H,W));vv=np.zeros((H,W));back=np.zeros((H,W),bool);amb=np.zeros((H,W),bool)
 for i,box in enumerate(boxes):
  if not box:continue
  l,r,t,b=box;Y,X=np.mgrid[t:b,l:r];D=np.stack([((X+sx)*2/W-1)/PX,(1-(Y+sy)*2/H)/PY,-np.ones_like(X,dtype=float)],-1)
  shape=X.shape;ok,dd,u,v,det=ray(O,D.reshape(-1,3),i)
  ok=ok.reshape(shape)&(dd.reshape(shape)>=NEAR-EPS)&(dd.reshape(shape)<=FAR+EPS)&((det.reshape(shape)>0)|(side[i]==2))
  dd=dd.reshape(shape);u=u.reshape(shape);v=v.reshape(shape)
  dz=depth[t:b,l:r];hz=hit[t:b,l:r];az=amb[t:b,l:r];delta=np.where(ok,dd,0)-dz
  tied=ok&(abs(delta)<=TIE)&(hz>=0)
  # Equal-depth role/triangle or polygon-offset ambiguity remains unknown.
  az[tied]=True
  better=ok&(delta<-TIE)
  dz[better]=dd[better];hz[better]=i;az[better]=False
  uu[t:b,l:r][better]=u[better];vv[t:b,l:r][better]=v[better];back[t:b,l:r][better]=det.reshape(shape)[better]<0
 codes=np.full((H,W),BG,np.uint8);rids=np.full((H,W),-1,int);valid=hit>=0;rids[valid]=roles[hit[valid]];codes[amb]=UNKNOWN
 native=valid&np.isin(rids,pbr)&~amb
 yy,xx=np.nonzero(native);tri=hit[yy,xx];u=uu[yy,xx];v=vv[yy,xx];D=np.stack([((xx+sx)*2/W-1)/PX,(1-(yy+sy)*2/H)/PY,-np.ones_like(xx,dtype=float)],1);P0=O+depth[yy,xx,None]*D
 dif=P0-L;dist=np.linalg.norm(dif,axis=1);unit=dif/dist[:,None];cos=unit@axis
 norm=(N[tri,0]*(1-u-v)[:,None]+N[tri,1]*u[:,None]+N[tri,2]*v[:,None]);norm/=np.linalg.norm(norm,axis=1)[:,None];norm*=np.where(back[yy,xx],-1,1)[:,None]
 normaldot=-(norm*unit).sum(1);inside=(dist<R-TIE)&(cos>COS+1e-6);boundary=(abs(dist-R)<=TIE)|(abs(cos-COS)<=1e-6)
 labels=np.full(len(tri),OUT,np.uint8);labels[boundary]=UNKNOWN;labels[inside&(normaldot<0)]=BACK;labels[inside&(abs(normaldot)<=1e-6)]=UNKNOWN
 front=inside&(normaldot>1e-6);labels[front]=POS;ids=np.nonzero(front)[0]
 # Any represented opaque surface strictly before target is an independent
 # source blocker. Both primitive sides considered for occlusion, no claim hardware.
 blocked=np.zeros(len(ids),bool)
 for k in range(len(T)):
  ok,d,*_=ray(L,unit[ids],k);blocked|=ok&(d>EPS)&(d<dist[ids]-TIE)
 labels[ids[blocked]]=OCC
 codes[yy,xx]=labels
 return codes,rids
# Full 25-point lattice, fixed before actual B; no screen image imported.
first=None;stable=np.ones((H,W),bool);samples={}
for sy in [.1,.3,.5,.7,.9]:
 for sx in [.1,.3,.5,.7,.9]:
  c,r=classify(sx,sy);pair=np.stack([c.astype(int),r],-1)
  samples[f'{sx},{sy}']={str(k):int(np.count_nonzero(c==k))for k in range(6)}
  if first is None:first=pair
  else:stable&=np.all(first==pair,axis=-1)
stable&=first[:,:,0]!=UNKNOWN
# Strict conservative outside control must contain no sampled POS.
assert not np.any(outside&stable&(first[:,:,0]==POS))
core=np.where(stable,first[:,:,0],UNKNOWN).astype(np.uint8)
rolecounts={name:{str(k):int(np.count_nonzero(stable&(first[:,:,1]==i)&(core==k)))for k in range(6)}for i,name in enumerate(names)}
positive=int(np.count_nonzero(stable&(core==POS)&np.isin(first[:,:,1],[i for i,n in enumerate(names)if n in ('fixture-reference:authored-bl007:white_paper','fixture-reference:authored-bl007:white_melamine')])))
occ=int(np.count_nonzero(stable&(core==OCC)));backcount=int(np.count_nonzero(stable&(core==BACK)))
a.out.mkdir(exist_ok=False,parents=True)
np.savez_compressed(a.out/'pre-B-frozen-masks.npz',core=core,role=first[:,:,1],stable=stable,conservativeOutside=outside)
palette=np.array([[60,69,78],[100,115,125],[53,221,168],[235,94,77],[226,183,70],[120,85,155]],np.uint8)
Image.fromarray(palette[core]).save(a.out/'computed-screen-classes.png')
result={'status':'CPU_SCREEN_DIAGNOSTIC_READY_ONLY' if positive>0 and occ>0 else 'PRE_B_HOLD_INADEQUATE_ROI','scope':'CPU known-source camera samples only. No renderer/real shadows/photometry, no B permission. Existing flat materials and unshadowed lamp are insufficient for practical illumination.','sourceSHA':sha(a.source),'priorCameraReceiptSHA':sha(a.m10_receipt),'authSourceRoles':names,'triangleCount':len(T),'sampleOffsets':[.1,.3,.5,.7,.9],'sampleCounts':samples,'stableRoleCounts':rolecounts,'stablePositiveWhitePaperMelamine':positive,'stableOccluded':occ,'stableBackface':backcount,'stablePixels':int(stable.sum()),'outsideConservativePixels':int(outside.sum()),'maskSHA':sha(a.out/'pre-B-frozen-masks.npz'),'computedPNG_SHA':sha(a.out/'computed-screen-classes.png'),'rendererAllocated':False,'lightAllocated':False,'actualIllumination':'HOLD','actualViewerRequired':True,'BAllowed':False,'whyBDisabled':'No validated shadow/material response under unchanged M10 resource budget; only source-class map ready.','palette':{'gray':'flat/background/outside','teal':'source first hit-facing','red':'source occluded','yellow':'backface','purple':'sample disagreement/ambiguous'}}
(a.out/'receipt.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({k:result[k] for k in ('status','stablePositiveWhitePaperMelamine','stableOccluded','stableBackface','outsideConservativePixels','BAllowed')}))
