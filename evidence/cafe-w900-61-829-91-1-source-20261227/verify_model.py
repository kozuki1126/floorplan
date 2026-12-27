"""Independent raw GLB LOD verifier for candidate only; no render or app integration."""
import pathlib,sys,json,collections,hashlib
import numpy as np
from verify import read,walk,scene_roots,accessor,trans,sha
ID='storeexpress-61-829-91-1-white-flat-open-w900-h900-reference'
MATS={'White_coated_wood','White_melamine','Dark_static_markers','Satin_hardware','White_adjuster'}
def near(x,y,t,ctx):assert np.max(np.abs(np.asarray(x)-np.asarray(y)))<=t,(ctx,x,y,t)
def ray(a,o,v):
 e1=a[:,1]-a[:,0];e2=a[:,2]-a[:,0];h=np.cross(v,e2);det=np.einsum('ij,ij->i',e1,h);ok=abs(det)>1e-10
 inv=np.divide(1,det,where=ok,out=np.zeros_like(det));s=o-a[:,0];u=inv*np.einsum('ij,ij->i',s,h);q=np.cross(s,e1);vv=inv*(q@v);t=inv*np.einsum('ij,ij->i',e2,q)
 ok=ok&(u>=-1e-9)&(vv>=-1e-9)&(u+vv<=1+1e-9)&(t>=0);return min(t[ok],default=float('inf'))
def weld_and_check(t):
 # Export may split normal vertices. Weld only by 0.0001mm grid for topology,
 # retain original float coordinates for all measurement and ray checks.
 q=np.rint(t*1e7).astype(np.int64);ids={};faces=[];pts=[]
 for rawtri,tri in zip(t,q):
  f=[]
  for p,r in zip(tri,rawtri):
   k=tuple(p)
   if k not in ids:ids[k]=len(pts);pts.append(r)
   f.append(ids[k])
  assert len(set(f))==3,'degenerate welded triangle';faces.append(tuple(f))
 edges=collections.defaultdict(list)
 for i,f in enumerate(faces):
  for a,b in zip(f,f[1:]+f[:1]):edges[tuple(sorted((a,b)))].append((i,a,b))
 assert all(len(v)==2 and v[0][1:]==v[1][1:][::-1] for v in edges.values()),'nonmanifold or inconsistent winding after weld'
 adj=collections.defaultdict(list)
 for v in edges.values():i,k=v[0][0],v[1][0];adj[i].append(k);adj[k].append(i)
 seen=set();volumes=[]
 for seed in range(len(faces)):
  if seed in seen:continue
  todo=[seed];component=[]
  while todo:
   i=todo.pop()
   if i in seen:continue
   seen.add(i);component.append(i);todo.extend(adj[i])
  raw=t[component];vol=float(np.einsum('ij,ij->',raw[:,0],np.cross(raw[:,1],raw[:,2]))/6)
  assert vol>0,('nonpositive closed component volume',vol);volumes.append(vol)
 return {'components':len(volumes),'minVolumeM3':min(volumes),'sumVolumeM3':sum(volumes)}
def main(root):
 allout={}
 for lod,cap in [('near',12000),('mid',3000),('far',500)]:
  p=root/(ID+'-'+lod+'.glb');assert p.stat().st_size<=1048576
  j,b=read(p);rows={};pts=[]
  for i,n,m,pa in walk(j,scene_roots(j)):
   if 'mesh'not in n:continue
   for q in j['meshes'][n['mesh']]['primitives']:
    assert q.get('mode',4)==4 and 'indices'in q
    mat=j['materials'][q['material']];name=mat['name'];assert name in MATS and name not in rows
    assert mat.get('alphaMode','OPAQUE')=='OPAQUE'
    pp=trans(accessor(j,b,q['attributes']['POSITION']).astype(float),m);idx=accessor(j,b,q['indices']).ravel();assert len(idx)%3==0 and idx.max()<len(pp)
    tt=pp[idx].reshape((-1,3,3));assert np.isfinite(tt).all()
    rows[name]={'points':pp,'triangles':tt,'rawTopology':weld_and_check(tt)};pts.append(pp)
  assert set(rows)==MATS and len(rows)==5
  nt=sum(len(x['triangles'])for x in rows.values());assert nt<=cap
  pp=np.vstack(pts);near([pp.min(0),pp.max(0)],[[-.45,0,-.3],[.45,.9,.3]],.0001,'W900 D600 H900 FL0')
  plinth=pp[pp[:,1]<=.0700001];near([plinth.min(0),plinth.max(0)],[[-.447,0,-.278],[.447,.07,.278]],.0001,'plinth assembly envelope')
  tests=[]
  def hit(label,o,v,expected,name=None,only=None,tol=.0001):
   hs=[]
   for k,x in rows.items():
    if only is not None and k!=only:continue
    t=ray(x['triangles'],np.array(o),np.array(v))
    if np.isfinite(t):hs.append((t,k))
   hs.sort();assert hs,(label,'no hit');near(hs[0][0],expected,tol,label)
   if name:assert hs[0][1]==name,(label,hs)
   tests.append({'name':label,'distanceM':float(hs[0][0]),'material':hs[0][1]})
  W='White_coated_wood';T='White_melamine';D='Dark_static_markers'
  hit('staff open lower bay, first rear interior',[0,.2,.4],[0,0,-1],.677,W)
  hit('customer closed solid rear',[0,.2,-.4],[0,0,1],.1,W)
  hit('opening right inside',[0,.2,0],[1,0,0],.4275,W)
  hit('opening left inside',[0,.2,0],[-1,0,0],.4275,W)
  hit('opening floor FL90',[0,.3,0],[0,-1,0],.21,W)
  hit('opening underside FL737',[0,.3,0],[0,1,0],.437,W)
  hit('top FL900',[0,1,0],[0,-1,0],.1,T,only=T)
  hit('top underside FL870',[0,.8,0],[0,1,0],.07,T,only=T)
  for x in (-.16,.16):hit('drawer front '+str(x),[x,.814,.4],[0,0,-1],.102,W)
  hit('right static lock/keyway',[.205,.814,.4],[0,0,-1],.1004,D)
  hit('left no lock',[-.205,.814,.4],[0,0,-1],.102,W)
  for x in (-.397,.397):hit('top static cable-cap cue '+str(x),[x,1,-.25],[0,-1,0],.10005,D)
  hit('right bottom grommet',[.355,.15,-.225],[0,-1,0],.0592,D)
  allout[lod]={'sha256':sha(p),'bytes':p.stat().st_size,'rawTriangles':nt,'materials':{k:{'triangles':len(v['triangles']),**v['rawTopology']}for k,v in rows.items()},'measurements':tests,'scope':'raw static geometry no operation/support/install/appearance certification'}
 (root/'raw-verification.json').write_text(json.dumps({'terminal':'W900_RAW_3LOD_GEOMETRY_ONLY_PASS','lods':allout},ensure_ascii=False,indent=2)+'\n')
 print('W900_RAW_3LOD_GEOMETRY_ONLY_PASS')
if __name__=='__main__':main(pathlib.Path(sys.argv[1]))
