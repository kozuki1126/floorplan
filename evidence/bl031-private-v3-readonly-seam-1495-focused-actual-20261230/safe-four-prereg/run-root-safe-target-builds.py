"""Root-only one-mode-at-a-time focused build receipts, exact own-dist cleanup after durable proof. Full matrix separate."""
import sys,pathlib,json,hashlib,os,re,shutil,subprocess
P=pathlib.Path;D=P(__file__).resolve().parent;W=P('/tmp/bl031-v3-private-seam-1495-work');C=W/'candidate';B=P('/workspace/scratch/ccdb7c42ce26/hibiki-h1-private-export-v1-1490-safe-matrix');O=W/'target-builds-safe';H=lambda b:hashlib.sha256(b).hexdigest();sha=lambda p:H(p.read_bytes())
assert sys.argv[1:]==['--root-authorized'] and not O.exists()
M=json.loads((D/'prereg-receipt.json').read_text());t=json.loads((W/'terminal.json').read_text());assert t['status']=='PASS_FOCUSED_13_AND_3TSC_SSR_ONLY_NO_BROWSER' and t['source']==M['candidateSource'] and t['transformedSource']==M['transformedSource']
expected={'off':'b2b31c40990e9f0a02385b3e71623e42924bf43c8c0d535e7c52440a91421ad2','archive':'a78fa81ab889e8c0f1f57dd32eefeb65a519e6204277406d190e74d1af3c8929','archive-v2':'adfbefc86241629c9048ab67fe808bb6c7e5433958ccc3409f86111a65e576d0','archive-v3':'4d4a8eb62d8e49f5a50f1f151766f78d6c71b73cfb952d7bba9d6d8830511b16'}
def inv(root,sub):
 rows={}
 for p in (root/sub).rglob('*'):
  if p.is_file()and '__pycache__' not in p.parts:assert not p.is_symlink();rows[p.relative_to(root).as_posix()]=[p.stat().st_size,sha(p)]
 return rows
def fp(rows):return [len(rows),H(''.join(k+'\0'+str(n)+'\0'+h+'\n'for k,(n,h)in sorted(rows.items())).encode())]
def verify():assert fp(inv(C,'src'))==M['candidateSource'] and fp(inv(C,'scripts'))==M['scripts'] and sha(C/'vite.config.ts')==M['candidateViteSHA256']
def gate():
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M)[1]);ws=shutil.disk_usage(B.parent).free;tmp=shutil.disk_usage('/tmp').free
 return {'memoryKiB':m,'workspaceFreeBytes':ws,'tmpFreeBytes':tmp,'pass':m>=4194304 and ws>=400*1024**2 and tmp>=450*1024**2}
def sync_dir(path):
 fd=os.open(path,os.O_RDONLY|os.O_DIRECTORY)
 try:os.fsync(fd)
 finally:os.close(fd)
def rec(p,q):
 assert not p.exists()
 with p.open('x')as f:f.write(json.dumps(q,indent=2)+'\n');f.flush();os.fsync(f.fileno())
 sync_dir(p.parent)
def cleanup_own(mode,out,receipt):
 # New unique generated-only directory, not prior source/assets or raw. Never delete on HOLD.
 assert out==O/('dist-'+mode) and out.parent.resolve()==O.resolve() and out.is_dir() and not out.is_symlink() and receipt.is_file()
 r=json.loads(receipt.read_text());assert r['status']=='PASS_FOCUSED_BUILD_ONLY' and r['mode']==mode and r['actualOutputInventory']==output(out)
 assert all(not p.is_symlink() for p in out.rglob('*'))
 with (O/(mode+'.log')).open('rb')as f:os.fsync(f.fileno())
 sync_dir(O)
 # Receipt/log fsync and exact re-read completed before removal; only our fresh dist path.
 before=shutil.disk_usage('/tmp').free;files=len(r['actualOutputInventory']);total=sum(v['bytes']for v in r['actualOutputInventory'].values());digest=sha(receipt)
 shutil.rmtree(out);assert not out.exists();sync_dir(O)
 rec(O/(mode+'-cleanup.json'),{'status':'PASS_OWN_GENERATED_DIST_REMOVED_AFTER_DURABLE_EXACT_RECEIPT','mode':mode,'verifiedReceiptSHA256':digest,'verifiedFileCount':files,'verifiedOutputBytes':total,'tmpBeforeBytes':before,'tmpAfterBytes':shutil.disk_usage('/tmp').free,'sourceAndPriorArtifactsUntouched':True})
def output(root):
 rows={}
 for p in root.rglob('*'):
  if p.is_file():
   assert not p.is_symlink();b=p.read_bytes();rows[p.relative_to(root).as_posix()]={'bytes':len(b),'sha256':H(b),'git':hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()}
 return rows
verify();O.mkdir();cpu=re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M)[1];env={k:v for k,v in os.environ.items()if not k.startswith('VITE_')and k!='NODE_OPTIONS'}
for mode,h in expected.items():
 verify();p=B/(mode+'-manifest.json');assert sha(p)==h;old=json.loads(p.read_text());assert old['source']==M['baseSource']
 flags=old['flags'];g=gate();row={'mode':mode,'resource':g,'oldManifestSHA256':h,'flags':flags,'source':M['candidateSource'],'noAdoption':True}
 if not g['pass']:row['status']='HOLD_RESOURCE_PRE_GATE';rec(O/(mode+'.json'),row);sys.exit(2)
 out=O/('dist-'+mode);assert not out.exists();log=O/(mode+'.log');args=['taskset','-c',cpu,'./node_modules/.bin/vite','build','--outDir',str(out)]
 try:
  with log.open('xb')as f:r=subprocess.run(args,cwd=C,env={**env,**flags},stdout=f,stderr=subprocess.STDOUT,timeout=300)
  row.update({'actualExit':r.returncode,'argv':args,'logSHA256':sha(log)});ok=r.returncode==0 and out.is_dir()
  if ok:
   new=output(out);prev=old['actualOutputInventory'];assert set(new)==set(prev)
   diff=[k for k in sorted(new)if new[k]!=prev[k]]
   marker=(out/'index.html').read_bytes().count(b'archive-bl031-plan-comparison-v1');ok=diff==(['index.html']if mode=='archive-v3' else[])and marker==(1 if mode=='archive-v3' else 0)
   row.update({'actualOutputInventory':new,'changedPaths':diff,'BL031MarkerCount':marker})
  verify();row['status']='PASS_FOCUSED_BUILD_ONLY'if ok else'HOLD'
 except Exception as e:ok=False;row.update({'status':'HOLD_EXCEPTION','error':repr(e)})
 rec(O/(mode+'.json'),row)
 if not ok:sys.exit(2)
 cleanup_own(mode,out,O/(mode+'.json'));verify()
rec(O/'terminal.json',{'status':'PASS_FOCUSED_FOUR_BUILDS_ONLY_FULL_MATRIX_REQUIRED','source':M['candidateSource'],'ordinaryAndV1V2Exact':True,'V3OnlyIndexDiff':True,'fourOwnGeneratedDistCleanupReceipts':True,'noAdoption':True})
