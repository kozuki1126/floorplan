#!/usr/bin/env python3
"""Strict independent YORU B1 CG raw comparison. No rendering or safety admission."""
import pathlib,json,hashlib,collections,numpy as np,importlib.util,sys
P=pathlib.Path
helper=P('/tmp/n180-current-raw.py')
assert hashlib.sha256(helper.read_bytes()).hexdigest()=='3baa94ed94c3627828bab1b76c5890b3c828b76a74a7d13f317d875fd99ce77d'
spec=importlib.util.spec_from_file_location('raw',helper);h=importlib.util.module_from_spec(spec);spec.loader.exec_module(h)
read,sha,walk,scene_roots,matrix,accessor,trans=(getattr(h,k)for k in ('read','sha','walk','scene_roots','matrix','accessor','trans'))
digest=h.digest;raw_hash=h.raw_hash
W='wall-fictional-ramen-yoru-b1-kitchen-front';O='opening-fictional-ramen-yoru-b1-kitchen-passage'
OLD_NAMES={'厨房_kitchen_FrontLeftPartition','厨房_kitchen_FrontRightPartition','厨房_kitchen_PortalJamb','厨房_kitchen_PortalHead'}
A_SHA='c40c6c344e23c54cff0207fbbe0b6d6fed4999a246d0d909848c86a699f62ad8'
B_SHA='c8e4ed06dac2d9359ba38334a6ed7566be57b48a7025e56abf874b447a6d6bd7'
EXPECTED={'files':1255,'sha256':'f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb','algorithm':'sorted-src-path-NUL-size-NUL-sha256-LF-v1'}
def graph(path,arm):
 j,b=read(path);out={};targets=[];acache={};mcache={};tcache={};meshcache={}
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
   e=n.get('extras',{})
   old_target=name in OLD_NAMES
   new_target=e.get('selectableType')=='wall' and e.get('selectableId')==W
   if old_target or new_target:
    assert (arm=='B' and new_target and not old_target) or (arm!='B' and old_target and not new_target),(arm,name,e)
    targets.append((i,name))
    if old_target:assert 'mesh'in n and not n.get('children'),name
    else:assert 'mesh'not in n and n.get('children'),name
    continue
   out[key]=digest(q)
   nodes(n.get('children',[]),key)
 nodes(scene_roots(j))
 return j,b,out,targets

def load_arm(directory,arm):
 rp=directory/'worker/receipt.json';gp=directory/'worker/offline-diagnostic.glb';sp=directory/'supervisor.json';r=json.loads(rp.read_text());sup=json.loads(sp.read_text())
 assert r['terminal']==sup['terminal']=='YORU_B1_RAW_DISCOVERY_ONLY_NOT_ADMITTED' and sup['workerExit']['code']==0 and sup['workerReceiptSha']==sha(rp)
 assert r['nativeSha']==sup['nativeSha']==(B_SHA if arm=='B' else A_SHA)
 assert r['canonicalSha']==sup['canonicalSha'] and r['output']['fileSha']==sup['outputSha']==sha(gp)
 assert sup['sourceInventory']==sup['sourceAfter']==EXPECTED and r['discovery']['arm']==sup['arm']==arm
 assert not any(r[k]or sup[k]for k in ('rendererAdmission','videoAdmission','packageAdmission'))
 assert r['cgEvidence']['registeredCeilingIds']==r['cgEvidence']['includedCeilingIds']==[] and 'passiveCeiling'not in r['cgEvidence']
 assert len(r['fixtureRows'])==24 and len(r['assetRoster'])==12
 return gp,r,sup
def bboxes(j,bin,host):
 out=[];desc=list(walk(j,scene_roots(j)));parents={i:(n,m,p) for i,n,m,p in desc}
 for i,n,m,p in desc:
  if host not in p:continue
  e=n.get('extras',{})
  assert not e.get('exportExcluded') and not e.get('pickProxy'),('passage proxy leaked',i)
  if 'mesh' not in n:continue
  for q in j['meshes'][n['mesh']]['primitives']:
   if q.get('mode',4)!=4:
    assert q.get('mode') in (1,2,3),('unexpected target primitive',i,q.get('mode'));continue
   assert e.get('selectableType')=='wall' and e.get('selectableId')==W,('physical non-wall target',i,e)
   xyz=trans(accessor(j,bin,q['attributes']['POSITION']).astype(float),m);lo=xyz.min(0);hi=xyz.max(0)
   out.append({'node':i,'min':lo.tolist(),'max':hi.tolist()})
 return out
def main():
 dirs=list(map(P,sys.argv[1:4]));cadp=P(sys.argv[4]);output=P(sys.argv[5]);assert not output.exists()
 cad=json.loads(cadp.read_text());assert cad['terminal']=='YORU_B1_NATIVE_CAD_PASS_ONLY'
 aa,bb,aa1=[load_arm(d,a) for d,a in zip(dirs,('A0','B','A1'))]
 assert aa[0].read_bytes()==aa1[0].read_bytes(),'restoration raw byte HOLD'
 for arm,row in zip(('A0','B','A1'),(aa,bb,aa1)):
  r=row[1];assert r['canonicalSha']==cad['canonicalB' if arm=='B' else 'canonicalA0'] and r['discovery']['cadReceiptSha']==sha(cadp)
 assert aa[1]['fixtureRows']==bb[1]['fixtureRows']==aa1[1]['fixtureRows'],'fixture source and imported actual exact'
 assert sorted(aa[1]['assetRoster'],key=lambda x:x['id'])==sorted(bb[1]['assetRoster'],key=lambda x:x['id'])==sorted(aa1[1]['assetRoster'],key=lambda x:x['id'])
 ja,ba,ga,ta=graph(aa[0],'A0');jb,bi,gb,tb=graph(bb[0],'B');jc,bc,gc,tc=graph(aa1[0],'A1')
 assert collections.Counter(n for _,n in ta)==collections.Counter({'厨房_kitchen_FrontLeftPartition':1,'厨房_kitchen_FrontRightPartition':1,'厨房_kitchen_PortalJamb':2,'厨房_kitchen_PortalHead':1})
 assert ta==tc and len(tb)==1
 assert list(ga)==list(gb)==list(gc),'non-target source graph path/order changed'
 assert ga==gb==gc,'non-target graph/accessor/material/texture fingerprint changed'
 # New full-height left/right wall bodies and registered lintel above aperture.
 out=bboxes(jb,bi,tb[0][0]);assert len(out)==3,out
 want=[([-4,0,-1.995],[-1.44,2.8,-1.905]),([-1.44,2.12,-1.995],[1.44,2.8,-1.905]),([1.44,0,-1.995],[4,2.8,-1.905])]
 for row,(lo,hi) in zip(sorted(out,key=lambda x:x['min'][0]),want):
  assert np.max(np.abs(np.array(row['min'])-lo))<=1e-6 and np.max(np.abs(np.array(row['max'])-hi))<=1e-6,(row,lo,hi)
 # A source old native openings are retained by graph exactness. New passage has invisible pick proxy;
 # CAD/native owns ID; if empty raw group present, it must not contain physical triangles.
 for n in jb['nodes']:
  e=n.get('extras',{})
  if e.get('selectableId')==O:assert 'mesh'not in n and not e.get('pickProxy')
 receipt={'terminal':'YORU_B1_CG_RAW_TARGET_ONLY_PASS_DIAGNOSTIC','nativeSha':[A_SHA,B_SHA,A_SHA],'rawSha':[sha(x[0])for x in (aa,bb,aa1)],'restorationByteExact':True,'nonTargetGraphExact':len(ga),'oldGeneratedTargetNodes':ta,'newAuthoredHost':tb,'newWallSolidBounds':out,'fixtureRowsExact':24,'assetRosterExact':12,'ceilingCount':0,'actualCadSourceReceipt':sha(cadp),'scope':'CG include-registered no ceiling, node/material/accessor raw only; not ordinary raw, render or construction; lintel intentionally new above portal'}
 output.write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n');print(receipt['terminal'],len(ga))
if __name__=='__main__':main()
