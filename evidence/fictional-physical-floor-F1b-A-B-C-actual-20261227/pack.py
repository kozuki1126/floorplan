import pathlib,hashlib,json,zipfile,io,base64,sys,struct
sha=lambda b:hashlib.sha256(b).hexdigest()
git=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
roots={k:pathlib.Path('/tmp/f1b-'+k)for k in 'ABC'}
files={k+'/'+str(p.relative_to(root)):p for k,root in roots.items()for p in sorted(root.rglob('*'))if p.is_file()}
files['raw-receipt.json']=pathlib.Path('/tmp/f1b-raw-receipt.json')
receipt=json.loads(files['raw-receipt.json'].read_bytes());assert receipt['terminal']=='PASS_F1B_RAW_PHYSICAL_PARTITION_AND_LEGACY_EXACT'
for k,root in roots.items():
 r=json.loads((root/'report.json').read_bytes());assert r['arm']==k and r['terminal']=='PASS_PUBLIC_DOWNLOADS_RAW_COMPARE_PENDING'and all(x['pass']for x in r['checks'])
 for name,d in r['downloads'].items():
  p=root/name;assert sha(p.read_bytes())==d['sha256']and p.stat().st_size==d['bytes']
 for name,d in r['screens'].items():
  p=root/(name+'.png');assert sha(p.read_bytes())==d['sha256']and p.stat().st_size==d['bytes']
prior=json.loads(pathlib.Path('/tmp/cg-CSV-actual-CAS-manifest.json').read_bytes())
l2root=pathlib.Path('/tmp/f1b-L2-1440')
external={};extbytes={};externalSha={}
for local,old in {'A/ordinary.glb':'original/A0/ordinary-visible.glb','A/cg-include.glb':'original/B/cg-visible-include.glb','A/cg-omit.glb':'original/B/cg-visible-omit.glb'}.items():
 b=files[local].read_bytes();d=prior['paths'][old];assert sha(b)==d['sha256']and len(b)==d['bytes']
 key='legacy/'+local;external[key]={'manifestPath':'evidence/fictional-cg-glb-actual-20261227/CAS-manifest.json','manifestGit':'2ef096feebd64693cddffb0da49db88dc29f7dd4','archivePath':old,'sha256':sha(b),'bytes':len(b)}
 extbytes[key]=b;externalSha[sha(b)]=key
# L2 prior exact archive references, only when a current path actually matches.
l2bysha={}
for p in sorted(l2root.rglob('*')):
 if p.is_file():l2bysha.setdefault(sha(p.read_bytes()),p)
for name,p in files.items():
 if p.suffix=='.glb':continue
 b=p.read_bytes();h=sha(b)
 if h in l2bysha and h not in externalSha:
  old=l2bysha[h];assert old.read_bytes()==b;key='L2/'+str(old.relative_to(l2root))
  external[key]={'manifestPath':'evidence/fictional-physical-floor-F1b-L2-PASS-20261227/CAS-manifest.json','manifestGit':'ef8ebf20fcf4adc9494434559b3efccf73741c7d','archivePath':str(old.relative_to(l2root)),'sha256':h,'bytes':len(b)}
  extbytes[key]=b;externalSha[h]=key
def glb(b):
 magic,v,total=struct.unpack_from('<4sII',b,0);assert(magic,v,total)==(b'glTF',2,len(b))
 n,k=struct.unpack_from('<I4s',b,12);assert k==b'JSON'and n%4==0
 o=20+n;bn,bk=struct.unpack_from('<I4s',b,o);assert bk==b'BIN\0'and bn%4==0 and o+8+bn==len(b)
 return b[20:o],b[o+8:],json.loads(b[20:o])
def assemble(j,raw):return struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(raw))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(raw),b'BIN\0')+raw
objects={}
def obj(b):
 h=sha(b);name='objects/'+h;objects.setdefault(name,b);assert objects[name]==b;return name
def cgmeta(b):return glb(b)[2]['nodes'][0]['extras']['cgExport']
def reconstruct_meta(base,old,new):
 j,raw,_=glb(base);a=json.dumps(old,ensure_ascii=False,separators=(',',':')).encode();z=json.dumps(new,ensure_ascii=False,separators=(',',':')).encode();assert j.count(a)==1
 j=j.rstrip(b' ').replace(a,z,1);j+=b' '*((-len(j))%4);return assemble(j,raw)
def delta(base,target):
 bj,br,bd=glb(base);tj,tr,td=glb(target);lookup={}
 for v in bd['bufferViews']:
  assert v.get('buffer',0)==0;o=v.get('byteOffset',0);n=v['byteLength'];assert 0<=o<=o+n<=len(br)
  b=br[o:o+n];lookup.setdefault((sha(b),n),o)
 spans=sorted((v.get('byteOffset',0),v['byteLength'])for v in td['bufferViews']);cursor=0;literals=bytearray();ranges=[]
 def add(source,o,n):
  if n==0:return
  if ranges and ranges[-1]['source']==source and ranges[-1]['offset']+ranges[-1]['bytes']==o:ranges[-1]['bytes']+=n
  else:ranges.append({'source':source,'offset':o,'bytes':n})
 def literal(b):
  o=len(literals);literals.extend(b);add('literal',o,len(b))
 for off,n in spans:
  assert cursor<=off<=off+n<=len(tr)
  if off>cursor:literal(tr[cursor:off])
  b=tr[off:off+n];match=lookup.get((sha(b),n))
  if match is not None and br[match:match+n]==b:add('base',match,n)
  else:literal(b)
  cursor=off+n
 if cursor<len(tr):literal(tr[cursor:])
 rebuilt=b''.join((br if r['source']=='base'else literals)[r['offset']:r['offset']+r['bytes']]for r in ranges)
 assert rebuilt==tr and assemble(tj,rebuilt)==target
 return {'jsonObject':obj(tj),'literalObject':obj(bytes(literals)),'rangeObject':obj(b''.join(struct.pack('<BII',0 if r['source']=='base'else 1,r['offset'],r['bytes'])for r in ranges)),'rangeCount':len(ranges),'rangeEncoding':'<BII source0base1literal,offset,length','binSHA256':sha(tr),'baseBinSHA256':sha(br),'binBytes':len(tr),'literalBytes':len(literals)}
paths={};known={};cache={}
order=['A/ordinary.glb','A/cg-include.glb','A/cg-omit.glb','C/ordinary.glb','C/cg-include.glb','C/cg-omit.glb']
for name in order+sorted(set(files)-set(order)):
 b=files[name].read_bytes();h=sha(b);row={'sha256':h,'bytes':len(b),'gitBlob':git(b)}
 if h in externalSha:row.update(kind='external-cas',ref=externalSha[h]);assert b==extbytes[externalSha[h]]
 elif h in known:row.update(kind='duplicate',source=known[h])
 elif name in ('C/ordinary.glb','C/cg-include.glb'):
  base='A/ordinary.glb'if name=='C/ordinary.glb'else'C/ordinary.glb';baseb=files[base].read_bytes()
  row.update(kind='glb-buffer-delta',basePath=base,baseSHA256=sha(baseb),**delta(baseb,b))
 elif name=='C/cg-omit.glb':
  base='C/cg-include.glb';baseb=files[base].read_bytes();old,new=cgmeta(baseb),cgmeta(b)
  assert reconstruct_meta(baseb,old,new)==b
  row.update(kind='cg-metadata-rebuild',basePath=base,baseSHA256=sha(baseb),oldMeta=old,newMeta=new,binSHA256=sha(glb(b)[1]))
 else:row.update(kind='object',object=obj(b))
 paths[name]=row;known.setdefault(h,name)
bio=io.BytesIO()
with zipfile.ZipFile(bio,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=1)as z:
 for k,b in sorted(objects.items()):
  zi=zipfile.ZipInfo(k,(1980,1,1,0,0,0));zi.compress_type=zipfile.ZIP_DEFLATED;z.writestr(zi,b,compresslevel=1)
archive=bio.getvalue()
with zipfile.ZipFile(io.BytesIO(archive))as z:
 def restore(name):
  if name in cache:return cache[name]
  d=paths[name];kind=d['kind']
  if kind=='external-cas':b=extbytes[d['ref']]
  elif kind=='duplicate':b=restore(d['source'])
  elif kind=='object':b=z.read(d['object'])
  elif kind=='cg-metadata-rebuild':
   base=restore(d['basePath']);assert sha(base)==d['baseSHA256']and sha(glb(base)[1])==d['binSHA256'];b=reconstruct_meta(base,d['oldMeta'],d['newMeta'])
  elif kind=='glb-buffer-delta':
   base=restore(d['basePath']);assert sha(base)==d['baseSHA256'];br=glb(base)[1];assert sha(br)==d['baseBinSHA256']
   lit=z.read(d['literalObject']);ranges=z.read(d['rangeObject']);assert len(ranges)==d['rangeCount']*9;raw=b''.join((br if source==0 else lit)[off:off+n]for source,off,n in struct.iter_unpack('<BII',ranges));assert len(raw)==d['binBytes']and sha(raw)==d['binSHA256'];b=assemble(z.read(d['jsonObject']),raw)
  else:raise AssertionError(kind)
  assert len(b)==d['bytes']and sha(b)==d['sha256']and git(b)==d['gitBlob'];cache[name]=b;return b
 for name,p in files.items():assert restore(name)==p.read_bytes(),name
parts=[]
for i in range(0,len(archive),480000):
 b=archive[i:i+480000];parts.append({'name':'part-%03d.bin'%(i//480000),'offset':i,'bytes':len(b),'sha256':sha(b),'gitBlob':git(b)})
m={'scope':'F1b actual A/B/C public+raw physical partition PASS, prior legacy/L2 external CAS exact, no rendered image claim','pathCount':len(paths),'objectCount':len(objects),'objects':{k:{'sha256':sha(b),'bytes':len(b),'gitBlob':git(b)}for k,b in objects.items()},'externalCAS':external,'paths':paths,'exactRestore':True,'archiveBytes':len(archive),'archiveSHA256':sha(archive),'parts':parts}
if len(sys.argv)>1:
 i=int(sys.argv[1]);d=parts[i];print(base64.b64encode(archive[d['offset']:d['offset']+d['bytes']]).decode())
else:print(json.dumps(m))
