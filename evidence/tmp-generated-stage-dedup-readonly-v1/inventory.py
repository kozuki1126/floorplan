"""Read-only two old catalog raw-stage byte equivalence candidates; no symlink target reads."""
import pathlib,os,stat,hashlib,json
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
pairs=[
('/tmp/catalog-support-compact1319-native-raw-v2-stage-A0','/tmp/catalog-support-compact1319-native-raw-v2-stage-A1','/tmp/catalog-support-compact1319-native-raw-v2-independent.json'),
('/tmp/catalog-support-compact-chain-combined1329-native-raw-v2-stage-A0','/tmp/catalog-support-compact-chain-combined1329-native-raw-v2-stage-A1','/tmp/catalog-support-compact-chain-combined1329-native-raw-v2-independent.json')]
def scan(root):
 d={};todo=[root]
 while todo:
  p=todo.pop();x=p.lstat();assert stat.S_ISDIR(x.st_mode);d[p.relative_to(root).as_posix()]=('dir',x,None)
  for q in p.iterdir():
   z=q.lstat();k=q.relative_to(root).as_posix()
   if stat.S_ISDIR(z.st_mode):todo.append(q)
   elif stat.S_ISREG(z.st_mode):d[k]=('file',z,None)
   elif stat.S_ISLNK(z.st_mode):d[k]=('symlink',z,os.readlink(q))
   else:raise ValueError(str(q))
 return d
def meta(st):return {'mode':oct(stat.S_IMODE(st.st_mode)),'uid':st.st_uid,'gid':st.st_gid,'mtimeNs':str(st.st_mtime_ns),'ctimeNs':str(st.st_ctime_ns),'inode':str(st.st_ino),'dev':str(st.st_dev),'nlink':st.st_nlink,'bytes':st.st_size,'allocatedBytes':st.st_blocks*512}
def stable(x):return(x.st_mode,x.st_uid,x.st_gid,x.st_size,x.st_mtime_ns,x.st_ctime_ns,x.st_dev,x.st_ino,x.st_nlink)
def compare(a,b,n):
 h=hashlib.sha256();g=hashlib.sha1(b'blob '+str(n).encode()+b'\0');sz=0
 with a.open('rb')as x,b.open('rb')as y:
  ax=os.fstat(x.fileno());by=os.fstat(y.fileno())
  while True:
   c=x.read(1024*1024);d=y.read(1024*1024);assert c==d,(str(a),'content mismatch')
   if not c:break
   sz+=len(c);h.update(c);g.update(c)
  assert sz==n and stable(os.fstat(x.fileno()))==stable(ax)and stable(os.fstat(y.fileno()))==stable(by)
 return [h.hexdigest(),g.hexdigest()]
results=[]
for aa,bb,ii in pairs:
 a=P(aa);b=P(bb);i=P(ii);r=json.loads(i.read_bytes());assert r['terminal'].endswith('PASS_ONLY')and r['directExactA0BA1'] and r['actualRawFilesPerArm']==14
 x=scan(a);y=scan(b);assert set(x)==set(y)
 rows=[];sf=[]
 for k in sorted(x):
  ka,ma,la=x[k];kb,mb,lb=y[k];assert ka==kb and la==lb
  row={'path':k,'kind':ka,'kept':meta(ma),'candidate':meta(mb)}
  assert row['kept']['mode']==row['candidate']['mode']and row['kept']['uid']==row['candidate']['uid']and row['kept']['gid']==row['candidate']['gid']
  if ka=='file':
   assert ma.st_size==mb.st_size;sha,g=compare(a/k,b/k,ma.st_size);row.update(sha256=sha,git=g,direct=True)
   if k.startswith('src/'):sf.append((k,ma.st_size,sha))
  if ka=='symlink':row.update(linkTarget=la,symlinkTargetNotRead=True)
  rows.append(row)
 need=[len(sf),H(''.join(k+'\0'+str(n)+'\0'+h+'\n'for k,n,h in sorted(sf)).encode())];assert need==r['sourceBase']
 assert {k:(v[0],stable(v[1]),v[2])for k,v in scan(a).items()}=={k:(v[0],stable(v[1]),v[2])for k,v in x.items()}
 assert {k:(v[0],stable(v[1]),v[2])for k,v in scan(b).items()}=={k:(v[0],stable(v[1]),v[2])for k,v in y.items()}
 results.append({'kept':aa,'candidate':bb,'actualRawIndependentPath':ii,'actualRawIndependentSHA':H(i.read_bytes()),'actualRawIndependentGit':hashlib.sha1(b'blob '+str(i.stat().st_size).encode()+b'\0'+i.read_bytes()).hexdigest(),'sourceBase':need,'rawReceiptPins':r['receipts'],'rowCount':len(rows),'files':sum(z['kind']=='file'for z in rows),'symlinks':sum(z['kind']=='symlink'for z in rows),'dirs':sum(z['kind']=='dir'for z in rows),'candidateAllocatedRegularBytes':sum(z['candidate']['allocatedBytes']for z in rows if z['kind']=='file'),'fileMtimeEqual':sum(z['kind']=='file'and z['kept']['mtimeNs']==z['candidate']['mtimeNs']for z in rows),'rows':rows})
print(json.dumps({'terminal':'TWO_HISTORICAL_RAW_STAGE_DUPLICATE_READONLY_EXACT_INVENTORY_ONLY','results':results,'noWriteNoDelete':True,'scope':'Only root-generated A0/A1 old stage copies, regular file direct bytes, exact source fp, symlink target text only; no user or attached external data touched.'},separators=(',',':')))
