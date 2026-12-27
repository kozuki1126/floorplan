"""F1b raw GLB gate. A/B legacy exact; C explicit floor replacement only, material/UV/triangle evidence. No renderer."""
import argparse,hashlib,importlib.util,json,math
from pathlib import Path
import numpy as np
spec=importlib.util.spec_from_file_location('cg_graph',Path(__file__).with_name('cg-floor-graph.py'));g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g)
PREVIOUS={'ordinary':'ecf4660910dd8819944d9b94ee08589304758d0c783dd23715d7ed2c3872a562','cg-include':'6782ae7ed6a2d078a909d5c4643b121db113d3b051bd04253dc61006e9e5a663'}
L2_INPUTS={"original":"e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7","C":"fd07f9aa3aa68ae50cb82968c710f7504690b552a92fecad0089de25612d46fa","NEG-overlap":"0c9f9e46c38ed745c246156f9230ba4d6bf757ec951c64df5f2f08468aca463a","NEG-missing":"70f9d2c385936241eae57f59ceb909217f73f1b71773d8e99b67cf816299b80e","NEG-unsupported":"0b295305a9a8498ac896e9dc9658cc649ffa75c42f371829563c90b3d507744a"}
L2_CHECK_NAMES=["exact normalized import","autosave-initial","global fallback only changes","fallback-undo","fallback-redo","fallback-restored","rejected shell unchanged","rejected level unchanged","zone source changed not floor polygon","zone-undo","invalid drag unchanged","pointercancel unique SVG ancestor witness","synthetic pointercancel dispatched on actual SVG","pointercancel unchanged","NEG-overlap no replacement confirmation","NEG-overlap kept current source","NEG-missing no replacement confirmation","NEG-missing kept current source","autosave-final","reload persisted exact source","source field retained and no invented costs/geometry","source/data/build unchanged","input hashes unchanged","no uncaught browser errors"]
COMBINED_PINS={'source':[1201,'5c5c02bceb0d123ca152cf3cf25c6234c3a95b7543db9bd4aeb719ea8e9966c0'],'data':[318,'7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168'],'dist':[7,'7e278bde3184f95ba84e07f807bb211f7bfd3222c8f6f5eff7ada6d35638c6cb'],'index':'d8fccbdc9cbc87dca0d8b171e353e2d3c2382754c5ad94207bce3bda5b18e617'}
BASE_PINS={'source':[1188,'89b40b90257bb62e54a5a7dc3648151fdfa89d15803eac79dc72d207e18a6819'],'data':COMBINED_PINS['data'],'dist':[7,'416a4130d97d2ce4cfbd3cd4c27255e575394d900d711088df49eef0bf5e51c0'],'index':'a56dbe71cce30e253673fd944ec56a1e6ea7a8a7a579777151c9b68a5f36aa61'}
E_SHA='56557e6d7ec132e4b7744a74bdb7d9809b0d6b497296b19385f3abde2b19d8e7'
EF1_SHA='c620934407d40e2fb8a1a50345a115cf5d7edff507323480f6f88d1027e8e275'
E_CAD={"json":"be91ffd6192d4b83e041db03e19695dab963005b0f04e47198fd5d896b1d9793","svg":"8e09d901a22ab1e7812cea17de4cf969dcabc8bc5ff7e839ccc148827e212f9f","dxf":"c698b493a40869d61b181971c7d24c10fbd48624d9dafc703a8f065dfa4e82e4","fixtures.csv":"99b2ccdd88e5693b900c350e3c71d02a4ff3378b4a5313ec020cae8c28bbf552","zones.csv":"b06024f04e754acbad003625512e503b313c3f550748694da1743417b86b3ba0","specifications.csv":"648788b1f613274e87911ab5172b75f8e27d9676be3172e09712728f598054f6"}
OWNER='finish-fictional-cafe-kitchen-reference-v1'
REGION='fpr_1xsxb8klk52xk'
KEYS=['json','svg','dxf','fixtures.csv','zones.csv','specifications.csv']
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def digest(v):return hashlib.sha256(json.dumps(v,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def norm(d):return {k:v for k,v in d.items()if k!='updatedAt'}
def close(a,b,tol=1e-6):assert np.allclose(a,b,atol=tol,rtol=0),(a,b,tol)
class Raw:
 def __init__(self,path):
  self.j,self.b=g.read(path);self.nodes=self.j['nodes'];self.parents={};self.world={}
  def visit(ids,parent,world):
   for i in ids:
    assert i not in self.parents;self.parents[i]=parent
    local=self.local(self.nodes[i]);self.world[i]=world@local
    visit(self.nodes[i].get('children',[]),i,self.world[i])
  visit(self.j['scenes'][self.j.get('scene',0)]['nodes'],None,np.eye(4));assert len(self.parents)==len(self.nodes)
 def local(self,n):
  if'matrix'in n:
   assert not any(k in n for k in ('translation','rotation','scale'))
   return np.array(n['matrix'],dtype=float).reshape((4,4),order='F')
  t=n.get('translation',[0,0,0]);x,y,z,w=n.get('rotation',[0,0,0,1]);s=n.get('scale',[1,1,1])
  close(x*x+y*y+z*z+w*w,1)
  R=np.array([[1-2*y*y-2*z*z,2*x*y-2*z*w,2*x*z+2*y*w],[2*x*y+2*z*w,1-2*x*x-2*z*z,2*y*z-2*x*w],[2*x*z-2*y*w,2*y*z+2*x*w,1-2*x*x-2*y*y]])
  M=np.eye(4);M[:3,:3]=R@np.diag(s);M[:3,3]=t;return M
 def acc(self,i):
  a=self.j['accessors'][i];assert 'sparse'not in a and not a.get('normalized',False)
  v=self.j['bufferViews'][a['bufferView']];assert v.get('buffer',0)==0
  dt=np.dtype({5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]);n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
  offset=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',dt.itemsize*n)
  assert stride>=dt.itemsize*n and offset+max(0,a['count']-1)*stride+dt.itemsize*n<=v.get('byteOffset',0)+v['byteLength']<=len(self.b)
  return np.ndarray((a['count'],n),dtype=dt,buffer=self.b,offset=offset,strides=(stride,dt.itemsize)).copy()
 def texture(self,i):
  q=dict(self.j['textures'][i]);img=self.j['images'][q.pop('source')];assert 'uri'not in img
  v=self.j['bufferViews'][img['bufferView']];offset=v.get('byteOffset',0);size=v['byteLength'];assert size>0 and offset+size<=len(self.b)
  q['image']={k:x for k,x in img.items()if k!='bufferView'};q['image']['rawSHA']=hashlib.sha256(self.b[offset:offset+size]).hexdigest()
  if'sampler'in q:q['sampler']=self.j['samplers'][q['sampler']]
  return q
 def material(self,i):
  def resolve(v,key=None):
   if isinstance(v,dict):
    q={k:resolve(x,k)for k,x in v.items()}
    if key and key.lower().endswith('texture')and'index'in v:q['index']=self.texture(v['index'])
    return q
   if isinstance(v,list):return[resolve(x,key)for x in v]
   return v
  return resolve(self.j['materials'][i])
 def mesh(self,i):
  n=self.nodes[i];p=self.j['meshes'][n['mesh']]['primitives'];assert len(p)==1;p=p[0]
  assert p.get('mode',4)==4 and set(p['attributes'])=={'POSITION','NORMAL','TEXCOORD_0'} and 'targets'not in p
  attrs={k:self.acc(v)for k,v in p['attributes'].items()};assert all(a.dtype==np.dtype('<f4')for a in attrs.values())
  pos=attrs['POSITION'];idx=self.acc(p['indices']).reshape(-1)if'indices'in p else np.arange(len(pos));assert len(idx)%3==0 and np.issubdtype(idx.dtype,np.integer)and np.all(idx>=0)and np.all(idx<len(pos))
  ii=idx.reshape(-1,3);world=(np.c_[pos,np.ones(len(pos))]@self.world[i].T)[:,:3]
  normworld=attrs['NORMAL']@np.linalg.inv(self.world[i][:3,:3]);assert np.all(np.isfinite(normworld))
  data={'node':n,'attrs':attrs,'idx':ii,'world':world,'norm':normworld,'material':self.material(p['material']),'materialIndex':p['material']}
  data['fingerprint']=digest({'attrs':{k:{'shape':a.shape,'type':str(a.dtype),'sha':hashlib.sha256(a.tobytes()).hexdigest()}for k,a in attrs.items()},'idx':{'dtype':str(idx.dtype),'sha':hashlib.sha256(idx.tobytes()).hexdigest()},'material':data['material'],'node':{k:v for k,v in n.items()if k not in ('mesh','children')},'world':self.world[i].tolist()})
  return data
 def floor(self):
  ids=[i for i,n in enumerate(self.nodes)if n.get('name')=='Shell_Floor'];assert len(ids)==1
  i=ids[0];parent=self.parents[i];assert self.nodes[parent]['extras']['levelId']=='level_ground'
  return i,self.nodes[i]
def upward(m):
 I=m['idx'];P=m['world'][I];N=m['norm'][I]
 mask=np.all(N[:,:,1]>.999999,axis=1)
 return I[mask],P[mask]
def rect_proof(m,bounds,area):
 ids,p=upward(m);assert len(ids)==2
 x0,z0,x1,z1=bounds
 close(p[:,:,1],0);corners={(round(float(x),6),round(float(z),6))for x,_,z in p.reshape(-1,3)}
 assert corners=={(x0,z0),(x0,z1),(x1,z0),(x1,z1)},corners
 # World +Y winding and exact diagonal; no duplicate or overlapping rectangle triangles.
 cross=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]);assert np.all(cross[:,1]>0);close(cross[:,1].sum()/2,area,1e-5)
 keys=[{(round(float(x),6),round(float(z),6))for x,_,z in t}for t in p];shared=list(keys[0]&keys[1]);assert len(shared)==2 and shared[0][0]!=shared[1][0]and shared[0][1]!=shared[1][1]
 return ids
def top_uv(m,point):
 hits=[];uv=m['attrs']['TEXCOORD_0']
 for tri in upward(m)[0]:
  xyz=m['world'][tri];a,b,c=xyz[:,[0,2]];D=np.column_stack((b-a,c-a));assert abs(np.linalg.det(D))>1e-12
  q=np.linalg.solve(D,np.array(point)-a);w=np.array([1-q.sum(),q[0],q[1]])
  if min(w)>=-1e-9 and max(w)<=1+1e-9:hits.append((w@uv[tri],min(w)>1e-9))
 assert hits and sum(h[1]for h in hits)<=1
 for h in hits:close(h[0],hits[0][0])
 return hits[0][0]
def material_roles(m):
 mat=m['material'];p=mat['pbrMetallicRoughness'];return {'baseColor':p['baseColorTexture'],'roughMetal':p['metallicRoughnessTexture'],'normal':mat['normalTexture']}
def effective(uv,role):
 assert role.get('texCoord',0)==0
 trans=role.get('extensions',{}).get('KHR_texture_transform',{})
 assert trans.get('texCoord',0)==0
 scale=trans.get('scale',[1,1]);offset=trans.get('offset',[0,0]);theta=trans.get('rotation',0);c,s=math.cos(theta),math.sin(theta)
 return np.array(offset)+np.array([[c,-s],[s,c]])@(np.array(scale)*uv)
def old_floor(path):
 raw=Raw(path);i,node=raw.floor();assert 'mesh'in node and not node.get('children')
 m=raw.mesh(i);assert node['extras']['footprintRegionId']==REGION and node['extras']['footprintSlab']is True
 rect_proof(m,(-4.5,-5.75,4.5,5.75),103.5)
 roles=material_roles(m)
 for role in roles.values():close(role.get('extensions',{}).get('KHR_texture_transform',{}).get('scale'),[5,6.388888888888888])
 return raw,i,m
def partition_floor(path,legacy):
 raw=Raw(path);i,node=raw.floor();oldraw,oldi,old=legacy
 assert 'mesh'not in node and len(node.get('children',[]))==3
 assert node['extras']=={**old['node']['extras'],'physicalFloorPartitionV1':True,'physicalFloorAreaDeciMm2':'10350000000'}
 close(raw.world[i],oldraw.world[oldi],0)
 children={raw.nodes[k]['name']:k for k in node['children']};assert set(children)=={'Shell_Floor_Body','Shell_Floor_Top_0','Shell_Floor_Top_1'}
 body=raw.mesh(children['Shell_Floor_Body']);oak=raw.mesh(children['Shell_Floor_Top_0']);tile=raw.mesh(children['Shell_Floor_Top_1'])
 assert body['node']['extras']=={**old['node']['extras'],'physicalFloorBodyV1':True}
 for k in children.values():close(raw.world[k],raw.world[i],0)
 assert len(upward(body)[0])==0
 full=old['idx'];mask=~np.all(old['norm'][full][:,:,1]>.999999,axis=1)
 expected=full[mask];actual=body['idx'];assert expected.shape==actual.shape
 for key,a in old['attrs'].items():
  assert a[expected].tobytes()==body['attrs'][key][actual].tobytes(),key+' original side/bottom'
 assert body['material']==old['material']==oak['material']
 assert oak['node']['extras']=={**old['node']['extras'],'physicalFloorTopV1':True,'physicalFloorOwnerKey':'global','physicalFloorAreaDeciMm2':'7425000000','physicalFloorMaterialSource':{'kind':'procedural','preset':'oak'}}
 assert tile['node']['extras']=={**old['node']['extras'],'physicalFloorTopV1':True,'physicalFloorOwnerKey':'authored:'+OWNER,'physicalFloorAreaDeciMm2':'2925000000','physicalFloorMaterialSource':{'kind':'procedural','preset':'dark-tile'},'physicalFloorFinishRegionId':OWNER}
 assert len(oak['idx'])==len(tile['idx'])==2
 rect_proof(oak,(-4.5,-2.5,4.5,5.75),74.25);rect_proof(tile,(-4.5,-5.75,4.5,-2.5),29.25)
 # New tile source is opaque, valid texture roles, material imagery distinct, raw repeat not inferred.
 assert tile['material']!=old['material'] and tile['material'].get('alphaMode','OPAQUE')=='OPAQUE'
 assert tile['material']['pbrMetallicRoughness']['baseColorFactor'][3]==1
 tr=material_roles(tile);orr=material_roles(old);oar=material_roles(oak);assert orr==oar
 for name,role in tr.items():
  close(role.get('extensions',{}).get('KHR_texture_transform',{}).get('scale'),[7.5,11.5/1.2])
  assert role['index']['image']['rawSHA'] and role['index']['sampler']['wrapS']==10497 and role['index']['sampler']['wrapT']==10497
 assert tr['baseColor']['index']['image']['rawSHA']!=orr['baseColor']['index']['image']['rawSHA']
 probes=[]
 for point,expected in [((-3.3,-.4),(.6666666666666665,3.4166666666666665)),((1.2,.7),(3.1666666666666665,2.805555555555555)),((-.7,4.1),(2.1111111111111107,.916666666666667))]:
  a=top_uv(old,point);b=top_uv(oak,point)
  for role in orr:
   av=effective(a,orr[role]);bv=effective(b,oar[role]);close(av,expected,1e-5);close(av,bv,1e-5)
  probes.append({'point':point,'old':effective(a,orr['baseColor']).tolist(),'new':effective(b,oar['baseColor']).tolist()})
 P=(-3.2,-5.2);PX=(-2.0,-5.2);PZ=(-3.2,-4.0);PXY=(-2.0,-4.0)
 for role in tr:
  base=effective(top_uv(tile,P),tr[role])
  close(effective(top_uv(tile,PX),tr[role])-base,[1,0],1e-5)
  close(effective(top_uv(tile,PZ),tr[role])-base,[0,-1],1e-5)
  close(effective(top_uv(tile,PXY),tr[role])-base,[1,-1],1e-5)
 return {'group':digest({k:v for k,v in node.items()if k!='children'}),'body':body['fingerprint'],'global':oak['fingerprint'],'authored':tile['fingerprint'],'ownerAreasM2':[74.25,29.25],'probes':probes,'tileMapSHA':{k:v['index']['image']['rawSHA']for k,v in tr.items()}}
def main():
 p=argparse.ArgumentParser()
 for k in ['a','b','c','lifecycle','out']:p.add_argument('--'+k,type=Path,required=True)
 p.add_argument('--lifecycle-sha',required=True);args=p.parse_args();assert not args.out.exists()
 life=json.loads(args.lifecycle.read_bytes());assert len(args.lifecycle_sha)==64 and sha(args.lifecycle)==args.lifecycle_sha and life['terminal']=='PASS_F05_PUBLIC_LIFECYCLE' and life['arm']=='L' and life['width']==1440 and life['pins']==COMBINED_PINS and life['inputs']==L2_INPUTS and [x['name']for x in life['checks']]==L2_CHECK_NAMES and all(x['pass']for x in life['checks']) and not life['errors']
 roots=[args.a,args.b,args.c];reports=[]
 for arm,root in zip('ABC',roots):
  r=json.loads((root/'report.json').read_bytes());assert r['terminal']=='PASS_PUBLIC_DOWNLOADS_RAW_COMPARE_PENDING'and r['arm']==arm and r['width']==1440 and r['pins']==(BASE_PINS if arm=='A' else COMBINED_PINS) and not r['errors'] and r['lifecycleReceiptSHA']==sha(args.lifecycle)and all(x['pass']for x in r['checks']);assert r['inputs']['original']==E_SHA and r['inputs']['C']==EF1_SHA and sha(root/'C-input.json')==EF1_SHA;reports.append(r)
 def file(root,name):
  p=root/name;r=reports[roots.index(root)];assert sha(p)==r['downloads'][name]['sha256'];return p
 # Prior old raw identity and no-field candidate / same-session legacy restore parity.
 for name,expected in PREVIOUS.items():
  paths=[file(args.a,name+'.glb'),file(args.b,name+'.glb'),file(args.c,'restored-'+name+'.glb')]
  assert {sha(p)for p in paths}=={expected},(name,[sha(p)for p in paths],expected)
 assert sha(file(args.c,'ordinary-after.glb'))==sha(file(args.c,'ordinary.glb'))
 assert len({sha(file(args.a,'cg-omit.glb')),sha(file(args.b,'cg-omit.glb')),sha(file(args.c,'restored-cg-omit.glb'))})==1,'E legacy omit exact new A/B/restored (no historical omit claim)'
 for root in roots:
  for key in KEYS:assert sha(file(root,'before.'+key))==sha(file(root,'after.'+key))
 for key in KEYS:
  a,b,c,restore=[file(root,name)for root,name in [(args.a,'before.'+key),(args.b,'before.'+key),(args.c,'before.'+key),(args.c,'restored.'+key)]]
  assert sha(a)==sha(b)==sha(restore)==E_CAD[key],key+' prior E legacy parity'
  if key!='json':assert sha(c)==sha(a),key+' unrelated ordinary output'
  else:
   old=json.loads(a.read_bytes());new=json.loads(c.read_bytes());field=new['project'].pop('floorFinishRegionsV1')
   assert new==old and len(field['regions'])==1 and field['regions'][0]['id']==OWNER
 ao=file(args.a,'ordinary.glb');co=file(args.c,'ordinary.glb');ci=file(args.c,'cg-include.glb');cm=file(args.c,'cg-omit.glb')
 legacy=old_floor(ao)
 ga=g.graph(ao,omit_floor=True,case='ceil1');gc=g.graph(co,omit_floor=True,partition=True,case='ceil1')
 g.equal_graph(ga,gc,'only physical floor subtree changes in C')
 expected=g.graph(co,remove_targets=True,omit_floor=True,partition=True,case='ceil1')
 expected_omit=g.graph(co,remove_targets=True,remove_ceiling=True,omit_floor=True,partition=True,case='ceil1')
 inc=g.graph(ci,cg_policy='include-registered',omit_floor=True,partition=True,case='ceil1');om=g.graph(cm,cg_policy='omit-cutaway',omit_floor=True,partition=True,case='ceil1')
 g.equal_graph(expected,inc,'E-F1 CG only planning leaves');g.equal_graph(expected_omit,om,'E-F1 CG omit only planning leaves and registered ceiling')
 assert len(gc['rows'])-len(inc['rows'])==11 and len(gc['rows'])-len(om['rows'])==12
 physical=[partition_floor(p,legacy)for p in [co,ci,cm]];assert physical[0]==physical[1]==physical[2],'C CG physical floor changed'
 receipt={'terminal':'PASS_E_F1_RAW_PHYSICAL_PARTITION_AND_COHERENT_LEGACY_EXACT','legacyPreviousExact':PREVIOUS,'legacyCADPreviousExact':E_CAD,'EsourceSHA':E_SHA,'EF1sourceSHA':EF1_SHA,'CordinarySHA':sha(co),'CcgIncludeSHA':sha(ci),'CcgOmitSHA':sha(cm),'physical':physical[0],'nonFloorRawRows':len(gc['rows']),'removedPlanning11':gc['targets'],'nativeRoster40':gc['imports'],'uniqueNearAssets':14,'registeredCeilingIncluded':inc['ceilings'],'registeredCeilingOmitted':om['ceilings'],'ElegacyOmitSHA':sha(file(args.a,'cg-omit.glb')),'lifecycleReceiptSHA':sha(args.lifecycle),'scope':'actual raw GLB, no visual/native GPU/installation/price certification'}
 args.out.write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n');print(receipt['terminal'])
if __name__=='__main__':main()
