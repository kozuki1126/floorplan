"""Frozen 1337+compact: static A0/B/A1 for default, floor and ATELIER, private conflicts; no runtime activation."""
from pathlib import Path as P
import argparse,hashlib,importlib.util,json,shutil,subprocess
R=P('/tmp/run-catalog-support-compact-frozen.py')
spec=importlib.util.spec_from_file_location('frozen',R);g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g);m=g.m
key='1337';t,A,B,PREFIX=g.cfg(key)
MODES=[f'{group}-{arm}'for group in ['off','floor','atelier']for arm in ['a0','b','a1']]
ATELIER=['atelier-private-reference-action','ATELIER-FP-01-private-japanese-reference.svg','source-ordinary-not-pinned']
FLOOR=['図面で配置（試行）','data-floor-point-ghost','data-floor-point-rotation','data-floor-point-commit-state','候補点をクリック・タップ','点を選択済み・未配置']
NORMAL=['SVG図面','PNG画像','DXF','A3設計図PDF','ZIP一括','GLB 3Dモデル','内蔵候補は登録情報の照合のみ。外観・表示・施工は未確認。','卓上機器だけに適用します。指定台の空き位置を探し、収まらない場合は追加しません。']
COMPACT=['catalog-support-placement-disclosure','卓上のみ・収まらなければ追加なし']
ABSENT=['opening-pair-private-download','walkthrough-input-package-v4','generic-opening-detail-private-download']
def out(n):return P(str(PREFIX)+'-dist-'+n)
def rec(n):return P(str(PREFIX)+'-build-'+n+'.json')
def log(n):return P(str(PREFIX)+'-build-'+n+'.log')
def source(n):return t['candidate']if n.endswith('-b')or n.startswith('conflict')else t['base']
def cross(a,b,exclude=frozenset()):
 x,y=m.inv(a),m.inv(b);return len(x)==len(y)==8 and set(x)==set(y) and all(x[k]==y[k]and m.exact(a/k,b/k)for k in x if k not in exclude)
def pre():
 g.gate(key,True)
 for k in ['target','app-tsc','node-tsc']:
  r=json.loads(g.rec(PREFIX,k).read_bytes());assert r['terminal']==k.upper()+'_PASS_ONLY'and r['source']==t['candidate']and r['sourceExact']and r['actualExit']==0
 base=P('/tmp/hibiki-atelier-composition-1337-dist-default-off');private=P('/tmp/hibiki-atelier-composition-1337-dist-private-on')
 for kind,root in [('default-off',base),('private-on',private)]:
  r=json.loads(P('/tmp/hibiki-atelier-composition-1337-build-'+kind+'.json').read_bytes());assert r['source']==t['base']and r['actualExit']==0 and r['sourceExact'] and r['all8DirectByteExact1333']and r['artifacts']==m.inv(root)
 assert cross(base,P('/tmp/catalog-support-compact-chain-combined1329-dist-off-a0'))
 return base,private
def prior(n):
 r=json.loads(rec(n).read_bytes());assert r['terminal']=='FROZEN_COMPACT_'+n.upper()+'_STATIC_PASS_ONLY'and r['source']==source(n)and r['sourceExact']and r['logSHA']==m.sha(log(n))and all(r['gates'].values())
 if not n.startswith('conflict'):assert r['artifacts']==m.inv(out(n))
 return r
def checks(n):
 base,private=pre();group,arm=n.split('-');b=arm=='b';raw=(out(n)/'index.html').read_bytes()
 ref=base if group=='off'else private if group=='atelier'else P('/tmp/catalog-support-compact-chain-combined1329-dist-floor-a0')
 d=m.inv(out(n));mks={k:raw.count(k.encode())for k in [*ATELIER,*FLOOR,*NORMAL,*COMPACT,*ABSENT,'閉形状の位置候補']}
 gate={'eight':len(d)==8,'sevenExact':cross(ref,out(n),{'index.html'}),'normalLabels':all(mks[k]>0 for k in NORMAL),'compactExpected':all((mks[k]>0)==b for k in COMPACT),'atelierExpected':all((mks[k]>0)==(group=='atelier')for k in ATELIER),'floorExpected':all((mks[k]>0)==(group=='floor')for k in FLOOR),'otherPrivateAbsent':all(mks[k]==0 for k in ABSENT),'oldGhostStatusAbsent':mks['閉形状の位置候補']==0}
 if b:
  a=prior(group+'-a0');gate['indexIntentionalChange']=a['artifacts']['index.html']!=d['index.html'];gate['sevenExactA0']=cross(out(group+'-a0'),out(n),{'index.html'})
  if group!='atelier':gate['eightExactEarlier1329B']=cross(P('/tmp/catalog-support-compact-chain-combined1329-dist-'+group+'-b'),out(n))
 else:
  gate['allEightExactHistoricalBaseline']=cross(ref,out(n))
  if arm=='a1':prior(group+'-b');gate['allEightExactA0']=cross(out(group+'-a0'),out(n))
 return gate,d,mks
def run(n):
 pre();conf=n.startswith('conflict')
 if conf:
  i=int(n.split('-')[-1]);assert i in range(5);prior('atelier-b');flag=g.FLAGS[5]
 else:
  for k in MODES[:MODES.index(n)]:prior(k)
  group,arm=n.split('-');flag=g.FLAGS[0]if group=='floor'else g.FLAGS[5]if group=='atelier'else None
 for p in [out(n),rec(n),log(n)]:m.fresh(p)
 e=g.env(flag)
 if conf:e[g.FLAGS[i]]='1'
 root=B if source(n)==t['candidate']else A
 assert shutil.disk_usage('/tmp').free>=140*1024*1024
 cmd=['taskset','-c',m.cpu(),'./node_modules/.bin/vite','build','--outDir',str(out(n))];mm=m.mem()
 with log(n).open('xb')as f:r=subprocess.run(cmd,cwd=root,env=e,stdout=f,stderr=subprocess.STDOUT)
 pre()
 if conf:
  gates={'nonzeroExit':r.returncode!=0,'exactRejection':'Private ATELIER drawing reference cannot be combined with another private UI pilot.'in log(n).read_text(),'noDist':not out(n).exists()};d={};markers={}
 else:gates,d,markers=checks(n)
 ok=all(gates.values())and (conf or r.returncode==0)
 m.write(rec(n),{'terminal':'FROZEN_COMPACT_'+n.upper()+'_STATIC_PASS_ONLY'if ok else'HOLD','source':source(n),'base':t['base'],'actualExit':r.returncode,'argv':cmd,'sourceExact':True,'logSHA':m.sha(log(n)),'MemAvailableKiB':mm,'gates':gates,'artifacts':d,'markers':markers,'flags':{k:e.get(k)for k in g.FLAGS},'browserActual':False,'publicActivation':False,'adoption':False})
 if not ok:raise SystemExit(r.returncode or 2)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['pre',*MODES,*['conflict-'+str(i)for i in range(5)]]);a=p.parse_args().mode
 if a=='pre':pre();print('FROZEN_COMPACT_STATIC_PRECHECK_ONLY')
 else:run(a)
