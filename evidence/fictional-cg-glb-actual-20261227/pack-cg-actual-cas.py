"""Exact CG actual evidence CAS packing, ordinary raw external refs, CG metadata-only reconstruction where byte verified."""
import argparse,hashlib,json,struct,zipfile
from pathlib import Path
REFS=json.loads("{\"entry\":{\"manifestPath\":\"evidence/fictional-entry-authority-20261227/CAS-manifest.json\",\"manifestGit\":\"b0777fff7615d8a2a6ae15d4a3de827886191898\",\"archivePath\":\"B/exported.glb\",\"sha256\":\"b24f5a736fa99691cc914ab06ec4eec784a7ad4e293b0f47da8daf4ab42e260a\",\"bytes\":10995044,\"glbGit\":\"82d088cd3c16c0abd626c302d001c689b4def40e\"},\"ceil1\":{\"manifestPath\":\"evidence/fictional-cafe-ceiling-source-variant/actual-capture30/CAS-manifest.json\",\"manifestGit\":\"0ae1554d1315617a3b32ad482b180c1613675025\",\"archivePath\":\"fictional-cafe-ceiling-triplet-capture30-2001/B/exported.glb\",\"sha256\":\"b80289026718843ce8af8ad536030b8a55ff84f223612379ed5e290dd35bc394\",\"bytes\":10998748,\"glbGit\":\"92a86c8559230b2e060c4d7d7ed8b22bd5b84c3e\"}}")
def sha(b):return hashlib.sha256(b).hexdigest()
def git(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def glb(b):
 magic,v,total=struct.unpack_from('<4sII',b,0);assert(magic,v,total)==(b'glTF',2,len(b));n,k=struct.unpack_from('<I4s',b,12);assert k==b'JSON' and n%4==0
 o=20+n;bn,bk=struct.unpack_from('<I4s',b,o);assert bk==b'BIN\0'and bn%4==0 and o+8+bn==len(b)
 return b[20:o],b[o+8:],json.loads(b[20:o])
def meta_bytes(meta):return json.dumps(meta,ensure_ascii=False,separators=(',',':')).encode()
def reconstruct_cg(base,old,new):
 j,raw,_=glb(base);old=meta_bytes(old);new=meta_bytes(new);assert j.count(old)==1
 j=j.rstrip(b' ').replace(old,new,1);j+=b' '*((-len(j))%4)
 return struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(raw))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(raw),b'BIN\0')+raw
def cgmeta(b):
 j,raw,doc=glb(b);root=doc['nodes'][doc['scenes'][doc.get('scene',0)]['nodes'][0]];return root.get('extras',{}).get('cgExport'),sha(raw)
def main():
 p=argparse.ArgumentParser()
 for k in ['original','ceil1','external-entry','external-ceil1','out','manifest']:p.add_argument('--'+k,type=Path,required=True)
 a=p.parse_args();assert not a.out.exists()and not a.manifest.exists()and a.out.resolve().is_relative_to(Path('/tmp'))and a.manifest.resolve().is_relative_to(Path('/tmp'))
 ext={k:p.read_bytes()for k,p in {'entry':a.external_entry,'ceil1':a.external_ceil1}.items()}
 for k,b in ext.items():assert sha(b)==REFS[k]['sha256']and len(b)==REFS[k]['bytes']and git(b)==REFS[k]['glbGit']
 roots={'original':a.original,'ceil1':a.ceil1};files={};receipts={}
 for case,root in roots.items():
  assert root.is_dir()
  receipt=json.loads((root/'receipt.json').read_bytes());assert receipt['terminal']=='PASS_RAW_EXACT_ORDINARY_AND_CG_SEMANTIC_ONLY'and receipt['case']==case
  receipts[case]={'sha256':sha((root/'receipt.json').read_bytes()),'ordinaryNodes':receipt['ordinaryNodes'],'cgIncludeNodes':receipt['cgIncludeNodes'],'cgOmitNodes':receipt['cgOmitNodes']}
  for arm in ['A0','B','A1']:
   r=json.loads((root/arm/'report.json').read_text());assert r['terminal']=='PASS_PUBLIC_DOWNLOADS_RAW_COMPARE_PENDING'and r['arm']==arm and r['case']==case and all(x['pass']for x in r['checks'])
   for name,d in r['downloads'].items():
    path=root/arm/name;assert sha(path.read_bytes())==d['sha256']and path.stat().st_size==d['bytes'],path
   for name,d in r['screens'].items():
    path=root/arm/(name+'.png');assert sha(path.read_bytes())==d['sha256']and path.stat().st_size==d['bytes'],path
  for path in sorted(root.rglob('*')):
   assert not path.is_symlink(),path
   if path.is_file():files[case+'/'+str(path.relative_to(root))]=path
 # Longest binary content preserved first; original include precedes original omit, then CEIL1.
 def order(item):
  name,path=item
  if path.suffix=='.glb'and path.name.startswith('cg-'):
   return(0,0 if name.startswith('original/')else 1,0 if 'include'in name and 'hidden'not in name else 1 if 'hidden'in name else 2,name)
  return(1,0,0,name)
 paths={};objects={};known={};cg_bases=[];externalBySha={v['sha256']:k for k,v in REFS.items()}
 for name,path in sorted(files.items(),key=order):
  b=path.read_bytes();h=sha(b);row={'sha256':h,'bytes':len(b)}
  if h in externalBySha:
   k=externalBySha[h];assert b==ext[k];row.update({'kind':'external-cas','ref':k})
  elif h in known:
   row.update({'kind':'duplicate','source':known[h]})
  elif path.suffix=='.glb'and path.name.startswith('cg-'):
   meta,bins=cgmeta(b);assert meta is not None
   reconstruction=None
   for baseName,baseSha,baseMeta,baseBin,baseBytes in cg_bases:
    if bins==baseBin and reconstruct_cg(baseBytes,baseMeta,meta)==b:
     reconstruction={'kind':'cg-metadata-rebuild','basePath':baseName,'baseSHA256':baseSha,'oldMeta':baseMeta,'newMeta':meta,'binSHA256':bins};break
   if reconstruction:row.update(reconstruction)
   else:
    obj='objects/'+h;objects[obj]=b;row.update({'kind':'object','object':obj});cg_bases.append((name,h,meta,bins,b))
  else:
   obj='objects/'+h;objects[obj]=b;row.update({'kind':'object','object':obj})
  paths[name]=row;known.setdefault(h,name)
 manifest={'scope':'Exact original+CEIL1 public A0/B/A1 and raw comparator PASS; ordinary raw external prior CAS, no renderer imagery claim','externalCAS':REFS,'receipts':receipts,'paths':paths,'objects':{n:{'sha256':sha(b),'bytes':len(b),'git':git(b)}for n,b in objects.items()},'pathCount':len(paths),'objectCount':len(objects),'exactRestoreVerified':True}
 with zipfile.ZipFile(a.out,'x',compression=zipfile.ZIP_DEFLATED,compresslevel=1)as z:
  for n,b in objects.items():z.writestr(n,b)
  z.writestr('restore-map.json',json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
 with zipfile.ZipFile(a.out)as z:
  cache={}
  def restore(name):
   if name in cache:return cache[name]
   row=paths[name];kind=row['kind']
   if kind=='object':b=z.read(row['object'])
   elif kind=='external-cas':b=ext[row['ref']]
   elif kind=='duplicate':b=restore(row['source'])
   elif kind=='cg-metadata-rebuild':
    base=restore(row['basePath']);assert sha(base)==row['baseSHA256']and cgmeta(base)[1]==row['binSHA256'];b=reconstruct_cg(base,row['oldMeta'],row['newMeta'])
   else:raise AssertionError(kind)
   assert len(b)==row['bytes']and sha(b)==row['sha256'];cache[name]=b;return b
  for name,path in files.items():assert restore(name)==path.read_bytes(),name
 b=a.out.read_bytes();manifest.update({'archive':a.out.name,'archiveSHA256':sha(b),'archiveBytes':len(b),'archiveGit':git(b),'parts':[{'index':i,'offset':off,'bytes':len(b[off:off+480000]),'sha256':sha(b[off:off+480000]),'git':git(b[off:off+480000])}for i,off in enumerate(range(0,len(b),480000))]})
 a.manifest.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
 print(json.dumps({'status':'all original paths restored byte exact','paths':len(paths),'objects':len(objects),'archiveBytes':len(b),'archiveSHA256':sha(b),'rebuilds':sum(x['kind']=='cg-metadata-rebuild'for x in paths.values()),'external':sum(x['kind']=='external-cas'for x in paths.values())}))
if __name__=='__main__':main()
