#!/usr/bin/env python3
"""Independent raw GLB actual directed geometry/roles/rays, not physical assembly proof."""
import argparse,collections,hashlib,itertools,json,math,struct
from pathlib import Path
import numpy as np
P=Path;EPS=.001;SHA=lambda b:hashlib.sha256(b).hexdigest()
ID='storeexpress-61-779-13-1-pine-four-shelf-reference'
GEN='663b0a5c77556dfb449db04008cec6a683fedc3cebc6cedb95f4a37f82f128f8'
def need(v,m):
 if not v:raise ValueError(str(m))
def expected(lod):
 d={}
 def box(id,k,a,b):d[id]={'k':k,'kind':'box','a':np.array(a,float),'b':np.array(b,float),'tri':12}
 def cyl(id,k,a,b,r,n):d[id]={'k':k,'kind':'cyl','a':np.array(a,float),'b':np.array(b,float),'r':r,'n':n,'tri':4*n-4}
 n=12 if lod=='near'else 8
 for s,x in [('L',-435),('R',435)]:
  for f,y in [('F',-192.5),('B',192.5)]:
   box('post:'+s+f,'frame',[x-15,y-17.5,8],[x+15,y+17.5,1200])
   if lod=='far':box('foot:'+s+f,'foot',[x-11,y-11,0],[x+11,y+11,8])
   else:cyl('foot:'+s+f,'foot',[x,y,0],[x,y,8],11,n)
  for i in range(8):
   z=103+i*150
   if lod=='far':box(f'rung:{s}:{i}','frame',[x-6,-175,z-6],[x+6,175,z+6])
   else:cyl(f'rung:{s}:{i}','frame',[x,-175,z],[x,175,z],6,n)
 for i in range(4):
  z=285+300*i
  if lod=='far':box(f'shelf:{i}:slab','shelf',[-420,-175,z-16],[420,175,z])
  else:
   for j in range(8):
    low=-175+(350+4)*j/8
    box(f'shelf:{i}:slat:{j}','shelf',[-420,low,z-16],[420,low+40.25,z])
  for k,x,w in [('L',-426,30),('R',426,30)]+([]if lod=='far'else [('C',0,20)]):
   box(f'shelf:{i}:under:{k}','shelf',[x-w/2,-175,z-26],[x+w/2,175,z-16])
 for i,(z0,z1,y) in enumerate([(330,1030,188),(1030,330,194)]):
  cyl(f'brace:rod:{i}','steel',[-417,y,z0],[417,y,z1],2,{'near':10,'mid':6,'far':4}[lod])
  if lod!='far':
   box(f'brace:mount:{i}:L','steel',[-420,y-3,z0-3],[-419,y+3,z0+3])
   box(f'brace:mount:{i}:R','steel',[419,y-3,z1-3],[420,y+3,z1+3])
 return d
def mat(n):
 if 'matrix'in n:return np.asarray(n['matrix'],float).reshape((4,4),order='F')
 x,y,z,w=n.get('rotation',[0,0,0,1]);need(abs(x*x+y*y+z*z+w*w-1)<1e-5,'unit quaternion')
 q=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
 m=np.eye(4);m[:3,:3]=q@np.diag(n.get('scale',[1,1,1]));m[:3,3]=n.get('translation',[0,0,0]);return m
def glb(path):
 data=path.read_bytes();magic,ver,size=struct.unpack_from('<III',data);need(magic==0x46546c67 and ver==2 and size==len(data),'GLB header')
 n,t=struct.unpack_from('<II',data,12);need(t==0x4e4f534a,'JSON chunk');j=json.loads(data[20:20+n]);bn,bt=struct.unpack_from('<II',data,20+n);need(bt==0x004e4942 and 28+n+bn==len(data),'BIN chunk');raw=data[28+n:]
 def acc(i):
  a=j['accessors'][i];need('sparse'not in a and 'bufferView'in a and not a.get('normalized',False),'accessor format')
  v=j['bufferViews'][a['bufferView']];need(v.get('buffer',0)==0,'buffer index')
  dt=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]);k={'VEC3':3,'SCALAR':1}[a['type']];stride=v.get('byteStride',dt.itemsize*k);off=v.get('byteOffset',0)+a.get('byteOffset',0)
  need(off+(a['count']-1)*stride+k*dt.itemsize<=len(raw),'accessor bound')
  return np.ndarray((a['count'],k),dtype=dt,buffer=raw,offset=off,strides=(stride,dt.itemsize)).copy()
 names={'Pine frame, clear reference':'frame','Pine shelf, clear reference':'shelf','Metal X brace reference':'steel','Black adjuster proxy':'foot'}
 need(len(j['materials'])==4 and set(m['name']for m in j['materials'])==set(names),'exact materials')
 T=[];N=[];K=[];roots=[];seen=set();draw=0
 def visit(i,par):
  nonlocal draw
  need(i not in seen,'node uniqueness');seen.add(i);node=j['nodes'][i];w=par@mat(node);need(np.linalg.det(w[:3,:3])>0,'no reflections')
  if node.get('name')==ID:roots.append(node.get('extras',{}))
  if 'mesh'in node:
   for p in j['meshes'][node['mesh']]['primitives']:
    need(p.get('mode',4)==4 and 'NORMAL'in p['attributes'] and 'POSITION'in p['attributes'] and 'indices'in p,'triangles and normals')
    v=acc(p['attributes']['POSITION']).astype(float)@w[:3,:3].T+w[:3,3];v=v[:,[0,2,1]]*np.array([1000,-1000,1000])
    q=acc(p['attributes']['NORMAL']).astype(float)@np.linalg.inv(w[:3,:3]);q=q[:,[0,2,1]]*np.array([1,-1,1]);q/=np.linalg.norm(q,axis=1,keepdims=True)
    idx=acc(p['indices']).ravel().astype(int);need(len(idx)%3==0 and idx.min()>=0 and idx.max()<len(v),'index bounds')
    ii=idx.reshape(-1,3);T.extend(v[ii]);N.extend(q[ii]);K.extend([names[j['materials'][p['material']]['name']]]*len(ii));draw+=1
  for ch in node.get('children',[]):visit(ch,w)
 for i in j['scenes'][j.get('scene',0)]['nodes']:visit(i,np.eye(4))
 need(len(roots)==1 and roots[0]['sku']=='61-779-13-1' and roots[0]['supportSurface'] is False and roots[0]['standalone'] is True and roots[0]['mountVerified'] is False,'exact root reference flags')
 return np.array(T),np.array(N),K,draw,roots[0],data
def shape(q,t):
 v=t.reshape((-1,3));a=q['a'];b=q['b']
 if q['kind']=='box':return bool(np.all(np.minimum(abs(v-a),abs(v-b))<=EPS))
 axis=(b-a)/np.linalg.norm(b-a);p=(v-a)@axis;rad=np.linalg.norm(v-a-p[:,None]*axis,axis=1)
 return bool(np.all(np.minimum(abs(p),abs(p-np.linalg.norm(b-a)))<=EPS)and np.all(abs(rad-q['r'])<=EPS))
def cast(T,o,d,limit):
 o=np.asarray(o,float);d=np.asarray(d,float);d/=np.linalg.norm(d)
 e1=T[:,1]-T[:,0];e2=T[:,2]-T[:,0];h=np.cross(d,e2);det=np.einsum('ij,ij->i',e1,h);ok=abs(det)>1e-10;s=o-T[:,0];u=np.divide(np.einsum('ij,ij->i',s,h),det,out=np.zeros_like(det),where=ok);q=np.cross(s,e1);v=np.divide(q@d,det,out=np.zeros_like(det),where=ok);t=np.divide(np.einsum('ij,ij->i',e2,q),det,out=np.zeros_like(det),where=ok)
 m=ok&(u>=-1e-9)&(v>=-1e-9)&(u+v<=1+1e-9)&(t>EPS)&(t<=limit)
 return float(t[m].min())if m.any()else None
def audit(path,lod):
 T,N,K,draw,root,data=glb(path);D=expected(lod);need(draw==4 and len(T)==sum(x['tri']for x in D.values()),'exact triangle/draw count')
 need(root['lod']==lod and root['slatGapsActualInLod']==(lod!='far'),'LOD root flags')
 need(len(data)<=1048576 and len(T)<={'near':12000,'mid':3000,'far':500}[lod],'LOD budget')
 lo=T.reshape(-1,3).min(0);hi=T.reshape(-1,3).max(0);need(np.max(abs(lo-[-450,-210,0]))<=EPS and np.max(abs(hi-[450,210,1200]))<=EPS,'exact overall envelope')
 A=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);L=np.linalg.norm(A,axis=1);need(np.all(L>1e-8),'nondegenerate');U=A/L[:,None]
 dots=np.einsum('ij,ikj->ik',U,N);need(np.min(dots)>.999,'flat directed normal consistency')
 owners=collections.defaultdict(list);dups=set()
 for i,t in enumerate(T):
  z=tuple(sorted(tuple(x)for x in np.rint(t/EPS).astype('int64')));need(z not in dups,'duplicate/inverse directed triangle');dups.add(z)
  cand=[k for k,q in D.items()if q['k']==K[i]and shape(q,t)]
  need(len(cand)==1,('unique independent analytic role',i,cand));owners[cand[0]].append(i)
 rows=[]
 for k,q in D.items():
  ids=owners[k];need(len(ids)==q['tri'],('role triangle count',k,len(ids),q['tri']))
  t=T[ids];v=t.reshape(-1,3);cent=(q['a']+q['b'])/2;need(np.min(np.einsum('ij,ij->i',U[ids],t.mean(1)-cent))>0,('outward winding',k))
  edges=collections.Counter();directed=collections.Counter();verts=set()
  for tri in np.rint(t/EPS).astype('int64'):
   tt=[tuple(x)for x in tri];verts.update(tt)
   for a,b in zip(tt,tt[1:]+tt[:1]):edges[tuple(sorted((a,b)))]+=1;directed[(a,b)]+=1
  need(all(n==2 for n in edges.values())and all(n==1 and directed[(b,a)]==1 for (a,b),n in directed.items()),('closed manifold directed role',k))
  need(len(verts)==(8 if q['kind']=='box'else 2*q['n']),('exact role topology',k))
  bb=[v.min(0).tolist(),v.max(0).tolist()]
  if q['kind']=='box':need(np.max(abs(np.array(bb)-[q['a'],q['b']]))<=EPS,('role exact box bounds',k))
  rows.append({'id':k,'triangles':len(ids),'boundsMm':bb,'uniqueWeldedVertices':len(verts),'material':q['k']})
 contacts=[]
 for x,y in itertools.combinations(rows,2):
  a,b=np.array(x['boundsMm']),np.array(y['boundsMm']);o=np.minimum(a[1],b[1])-np.maximum(a[0],b[0]);need(np.min(o)<=EPS,('positive role AABB overlap',x['id'],y['id'],o.tolist()))
  if np.min(o)>=-EPS and np.count_nonzero(o>EPS)>=2:contacts.append([x['id'],y['id'],o.tolist()])
 # All positive-area AABB touching faces must belong to these declared role pair types.
 def allowed(a,b):
  pair={a.split(':')[0],b.split(':')[0]}
  if pair in ({'post','foot'},{'post','rung'},{'post','shelf'},{'post','brace'},{'rung','shelf'}):return True
  if pair=={'shelf'}:return a.split(':')[1]==b.split(':')[1] and ('under'in a or 'under'in b)
  return False
 need(all(allowed(x,y)for x,y,_ in contacts),'undeclared model contact')
 rays=[]
 for i in range(4):
  z=285+300*i
  for j in range(8):
   y=-175+j*44.25+20.125;hit=cast(T,[200,y,z+10],[0,0,-1],28);need(hit is not None and abs(hit-10)<=EPS,('shelf top solid',i,j,hit));rays.append(('solid',i,j,hit))
  for j in range(7):
   y=-175+j*44.25+42.25;hit=cast(T,[200,y,z+10],[0,0,-1],28)
   need((hit is None)if lod!='far'else(hit is not None and abs(hit-10)<=EPS),('slat gap or disclosed Far slab',i,j,hit));rays.append(('gap'if lod!='far'else'far-slab',i,j,hit))
 for z in [435,735,1035]:
  for x in [-200,200]:
   hit=cast(T,[x,-500,z],[0,1,0],1000);need(hit is None,('empty front/back bay',x,z,hit));rays.append(('open-bay-y',x,z,None))
 for z in [385,685,985]:
  hit=cast(T,[-500,0,z],[1,0,0],1000);need(hit is None,('empty sideways bay',z,hit));rays.append(('open-bay-x',z,None))
 for x,y in itertools.product([-435,435],[-192.5,192.5]):
  hit=cast(T,[x,y,-1],[0,0,1],10);need(hit is not None and abs(hit-1)<=EPS,('grounded adjuster',x,y,hit));rays.append(('ground',x,y,hit))
 return {'lod':lod,'file':path.name,'sha256':SHA(data),'bytes':len(data),'triangles':len(T),'draws':draw,'boundsMm':[lo.tolist(),hi.tolist()],'minimumNormalDot':float(dots.min()),'roles':rows,'declaredModelAabbContacts':contacts,'rays':rays,'slatGapProof':lod!='far','physicalMountAdmission':False}
def main():
 p=argparse.ArgumentParser();p.add_argument('--dir',type=P,required=True);a=p.parse_args();g=json.loads((a.dir/'generation.json').read_bytes());r={'terminal':'HOLD','sourceGeneratorSHA':GEN,'verifierSHA256':SHA(P(__file__).read_bytes()),'rawAdmissionScope':'authored nominal/estimated static geometry only','lods':[],'registryAdmission':False,'physicalAdmission':False}
 try:
  need(g['terminal']=='WOODRACK_GENERATED_PENDING_INDEPENDENT_RAW'and g['generatorSHA256']==GEN and len(g['lods'])==3,'exact generator receipt')
  for lod in ['near','mid','far']:
   q=audit(a.dir/(ID+'-'+lod+'.glb'),lod);gen=next(x for x in g['lods']if x['lod']==lod)
   need(q['sha256']==gen['sha256']and q['triangles']==gen['triangles']and {x['id']for x in q['roles']}=={x['id']for x in gen['roles']},'generator/raw lineage')
   r['lods'].append(q)
  r['terminal']='WOODRACK_THREE_LOD_RAW_GEOMETRY_PASS_ONLY'
 except Exception as e:r['error']=repr(e)
 (a.dir/'raw-receipt.json').write_text(json.dumps(r,indent=2)+'\n');print(r['terminal']);return 0 if r['terminal']=='WOODRACK_THREE_LOD_RAW_GEOMETRY_PASS_ONLY'else 2
if __name__=='__main__':raise SystemExit(main())
