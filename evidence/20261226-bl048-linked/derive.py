"""BL048 v0.1.0 lossless H1650 source derivative: exact original Blender GLB subtraction only.
No actual editing/Blender re-export or new .blend. BL047 source, raw and old HOLD remain unchanged; no height scaling.
"""
import argparse,hashlib,json,struct,zipfile,copy
from pathlib import Path
sha=lambda b:hashlib.sha256(b).hexdigest()
ARCHIVE_SHA='d427b088e23e727596704bbb941be02f839f383478993a558a29424e425d1d15'
OLD='storeexpress-61-651-3-4-black-net-double'; NEW='storeexpress-61-651-4-4-black-net-double-linked-reference'
PINS={'near':('efc53dee714ce7a12302cbd5830a7c40e5d10a410aa95c0154063afd1e8421e0',1628,68,1536),'mid':('ad88fe267b6e31d391bafc7fa2eee1edcd82d1c452b0ae5dfe30914ea2db3d4b',772,32,716),'far':('706b777825f0fa965554e448f8ad68ec2b7dd7e604c0ad165241d995abef5cba',380,32,324)}
def decode(b):
 magic,v,n,jlen,t=struct.unpack_from('<4sIII4s',b);assert(magic,v,n,t)==(b'glTF',2,len(b),b'JSON')
 j=json.loads(b[20:20+jlen]);blen,t=struct.unpack_from('<I4s',b,20+jlen);assert t==b'BIN\0'and 28+jlen+blen==len(b)
 raw=b[28+jlen:];views=[raw[w.get('byteOffset',0):w.get('byteOffset',0)+w['byteLength']]for w in j['bufferViews']]
 assert len(views)==9 and len(j['accessors'])==9 and len(j['meshes'])==3
 assert all(not any(k in v for k in ('byteStride','extensions')) and v['buffer']==0 for v in j['bufferViews'])
 assert all(a['bufferView']==i and a.get('byteOffset',0)==0 and a.get('componentType')==(5123 if i%3==2 else 5126)for i,a in enumerate(j['accessors']))
 return j,views
def derive(b,lod):
 oldsha,oldtri,foot,newtri=PINS[lod];assert sha(b)==oldsha
 j,v=decode(b);records=[];removed=0
 for pi,tri_expected in [(3,24),(6,foot)]:
  ac=j['accessors'];pos=v[pi];norm=v[pi+1];idx=v[pi+2]
  p=list(struct.iter_unpack('<3f',pos));inds=[x[0] for x in struct.iter_unpack('<H',idx)]
  assert len(p)==ac[pi]['count']==ac[pi+1]['count'] and len(inds)==ac[pi+2]['count']
  old_t=[inds[i:i+3] for i in range(0,len(inds),3)]
  cut=[t for t in old_t if max(p[i][0]for i in t)<-.437+1e-7];keep=[t for t in old_t if max(p[i][0]for i in t)>=-.437+1e-7];assert len(cut)==tri_expected
  used=sorted(set(i for t in keep for i in t));drop=sorted(set(range(len(p)))-set(used))
  assert all(p[i][0]<-.437+1e-7 for i in drop) and set(i for t in cut for i in t).isdisjoint(used)
  mp={old:new for new,old in enumerate(used)}
  v[pi]=b''.join(pos[i*12:i*12+12]for i in used);v[pi+1]=b''.join(norm[i*12:i*12+12]for i in used);v[pi+2]=struct.pack('<'+'H'*(len(keep)*3),*(mp[i]for t in keep for i in t))
  ac[pi]['count']=ac[pi+1]['count']=len(used);ac[pi+2]['count']=len(keep)*3
  ac[pi]['min']=[min(p[i][k]for i in used)for k in range(3)];ac[pi]['max']=[max(p[i][k]for i in used)for k in range(3)]
  removed+=len(cut);records.append({'accessor':pi,'removedTriangles':len(cut),'removedVertices':drop,'keptVertexCount':len(used)})
 assert oldtri-removed==newtri
 ex=j['nodes'][-1]['extras'];assert ex['assetId']==OLD and ex['lod']==lod
 ex.update(assetId=NEW,revision='0.1.0',placementMode='linked-component-reference',supportSurface=False,manufacturerEndorsement=False,standaloneAllowed=False,sourceNominalMm=[900,876,1650],nominalInterfaceLocalXMm=-437,parentBodySku='61-651-3-4',nominalRelativeTranslationMm=[900,0,0],state='Non-self-standing raw subtraction proxy only; no actual attachment, load, installation, demand or registration proof',fidelity='Original H1650 Blender v0.1.0 source raw geometry/material preserved except source shared-post/leg/2-feet triangles and vertices removed; no new editable Blend',sourceRawSHA256=oldsha,derivation='exact retained vertex/normal bytes and index order; not Blender re-export')
 j['nodes'][-1]['name']=NEW
 # All unchanged buffer view payload bytes maintained. Compact aligned output.
 data=bytearray()
 for i,part in enumerate(v):
  while len(data)%4:data.append(0)
  j['bufferViews'][i]['byteOffset']=len(data);j['bufferViews'][i]['byteLength']=len(part);data.extend(part)
 while len(data)%4:data.append(0)
 j['buffers'][0]['byteLength']=len(data)
 js=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode()
 js+=b' ' *((-len(js))%4)
 total=12+8+len(js)+8+len(data)
 out=struct.pack('<4sII',b'glTF',2,total)+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(data),b'BIN\0')+data
 return out,{'lod':lod,'originalSha256':oldsha,'sha256':sha(out),'bytes':len(out),'triangles':newtri,'draws':3,'delta':records}
def main():
 p=argparse.ArgumentParser();p.add_argument('--archive',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
 assert sha(a.archive.read_bytes())==ARCHIVE_SHA
 z=zipfile.ZipFile(a.archive);a.out.mkdir(parents=True,exist_ok=False)
 r={'assetId':NEW,'revision':'0.1.0','sourceNominalMm':[900,876,1650],'nominalIsNotProxyAABB':True,'sourceArchiveSHA256':ARCHIVE_SHA,'sourceDistinctHeight':1650,'heightScalingApplied':False,'relatedBL047Evidence':'c578bd91059f897e291ad5b9bdf239a80ad084d8','newBlenderExport':False,'newEditableBlend':False,'registration':False,'derivation':'original Blender GLB exact subtraction, no generated .blend, no re-export','status':'RAW_DERIVATION_ONLY_PENDING_AUDIT','lods':[]}
 for lod in PINS:
  b=z.read(OLD+'-'+lod+'.glb');out,rec=derive(b,lod);(a.out/(NEW+'-'+lod+'.glb')).write_bytes(out);r['lods'].append(rec)
 (a.out/'derived-raw-manifest.json').write_text(json.dumps(r,indent=2)+'\n')
 print(json.dumps(r,indent=2))
if __name__=='__main__':main()
