"""Root-only actual target and 3 TSC qualification, no runtime adoption."""
import sys,pathlib,json,hashlib,os,re,shutil,subprocess
P=pathlib.Path;D=P(__file__).resolve().parent;B=P('/workspace/scratch/ccdb7c42ce26/hibiki-h1-private-export-v1-1490-work/candidate');W=P('/tmp/bl031-v3-private-seam-1495-work');C=W/'candidate';H=lambda b:hashlib.sha256(b).hexdigest();sha=lambda p:H(p.read_bytes())
assert sys.argv[1:]==['--root-authorized'] and not W.exists()
M=json.loads((D/'prereg-receipt.json').read_text());assert M['baseSource']==[1490,'ea17acde35c89824d353ea64f852ba20e5059807c33d40ca2f989f2c9678ba0c'] and M['candidateSource']==[1495,'7d7d4a4e4aa6cd407e755d2009165d21f68ba8fb745bb3278580eb9f50062305'] and M['transformedSource']==[1495,'4e0dd72200563bfa730992bf1098b6b0dc24cbfb06f58b7736a6123f766d2b9c']
assert sha(P('/tmp/bl031-v3-card-1493-v2-work/terminal.json'))=='00fbccafbe98d7a7735e75f7371af10748210e7c967b5de0512bb04c90c75529'
def inv(root,sub):
 rows={}
 for p in (root/sub).rglob('*'):
  if p.is_file()and '__pycache__' not in p.parts:assert not p.is_symlink();rows[p.relative_to(root).as_posix()]=[p.stat().st_size,sha(p)]
 return rows
def fp(rows):return [len(rows),H(''.join(k+'\0'+str(n)+'\0'+h+'\n'for k,(n,h)in sorted(rows.items())).encode())]
def guard(stage=False):
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M)[1]);ws=shutil.disk_usage(B.parent.parent).free;tmp=shutil.disk_usage('/tmp').free
 return {'memoryKiB':m,'workspaceFreeBytes':ws,'tmpFreeBytes':tmp,'pass':m>=4194304 and ws>=400*1024**2 and tmp>=(450 if stage else 400)*1024**2}
def base():
 a=inv(B,'src');s=inv(B,'scripts');assert fp(a)==M['baseSource'] and fp(s)==M['scripts'] and sha(B/'vite.config.ts')==M['baseViteSHA256'] and sha(B/'src/App.tsx')==M['baseAppSHA256'] and sha(B/'src/components/ArchiveGeneratedReferencePanelV1.tsx')==M['baseV1PanelSHA256']
 assert sha(D/'vite.config.ts')==M['candidateViteSHA256'] and sha(D/'transformed-v3-App.tsx')==M['transformedAppSHA256'] and sha(D/'transformed-v1-panel.tsx')==M['transformedPanelSHA256'] and all(sha(D/k)==v['sha256'] for k,v in M['delta'].items()) and set(a).isdisjoint(M['delta'])
 return a,s
def verify(trans=False):
 a,s=base();b=inv(C,'src');allowed={'src/App.tsx','src/components/ArchiveGeneratedReferencePanelV1.tsx'} if trans else set();assert fp(b)==M['transformedSource'if trans else'candidateSource'] and {k for k,v in a.items()if b[k]!=v}==allowed and set(b)-set(a)==set(M['delta'])
 assert inv(C,'scripts')==s and sha(C/'vite.config.ts')==M['candidateViteSHA256'];return b
def rec(path,q):assert not path.exists();path.write_text(json.dumps(q,indent=2)+'\n')
base();g=guard(True);W.mkdir()
if not g['pass']:rec(W/'stage.json',{'status':'HOLD_RESOURCE_PRE_GATE','resource':g});sys.exit(2)
shutil.copytree(B,C,symlinks=True)
for k in M['delta']:p=C/k;assert not p.exists();shutil.copy2(D/k,p)
shutil.copy2(D/'vite.config.ts',C/'vite.config.ts');verify();g2=guard();rec(W/'stage.json',{'status':'PASS_SOURCE_STAGE_ONLY'if g2['pass']else'HOLD_RESOURCE_POST_STAGE','initial':g,'after':g2,'source':M['candidateSource'],'base':M['baseSource'],'noAdoption':True})
if not g2['pass']:sys.exit(2)
cpu=re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M)[1];env={k:v for k,v in os.environ.items()if not k.startswith('VITE_')and k!='NODE_OPTIONS'and k!='BL031_CARD_SSR_OUT'}
def run(name,cmd,trans=False,extra={}):
 verify(trans);g=guard();r={'phase':name,'resource':g,'source':M['transformedSource'if trans else'candidateSource'],'noAdoption':True}
 if not g['pass']:r['status']='HOLD_RESOURCE_PRE_GATE';rec(W/(name+'.json'),r);return False
 argv=['taskset','-c',cpu,*cmd];f=W/(name+'.log')
 try:
  with f.open('xb')as log:proc=subprocess.run(argv,cwd=C,env={**env,**extra},stdout=log,stderr=subprocess.STDOUT,timeout=300)
  ok=proc.returncode==0
  if name=='target':
   t=f.read_text();html=W/'comparison-ssr-actual.html';ok=ok and bool(re.search(r'Test Files\s+3 passed \(3\)',t)) and bool(re.search(r'Tests\s+13 passed \(13\)',t)) and html.is_file() and '未配置の設計参考（編集後）' in html.read_text() and 'X300／Y4500' in html.read_text()
   if html.is_file():r['actualSSRFragmentSHA256']=sha(html);r['SSRNotBrowser']=True
  verify(trans);r.update({'status':'PASS_EXEC_ONLY'if ok else'HOLD','exit':proc.returncode,'argv':argv,'logSHA256':sha(f)})
 except Exception as e:ok=False;r.update({'status':'HOLD_EXCEPTION','error':repr(e),'argv':argv})
 rec(W/(name+'.json'),r);return ok
if not run('target',['./node_modules/.bin/vitest','run','src/lib/archiveBL031PlanComparisonV1.test.tsx','src/components/ArchiveGeneratedReferencePanelV1.test.tsx','src/lib/archiveBL031PrivateLegacyTransformV1.test.tsx','--maxWorkers=1'],extra={'BL031_CARD_SSR_OUT':str(W/'comparison-ssr-actual.html')}):sys.exit(2)
for name,conf in [('app-tsc','tsconfig.app.json'),('node-tsc','tsconfig.node.json')]:
 if not run(name,['./node_modules/.bin/tsc','--noEmit','-p',conf]):sys.exit(2)
# Physically transform two isolated regular source files for TypeScript, retain exact transformed bytes outside src, restore even on HOLD.
pairs={'src/App.tsx':'transformed-v3-App.tsx','src/components/ArchiveGeneratedReferencePanelV1.tsx':'transformed-v1-panel.tsx'}
original={k:(C/k).read_bytes()for k in pairs}
try:
 for k,n in pairs.items():shutil.copy2(D/n,W/n);(C/k).write_bytes((D/n).read_bytes())
 verify(True);rec(W/'transform-stage.json',{'status':'PASS_EXACT_ISOLATED_TRANSFORM_ONLY','source':M['transformedSource'],'noAdoption':True})
 ok=run('transformed-app-tsc',['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'],True)
finally:
 for k,v in original.items():(C/k).write_bytes(v)
 verify();rec(W/'restored-source.json',{'status':'PASS_EXACT_RESTORE_UNTRANSFORMED_STAGE','source':M['candidateSource'],'noAdoption':True})
if not ok:sys.exit(2)
rec(W/'terminal.json',{'status':'PASS_FOCUSED_13_AND_3TSC_SSR_ONLY_NO_BROWSER','source':M['candidateSource'],'transformedSource':M['transformedSource'],'actualSSRFragmentSHA256':sha(W/'comparison-ssr-actual.html'),'noAdoption':True})
