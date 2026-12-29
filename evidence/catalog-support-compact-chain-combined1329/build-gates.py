"""Root-only current Ghost V2 + ATELIER chain + compact support conditional combined static parity."""
from pathlib import Path as P
import argparse,hashlib,importlib.util,json,shutil,subprocess
ROOT=P('/tmp/run-catalog-support-compact-chain-combined1329.py');assert hashlib.sha256(ROOT.read_bytes()).hexdigest()=='47cb42258234ff32d65253586b4dd44d2137dab4452bdddea12155e99c0d1777'
spec=importlib.util.spec_from_file_location('ghost_compact_stage',ROOT);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
A,B,PREFIX=m.A,m.B,m.PREFIX
MODES=['off-a0','off-b','off-a1','floor-a0','floor-b','floor-a1','chain-on-b']
CHAINOFF=P('/tmp/atelier-drawing-chain-1327-dist-default-off');GHOSTFLOOR=P(str(m.g.PREFIX)+'-dist-floor-b')
COMPACTOFF=P(str(m.c.PREFIX)+'-dist-off-b')
NEW='catalog-support-placement-disclosure';COMPACT='卓上のみ・収まらなければ追加なし'
FULL='卓上機器だけに適用します。指定台の空き位置を探し、収まらない場合は追加しません。'
FLOOR=['図面で配置（試行）','data-floor-point-ghost','data-floor-point-rotation','data-floor-point-commit-state','候補点をクリック・タップ','点を選択済み・未配置']
OTHER=['opening-pair-private-download','walkthrough-input-package-v4','CG資料・読み込み不可','generic-opening-detail-private-download','ATELIER_PRIVATE_DRAWING_CHAIN_REFERENCE_ONLY','ATELIER-FP-01-private-japanese-reference.svg','atelier-japanese-label-reference-v1','VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE']
NORMAL=['GLB 3Dモデル','ZIP一括','内蔵候補は登録情報の照合のみ。外観・表示・施工は未確認。']
def out(n):return P(str(PREFIX)+'-dist-'+n)
def rec(n):return P(str(PREFIX)+'-build-'+n+'.json')
def log(n):return P(str(PREFIX)+'-build-'+n+'.log')
def source(n):return m.CANDIDATE if n.endswith('-b')else m.BASE
def raw_reference(prefix,kind,source,terminal,dist,fixture_receipt):
 p=P(str(prefix)+'-build-'+kind+'.json');r=json.loads(p.read_bytes());assert m.sha(p)==fixture_receipt
 assert r['terminal']==terminal and r['source']==source and r['sourceExact']and r['actualExit']==0 and len(r['artifacts'])==8 and all(r['gates'].values())
 assert r['artifacts']==m.inv(dist) and r['logSHA']==m.sha(P(str(prefix)+'-build-'+kind+'.log'))
 return r['artifacts']
def pregate():
 m.stagegate()
 for n in ['target','app-tsc','node-tsc']:m.prior(n)
 t=m.prior('target');assert t['expectedCounts']==[23,304]and t['exactCounts']
 g=json.loads(P(str(m.g.PREFIX)+'-static-build-gates.json').read_bytes())
 chain=P('/tmp/atelier-drawing-chain-1327-build-default-off.json');r=json.loads(chain.read_bytes());assert m.sha(chain)=='0d274538d8bf495019ac04846248fbf692fd213e156fc0affa793595f240901f' and r['source']==m.BASE and r['actualExit']==0 and r['all8ByteExact']and r['privateMarkersAbsent']and r['sourceExact'] and r['artifacts']==m.inv(CHAINOFF)
 assert r['logSHA']==m.sha(P('/tmp/atelier-drawing-chain-1327-build-default-off.log'))
 on=P('/tmp/atelier-drawing-chain-1327-build-flag-on-unwired.json');w=json.loads(on.read_bytes());assert m.sha(on)=='a0bb2698abf0e7193d509f4e208e46430e7eb0695c30d56d9cbc962eb591d52d' and w['source']==m.BASE and w['all8ByteExact']and cross(CHAINOFF,P('/tmp/atelier-drawing-chain-1327-dist-flag-on-unwired'))
 refs={'chainOff':r['artifacts'],'ghostFloor':raw_reference(m.g.PREFIX,'floor-b',m.GHOSTBASE,'GHOST_PRECISION_1317_V2_RESOURCE_RETRY_FLOOR-B_PASS_ONLY',GHOSTFLOOR,g['receipts']['floor-b']),'compactOff':raw_reference(m.c.PREFIX,'off-b',m.ISOLATED,'CATALOG_SUPPORT_COMPACT_1319_COUNT_RETRY_V2_OFF-B_PASS_ONLY',COMPACTOFF,m.CDEFAULT['off-b'])}
 return refs
def cross(a,b,exclude=set()):
 x,y=m.inv(a),m.inv(b);return len(x)==len(y)==8 and set(x)==set(y)and all(x[k]==y[k]and m.exact(a/k,b/k)for k in x if k not in exclude)
def markers(n):
 raw=(out(n)/'index.html').read_bytes();return {k:raw.count(k.encode())for k in [NEW,COMPACT,FULL,*FLOOR,*OTHER,*NORMAL,'閉形状の位置候補']}
def prior(n):
 r=json.loads(rec(n).read_bytes());assert r['terminal']=='CHAIN_COMPACT_COMBINED_1329_'+n.upper()+'_PASS_ONLY'and r['source']==source(n)and r['actualExit']==0 and r['sourceExact']and r['logSHA']==m.sha(log(n))and r['artifacts']==m.inv(out(n))and all(r['gates'].values());return r
def checks(n,refs):
 d=m.inv(out(n));v=markers(n);floor=n.startswith('floor-');is_b=n.endswith('-b');group=n.split('-')[0];expected=GHOSTFLOOR if floor else CHAINOFF
 g={'fileCount8':len(d)==8,'nonIndex7ExactGhost':cross(expected,out(n),{'index.html'}),'otherPrivateAbsent':all(v[k]==0 for k in OTHER),'ordinaryLabelsPresent':all(v[k]>0 for k in NORMAL),'fullOriginalWarningPresent':v[FULL]>0,'ghostFloorMarkersExpected':all((v[k]>0)==floor for k in FLOOR),'oldGhostStatusAbsent':v['閉形状の位置候補']==0,'compactMarkerExpected':v[NEW]==int(is_b)and(v[COMPACT]>0)==is_b}
 if n=='chain-on-b':
  prior('off-b');g['all8ExactCombinedDefaultOff']=cross(out('off-b'),out(n));g['chainUnwiredExact']=g['otherPrivateAbsent']
 elif n.endswith('-a0'):g['all8ExactCurrentBaselineReference']=cross(expected,out(n))
 elif is_b:
  a=prior(group+'-a0');g.update(nonIndex7ExactOwnA0=cross(out(group+'-a0'),out(n),{'index.html'}),indexChangedFromOwnA0=d['index.html']!=a['artifacts']['index.html'])
  if not floor:g['all8ExactIsolatedCompactDefault']=cross(COMPACTOFF,out(n))
 else:
  prior(group+'-a0');prior(group+'-b');g['all8ExactOwnA0']=cross(out(group+'-a0'),out(n));g['all8ExactCurrentBaselineReference']=cross(expected,out(n))
 return g,d,v
def build(n):
 refs=pregate();i=MODES.index(n)
 for k in MODES[:i]:prior(k)
 for p in [out(n),rec(n),log(n)]:m.fresh(p)
 assert shutil.disk_usage('/tmp').free>=120*1024*1024;mm=m.mem()
 root=B if n.endswith('-b')else A;flags=m.env(m.FLAGS[0]if n.startswith('floor-')else m.FLAGS[-1]if n=='chain-on-b'else None)
 argv=['taskset','-c',m.cpu(),'./node_modules/.bin/vite','build','--outDir',str(out(n))]
 with log(n).open('xb')as f:r=subprocess.run(argv,cwd=root,env=flags,stdout=f,stderr=subprocess.STDOUT)
 ok=r.returncode==0;extra={}
 try:pregate();extra['sourceExact']=True
 except Exception as e:ok=False;extra.update(sourceExact=False,sourceError=str(e))
 try:g,d,v=checks(n,refs);ok=ok and all(g.values());extra.update(gates=g,artifacts=d,markers=v)
 except Exception as e:ok=False;extra.update(checkError=str(e))
 m.write(rec(n),{'terminal':'CHAIN_COMPACT_COMBINED_1329_'+n.upper()+'_PASS_ONLY'if ok else'HOLD','source':source(n),'candidate':m.CANDIDATE,'argv':argv,'actualExit':r.returncode,'logSHA':m.sha(log(n)),'MemAvailableKiB':mm,'flags':{k:(n.startswith('floor-')and k==m.FLAGS[0])or(n=='chain-on-b'and k==m.FLAGS[-1])for k in m.FLAGS},**extra,'browserActual':False,'nativeOutputActual':False,'publicActivation':False,'adoption':False})
 if not ok:raise SystemExit(r.returncode or 2)
def final():
 refs=pregate();rs={n:prior(n)for n in MODES};g={n:checks(n,refs)[0]for n in MODES};assert all(all(x.values())for x in g.values())
 p=P(str(PREFIX)+'-static-build-gates.json');m.fresh(p);m.write(p,{'terminal':'CHAIN_COMPACT_COMBINED_1329_DEFAULT_FLOOR_ABA_AND_CHAIN_UNWIRED_STATIC_PASS_ONLY','base':m.BASE,'isolatedCompact':m.ISOLATED,'source':m.CANDIDATE,'receipts':{n:m.sha(rec(n))for n in MODES},'gates':g,'browserActual':False,'nativeOutputActual':False,'publicActivation':False,'adoption':False})
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('mode',choices=['pre',*MODES,'final']);n=a.parse_args().mode
 if n=='pre':pregate();print('CHAIN_COMPACT_COMBINED_1329_STATIC_PRECHECK_ONLY',flush=True)
 elif n=='final':final()
 else:build(n)
