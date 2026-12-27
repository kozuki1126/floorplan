#!/usr/bin/env python3
"""Restore exact F1b A/B/C actual raw. External bytes must first be restored from pinned prior CAS manifests."""
import pathlib,hashlib,json,zipfile,io,sys,struct
bundle=pathlib.Path(sys.argv[1]);external=pathlib.Path(sys.argv[2]);out=pathlib.Path(sys.argv[3]);assert not out.exists()
m=json.loads((bundle/'CAS-manifest.json').read_text());sha=lambda b:hashlib.sha256(b).hexdigest();git=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
parts=[]
for row in m['parts']:
 b=(bundle/row['name']).read_bytes();assert len(b)==row['bytes']and sha(b)==row['sha256']and git(b)==row['gitBlob'];parts.append(b)
archive=b''.join(parts);assert len(archive)==m['archiveBytes']and sha(archive)==m['archiveSHA256']
ext={}
for key,row in m['externalCAS'].items():
 b=(external/key).read_bytes();assert len(b)==row['bytes']and sha(b)==row['sha256'];ext[key]=b
def glb(b):
 magic,v,total=struct.unpack_from('<4sII',b,0);assert(magic,v,total)==(b'glTF',2,len(b));n,k=struct.unpack_from('<I4s',b,12);assert k==b'JSON'and n%4==0
 o=20+n;bn,bk=struct.unpack_from('<I4s',b,o);assert bk==b'BIN\0'and bn%4==0 and o+8+bn==len(b);return b[20:o],b[o+8:]
def assemble(j,raw):return struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(raw))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(raw),b'BIN\0')+raw
cache={};out.mkdir()
with zipfile.ZipFile(io.BytesIO(archive))as z:
 for name,row in m['objects'].items():b=z.read(name);assert len(b)==row['bytes']and sha(b)==row['sha256']and git(b)==row['gitBlob']
 def restore(name):
  if name in cache:return cache[name]
  d=m['paths'][name];kind=d['kind']
  if kind=='external-cas':b=ext[d['ref']]
  elif kind=='duplicate':b=restore(d['source'])
  elif kind=='object':b=z.read(d['object'])
  elif kind=='cg-metadata-rebuild':
   base=restore(d['basePath']);assert sha(base)==d['baseSHA256'];j,raw=glb(base);assert sha(raw)==d['binSHA256']
   old=json.dumps(d['oldMeta'],ensure_ascii=False,separators=(',',':')).encode();new=json.dumps(d['newMeta'],ensure_ascii=False,separators=(',',':')).encode();assert j.count(old)==1
   j=j.rstrip(b' ').replace(old,new,1);j+=b' '*((-len(j))%4);b=assemble(j,raw)
  elif kind=='glb-buffer-delta':
   base=restore(d['basePath']);assert sha(base)==d['baseSHA256'];br=glb(base)[1];assert sha(br)==d['baseBinSHA256'];lit=z.read(d['literalObject']);ranges=z.read(d['rangeObject'])
   assert len(ranges)==d['rangeCount']*9
   chunks=[]
   for source,offset,n in struct.iter_unpack('<BII',ranges):
    assert source in (0,1);buf=br if source==0 else lit;assert offset+n<=len(buf);chunks.append(buf[offset:offset+n])
   raw=b''.join(chunks);assert len(raw)==d['binBytes']and sha(raw)==d['binSHA256'];b=assemble(z.read(d['jsonObject']),raw)
  else:raise AssertionError(kind)
  assert len(b)==d['bytes']and sha(b)==d['sha256']and git(b)==d['gitBlob'];cache[name]=b;return b
 for name in m['paths']:
  p=out/name;assert p.resolve().is_relative_to(out.resolve());p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(restore(name))
print('restored exact',len(m['paths']),'paths')
