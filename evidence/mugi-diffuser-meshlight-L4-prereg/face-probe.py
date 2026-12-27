"""Root-only read-only source/local/world face predicate diagnostic; no render or mutation."""
import bpy,sys,json,struct,hashlib
from pathlib import Path
from collections import Counter
import numpy as np
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
g,out=map(Path,sys.argv[sys.argv.index('--')+1:]);assert not out.exists() and H(g)=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6' and bpy.app.version_string=='4.3.2'
r=Path('/tmp/mugi-diffuser-meshlight-prereg/source-receipt.json');assert H(r)=='cb711263be1c5c49f377ae8f325bcc1093d3467e3f9b69a5fa838ebe67a7b80b';R=json.loads(r.read_text())
with g.open('rb') as f:
 assert struct.unpack('<4sII',f.read(12))[:2]==(b'glTF',2)
 n,k=struct.unpack('<II',f.read(8));j=json.loads(f.read(n));n,k=struct.unpack('<II',f.read(8));raw=f.read(n)
q=j['meshes'][1007]['primitives'][0];assert q['material']==266 and q['mode']==4
def acc(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']];nc={'VEC3':3,'SCALAR':1}[a['type']];ofs=v.get('byteOffset',0)+a.get('byteOffset',0)
 assert v.get('byteStride',np.dtype(dt).itemsize*nc)==np.dtype(dt).itemsize*nc
 return np.frombuffer(raw,dtype=dt,count=a['count']*nc,offset=ofs).reshape(-1,nc)
v=acc(q['attributes']['POSITION']).astype(float);ix=acc(q['indices']).ravel().reshape(-1,3);v=v[:,[0,2,1]];v[:,1]*=-1;tris=v[ix];assert len(tris)==212
def key(t):
 a=tuple(tuple(float(y) for y in x) for x in t);return min(a[i:]+a[:i] for i in range(3))
def metric(t):
 cr=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);L=np.linalg.norm(cr,axis=1);assert np.all(L>0);nz=-cr[:,2]/L;sel=nz>.5
 return {'selectedCount':int(sel.sum()),'areaM2':float((L[sel]/2).sum()),'margin':float(np.min(abs(nz-.5))),'selectedIndices':np.flatnonzero(sel).tolist(),'minMarginIndex':int(np.argmin(abs(nz-.5)))},nz
rawM,rawNz=metric(tris);assert rawM['selectedIndices']==R['emittingTriangleIndices'] and rawM['selectedCount']==112
rawKeys=[key(t) for t in tris];K=Counter(rawKeys);assert all(x==1 for x in K.values());K={k:i for i,k in enumerate(rawKeys)}
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(g));bpy.context.view_layer.update()
mat=bpy.data.materials['Milky polycarbonate inactive diffuser']
def owner(o):
 while o:
  if o.get('selectableId') is not None:return o.get('selectableId')
  o=o.parent
targets=[o for o in bpy.context.scene.objects if o.type=='MESH' and any(s.material==mat for s in o.material_slots)]
assert len(targets)==12 and {owner(o) for o in targets}=={x['owner'] for x in R['users']}
rows=[]
for o in sorted(targets,key=lambda x:x.name):
 me=o.data;me.calc_loop_triangles();assert len(me.polygons)==len(me.loop_triangles)==212 and all(len(p.vertices)==3 for p in me.polygons)
 loc=np.array([[list(me.vertices[i].co) for i in p.vertices]for p in me.polygons],dtype=float);keys=[key(t) for t in loc];localExact=Counter(keys)==Counter(rawKeys)
 M=np.array(o.matrix_world,dtype=float);linear=np.einsum('ij,tkj->tki',M[:3,:3],loc)
 localM,localNz=metric(linear)
 actualLoop=[];actualPoly=[];actualMargin=[];actualArea=0.
 for p in me.polygons:
  a,b,c=[o.matrix_world@me.vertices[i].co for i in p.vertices];ng=(b-a).cross(c-a);z=-ng.normalized().z;actualMargin.append(abs(z-.5))
  if z>.5:actualPoly.append(p.index);actualArea+=ng.length/2
 loopArea=0.
 for t in me.loop_triangles:
  a,b,c=[o.matrix_world@me.vertices[i].co for i in t.vertices];ng=(b-a).cross(c-a)
  if -ng.normalized().z>.5:actualLoop.append(t.polygon_index);loopArea+=ng.length/2
 selectedRawFromLocal=sorted(K[keys[i]] for i in localM['selectedIndices']) if localExact else []
 selectedRawFromPoly=sorted(K[keys[i]] for i in actualPoly) if localExact else []
 selectedRawFromLoop=sorted(K[keys[i]] for i in actualLoop) if localExact else []
 row={'owner':owner(o),'object':o.name,'mesh':me.name,'polygonCoordinateWindingBijectionExact':localExact,'sourceRawKeysFromLocal':selectedRawFromLocal,'sourceRawKeysFromPoly':selectedRawFromPoly,'sourceRawKeysFromLoop':selectedRawFromLoop,'stableLinearTransform':localM,'originalPolyWorldFloat':{'selectedCount':len(actualPoly),'areaM2':actualArea,'margin':min(actualMargin),'selectedIndices':actualPoly},'priorLoopWorldFloat':{'selectedCount':len(actualLoop),'areaM2':loopArea,'selectedPolygonIndices':actualLoop},'matrix':M.tolist()}
 row['originalComposite']={'count':len(actualPoly)==112,'area':abs(actualArea-R['emittingAreaM2Each'])<1e-6,'margin':min(actualMargin)>.0009}
 rows.append(row)
result={'terminal':'DIAGNOSTIC_FACE_PREDICATE_READ_ONLY_NO_RENDER','sourceGLBSHA':H(g),'L4OriginalHOLDLogSHA':'36a46dcc57b5d78531e3f4456eee6d97f6245cfd6a2b2a5d5f53603f37af9d81','raw':rawM,'rows':rows,'scope':'exact source-local oriented triangle mapping, original world float mathutils gate and stable translation-free float64 independent comparison; no candidate change or render'}
out.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({'terminal':result['terminal'],'raw':rawM,'rows':[{k:x[k] for k in ('owner','polygonCoordinateWindingBijectionExact','originalComposite')}|{'margin':x['originalPolyWorldFloat']['margin'],'stableMargin':x['stableLinearTransform']['margin']}for x in rows]},indent=2))
