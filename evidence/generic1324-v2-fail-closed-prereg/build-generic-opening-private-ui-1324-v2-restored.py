"""Root-only generic1324 static build parity and private injected TSC; no browser."""
from pathlib import Path as P
import argparse,hashlib,importlib.util,json,os,shutil,subprocess,re
ROOT=P('/tmp/run-generic-opening-private-ui-1324-v2-restored.py');assert hashlib.sha256(ROOT.read_bytes()).hexdigest()=='184273e9103b864c594bd2e042b3ea472fa81f58d00fea371fa7b56e0ed69fc6'
spec=importlib.util.spec_from_file_location('generic1324base',ROOT);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
A,B=m.A,m.B;PREFIX=m.PREFIX
ADOPTED=P('/tmp/a3-worker-raster-imagebitmap-1316-dist-b-off')
MODES=['off','generic-on','pair-a0','pair-b','pair-a1']
CONFLICTS={'conflict-floor':m.FLAGS[0],'conflict-catalog':m.FLAGS[1],'conflict-w5':m.FLAGS[2],'conflict-pair':m.FLAGS[3]}
GENERIC=m.FLAGS[4];PAIR=m.FLAGS[3]
def out(n):return P(str(PREFIX)+'-dist-'+n)
def rec(n):return m.rec('build-'+n)
def log(n):return m.log('build-'+n)
def src(n):return m.BASE if n in ['pair-a0','pair-a1'] else m.CANDIDATE
def flags(n):
 if n=='generic-on':return {GENERIC}
 if n.startswith('pair-'):return {PAIR}
 if n in CONFLICTS:return {GENERIC,CONFLICTS[n]}
 return set()
def env(n):
 e=m.env()
 for k in flags(n):e[k]='1'
 return e
def actiongate():
 p=P(str(PREFIX)+'-action-actual/receipt.json');r=json.loads(p.read_bytes())
 l=P(str(PREFIX)+'-action-root.log');raw=l.read_text();assert re.search(r'Test Files\s+1 passed \(1\)',raw) and re.search(r'Tests\s+1 passed \(1\)',raw)
 assert r['terminal']=='GENERIC_PRIVATE_UI_1324_V2_CURRENT_ACTION_RAW_PASS_ONLY'and r['source']==m.CANDIDATE and not r['actualBrowser'] and not r['uiEventActual'] and not r['publicActivation'] and len(r['cases'])==2
 assert [x['case']for x in r['cases']]==['atelier','mugi']
 for c in r['cases']:
  assert c['pass']and c['oneStandaloneBlob']and c['repeatExact']and c['independentBuilderExact']and c['priorOutsideAndMetadataComparisonExact']and c['sourceUnchanged']and len(c['negativeNoBlob'])==13 and len(c['ordinaryFiveExact'])==5
  d=p.parent/c['case'];assert m.sha(d/'private-action.svg')==c['currentSVG_SHA'] and (d/'private-action.svg').stat().st_size==c['currentSVGBytes'] and m.sha(d/'current-canonical.json')==c['currentCanonicalSHA']
  for k,v in c['ordinaryFiveExact'].items():assert m.sha(d/'ordinary-A0'/k)==v['sha256']==m.sha(d/'ordinary-A1'/k) and m.exact(d/'ordinary-A0'/k,d/'ordinary-A1'/k)
 return m.sha(p)
def pregate():
 m.stagegate()
 for n in ['target','app-tsc','node-tsc']:m.prior(n)
 return actiongate()
def injectedPath():return P(str(PREFIX)+'-injected-tsc-private')
def privateCopy():
 pregate();p=injectedPath();m.fresh(p)
 assert shutil.disk_usage('/tmp').free>=120*1024*1024
 m.mem();shutil.copytree(B,p,symlinks=True);assert m.inv(B,'src')==m.inv(p,'src')
 print('EXACT_PRIVATE_INJECTION_COPY_READY_ONLY',flush=True)
def privateTransform():
 pregate();p=injectedPath();assert p.is_dir()and m.inv(B,'src')==m.inv(p,'src')
 node="""import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const root=process.argv[1]; const mod=await import(pathToFileURL(root+'/src/lib/genericOpeningDetailPrivateBuildTransformV1.ts').href);
const H=s=>createHash('sha256').update(s,'utf8').digest('hex');
for(const [f,fn] of [['src/App.tsx',mod.transformGenericOpeningPrivateApp],['src/components/ExportPanel.tsx',mod.transformGenericOpeningPrivateExportPanel]]){
 const path=root+'/'+f,source=readFileSync(path,'utf8');writeFileSync(path,fn(source,H(source)));
}
"""
 p0=m.log('private-transform');r0=m.rec('private-transform');m.fresh(p0);m.fresh(r0)
 cmd=['node','--input-type=module','-e',node,str(p)]
 mm=m.mem()
 with p0.open('xb')as f:r=subprocess.run(cmd,cwd=p,env=m.env(),stdout=f,stderr=subprocess.STDOUT)
 if r.returncode!=0:
  m.write(r0,{'terminal':'HOLD','actualExit':r.returncode,'logSHA':m.sha(p0),'browserActual':False});raise SystemExit(r.returncode)
 a,b=m.inv(B,'src'),m.inv(p,'src');delta={k:{'before':a.get(k),'after':b.get(k)} for k in set(a)|set(b)if a.get(k)!=b.get(k)}
 assert set(delta)=={'src/App.tsx','src/components/ExportPanel.tsx'};m.stagegate()
 m.write(r0,{'terminal':'PRIVATE_TRANSFORM_EXACT_TWO_PATHS_ONLY','sourceBefore':m.CANDIDATE,'injectedSource':[len(b),m.fp(b)],'delta':delta,'actualExit':0,'logSHA':m.sha(p0),'MemAvailableKiB':mm,'browserActual':False,'adoption':False})
def privateInjectedTsc(kind):
 pregate();p=injectedPath()
 t=json.loads(m.rec('private-transform').read_bytes());assert t['terminal']=='PRIVATE_TRANSFORM_EXACT_TWO_PATHS_ONLY' and t['sourceBefore']==m.CANDIDATE
 a,b=m.inv(B,'src'),m.inv(p,'src');assert [len(b),m.fp(b)]==t['injectedSource'] and {k for k in set(a)|set(b)if a.get(k)!=b.get(k)}=={'src/App.tsx','src/components/ExportPanel.tsx'}
 rname='private-injected-'+kind+'-tsc';lp=m.log(rname);rp=m.rec(rname);m.fresh(lp);m.fresh(rp)
 cmd=['taskset','-c',m.cpu(),'./node_modules/.bin/tsc','--noEmit','-p','tsconfig.'+kind+'.json']
 mm=m.mem()
 with lp.open('xb')as f:r=subprocess.run(cmd,cwd=p,env=m.env(),stdout=f,stderr=subprocess.STDOUT)
 assert m.inv(p,'src')==b and m.inv(B,'src')==a;m.stagegate()
 m.write(rp,{'terminal':'PRIVATE_INJECTED_'+kind.upper()+'_TSC_PASS_ONLY'if r.returncode==0 else'HOLD','sourceBefore':m.CANDIDATE,'injectedSource':[len(b),m.fp(b)],'actualExit':r.returncode,'logSHA':m.sha(lp),'MemAvailableKiB':mm,'browserActual':False,'adoption':False})
 if r.returncode!=0:raise SystemExit(r.returncode)
def tscgate():
 t=json.loads(m.rec('private-transform').read_bytes())
 assert t['terminal']=='PRIVATE_TRANSFORM_EXACT_TWO_PATHS_ONLY'and t['sourceBefore']==m.CANDIDATE and set(t['delta'])=={'src/App.tsx','src/components/ExportPanel.tsx'}
 for n in ['app','node']:
  r=json.loads(m.rec('private-injected-'+n+'-tsc').read_bytes());assert r['terminal']=='PRIVATE_INJECTED_'+n.upper()+'_TSC_PASS_ONLY'and r['sourceBefore']==m.CANDIDATE and r['injectedSource']==t['injectedSource'] and r['actualExit']==0 and r['logSHA']==m.sha(m.log('private-injected-'+n+'-tsc'))
def adopted():
 p=P('/tmp/a3-worker-raster-imagebitmap-1316-b-off-build.json');assert m.sha(p)=='4b3e5c7ae7a3a7d145ecfaac91c7a3758525f1a1a2b26d12568a1c5ebf7d7423'
 r=json.loads(p.read_bytes());assert r['source']==m.BASE and r['actualExit']==0 and r['sourceExact'] and r['artifacts']==m.inv(ADOPTED) and len(r['artifacts'])==8
 return r['artifacts']
def cross(a,b,exclude=set()):
 x,y=m.inv(a),m.inv(b);return len(x)==len(y)==8 and set(x)==set(y) and all(x[k]==y[k]and m.exact(a/k,b/k)for k in x if k not in exclude)
GEN=['generic-opening-detail-private-download','建具位置参照図（SVG）']
OLD=['opening-pair-private-download','建具位置図付きZIP（参考）']
OTHER=['data-floor-point-ghost','walkthrough-input-package-v4','CG資料・読み込み不可']
NORMAL=['GLB 3Dモデル','ZIP一括']
def markers(p):
 raw=(p/'index.html').read_bytes()
 return {k:raw.count(k.encode())for k in [*GEN,*OLD,*OTHER,*NORMAL]}
def prior(n):
 r=json.loads(rec(n).read_bytes());assert r['terminal']=='GENERIC_1324_V2_'+n.upper()+'_PASS_ONLY' and r['source']==src(n) and r['sourceExact'] and r['actualExit']==0 and r['logSHA']==m.sha(log(n)) and r['artifacts']==m.inv(out(n)) and all(r['gates'].values())
 return r
def checks(n,a):
 d=m.inv(out(n));v=markers(out(n));g={'fileCount8':len(d)==8,'otherPilotsAbsent':all(v[k]==0 for k in OTHER),'ordinaryLabelsPresent':all(v[k]>0 for k in NORMAL)}
 if n=='off':
  g.update(all8DirectExactAdopted=cross(ADOPTED,out(n)),genericAndPairAbsent=all(v[k]==0 for k in [*GEN,*OLD]))
 elif n=='generic-on':
  prior('off');g.update(nonIndex7ExactAdopted=cross(ADOPTED,out(n),{'index.html'}),indexChanged=d['index.html']!=a['index.html'],onePrivateMarker=v[GEN[0]]==1,genericLabelPresent=v[GEN[1]]>0,oldPairAbsent=all(v[k]==0 for k in OLD))
 else:
  prior('off');g.update(nonIndex7ExactAdopted=cross(ADOPTED,out(n),{'index.html'}),pairIndexChanged=d['index.html']!=a['index.html'],onePairMarker=v[OLD[0]]==1,pairLabelPresent=v[OLD[1]]>0,genericAbsent=all(v[k]==0 for k in GEN))
  if n=='pair-b':prior('pair-a0');g['all8DirectExactPairA0']=cross(out('pair-a0'),out(n))
  if n=='pair-a1':prior('pair-a0');prior('pair-b');g['all8DirectExactPairA0']=cross(out('pair-a0'),out(n))
 return g,d,v
def build(n):
 action=pregate();tscgate();a=adopted()
 if n!='off':prior('off')
 if n in ['pair-b','pair-a1']:prior('pair-a0')
 if n=='pair-a1':prior('pair-b')
 for p in (out(n),rec(n),log(n)):m.fresh(p)
 assert shutil.disk_usage('/tmp').free>=120*1024*1024
 root=A if n in ['pair-a0','pair-a1']else B
 cmd=['taskset','-c',m.cpu(),'./node_modules/.bin/vite','build','--outDir',str(out(n))]
 mm=m.mem()
 with log(n).open('xb')as f:r=subprocess.run(cmd,cwd=root,env=env(n),stdout=f,stderr=subprocess.STDOUT)
 ok=r.returncode==0;extra={}
 try:pregate();tscgate();extra['sourceExact']=True
 except Exception as e:ok=False;extra.update(sourceExact=False,sourceError=str(e))
 if n in CONFLICTS:
  good=r.returncode!=0 and not os.path.lexists(out(n)) and b'Private generic opening reference cannot be combined with other private UI pilots.' in log(n).read_bytes()
  ok=good and extra.get('sourceExact',False);extra.update(conflictRejectedBeforeOutput=good)
 else:
  try:g,d,mmk=checks(n,a);ok=ok and all(g.values());extra.update(gates=g,artifacts=d,markers=mmk)
  except Exception as e:ok=False;extra.update(checkError=str(e))
 m.write(rec(n),{'terminal':'GENERIC_1324_V2_'+n.upper()+'_PASS_ONLY'if ok else'HOLD','source':src(n),'candidate':m.CANDIDATE,'actualExit':r.returncode,'argv':cmd,'root':str(root),'flags':{k:k in flags(n)for k in m.FLAGS},'actionActualReceiptSHA':action,'logSHA':m.sha(log(n)),'MemAvailableKiB':mm,**extra,'browserActual':False,'publicActivation':False,'adoption':False})
 if not ok:raise SystemExit(r.returncode or 2)
def final():
 action=pregate();tscgate();a=adopted();rs={n:prior(n)for n in MODES};g={n:checks(n,a)[0]for n in MODES};assert all(all(x.values())for x in g.values())
 for n in CONFLICTS:
  r=json.loads(rec(n).read_bytes());assert r['terminal']=='GENERIC_1324_V2_'+n.upper()+'_PASS_ONLY'and r['actualExit']!=0 and r['conflictRejectedBeforeOutput'] and r['sourceExact'] and r['source']==m.CANDIDATE and r['logSHA']==m.sha(log(n))and not os.path.lexists(out(n))
 p=m.rec('static-build-gates');m.fresh(p);m.write(p,{'terminal':'GENERIC_1324_V2_OFF_GENERIC_ON_PAIRED_ABA_CONFLICTS_STATIC_PASS_ONLY','source':m.CANDIDATE,'base':m.BASE,'actionActualReceiptSHA':action,'receipts':{n:m.sha(rec(n))for n in [*MODES,*CONFLICTS]},'gates':g,'browserActual':False,'publicActivation':False,'nativeAdmission':False,'adoption':False})
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['pre','private-copy','private-transform','private-app-tsc','private-node-tsc',*MODES,*CONFLICTS,'final']);n=p.parse_args().mode
 if n=='pre':pregate();print('GENERIC_1324_V2_CURRENT_ACTION_AND_TARGET_PRECHECK_PASS_ONLY')
 elif n=='private-copy':privateCopy()
 elif n=='private-transform':privateTransform()
 elif n in ['private-app-tsc','private-node-tsc']:privateInjectedTsc(n.split('-')[1])
 elif n=='final':final()
 else:build(n)
