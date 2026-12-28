#!/usr/bin/env python3
"""Independent GLB byte/geometry/role gate for source-limited FYY56024K OFF body; no Blender."""
import json,struct,hashlib,argparse,math
from pathlib import Path
import numpy as np
SPEC='3adfe80135b92d0fc591175d060238ad0cd112fce5e16326bf2f85ceb5142774'
GEN='d15839e4ba385e1bc9c52930040e5f4d2f2af2a298169ce7ae9c6c398fbb76c0'
ROLES=['Body_Aluminum_Curved_Wings_OFF','Ends_ABS_Silver_OFF','Lower_Steel_Louver_OFF_reference','Lower_Opal_OFF_reference','Upper_Prism_OFF_reference']
MATS=['silver_aluminum_body_off','silver_abs_ends_off','silver_steel_louver_off','opal_lower_off_reference','prism_upper_off_reference']
def need(v,m):
 if not v:raise ValueError(m)
def sha(b):return hashlib.sha256(b).hexdigest()
def matrix(n):
 if 'matrix'in n:return np.array(n['matrix']).reshape(4,4).T
 t=np.array(n.get('translation',[0,0,0]));x,y,z,w=n.get('rotation',[0,0,0,1]);s=np.array(n.get('scale',[1,1,1]));R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]);m=np.eye(4);m[:3,:3]=R*s;m[:3,3]=t;return m
def read(path,lod,budget):
 b=path.read_bytes();need(len(b)<=1048576 and b[:4]==b'glTF' and struct.unpack_from('<II',b,4)==(2,len(b)),'glb header and budget');n,k=struct.unpack_from('<II',b,12);need(k==0x4e4f534a,'json chunk');g=json.loads(b[20:20+n]);nn,kk=struct.unpack_from('<II',b,20+n);bb=b[28+n:28+n+nn];need(kk==0x004e4942 and 28+n+nn==len(b),'bin chunk')
 need('KHR_lights_punctual'not in g.get('extensionsUsed',[])and 'KHR_lights_punctual'not in g.get('extensions',{})and not g.get('images'),'no light or copied texture')
 need(sorted(m.get('name')for m in g['materials'])==sorted(MATS),'five exact material identities')
 for m in g['materials']:
  need(all(x==0 for x in m.get('emissiveFactor',[0,0,0])) and 'emissiveTexture'not in m and 'KHR_materials_emissive_strength'not in m.get('extensions',{})and m.get('alphaMode','OPAQUE')=='OPAQUE','static opaque OFF all materials')
 def acc(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];dt=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]);k={'SCALAR':1,'VEC3':3}[a['type']];off=v.get('byteOffset',0)+a.get('byteOffset',0);return np.ndarray((a['count'],k),dtype=dt,buffer=bb,offset=off,strides=(v.get('byteStride',dt.itemsize*k),dt.itemsize)).copy()
 tri=[];rolelist=[];draw=0;roles={}
 def rec(i,m):
  nonlocal draw
  n=g['nodes'][i];m=m@matrix(n)
  if 'mesh'in n:
   r=n.get('extras',{}).get('physicalRoleReference');need(r in ROLES and r not in roles and n['extras']['staticOff'] is True and n['extras']['installationVerified'] is False,'role and OFF identity');roles[r]=0
   p=g['meshes'][n['mesh']]['primitives'];need(len(p)==1 and p[0].get('mode',4)==4 and g['materials'][p[0]['material']]['name']==MATS[ROLES.index(r)],'exact primitive/role/material')
   for q in p:
    a=acc(q['attributes']['POSITION']).astype(float);need(np.isfinite(a).all(),'finite vertices');a=a@m[:3,:3].T+m[:3,3];ii=acc(q['indices']).ravel().reshape(-1,3);need(ii.max()<len(a),'indices valid');tt=a[ii];need((np.linalg.norm(np.cross(tt[:,1]-tt[:,0],tt[:,2]-tt[:,0]),axis=1)>1e-14).all(),'nondegenerate triangles');tri.append(tt);rolelist.extend([r]*len(tt));roles[r]+=len(tt);draw+=1
  for c in n.get('children',[]):rec(c,m)
 for i in g['scenes'][g.get('scene',0)]['nodes']:rec(i,np.eye(4))
 t=np.concatenate(tri);need(set(roles)==set(ROLES)and draw==5 and len(t)<=budget,'exact 5 roles/draws and LOD triangle budget');lo=t.min(axis=(0,1));hi=t.max(axis=(0,1));need(np.max(np.abs(lo-[-.578,0,-.134]))<=1e-6 and np.max(np.abs(hi-[.578,.061,.134]))<=1e-6,'exact GLTF Y-up envelope')
 v=t[:,0];a=t[:,1]-v;c=t[:,2]-v
 def hit(o,d):
  o=np.array(o);d=np.array(d);p=np.cross(d,c);det=np.sum(a*p,axis=1);ok=np.abs(det)>1e-12;inv=np.divide(1.,det,out=np.zeros_like(det),where=ok);s=o-v;u=inv*np.sum(s*p,axis=1);q=np.cross(s,a);w=inv*np.sum(d*q,axis=1);dis=inv*np.sum(q*c,axis=1);ok&=(u>=-1e-9)&(w>=-1e-9)&(u+w<=1+1e-9)&(dis>1e-7);j=np.where(ok)[0];need(len(j)>0,'expected geometry ray hit');i=j[np.argmin(dis[j])];return rolelist[i],float(dis[i])
 rays=[]
 if lod!='far':
  for i in range(-17,18):
   x=31.6*i/1000;r,d=hit([x,-.005,0],[0,1,0]);need(r==ROLES[2]and abs(d-.005)<=1e-6,'actual louver blade geometry');rays.append({'bladeIndex':i,'role':r,'distance':d})
  for i in range(-17,17):
   x=31.6*(i+.5)/1000;r,d=hit([x,-.005,0],[0,1,0]);need(r==ROLES[3]and abs(d-.013)<=1e-6,'actual true gap to lower OFF optic');rays.append({'gapIndex':i,'role':r,'distance':d})
 else:
  r,d=hit([0,-.005,0],[0,1,0]);need(r==ROLES[2]and abs(d-.005)<=1e-6,'explicit far louver proxy');rays.append({'farOnlyProxy':True,'role':r,'distance':d})
 for x in (-.28,.28):
  r,d=hit([x,.066,0],[0,-1,0]);need(r==ROLES[4]and abs(d-.005)<=1e-6,'actual upper separate OFF optic');rays.append({'upperRefX':x,'role':r,'distance':d})
 for x,di in [(-.585,1),(.585,-1)]:
  r,d=hit([x,.035,0],[di,0,0]);need(r==ROLES[1]and abs(d-.007)<=1e-6,'actual endcap');rays.append({'endRefX':x,'role':r,'distance':d})
 return {'lod':lod,'sha256':sha(b),'bytes':len(b),'triangles':len(t),'draws':draw,'boundsGltfM':[lo.tolist(),hi.tolist()],'roles':roles,'actualRoleRays':rays,'scope':'provisional partial body geometry; not stock louver count/optical verification'}
def main():
 p=argparse.ArgumentParser();p.add_argument('--spec',type=Path,required=True);p.add_argument('--generator',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args();need(sha(a.spec.read_bytes())==SPEC and sha(a.generator.read_bytes())==GEN,'exact source/generator');old=json.loads((a.out/'generation-receipt.json').read_bytes());need(old['sourceSpecSha256']==SPEC and old['generatorSha256']==GEN,'generator receipt exact');res=[]
 for lod,budget in [('near',12000),('mid',3000),('far',500)]:
  r=read(a.out/(lod+'.glb'),lod,budget);before=next(q for q in old['rows']if q['lod']==lod);need(r['sha256']==before['glbSha256'] and r['triangles']==before['trianglesBlender'],'generator raw SHA/count parity');res.append(r)
 print(json.dumps({'terminal':'FYY56024K_OFF_BODY_RAW_REFERENCE_PASS_ONLY','sourceSpecSha256':SPEC,'generatorSha256':GEN,'rows':res,'registration':False,'qualityAdmission':False,'appearance':'HOLD_EXACT_APPROVED_DRAWING_MISSING','photometry':'UNKNOWN','installationVerified':False},indent=2))
if __name__=='__main__':main()
