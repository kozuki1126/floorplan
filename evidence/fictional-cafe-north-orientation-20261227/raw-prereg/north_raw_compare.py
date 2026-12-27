"""A0/B/A1 raw target-only comparison prereg. Original whole verifier for B separate."""
import sys,pathlib,json,hashlib,collections,numpy as np
from verify import read,sha,walk,scene_roots,matrix,accessor,trans,ry
def canonical(v):return json.dumps(v,ensure_ascii=False,sort_keys=True,separators=(',',':'))
def digest(v):return hashlib.sha256(canonical(v).encode()).hexdigest()
def raw_hash(b):return hashlib.sha256(b).hexdigest()
TARGET={'fridge','sink','dish','wash','display','cold-table-reference'}
PREFIX='fixture-fictional-cafe-morning-light-'
def graph(path,rotation):
 j,b=read(path);out={};targets={};acache={};mcache={};tcache={};meshcache={}
 def ac(i):
  if i in acache:return acache[i]
  a=j['accessors'][i];assert 'sparse' not in a
  v=j['bufferViews'][a['bufferView']];assert v.get('buffer',0)==0
  dt={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']];n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT2':4,'MAT3':9,'MAT4':16}[a['type']];width=np.dtype(dt).itemsize
  start=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',width*n)
  assert start+max(0,a['count']-1)*stride+width*n<=v.get('byteOffset',0)+v['byteLength']
  data=np.ndarray((a['count'],n),dtype=dt,buffer=b,offset=start,strides=(stride,width)).tobytes()
  r={k:q for k,q in a.items() if k not in ['bufferView','byteOffset']};r['rawSHA']=raw_hash(data);acache[i]=digest(r);return acache[i]
 def texture(i):
  if i in tcache:return tcache[i]
  t=dict(j['textures'][i]);img=j['images'][t.pop('source')];assert 'uri' not in img
  v=j['bufferViews'][img['bufferView']];start=v.get('byteOffset',0);t['image']={k:v for k,v in img.items() if k!='bufferView'};t['image']['rawSHA']=raw_hash(b[start:start+v['byteLength']])
  if 'sampler' in t:t['sampler']=j['samplers'][t['sampler']]
  tcache[i]=digest(t);return tcache[i]
 def normalize_texture_refs(v,key=None):
  if isinstance(v,dict):
   q={k:normalize_texture_refs(x,k) for k,x in v.items()}
   if key and key.lower().endswith('texture') and 'index' in v:q['index']=texture(v['index'])
   return q
  if isinstance(v,list):return [normalize_texture_refs(x,key) for x in v]
  return v
 def material(i):
  if i not in mcache:mcache[i]=digest(normalize_texture_refs(j['materials'][i]))
  return mcache[i]
 def mesh(i):
  if i in meshcache:return meshcache[i]
  m=j['meshes'][i];q={k:v for k,v in m.items() if k!='primitives'};qs=[]
  for p in m['primitives']:
   p=dict(p);p['attributes']={k:ac(i) for k,i in p['attributes'].items()}
   if 'indices' in p:p['indices']=ac(p['indices'])
   if 'material' in p:p['material']=material(p['material'])
   assert 'targets' not in p,'unexpected morph geometry'
   qs.append(p)
  q['primitives']=qs;meshcache[i]=digest(q);return meshcache[i]
 def nodes(ids,parent=''):
  counts=collections.Counter()
  for i in ids:
   n=j['nodes'][i];name=n.get('name','<unnamed>')
   idx=counts[name];counts[name]+=1;key=parent+'/'+name+'#'+str(idx)
   q={k:v for k,v in n.items() if k not in ['children','mesh']}
   if 'mesh' in n:q['mesh']=mesh(n['mesh'])
   e=n.get('extras',{});sid=e.get('selectableId','');sku=sid.removeprefix(PREFIX)
   if e.get('importedAssetTransformAuditVersion')=='imported-fixture-transform-v1' and sid.startswith(PREFIX) and sku in TARGET:
    assert sku not in targets and 'matrix' in n and not any(k in n for k in ('translation','rotation','scale'))
    targets[sku]=(i,n)
    assert e.get('importedAssetRotationMilliDegrees')==rotation*1000
    q.pop('matrix');q['extras']=dict(e);q['extras'].pop('importedAssetRotationMilliDegrees')
   out[key]=digest(q)
   nodes(n.get('children',[]),key)
 nodes(scene_roots(j))
 assert set(targets)==TARGET
 return out,targets
# Exact pins from original corrected public GLB. No candidate observed.
BASEGLB='b24f5a736fa99691cc914ab06ec4eec784a7ad4e293b0f47da8daf4ab42e260a'
PROJECTA='e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7'
PROJECTB='95afe7494e95a361c13afc00a6282c4d72e0e5c11164d579f978695723e51683'
ROWS={
 'fridge':('705859afede9bd4b42c32b9048cc81c8ebddc19dcbd5c41d8772f8fe9fc181ff',4700,'Handle_proxy_1',(.2925,1.45975,-1),[(0.6749999900348486,'Handle_proxy_1')]),
 'sink':('53d8110509d3d920663c99c653059435e277d8bb334e8db836542bd4794a1c4a',3376,'Material_batch_Dark_polypropylene_king_drain_fitting',(-.2875,.69,.15),[(.07090908861043714,'Material_batch_Satin_stainless_basin_interior'),(.0745000004768368,'Material_batch_Dark_polypropylene_king_drain_fitting')]),
 'dish':('0a858b39a2e29f69df2eb4868697a1fd8f1f13d2fd0075dcf180779221399cb6',1816,'Material_batch_Inactive_opaque_control_glass_proxy',(0,.7515,-1),[(.7003999948501588,'Material_batch_Inactive_opaque_control_glass_proxy')]),
 'wash':('f597377f21384464bc717acb8b06ffa4144dc506487a451fd807534ac3983e06',1408,'Material_batch_White_dispenser_polymer_proxy',(-.176,1.1,-1),[(1.125,'Material_batch_White_dispenser_polymer_proxy')]),
 'display':('b037ca42022340a29cb941a582c0b482fdbf49d8fd679fed89d4f1214079fb9d',4096,'Panel_0_glazing',(.1,.8725,-1),[(.7839999943971637,'Panel_0_glazing')]),
 'cold-table-reference':('807cd04e8f52a852620196042e3b391fbf087951faaf7ab3d270c92e98778921',1940,'Material_batch_Polished_handle_and_metal_fittings_proxy',(.09,.701,-1),[(.6870000064373015,'Material_batch_Polished_handle_and_metal_fittings_proxy')])
}
# Frozen baseline role vertex counts. B applies the same role window after inverse rotation.
COUNT={'fridge':309,'sink':329,'dish':24,'wash':264,'display':4,'cold-table-reference':818}
def eqnear(a,b,tol,label):
 assert np.max(np.abs(np.asarray(a)-np.asarray(b)))<=tol,(label,a,b,tol)
def ray(a,o,v):
 e1=a[:,1]-a[:,0];e2=a[:,2]-a[:,0];h=np.cross(v,e2);det=np.einsum('ij,ij->i',e1,h);ok=abs(det)>1e-10
 inv=np.divide(1,det,where=ok,out=np.zeros_like(det));s=o-a[:,0];u=inv*np.einsum('ij,ij->i',s,h);q=np.cross(s,e1);vv=inv*(q@v);t=inv*np.einsum('ij,ij->i',e2,q)
 ok=ok&(u>=-1e-9)&(vv>=-1e-9)&(u+vv<=1+1e-9)&(t>=0);return min(t[ok],default=float('inf'))
def projectcheck(pa,pb):
 assert sha(pa)==PROJECTA and sha(pb)==PROJECTB
 a=json.loads(pa.read_text());b=json.loads(pb.read_text());seen=[]
 for f in b['fixtures']:
  k=f['id'].removeprefix(PREFIX)
  if f['id'].startswith(PREFIX) and k in TARGET:assert f['rotation']==180;f['rotation']=0;seen.append(k)
 assert set(seen)==TARGET and b==a
 assert len(a['fixtures'])==30 and len(a['assets'])==12 and len(a['project']['planningReference']['gaps'])==4
 assert all(g['state']=='unplaced-reference' for g in a['project']['planningReference']['gaps'])
 return a
def audit_arm(path,project,rot):
 j,b=read(path);walked=list(walk(j,scene_roots(j)));assert len({i for i,*_ in walked})==len(walked)
 imported=[(i,n,m)for i,n,m,_ in walked if n.get('extras',{}).get('importedAssetTransformAuditVersion')=='imported-fixture-transform-v1']
 fx={f['id']:f for f in project['fixtures']};assert len(imported)==30 and sorted(n['extras']['selectableId']for _,n,m in imported)==sorted(fx)
 rootids={i:n['extras']['selectableId']for i,n,m in imported}
 for i,n,m,parents in walked:
  e=n.get('extras',{})
  if e.get('selectableType')=='fixture' and 'mesh' in n: assert any(rootids.get(k)==e['selectableId']for k in parents+(i,)),('proxy leak',i)
 assert len({n['extras']['importedAssetVerifiedSha256']for _,n,m in imported})==12
 assert all(n['extras']['importedAssetVerifiedLod']=='near' and n['extras']['importedAssetUniformScaleMicrounits']==1000000 for _,n,m in imported)
 assert sum(n['extras']['importedAssetRenderedTriangleCount']for _,n,m in imported)==140770
 result={}
 for i,n,m in imported:
  e=n['extras'];k=e['selectableId'].removeprefix(PREFIX)
  if k not in TARGET:continue
  f=fx[e['selectableId']];sh,nt,role,offset,expectedHits=ROWS[k];assert e['importedAssetVerifiedSha256']==sh and e['importedAssetRenderedTriangleCount']==nt
  assert e['importedAssetFrontCorrectionMilliDegrees']==180000 and e['importedAssetRotationMilliDegrees']==rot*1000 and e['importedAssetWorldBaseElevationMm']==0
  c=np.array([f['x']+f['width']/2-project['project']['frontage']/2,0,f['y']+f['depth']/2-project['project']['depth']/2]);R=ry(-np.deg2rad(rot))
  expected=R.copy();expected[:3,3]=c;eqnear(m,expected,1e-6,(k,'root pose'))
  assert np.array_equal(m[:3,3],c),(k,'root center exact')
  # Verify entire target world mesh envelope, raw primitive count and specific role geometry.
  ptsall=[];rolepoints=[];hits=[];tri=0
  origin=c+R[:3,:3]@np.array(offset);direction=R[:3,:3]@np.array([0,0,1.])
  for _,nn,mm,_ in walk(j,n.get('children',[]),m):
   if 'mesh' not in nn:continue
   for q in j['meshes'][nn['mesh']]['primitives']:
    assert q.get('mode',4)==4
    pp=trans(accessor(j,b,q['attributes']['POSITION']).astype(float),mm);idx=accessor(j,b,q['indices']).ravel()if 'indices'in q else np.arange(len(pp));assert len(idx)%3==0 and idx.max()<len(pp)
    tri+=len(idx)//3;ptsall.append(pp)
    if nn.get('name')==role:rolepoints.append(pp-c)
    t=ray(pp[idx].reshape((-1,3,3)),origin,direction)
    if np.isfinite(t):hits.append((float(t),nn.get('name')))
  assert tri==nt and rolepoints
  pp=np.concatenate(ptsall);lo=pp.min(0);hi=pp.max(0)
  eqnear(hi-lo,[f['width'],f['height'],f['depth']],.001000001,(k,'raw native envelope <=1mm original rule'))
  eqnear([*(.5*(hi+lo))[[0,2]],lo[1]],[c[0],c[2],0],.001000001,(k,'raw centered FL'))
  wp=np.vstack(rolepoints);lp=wp@R[:3,:3]
  if k=='sink':mask=(lp[:,1]>.65)&(lp[:,1]<.72)
  elif k=='cold-table-reference':mask=(lp[:,1]>.67)&(lp[:,1]<.73)&(lp[:,2]<-.28)
  else:mask=np.ones(len(lp),bool)
  wp=wp[mask];lp=lp[mask];assert len(wp)==COUNT[k],(k,'frozen role vertex count')
  side=1 if k in ('sink','wash') else -1
  assert np.all(wp[:,2]*side*(1 if rot==0 else -1)>0),(k,'actual role side')
  hits=sorted(hits);assert len(hits)>=len(expectedHits)
  for (t,name),(et,en)in zip(hits,expectedHits):
   assert name==en,(k,'raw role ray hit',hits[:3],expectedHits)
   eqnear(t,et,1e-6,(k,'ray distance'))
  result[k]={'sourceSHA':sh,'triangles':tri,'worldBboxMeters':[lo.tolist(),hi.tolist()],'roleNode':role,'roleVertices':len(wp),'roleRelativeWorldBoundsMeters':[wp.min(0).tolist(),wp.max(0).tolist()],'roleCanonicalLocalBoundsMeters':[lp.min(0).tolist(),lp.max(0).tolist()],'targetOnlyRayWorldOrigin':origin.tolist(),'targetOnlyRayWorldDirection':direction.tolist(),'rawFirstHits':hits[:len(expectedHits)],'sinkRayScope':'ordered first basin then rear overflow dark slot; not visible or accessible certification' if k=='sink' else 'target-only visibility witness, not route or physical access'}
 assert set(result)==TARGET
 return result
def normalized_doc(d):return {k:v for k,v in d.items()if k!='updatedAt'}
def publicproof(armdir,projectsha,sourcefile,buildsha):
 r=json.loads((armdir/'report.json').read_text());assert r['terminal']=='PUBLIC_DETAILED_GLB_DOWNLOAD_ONLY_RAW_VALIDATION_PENDING' and r['inputSHA']==projectsha and r['index']==buildsha
 assert r['width']==1440 and len(r['checks'])==12 and all(x['pass'] for x in r['checks']) and not r['errors']
 assert r['baseSourceReference']=='4c73086d36602ebc6e5a1f222e114c721c979557' and r['frozenPinSHA']==sha(pathlib.Path(__file__).with_name('pins.json'))
 base=armdir/'baseline.json';post=armdir/'after-glb.json';assert sha(base)==sha(post)
 assert normalized_doc(json.loads(base.read_text()))==normalized_doc(json.loads(sourcefile.read_text()))
 glb=armdir/'exported.glb';assert r['downloads'][glb.name]['sha256']==sha(glb)
 return glb
def compare(pa,pb,a0dir,bdir,a1dir,out):
 assert not out.exists()
 build='bc96c0eedd3c4d11470b3f124c4d5882390b2b6a1330c1851a42047d74386a26'
 project=projectcheck(pa,pb)
 a0=publicproof(a0dir,PROJECTA,pa,build);b=publicproof(bdir,PROJECTB,pb,build);a1=publicproof(a1dir,PROJECTA,pa,build)
 assert sha(a0)==sha(a1)==BASEGLB,'strict original corrected GLB raw repeatability'
 aa,ta=graph(a0,0);bb,tb=graph(b,180);a1a,_=graph(a1,0)
 assert aa==a1a and aa==bb,('exact graph drift other than 6 permitted root matrix and rotation values',list(set(aa)^set(bb))[:10],[(k,aa[k],bb[k])for k in aa.keys()&bb.keys()if aa[k]!=bb[k]][:20])
 ar=audit_arm(a0,project,0);br=audit_arm(b,project,180)
 for k in TARGET:
  eqnear(ar[k]['roleCanonicalLocalBoundsMeters'],br[k]['roleCanonicalLocalBoundsMeters'],1e-6,(k,'role inverse-rotation bounds'))
  eqnear(ar[k]['worldBboxMeters'],br[k]['worldBboxMeters'],1e-6,(k,'closed occupied envelope unchanged'))
  assert ta[k][1]['matrix']!=tb[k][1]['matrix']
 result={'terminal':'PUBLIC_N180_RAW_ORIENTATION_ONLY_PASS_NOT_OPERATIONAL','A0SHA':sha(a0),'BSHA':sha(b),'A1SHA':sha(a1),'exactGraphNodes':len(aa),'targetRootDiffs':sorted(TARGET),'A0':ar,'B':br,'limitations':['Door/wall/route/hoses/clearance issues separately HOLD or review; no operation, installation, capacity, or safety claim','No global Blender scene fingerprint equality; intentionally six rotated roots, all other reachable raw graph exact.']}
 out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n');print(result['terminal'])
if __name__=='__main__':
 if len(sys.argv)!=7:raise SystemExit('usage: north_raw_compare.py A0-project N180-project A0-dir N180-dir A1-dir output.json')
 compare(*map(pathlib.Path,sys.argv[1:]))
