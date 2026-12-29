"""Root-only static default and floor-private A0/B/A1 parity for compact catalog support.
Changed B index expected, all seven static assets exact. No browser/UI/native output claim."""
from pathlib import Path as P
import argparse,hashlib,importlib.util,json,os,shutil,subprocess
ROOT=P('/tmp/run-catalog-support-compact1319-count-retry-v2.py');assert hashlib.sha256(ROOT.read_bytes()).hexdigest()=='06fbefe9230005e7b6d0db991e15a642e117899c089d8703397f5216dd425165'
spec=importlib.util.spec_from_file_location('catalogsupport1319stage',ROOT);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
A,B=m.A,m.B
PREFIX=m.PREFIX
ADOPTED=P('/tmp/a3-worker-raster-imagebitmap-1316-dist-b-off')
MODES=['off-a0','off-b','off-a1','floor-a0','floor-b','floor-a1']
MARK='data-role'
NEW='catalog-support-placement-disclosure'
COMPACT='卓上のみ・収まらなければ追加なし'
FULL='卓上機器だけに適用します。指定台の空き位置を探し、収まらない場合は追加しません。'
FLOOR=['図面で配置（試行）','data-floor-point-ghost','data-floor-point-rotation']
OTHER=['opening-pair-private-download','walkthrough-input-package-v4','CG資料・読み込み不可','generic-opening-detail-private-download','data-floor-point-commit-state']
NORMAL=['GLB 3Dモデル','ZIP一括','内蔵候補は登録情報の照合のみ。外観・表示・施工は未確認。']
def out(n):return P(str(PREFIX)+'-dist-'+n)
def rec(n):return P(str(PREFIX)+'-build-'+n+'.json')
def log(n):return P(str(PREFIX)+'-build-'+n+'.log')
def source(n):return m.CANDIDATE if n.endswith('-b')else m.BASE
def pregate():
 m.stagegate()
 for n in ['target','app-tsc','node-tsc']:m.prior(n)
 t=m.prior('target');assert t['expectedCounts']==[7,137]and t['exactCounts']
 p=P('/tmp/a3-worker-raster-imagebitmap-1316-b-off-build.json');assert m.sha(p)=='4b3e5c7ae7a3a7d145ecfaac91c7a3758525f1a1a2b26d12568a1c5ebf7d7423'
 r=json.loads(p.read_bytes());assert r['source']==m.BASE and r['actualExit']==0 and r['sourceExact'] and len(r['artifacts'])==8 and r['artifacts']==m.inv(ADOPTED)
 return r['artifacts']
def cross(a,b,exclude=set()):
 x,y=m.inv(a),m.inv(b);return len(x)==len(y)==8 and set(x)==set(y)and all(x[k]==y[k]and m.exact(a/k,b/k)for k in x if k not in exclude)
def markers(n):
 raw=(out(n)/'index.html').read_bytes();return {k:raw.count(k.encode())for k in [NEW,COMPACT,FULL,*FLOOR,*OTHER,*NORMAL]}
def prior(n):
 r=json.loads(rec(n).read_bytes());assert r['terminal']=='CATALOG_SUPPORT_COMPACT_1319_COUNT_RETRY_V2_'+n.upper()+'_PASS_ONLY'and r['source']==source(n)and r['actualExit']==0 and r['sourceExact'] and r['logSHA']==m.sha(log(n))and r['artifacts']==m.inv(out(n))and all(r['gates'].values());return r
def checks(n,old):
 d=m.inv(out(n));mks=markers(n);floor=n.startswith('floor-');is_b=n.endswith('-b');g={'fileCount8':len(d)==8,'nonIndex7ExactAdopted':cross(ADOPTED,out(n),{'index.html'}),'noOtherPrivateMarkers':all(mks[k]==0 for k in OTHER),'ordinaryLabelsPresent':all(mks[k]>0 for k in NORMAL),'fullOriginalWarningPresent':mks[FULL]>0,'floorMarkersExpected':all((mks[k]>0)==floor for k in FLOOR),'compactMarkerExpected':mks[NEW]==int(is_b)and (mks[COMPACT]>0)==is_b}
 group=n.split('-')[0]
 if n=='off-a0':g['all8ExactAdopted']=cross(ADOPTED,out(n))
 elif n=='floor-a0':g['floorIndexChanged']=d['index.html']!=old['index.html']
 elif is_b:
  a=prior(group+'-a0');g['indexChangedFromOwnA0']=d['index.html']!=a['artifacts']['index.html'];g['nonIndex7ExactOwnA0']=cross(out(group+'-a0'),out(n),{'index.html'})
 else:
  prior(group+'-a0');prior(group+'-b');g['all8ExactOwnA0']=cross(out(group+'-a0'),out(n))
 return g,d,mks
def build(n):
 old=pregate();index=MODES.index(n)
 for k in MODES[:index]:prior(k)
 for f in [out(n),rec(n),log(n)]:m.fresh(f)
 assert shutil.disk_usage('/tmp').free>=120*1024*1024
 root=B if n.endswith('-b')else A;env=m.env(m.FLAGS[0] if n.startswith('floor-')else None);mm=m.mem()
 argv=['taskset','-c',m.cpu(),'./node_modules/.bin/vite','build','--outDir',str(out(n))]
 with log(n).open('xb')as f:r=subprocess.run(argv,cwd=root,env=env,stdout=f,stderr=subprocess.STDOUT)
 ok=r.returncode==0;extra={}
 try:pregate();extra['sourceExact']=True
 except Exception as e:ok=False;extra.update(sourceExact=False,sourceError=str(e))
 try:g,d,mks=checks(n,old);ok=ok and all(g.values());extra.update(gates=g,artifacts=d,markers=mks)
 except Exception as e:ok=False;extra.update(checkError=str(e))
 m.write(rec(n),{'terminal':'CATALOG_SUPPORT_COMPACT_1319_COUNT_RETRY_V2_'+n.upper()+'_PASS_ONLY'if ok else'HOLD','source':source(n),'candidate':m.CANDIDATE,'argv':argv,'actualExit':r.returncode,'logSHA':m.sha(log(n)),'MemAvailableKiB':mm,'flags':{k:k==m.FLAGS[0]and n.startswith('floor-')for k in m.FLAGS},**extra,'browserActual':False,'nativeOutputActual':False,'publicActivation':False,'adoption':False})
 if not ok:raise SystemExit(r.returncode or 2)
def final():
 old=pregate();rs={n:prior(n)for n in MODES};g={n:checks(n,old)[0]for n in MODES};assert all(all(x.values())for x in g.values())
 path=P(str(PREFIX)+'-static-build-gates.json');m.fresh(path);m.write(path,{'terminal':'CATALOG_SUPPORT_COMPACT_1319_COUNT_RETRY_V2_DEFAULT_AND_FLOOR_ABA_STATIC_PASS_ONLY','base':m.BASE,'source':m.CANDIDATE,'receipts':{n:m.sha(rec(n))for n in MODES},'gates':g,'browserActual':False,'nativeOutputActual':False,'publicActivation':False,'adoption':False})
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('mode',choices=['pre',*MODES,'final']);n=a.parse_args().mode
 if n=='pre':pregate();print('CATALOG_SUPPORT_COMPACT_1319_COUNT_RETRY_V2_STATIC_PRECHECK_ONLY',flush=True)
 elif n=='final':final()
 else:build(n)
