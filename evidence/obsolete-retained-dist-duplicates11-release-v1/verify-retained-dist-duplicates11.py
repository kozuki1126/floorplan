"""Read-only exact 11 derived-dist duplicate subset; no writes, no links followed except explicit original symlink identity."""
from pathlib import Path as P
import os,stat,json,hashlib,re,shutil
W=P('/workspace/scratch/ccdb7c42ce26');R=W/'floorplan-derived-dist-retention-20261229';RECEIPT=R/'receipt.json'
PAIRS=json.loads("[[\"generic-opening-private-ui-1324-v2-dist-pair-a1\",\"generic-opening-private-ui-1324-v2-dist-pair-a0\"],[\"generic-opening-private-ui-1324-v2-dist-pair-b\",\"generic-opening-private-ui-1324-v2-dist-pair-a0\"],[\"floor-point-ghost-precision1317-v2-resource-retry-dist-floor-a1\",\"floor-point-ghost-precision1317-v2-resource-retry-dist-floor-a0\"],[\"catalog-support-compact1319-count-retry-v2-dist-off-a1\",\"catalog-support-compact1319-count-retry-v2-dist-off-a0\"],[\"catalog-support-compact1319-count-retry-v2-dist-floor-a1\",\"catalog-support-compact1319-count-retry-v2-dist-floor-a0\"],[\"catalog-support-compact-chain-combined1329-dist-off-a1\",\"catalog-support-compact-chain-combined1329-dist-off-a0\"],[\"catalog-support-compact-chain-combined1329-dist-floor-a1\",\"catalog-support-compact-chain-combined1329-dist-floor-a0\"],[\"catalog-support-compact-frozen1337-dist-off-a1\",\"catalog-support-compact-frozen1337-dist-off-a0\"],[\"catalog-support-compact-frozen1337-dist-floor-a1\",\"catalog-support-compact-frozen1337-dist-floor-a0\"],[\"catalog-support-compact-frozen1337-dist-atelier-a1\",\"catalog-support-compact-frozen1337-dist-atelier-a0\"],[\"catalog-support-compact1319-count-retry-v2-dist-off-b\",\"catalog-support-compact-frozen1337-dist-off-b\"]]")
H=lambda b:hashlib.sha256(b).hexdigest();G=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+bytes([0])+b).hexdigest()
def sha(p):
 with p.open('rb')as f:return hashlib.file_digest(f,'sha256').hexdigest()
def sm(st):return {'mode':oct(stat.S_IMODE(st.st_mode)),'uid':st.st_uid,'gid':st.st_gid,'mtimeNs':str(st.st_mtime_ns),'ctimeNs':str(st.st_ctime_ns),'dev':str(st.st_dev),'ino':str(st.st_ino),'nlink':st.st_nlink,'allocatedBytes':st.st_blocks*512}
def walk(p):
 assert p.parent==R and p.resolve(strict=True)==p and p.is_dir()and not p.is_symlink()and p.stat().st_dev==R.stat().st_dev
 out={};todo=[p];dev=p.stat().st_dev
 while todo:
  f=todo.pop();s=f.lstat();assert s.st_dev==dev
  rel=f.relative_to(p).as_posix()
  if stat.S_ISDIR(s.st_mode):out[rel]={'type':'dir',**sm(s)};todo+=list(f.iterdir())
  elif stat.S_ISREG(s.st_mode):assert s.st_nlink==1;out[rel]={'type':'file','bytes':s.st_size,**sm(s)}
  else:raise ValueError('unexpected link/special in generated physical dist')
 return out
def alias(p):
 q=P('/tmp')/p.name;assert q.is_symlink()and os.readlink(q)==str(p)and q.resolve(strict=True)==p
 return {'path':str(q),'target':os.readlink(q),'meta':sm(q.lstat())}
def build_receipt(name):
 p=P('/tmp')/(name.replace('-dist-','-build-',1)+'.json');l=p.with_suffix('.log')
 assert p.is_file()and l.is_file();r=json.loads(p.read_bytes());assert 'PASS_ONLY'in r['terminal']and r['actualExit']==0 and r['sourceExact'] and str(P('/tmp')/name) in r['argv']and r['logSHA']==sha(l) and all(r['gates'].values())
 return {'path':str(p),'sha256':sha(p),'git':G(p.read_bytes()),'terminal':r['terminal'],'log':str(l),'logSHA256':sha(l),'source':r['source'],'notToDelete':True}
def pair(a,b,records):
 p,q=R/a,R/b;ra,rb=records[a],records[b];assert ra['destinationVerified']and rb['destinationVerified']and ra['originalPathStillValid']and rb['originalPathStillValid']and ra['files']==rb['files']and ra['bytes']==rb['bytes']
 aa,bb=walk(p),walk(q);assert set(aa)==set(bb) and {k for k in aa if aa[k]['type']=='file'}==set(ra['files'])
 rows=[];syma,symb=alias(p),alias(q)
 for rel in sorted(aa):
  x,y=aa[rel],bb[rel];assert x['type']==y['type']and x['mode']==y['mode']and x['uid']==y['uid']and x['gid']==y['gid']and x['ino']!=y['ino']and x['dev']==y['dev']
  row={'rel':rel,'candidate':x,'keeper':y,'directExact':True}
  if x['type']=='file':
   n=x['bytes'];assert n==y['bytes']==ra['files'][rel][0];h=hashlib.sha256();g=hashlib.sha1(b'blob '+str(n).encode()+bytes([0]));count=0
   with (p/P(rel)).open('rb')as f,(q/P(rel)).open('rb')as w:
    s0=os.fstat(f.fileno());s1=os.fstat(w.fileno())
    while True:
     z=f.read(1024*1024);z1=w.read(1024*1024);assert z==z1
     if not z:break
     h.update(z);g.update(z);count+=len(z)
    assert sm(os.fstat(f.fileno()))==sm(s0)and sm(os.fstat(w.fileno()))==sm(s1)
   assert count==n and h.hexdigest()==ra['files'][rel][1];row.update(sha256=h.hexdigest(),git=g.hexdigest())
  rows.append(row)
 assert walk(p)==aa and walk(q)==bb and alias(p)==syma and alias(q)==symb
 return {'candidate':str(p),'keeper':str(q),'candidateAlias':syma,'keeperAlias':symb,'candidateBuildReceipt':build_receipt(a),'keeperBuildReceipt':build_receipt(b),'rows':rows,'candidateAllocatedBytes':sum(x['allocatedBytes']for x in aa.values()),'fileCount':sum(x['type']=='file'for x in aa.values()),'dirCount':sum(x['type']=='dir'for x in aa.values()),'historicalRetentionReceiptBothExact':True,'allRegularDirectByteAndSHAAndGitExact':True}
def references():
 active=re.compile(r'(1504|1490|1494|1495|east34|studio|east-34|raw76)',re.I);base=P('/tmp');paths=[]
 for p in base.iterdir():
  if p.is_file()and not p.is_symlink()and p.suffix in('.py','.json','.md','.sh','.ts')and p.stat().st_size<=4*1024**2:paths.append(p)
  if p.is_dir()and not p.is_symlink()and active.search(p.name):
   for f in p.iterdir():
    if f.is_file()and not f.is_symlink()and f.suffix in('.py','.json','.md','.sh','.ts')and f.stat().st_size<=4*1024**2:paths.append(f)
 hits=[];own={'/tmp/verify-retained-dist-duplicates11.py','/tmp/guard-retained-dist-duplicates11.py'}
 for p in sorted(set(paths)):
  if str(p)in own:continue
  b=p.read_bytes();h=[a for a,_ in PAIRS if a.encode()in b]
  if h:
   assert not active.search(str(p)) and len(h)==1 and p.name==h[0].replace('-dist-','-build-',1)+'.json','unexpected active or non-receipt reference '+str(p)
   hits.append({'path':str(p),'candidates':h,'historicalReceiptOnly':True})
 return {'filesScanned':len(set(paths)),'historicalReceiptReferences':hits,'activeNamedExactReferences':0,'scope':'Recorded current/later runners only, root no active consumer and restore old paths before historical rerun.'}
def verify():
 raw=RECEIPT.read_bytes();assert H(raw)=='b5f9f94a94d5a32c30f4f2352a2602e98c4f9fd761724bfdf8e4137257cf62b4';d=json.loads(raw);assert len(d['records'])==70;records={x['name']:x for x in d['records']}
 cand={a for a,b in PAIRS};keep={b for a,b in PAIRS};assert len(cand)==11 and not(cand&keep)
 refs=references();rows=[pair(a,b,records)for a,b in PAIRS]
 return {'terminal':'ELEVEN_OBSOLETE_RETAINED_DIST_DUPLICATES_READONLY_EXACT_VERIFIED','retentionRoot':str(R),'historicalMoveReceiptSHA256':H(raw),'historicalMoveReceiptGit':G(raw),'pairs':rows,'totalAllocatedBytes':sum(x['candidateAllocatedBytes']for x in rows),'candidateCount':len(rows),'referenceAudit':refs,'workspaceFreeBytes':shutil.disk_usage(W).free,'allKeeperPhysicalCopiesRetained':True,'oldTmpSymlinkTextAndMetadataPreserved':True,'noMutation':True}
if __name__=='__main__':print(json.dumps(verify(),sort_keys=True,separators=(',',':')))
