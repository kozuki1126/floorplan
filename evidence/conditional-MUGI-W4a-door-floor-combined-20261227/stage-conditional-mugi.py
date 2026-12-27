import pathlib,hashlib,json,subprocess,re,argparse,os,tempfile,stat
ap=argparse.ArgumentParser()
for k in ('w4a','combined','mugi','target'):ap.add_argument('--'+k,type=pathlib.Path,required=True)
ap.add_argument('--apply',action='store_true');args=ap.parse_args()
roots=[args.w4a.resolve(),args.combined.resolve(),args.mugi.resolve()]
target=args.target.resolve()
assert target.is_relative_to(pathlib.Path('/tmp')) and target not in roots and target.is_dir() and not (target/'dist').exists()
assert not any(target.is_relative_to(r) or r.is_relative_to(target) for r in roots)
def sha(b):return hashlib.sha256(b).hexdigest()
def digest(d):return sha(json.dumps(d,sort_keys=True,separators=(',',':')).encode())
base,c,m=[{str(x.relative_to(r)):sha(x.read_bytes()) for x in (r/'src').rglob('*') if x.is_file()} for r in roots]
assert (len(base),digest(base))==(1186,'0b95533eb0f879491de1af2197a00f4ff76b8e3ae6973a82f11756554c2217fc')
assert (len(c),digest(c))==(1199,'8ee117f4d2624c8c9878a33b68db151d8d4c6c518c905397327d21a5645a54c4')
assert (len(m),digest(m))==(1188,'89b40b90257bb62e54a5a7dc3648151fdfa89d15803eac79dc72d207e18a6819')
ca={k for k in base.keys()|c.keys()if base.get(k)!=c.get(k)}
ma={k for k in base.keys()|m.keys()if base.get(k)!=m.get(k)}
merged=dict(m);proof={};payload={}
floor=b"import { inspectFloorFinishRegionsV1 } from './floorFinishRegionsV1';"
mugi=b"import { sanitizeZoneFrontWallAuthorityV1 } from './zoneFrontWallAuthorityV1';"
for k in sorted(ca&ma):
 results=[]
 for x,y in [(roots[1],roots[2]),(roots[2],roots[1])]:
  z=subprocess.run(['git','merge-file','-p','-L','current','-L','base','-L','other',str(x/k),str(roots[0]/k),str(y/k)],capture_output=True)
  raw=z.stdout
  if k=='src/lib/storage.ts':
   assert z.returncode==1
   nl=b'\r\n' if b'\r\n' in raw else b'\n'
   expected=nl.join([b'<<<<<<< current',floor,b'=======',mugi,b'>>>>>>> other'])+nl
   reversed=nl.join([b'<<<<<<< current',mugi,b'=======',floor,b'>>>>>>> other'])+nl
   assert raw.count(expected)+raw.count(reversed)==1
   raw=raw.replace(expected,floor+nl+mugi+nl).replace(reversed,floor+nl+mugi+nl)
   assert b'<<<<<<< ' not in raw and b'>>>>>>> ' not in raw
  else:assert z.returncode==0
  results.append(raw)
 assert results[0]==results[1],k
 raw=results[0];merged[k]=sha(raw);payload[k]=raw
 proof[k]={'base':base[k],'combined':c[k],'mugi':m[k],'merged':merged[k],'git':hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest(),'bytes':len(raw),'resolution':'both imports only explicit floor then MUGI'if k=='src/lib/storage.ts'else'clean both merge orders'}
for k in ca-ma:
 merged[k]=c[k];payload[k]=(roots[1]/k).read_bytes()
 assert sha(payload[k])==c[k]
for k in ma-ca:assert merged[k]==m[k]
assert set(payload)==ca
def inv(r,groups):
 return {str(p.relative_to(r)):sha(p.read_bytes())for g in groups for p in(r/g).rglob('*')if p.is_file()}
assert inv(target,['src'])==m
assert (len(inv(target,['assets','public','scripts'])),digest(inv(target,['assets','public','scripts'])))==(318,'7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168')
for k in payload:
 f=target/k
 assert f.parent.is_dir() and f.resolve().is_relative_to(target) and not f.is_symlink()
 if f.exists():assert f.is_file()and f.stat().st_nlink==1
 assert sha(payload[k])==merged[k]
assert digest(merged)=='5c5c02bceb0d123ca152cf3cf25c6234c3a95b7543db9bd4aeb719ea8e9966c0'
if args.apply:
 # Stage only private target, after every precondition and full payload hash.
 for k,data in sorted(payload.items()):
  f=target/k
  mode=stat.S_IMODE(f.stat().st_mode)if f.exists()else 0o644
  fd,p=tempfile.mkstemp(prefix='.combined-private-',dir=f.parent)
  try:
   with os.fdopen(fd,'wb')as s:s.write(data)
   os.chmod(p,mode);os.replace(p,f)
  finally:
   if os.path.exists(p):os.unlink(p)
 assert inv(target,['src'])==merged
else:
 assert inv(target,['src'])==m
print('APPLIED_PRIVATE_ONLY'if args.apply else'DRY_RUN_PRIVATE_ONLY')
assert len(merged)==1201
print(json.dumps({'sourceCount':len(merged),'digest':digest(merged),'overlap':proof,'mugiOnly':{k:m[k] for k in sorted(ma-ca)},'combinedOnly':{k:c[k] for k in sorted(ca-ma)},'deltaFromMugi':{k:{'before':m.get(k),'after':merged[k]} for k in sorted(ca)}},indent=2))
