"""Read-only audit of three root-generated historical A1 physical raw stages; keeper A0 and exact commit/worker."""
from pathlib import Path as P
import os,stat,hashlib,json,subprocess,re,sys,gzip,base64
REPO=P('/workspace/scratch/ccdb7c42ce26/floorplan-restored')
SPECS={
'atelier1333':('atelier-drawing-ui-1333-raw','a60d26e70cfdff10b436c35d4460e32cc391b04b','1e7456ef3f768ab1f82e837344c528ab62622de3',[1327,'ac2eb0d36dba155b2d612796e79b199d9b83db8b4c27e01385b40cebf4c5f3e7'],'d589dbccdf4281aa74e88a7fdf59274262a18492','ATELIER_UI_NATIVE_RAW_'),
'compact1337':('catalog-support-compact-frozen1337-raw','9004ccd86fe1ef93eb4dc0aedf5594d6df8b2616','44033f024d069fd7eefcc61495bd124dbd2cd9e2',[1337,'5782fae5a4ad8afd6d6185a7e7a487fc62d9e5db72ab6c0963c4c5825df8a3ea'],'f3a673c6352feec026cb3c6b943bd9d00a0004c2','FROZEN_COMPACT_RAW_'),
'fixture1350':('fixture-spec-compact-delta1350-raw','450c9ed001489d6edafea8871b736d3b282c6f23','be2716393945a060da18c483e003967f47fad259',[1349,'bd1642a479598b93e63b049448d8f24bc1074ed19765672bb86a40c6d37b32cd'],'fcc33a6fffeba62fadea1783fdcfd1abe00fa4d3','FIXTURE_SPEC_COMPACT_DELTA_1350_RAW_')}
H=lambda b:hashlib.sha256(b).hexdigest();G=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+bytes([0])+b).hexdigest()
def meta(s):
 return {'mode':oct(stat.S_IMODE(s.st_mode)),'uid':s.st_uid,'gid':s.st_gid,'mtimeNs':str(s.st_mtime_ns),'ctimeNs':str(s.st_ctime_ns),'dev':str(s.st_dev),'ino':str(s.st_ino),'nlink':s.st_nlink,'allocatedBytes':s.st_blocks*512}
def walk(root):
 assert root.parent==P('/tmp')and root.resolve(strict=True)==root and root.is_dir()and not root.is_symlink()
 d={};todo=[root];dev=root.lstat().st_dev
 while todo:
  p=todo.pop();s=p.lstat();assert s.st_dev==dev;rel=p.relative_to(root).as_posix()
  if stat.S_ISDIR(s.st_mode):
   assert p.resolve()==p;d[rel]={'type':'dir',**meta(s)};todo+=list(p.iterdir())
  elif stat.S_ISREG(s.st_mode):
   assert s.st_nlink==1;d[rel]={'type':'file','bytes':s.st_size,**meta(s)}
  elif stat.S_ISLNK(s.st_mode):
   target=os.readlink(p);assert os.path.isabs(target) and target.startswith(str(REPO)+'/');d[rel]={'type':'link','target':target,**meta(s)}
  else:raise ValueError('unexpected special '+str(p))
 return d
def git_tree(commit,tree):
 env={**os.environ,'GIT_NO_LAZY_FETCH':'1','GIT_OPTIONAL_LOCKS':'0'}
 def git(*args):return subprocess.check_output(['git','-C',str(REPO),*args],env=env)
 rawCommit=git('cat-file','commit',commit);assert hashlib.sha1(b'commit '+str(len(rawCommit)).encode()+bytes([0])+rawCommit).hexdigest()==commit
 assert git('rev-parse',commit+'^{tree}').decode().strip()==tree
 out={}
 for row in git('ls-tree','-rz',commit,'src','scripts','assets','README.md','index.html','package.json','package-lock.json','tsconfig.app.json','tsconfig.node.json','tsconfig.json','vite.config.ts').split(bytes([0])):
  if not row:continue
  a,b=row.split(b'\t',1);mode,typ,blob=a.decode().split();out[b.decode()]=(mode,typ,blob)
 return out
def pair(key):
 prefix,commit,tree,src,worker,term=SPECS[key];old=P('/tmp')/(prefix+'-stage-A1');keep=P('/tmp')/(prefix+'-stage-A0')
 a=walk(old);b=walk(keep);assert set(a)==set(b)
 t=git_tree(commit,tree);rows=[];srcRows=[];raw={}
 for rel in sorted(a):
  x=a[rel];y=b[rel];assert x['type']==y['type'] and x['mode']==y['mode'] and x['uid']==y['uid']and x['gid']==y['gid']and x['ino']!=y['ino']and x['dev']==y['dev']
  row={'rel':rel,'candidate':x,'keeper':y,'directPairExact':True}
  if x['type']=='file':
   assert x['bytes']==y['bytes'];n=x['bytes'];h=hashlib.sha256();g=hashlib.sha1(b'blob '+str(n).encode()+bytes([0]));count=0
   with (old/rel).open('rb')as f,(keep/rel).open('rb')as q:
    sa=os.fstat(f.fileno());sb=os.fstat(q.fileno())
    while True:
     aa=f.read(1024*1024);bb=q.read(1024*1024);assert aa==bb
     if not aa:break
     h.update(aa);g.update(aa);count+=len(aa)
    assert meta(os.fstat(f.fileno()))==meta(sa)and meta(os.fstat(q.fileno()))==meta(sb)
   assert count==n;sha=h.hexdigest();gg=g.hexdigest();row.update(sha256=sha,git=gg)
   if rel=='private-raw-worker/actual.test.ts':assert gg==worker;row['gitArchive']='explicit remote worker blob'
   else:
    assert rel in t and t[rel][1]=='blob' and t[rel][2]==gg,('Git tree mismatch',key,rel);row['gitArchive']='exact commit tree blob'
   if rel.startswith('src/'):srcRows.append((rel,n,sha))
  elif x['type']=='link':assert x['target']==y['target'];row['recreateLinkTextOnly']=True
  rows.append(row)
 fp=H(''.join(f'{p}\0{n}\0{h}\n'for p,n,h in srcRows).encode());assert [len(srcRows),fp]==src
 assert walk(old)==a and walk(keep)==b
 for arm in ('A0','A1'):
  out=P('/tmp')/(prefix+'-'+arm);q=out/'receipt.json';l=P('/tmp')/(prefix+'-'+arm+'.log')
  z=json.loads(q.read_bytes());assert z['terminal']==term+arm+'_PASS_ONLY'and z['source']==src and re.search(r'Test Files\s+1 passed \(1\)',l.read_text())and re.search(r'Tests\s+1 passed \(1\)',l.read_text())
  raw[arm]={'outputDir':str(out),'receiptSHA256':H(q.read_bytes()),'receiptGit':G(q.read_bytes()),'logSHA256':H(l.read_bytes()),'logGit':G(l.read_bytes()),'terminal':z['terminal'],'notToDelete':True}
 return {'terminal':'EXACT_HISTORICAL_A1_GENERATED_STAGE_DUPLICATE_READONLY','key':key,'candidate':str(old),'keeper':str(keep),'baseCommit':commit,'baseTree':tree,'source':src,'workerGit':worker,'rows':rows,'candidateAllocatedBytes':sum(x['allocatedBytes']for x in a.values()),'fileCount':sum(x['type']=='file'for x in a.values()),'dirCount':sum(x['type']=='dir'for x in a.values()),'linkCount':sum(x['type']=='link'for x in a.values()),'allRegularCommitTreeOrWorkerGitExact':True,'allRegularDirectPairByteExact':True,'allSymlinkTextsExact':True,'allMetadataSeparateExact':True,'sourceCanonicalFingerprintExact':True,'rawActualA0A1Untouched':raw,'noWrite':True}
if __name__=='__main__':
 d=pair(sys.argv[1]);b=(json.dumps(d,sort_keys=True,separators=(',',':'))+'\n').encode();z=gzip.compress(b,mtime=0,compresslevel=6)
 print(json.dumps({k:v for k,v in d.items()if k!='rows'}));print(json.dumps({'rawMetadataBytes':len(b),'rawMetadataSHA256':H(b),'gzipBytes':len(z),'gzipSHA256':H(z),'gzipGit':G(z)}));print(base64.b64encode(z).decode())
