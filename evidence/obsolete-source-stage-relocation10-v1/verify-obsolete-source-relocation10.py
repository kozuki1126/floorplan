"""Read-only ten old generated source/test stage relocation inventory. No data copy, mutation, symlink target read."""
from pathlib import Path as P
import os,stat,hashlib,json,re,gzip,base64,sys
REPO=P('/workspace/scratch/ccdb7c42ce26/floorplan-restored');DEST=P('/workspace/scratch/ccdb7c42ce26/relocated-obsolete-source-stages-v1')
SPECS={
'generic-opening-private-ui-1324-private':([1324,'9a1634c07c06fe021a1f39c1cec7d257e2af0a83be37618a4a269675e2a59edf'],'/tmp/generic-opening-private-ui-1324-stage.json'),
'generic-opening-private-ui-1324-action-private':([1324,'9a1634c07c06fe021a1f39c1cec7d257e2af0a83be37618a4a269675e2a59edf'],'/tmp/generic-opening-private-ui-1324-action-actual/receipt.json'),
'generic-opening-private-ui-1324-injected-tsc-private':([1324,'2d55ce3542730d733f0fd0c70b9c5d1319c01771d5c36afc3950ec962503291b'],'/tmp/generic-opening-private-ui-1324-private-injected-app-tsc.json'),
'generic-opening-private-ui-1324-v2-action-private':([1324,'fcf815181141e38456977f6447189da11d4faa4d17518cd6e6890566d5c68b13'],'/tmp/generic-opening-private-ui-1324-v2-action-actual/receipt.json'),
'generic-opening-private-ui-1324-v2-injected-tsc-private':([1324,'258d7a62506b4ad8b3291104b8ac10efa782547b2954d790db876973ddd8ed60'],'/tmp/generic-opening-private-ui-1324-v2-private-injected-app-tsc.json'),
'generic-opening-private-ui-1324-v2-ssr-matrix-stage-B':([1324,'258d7a62506b4ad8b3291104b8ac10efa782547b2954d790db876973ddd8ed60'],'/tmp/generic-opening-private-ui-1324-v2-ssr-matrix-B/receipt.json'),
'generic-opening-private-ui-1324-v2-ssr-matrix-stage-A1':([1324,'fcf815181141e38456977f6447189da11d4faa4d17518cd6e6890566d5c68b13'],'/tmp/generic-opening-private-ui-1324-v2-ssr-matrix-A1/receipt.json'),
'catalog-support-compact1319-native-raw-stage-A0':([1317,'08bd8f958902991d05aa199acd2b6a159af6041df92fd82e0a895096a7d5c7b5'],'/tmp/a3-raster-imagebitmap-1317-root-adoption-proof.json'),
'catalog-support-compact1319-native-raw-stage-B':([1319,'b265f62c0158a0f59a62e4a74444c1d992d7b79e61830f5ab69bcc5ea772d123'],'/tmp/catalog-support-compact1319-stage.json'),
'catalog-support-compact1319-private':([1319,'b265f62c0158a0f59a62e4a74444c1d992d7b79e61830f5ab69bcc5ea772d123'],'/tmp/catalog-support-compact1319-stage.json')}
H=lambda b:hashlib.sha256(b).hexdigest();G=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+bytes([0])+b).hexdigest()
def meta(s):return {'mode':oct(stat.S_IMODE(s.st_mode)),'uid':s.st_uid,'gid':s.st_gid,'mtimeNs':str(s.st_mtime_ns),'ctimeNs':str(s.st_ctime_ns),'dev':str(s.st_dev),'ino':str(s.st_ino),'nlink':s.st_nlink,'allocatedBytes':s.st_blocks*512}
def walk(p):
 assert p.parent==P('/tmp')and p.resolve(strict=True)==p and p.is_dir()and not p.is_symlink()
 out={};todo=[p];dev=p.stat().st_dev
 while todo:
  f=todo.pop();s=f.lstat();assert s.st_dev==dev;rel=f.relative_to(p).as_posix()
  if stat.S_ISDIR(s.st_mode):assert f.resolve()==f;out[rel]={'type':'dir',**meta(s)};todo+=list(f.iterdir())
  elif stat.S_ISREG(s.st_mode):assert s.st_nlink==1;out[rel]={'type':'file','bytes':s.st_size,**meta(s)}
  elif stat.S_ISLNK(s.st_mode):
   t=os.readlink(f);assert os.path.isabs(t)and t.startswith(str(REPO)+'/');out[rel]={'type':'link','target':t,**meta(s)}
  else:raise ValueError('unexpected special')
 return out
def inventory(n):
 old=P('/tmp')/n;source,receipt=SPECS[n];q=P(receipt);r=json.loads(q.read_bytes());assert source in [r.get('source'),r.get('injectedSource')];assert set(x.name for x in old.iterdir())=={'README.md','artifacts','assets','docs','evidence','index.html','node_modules','package-lock.json','package.json','public','scripts','src','tsconfig.app.json','tsconfig.json','tsconfig.node.json','vite.config.ts'}
 a=walk(old);rows=[];src=[]
 for rel,row in sorted(a.items()):
  y={'rel':rel,**row}
  if row['type']=='file':
   n0=row['bytes'];h=hashlib.sha256();g=hashlib.sha1(b'blob '+str(n0).encode()+bytes([0]));count=0
   with (old/rel).open('rb')as f:
    b0=os.fstat(f.fileno())
    while b:=f.read(1024*1024):h.update(b);g.update(b);count+=len(b)
    assert meta(os.fstat(f.fileno()))==meta(b0)
   assert count==n0;y.update(sha256=h.hexdigest(),git=g.hexdigest())
   if rel.startswith('src/'):src.append((rel,n0,y['sha256']))
  rows.append(y)
 assert walk(old)==a
 fp=H(''.join(f'{k}\0{n}\0{h}\n'for k,n,h in src).encode());assert [len(src),fp]==source,(n,[len(src),fp],source)
 return {'name':n,'old':str(old),'destination':str(DEST/n),'source':source,'historicalReceipt':{'path':receipt,'git':G(q.read_bytes()),'sha256':H(q.read_bytes()),'terminal':r['terminal'],'notToDelete':True},'rows':rows,'allocatedBytes':sum(x['allocatedBytes']for x in a.values()),'fileCount':sum(x['type']=='file'for x in a.values()),'dirCount':sum(x['type']=='dir'for x in a.values()),'linkCount':sum(x['type']=='link'for x in a.values()),'canonicalSourceExact':True,'allLinksAbsoluteExternalExistingSourceTextOnly':True,'allRegularNlink1':True}
def references():
 active=re.compile(r'(1504|1490|1494|1495|east34|studio|east-34|raw76|tenant|east31)',re.I);root=P('/tmp');paths=[]
 for p in root.iterdir():
  if p.is_file()and not p.is_symlink()and p.suffix in('.py','.json','.md','.sh','.ts')and p.stat().st_size<=4*1024**2:paths.append(p)
  if p.is_dir()and not p.is_symlink()and (active.search(p.name)or any(q in p.name for q in ['generic-opening-private-ui-1324','catalog-support-compact1319'])):
   if p.name in SPECS:continue
   for f in p.iterdir():
    if f.is_file()and not f.is_symlink()and f.suffix in('.py','.json','.md','.sh','.ts')and f.stat().st_size<=4*1024**2:paths.append(f)
 hits=[];own={'/tmp/verify-obsolete-source-relocation10.py','/tmp/guard-obsolete-source-relocation10.py'}
 for p in sorted(set(paths)):
  if str(p)in own:continue
  b=p.read_bytes();h=[n for n in SPECS if ('/tmp/'+n).encode()in b]
  if h:
   assert not active.search(str(p)) and p.name in ('run-catalog-support-compact1319.py','run-generic-opening-private-ui-1324-restored.py','run-generic-opening-private-ui-1324.py'),'unexpected active or unclassified direct reference '+str(p)
   hits.append({'path':str(p),'candidates':h,'historicalOnly':True,'guardResolveSelf':b'.resolve()=='in b or b'.resolve(strict=True)=='in b})
 return {'filesScanned':len(set(paths)),'hits':hits,'currentActiveDirectReferences':0,'scope':'Recorded current and explicit future paths only; root must attest no active consumer, historical rerun requiring physical stage must restore.'}
if __name__=='__main__':
 ns=list(SPECS);group=int(sys.argv[1]);assert group in(0,1);rows=[inventory(n)for n in ns[group*5:group*5+5]];q={'terminal':'OLD_GENERATED_SOURCE_STAGE_RELOCATION_READONLY_MAP_ONLY','group':group,'stages':rows,'totalAllocatedBytes':sum(x['allocatedBytes']for x in rows),'references':references(),'noMutation':True};raw=(json.dumps(q,sort_keys=True,separators=(',',':'))+'\n').encode();z=gzip.compress(raw,mtime=0,compresslevel=6)
 print(json.dumps({'terminal':q['terminal'],'group':group,'stages':[{k:v for k,v in x.items()if k!='rows'}for x in rows],'bytes':q['totalAllocatedBytes'],'references':q['references']}));print(json.dumps({'rawBytes':len(raw),'rawSHA256':H(raw),'gzipBytes':len(z),'gzipSHA256':H(z),'gzipGit':G(z)}));print(base64.b64encode(z).decode())
