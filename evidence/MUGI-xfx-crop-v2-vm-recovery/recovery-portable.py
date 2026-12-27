import subprocess,pathlib,hashlib,json,zipfile,io,concurrent.futures,sys
R=pathlib.Path(sys.argv[1]).resolve();T=pathlib.Path('/tmp');P=T/'mugi-recovery';P.mkdir(exist_ok=True)
def H(b):return hashlib.sha256(b).hexdigest()
def gitobj(sha):
 b=subprocess.run(['git','-C',str(R),'cat-file','blob',sha],stdout=subprocess.PIPE,stderr=subprocess.PIPE,check=True).stdout
 assert hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()==sha,('git object',sha)
 return b
def item(row):
 b=gitobj(row['blob']);assert len(b)==row['size'] and H(b)==row['sha256'],row
 return b
def save(path,b):
 p=pathlib.Path(path);p.parent.mkdir(parents=True,exist_ok=True)
 if p.exists():assert p.read_bytes()==b,('existing path mismatch',p)
 else:p.write_bytes(b)
 return p
def mapobj(sha):
 b=gitobj(sha);save(P/(sha+'.json'),b);return json.loads(b)
def source(sha,folder,names=None):
 m=mapobj(sha)
 for row in m['files']:
  if names is None or row['file']in names:
   p=save(T/folder/row['file'],item(row))
   if p.suffix=='.sh':p.chmod(0o755)
 print('SOURCE',folder,flush=True)
def archive(sha):
 m=mapobj(sha)
 if 'parts'in m:
  with concurrent.futures.ThreadPoolExecutor(max_workers=4)as ex:
   parts=list(ex.map(item,m['parts']))
  b=b''.join(parts);assert len(b)==m['size'] and H(b)==m['sha256']
 else:
  assert len(m['files'])==1;b=item(m['files'][0])
 z=zipfile.ZipFile(io.BytesIO(b));assert z.testzip()is None
 print('ARCHIVE',sha,len(b),len(z.namelist()),z.namelist()[:8],flush=True)
 return z,m
def direct(z,folder,names):
 for n in names:save(T/folder/n,z.read(n))
 print('DIRECT',folder,names,flush=True)
def zipmanifest(z):
 for n in ['restore.json','manifest.json','archive-manifest.json']:
  if n in z.namelist():
   d=json.loads(z.read(n));print('ZIP-MANIFEST',n,type(d),list(d)[:8],flush=True);return d
 print('ZIP names',z.namelist()[:100],flush=True);raise RuntimeError('manifest absent')
if __name__=='__main__':
 source('0f87a7b0633500a98070f64dc2186b6e99e617cd','mugi-xfx-crop-convergence-v2-prereg')
 source('62acb4f2a666ff2cecce494eaf62b3ede5baf56b','mugi-xfx-reference-prereg',{'bakery-D-xfx-OFF-reference.floorplan.json','source-proof.json'})
 source('1315b65ee81cbcc9928cab53f4845ed714f5b246','mugi-ceiling-still-actual',{'receipt.json','frame-000000.png'})
 z,m=archive('8fcae774182c65d1663f98facce76f071d6a2857');direct(z,'mugi-aisle-clip-actual',['walkthrough-receipt.json','camera-source-rays.json','frame-000000.png'])
 z,m=archive('f344cbd705965b15131ffc56309cc8e458dafe2e');direct(z,'mugi-xfx-presentation-actual',['receipt.json','comparison.json','B.png'])
 z,m=archive('8cd8fbff69bd0e66d1fccb52ced4da9e44cc4e69');direct(z,'mugi-xfx-B64-guide-actual',['guide-receipt.json','guide-range.json','B64.png','guide/albedo-0001.exr'])
 z,m=archive('254cfb22958d26d76fa83323ae2ca7196f7b43a2');r=zipmanifest(z);rows={q['path']:q for q in r['exactFiles']};q=rows['terminal.json'];assert q['kind']=='file';bb=z.read(q['payload']);assert H(bb)==q['sha256'] and len(bb)==q['bytes'];save(T/'mugi-xfx-scale-alternate-actual/terminal.json',bb)
 z,m=archive('f6be8c33e454bc80a8a80a9d5d1f17ab3dce2a5a')
 for n,q in [('first-render-HOLD.log','mugi-xfx-crop-convergence-actual-render.log'),('receipt.json','mugi-xfx-crop-roi-diagnosis/receipt.json'),('B64-source-roi-overlay.png','mugi-xfx-crop-roi-diagnosis/B64-source-roi-overlay.png')]:save(T/q,z.read(n))


z,m=archive('8ce959ae873f186baf74b928a6fbac722102b686')
frontmap=json.loads(z.read('restore-map.json'));print('FRONT MAP TYPE',type(frontmap),'keys',list(frontmap)[:10],str(frontmap)[:800],flush=True)
base=z.read('B/cg-visible-include.glb');assert H(base)=='506b16f0f378f2d768696cf068c32c9adae980cbfab2e1d8974fc31f81158459'
# Exact historical GLB base verified against manifest source, retain necessary path only.
save(T/'mugi-front-authority-W4a-actual/B/cg-visible-include.glb',base)
def resolve(z,restore,n,historical):
 rows={r['path']:r for r in restore['exactFiles']};memo={}
 def one(path):
  if path in memo:return memo[path]
  r=rows[path];k=r['kind']
  if k=='historical':b=historical[r['historicalFile']]
  elif k=='alias':b=one(r['target'])
  elif k=='file':b=z.read(r['payload'])
  elif k=='bin-insert':
   a=historical[r['historicalFile']][r['historicalHeaderBytes']:];q=z.read(r['payload']);hn=r['headerBytes']
   assert len(q)==hn+r['insertBytes'] and len(a)==r['prefixBinBytes']+r['suffixBinBytes']
   b=q[:hn]+a[:r['prefixBinBytes']]+q[hn:]+a[-r['suffixBinBytes']:]
  else:raise RuntimeError(k)
  assert len(b)==r['bytes'] and H(b)==r['sha256'],('restore hash',path,r)
  memo[path]=b;return b
 return one(n)
z,m=archive('304d04f4f74b830bad081db39cf27adea6cbda4d');c=zipmanifest(z)
assert c['historicalFiles']['cg-visible-include.glb']['sha256']==H(base)
cpass=resolve(z,c,'B/cg-passive.glb',{'cg-visible-include.glb':base});assert H(cpass)=='57e779314c32c96092f4d9c6bbac839a24fc2c55ce5c1177d2205ab2d24a456a';save(T/'mugi-ceiling-reference-actual/B/cg-passive.glb',cpass)
z,m=archive('32bb0841388fb9ffb4dad2a112bbb7645c52da1e');d=zipmanifest(z);assert d['historicalFiles']['cg-passive.glb']['sha256']==H(cpass)
wanted=['B/cg-passive.glb','B/passive-direct-raw.json','B/passive-architecture-raw.json','B/cg-passive-ceiling-raw.json','B/passive-proof.json']
for path in wanted:
 b=resolve(z,d,path,{'cg-passive.glb':cpass});save(T/'mugi-xfx-reference-actual'/path,b);print('RESTORED',path,len(b),H(b),flush=True)
assert H((T/'mugi-xfx-reference-actual/B/cg-passive.glb').read_bytes())=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6'
print('MUGI_D_PASSIVE_NESTED_CAS_RESTORED_EXACT',flush=True)
