"""Private opening-pair ZIP 1314 V3 AppDialog native raw4 exact adopted 1309 readback. Root grant only."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,subprocess
D=P(__file__).resolve().parent;PIN=json.loads((D/'qualification-pins.json').read_text())
BASE=P('/tmp/offline-cg-source-opening-drawing-six-1309-native-raw4-v2')
STAGE=P('/tmp/offline-cg-source-opening-pair-private-1314-v3-native-raw4')
CLEAN=P('/tmp/opening-pair-private-ui-1314-v3-private')
FULL=P('/tmp/opening-pair-private-ui-1314-v3-full.json')
PREFIX='/tmp/opening-pair-private-ui-1314-v3'
H=lambda b:hashlib.sha256(b).hexdigest();sha=lambda p:H(p.read_bytes());ALG='sorted-src-path-NUL-size-NUL-sha256-LF-v1'
OLD={'files':PIN['sourceBefore'][0],'sha256':PIN['sourceBefore'][1],'algorithm':ALG}
NEW={'files':PIN['sourceAfter'][0],'sha256':PIN['sourceAfter'][1],'algorithm':ALG}
ARMS=PIN['prior1309Raw4'];FS=['manifest.json','supervisor.json','worker/receipt.json','worker/offline-diagnostic.glb']
def old(m):return P('/tmp/offline-cg-result-pack-opening-drawing-six-1309-v2-'+m)
def out(m):return P('/tmp/offline-cg-result-pack-opening-pair-private-1314-v3-'+m)
def fresh(p):assert not os.path.lexists(p),str(p)
def inv(r,k):
 d={}
 for p in (r/k).rglob('*'):
  assert not p.is_symlink()
  if p.is_file():d[str(p.relative_to(r))]=[p.stat().st_size,sha(p)]
 return d
def fp(d):return H(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(d.items())).encode())
# Asset-only exact discovered link roster. Never use this function for src/scripts/dist.
ASSET_TARGET=P('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo')
ASSET_BASE=P('/tmp/opening-drawing-six-quarterturn-1309-full-v2-private/assets')
ASSET_DIRS=['assets/blender','assets/catalog','assets/pilots','assets/reference-previews','assets/samples','assets/samples/fictional-projects']
def assetinv(r):
 root=r/'assets'
 if r==CLEAN:assert root.is_dir() and not root.is_symlink() and root.resolve(strict=True)==root
 else:
  target=ASSET_BASE if r==BASE else CLEAN/'assets'
  assert root.is_symlink() and os.readlink(root)==str(target) and root.resolve(strict=True)==target
 d={};links={};regular={};dirs=[]
 for f in root.rglob('*'):
  k=f.relative_to(r).as_posix()
  if f.is_symlink():
   target=ASSET_TARGET/k
   assert os.readlink(f)==str(target) and f.resolve(strict=True)==target and target.is_file() and not target.is_symlink() and target.resolve(strict=True)==target
   z={'size':target.stat().st_size,'sha256':sha(target)}
   links[k]={'target':str(target),**z};d[k]=[z['size'],z['sha256']]
  elif f.is_file():
   z={'size':f.stat().st_size,'sha256':sha(f)};regular[k]=z;d[k]=[z['size'],z['sha256']]
  elif f.is_dir():dirs.append(k)
  else:raise AssertionError(('unsupported asset entry',k))
 canonical=lambda v:H(json.dumps(v,sort_keys=True,separators=(',',':')).encode())
 assert sorted(dirs)==ASSET_DIRS and len(links)==289 and len(regular)==12 and len(d)==301
 assert canonical(links)=='a62e3d073ec64a8ab3470b15697c640eaa90fa0854f38e0af99a2c0ec081c9cb'
 assert canonical(regular)=='462b1ea63bdd90764af1bf16bd2ad81465ea96fa17a32a831ad00dd9e7ec98e9'
 assert [len(d),fp(d)]==PIN['assetInventory'];return d
def expected(m):
 q=old(m);assert {f:sha(q/f)for f in FS}==ARMS[m]
 l=q/'worker/offline-diagnostic.glb';r=q/'worker/receipt.json';z=PIN['prior1309RawAliases'][m];target=P(z['literalTarget'])
 assert l.is_symlink() and os.readlink(l)==str(target) and l.resolve(strict=True)==target and target.is_file() and not target.is_symlink() and target.resolve(strict=True)==target
 assert target.stat().st_size==z['bytes'] and sha(target)==z['sha256']==ARMS[m]['worker/offline-diagnostic.glb'] and not r.is_symlink()

 x=json.loads((q/FS[0]).read_bytes());r=json.loads((q/FS[1]).read_bytes())
 assert x['sourceInventory']==OLD and x['toolPins']['baseViteConfigSha256']==PIN['oldConfigSHA'] and r['sourceAfter']==OLD and r['preflight']['sourceInventory']==OLD and r['terminal']=='OFFLINE_CG_DIAGNOSTIC_PASS_ONLY'
 return (q/FS[2]).read_bytes()
def pre():
 f=json.loads(FULL.read_bytes());assert f['terminal']=='FULL_PASS_ONLY' and f['source']==PIN['sourceAfter'] and f['sourceExact'] and f['returncode']==0 and f['actualCounts']==[499,5028] and f['expectedCounts']==[499,5028] and f['exactCounts'] and f['docsNoBroken']
 assert sha(P(PREFIX+'-full.log'))==f['logSha256'] and str(CLEAN) in P(PREFIX+'-full.log').read_text()
 # Original AppDialog full failure stays literal; no count-only reinterpretation or V2 raw worker.
 v2=P('/tmp/opening-pair-private-ui-1314-full.json');vl=P('/tmp/opening-pair-private-ui-1314-full.log')
 assert sha(v2)==PIN['priorV2FullHoldReceiptSHA'] and sha(vl)==PIN['priorV2FullHoldLogSHA']
 h=json.loads(v2.read_bytes());assert h['terminal']=='HOLD' and h['returncode']==1 and h['sourceExact'] and h['expectedCounts']==[499,5027] and b'AppDialog.test.tsx' in vl.read_bytes()
 for n,z in PIN['gates'].items():
  pre='/tmp/opening-pair-private-zip-actual-1314-v3' if n.startswith('zip-') else PREFIX;t=n.removeprefix('zip-')
  j=P(pre+'-'+t+'.json');assert sha(j)==z['receiptSha'];r=json.loads(j.read_bytes());assert r['source']==PIN['sourceAfter'] and not r.get('publicActivation',False)
  if t=='stage':assert r['terminal']=='OPENING_PAIR_PRIVATE_UI_STAGE_EXACT_ONLY' and r['privateFlagDefaultOff'] and r['ordinaryExportPanelSourceUnchanged'];continue
  l=P(pre+'-'+t+'.log');assert sha(l)==z['logSha']==r['logSha256'] and r['terminal']==t.upper()+'_PASS_ONLY' and r['sourceExact'] and r['returncode']==(1 if t=='build-conflict'else 0)
  if t=='target':assert r['actualCounts']==[6,21] and r['exactCounts']
  elif t=='build-off':assert r['all8ByteExact'] and not r['privateFlagEnabled']
  elif t=='build-on':assert r['same7NonIndex'] and r['onePrivateActionMarker'] and r['privateFlagEnabled']
  elif t=='build-conflict':assert r['explicitCombinedFlagRejectedBeforeOutput'] and not P(PREFIX+'-dist-conflict').exists() and b'Private opening pair cannot be combined with other private UI pilots.' in l.read_bytes()
  elif t=='actual':assert r['actualCounts']==[1,1] and not r['browserAdmission']
  elif t=='compare':assert r['compareTerminal']=='OPENING_PAIR_PRIVATE_ZIP_ACTUAL_SOURCE_RAW_TARGET_ONLY_PASS' and not r['browserAdmission']
 # V3 compare receipt not available at preregistration: future actual source gate, log SHA + raw ZIP independent direct comparison.
 zp=P('/tmp/opening-pair-private-zip-actual-1314-v3-compare.json');zl=P('/tmp/opening-pair-private-zip-actual-1314-v3-compare.log')
 z=json.loads(zp.read_bytes());assert z['terminal']=='COMPARE_PASS_ONLY' and z['source']==PIN['sourceAfter'] and z['sourceExact'] and z['returncode']==0 and z['logSha256']==sha(zl) and z['compareTerminal']=='OPENING_PAIR_PRIVATE_ZIP_ACTUAL_SOURCE_RAW_TARGET_ONLY_PASS' and not z['browserAdmission'] and not z['publicActivation']
 w=P('/tmp/opening-pair-private-zip-actual-1314-v3/receipt.json');a=json.loads(P('/tmp/opening-pair-private-zip-actual-1314-v3-actual.json').read_bytes())
 assert sha(w)==a['workerReceiptSHA256'];rr=json.loads(w.read_bytes());assert rr['source']==PIN['sourceAfter'] and len(rr['negative'])==24 and all(x['outputFiles']==0 for x in rr['negative'])
 for k,h in PIN['priorV2ZipSHA'].items():
  name='atomic-archives/'+k+'/opening-pair-reference.zip'
  oldZip=P('/tmp/opening-pair-private-zip-actual-1314')/name;newZip=P('/tmp/opening-pair-private-zip-actual-1314-v3')/name
  assert oldZip.is_file() and newZip.is_file() and sha(oldZip)==h and sha(newZip)==h and oldZip.read_bytes()==newZip.read_bytes()
 cmp=json.loads(P('/tmp/opening-pair-private-zip-actual-1314-v3-compare.log').read_bytes())
 assert cmp['terminal']=='OPENING_PAIR_PRIVATE_ZIP_ACTUAL_SOURCE_RAW_TARGET_ONLY_PASS' and cmp['source']==PIN['sourceAfter'] and cmp['negativeNoArchive']==24 and cmp['oneArchiveArtifactPerCase'] and not cmp['browser'] and not cmp['publicActivation']
 assert {r['case'] for r in cmp['cases']}=={'fos6','wallpair'} and all(r['negativeNoArchive']==12 and r['oneArchiveArtifact'] and r['exactThreeMembers']==['FP-01.svg','FP-01-O01.svg','manifest.json'] and r['CRCAndRawMemberBytesExactPriorV2'] and r['deterministicRepeatExact'] and r['sourceAndOrdinaryFivePlusInputExact'] and r['actualConfirmationCallbackOnce'] and not r['browserDownloadAdmission'] for r in cmp['cases'])
 q=P('/tmp/opening-drawing-six-quarterturn-1309-build-off.json');assert sha(q)==PIN['priorOffProofSHA'];old=json.loads(q.read_bytes())
 oldDist=P(old['dist']);offDist=P(PREFIX+'-dist-off');onDist=P(PREFIX+'-dist-on')
 a,b,c=inv(oldDist,''),inv(offDist,''),inv(onDist,'')
 off=json.loads(P(PREFIX+'-build-off.json').read_bytes());on=json.loads(P(PREFIX+'-build-on.json').read_bytes())
 assert len(a)==len(b)==len(c)==8 and set(a)==set(b)==set(c) and a==b==old['artifacts']==off['artifacts'] and c==on['artifacts']
 assert all((oldDist/k).read_bytes()==(offDist/k).read_bytes() for k in a) and all(a[k]==c[k] and (oldDist/k).read_bytes()==(onDist/k).read_bytes()for k in a if k!='index.html')
 assert a['index.html']!=c['index.html'];marker=b'opening-pair-private-download';ob=(offDist/'index.html').read_bytes();nb=(onDist/'index.html').read_bytes()
 assert marker not in ob and nb.count(marker)==1 and all(s.encode()in nb for s in ['建具位置図付きZIP（参考）','GLB 3Dモデル','ZIP一括']) and all(s.encode()not in nb for s in ['data-floor-point-ghost','walkthrough-input-package-v4','CG資料・読み込み不可'])
 a,c=inv(BASE,'scripts'),inv(CLEAN,'scripts');assert len(a)==PIN['priorScriptFiles']and len(c)==PIN['cleanScriptFiles']
 assert {k:{'prior':a.get(k),'clean':c.get(k)}for k in set(a)|set(c)if a.get(k)!=c.get(k)}==PIN['cleanScriptsVsPrior']
 assert not any(k.endswith('.actual.test.ts')for k in c)
 assert inv(CLEAN,'src')==inv(STAGE,'src')
 assert assetinv(BASE)==assetinv(CLEAN)==assetinv(STAGE)
 a,b=inv(BASE,'src'),inv(STAGE,'src');assert [len(a),fp(a)]==PIN['sourceBefore']and [len(b),fp(b)]==PIN['sourceAfter']
 delta={k:{'old':a.get(k),'new':b.get(k)}for k in set(a)|set(b)if a.get(k)!=b.get(k)};assert delta==PIN['allowedSourceDelta']
 assert all(a[k]==b[k]==v for k,v in PIN['criticalSourceExact'].items())
 assert sha(BASE/'vite.config.ts')==PIN['oldConfigSHA']and sha(STAGE/'vite.config.ts')==PIN['newConfigSHA']
 assert sha(BASE/'scripts/offline-cg/contract.mjs')==PIN['privateContractOldSHA']and sha(STAGE/'scripts/offline-cg/contract.mjs')==PIN['privateContractNewSHA']
 d,e=inv(BASE,'scripts'),inv(STAGE,'scripts');assert set(d)==set(e)and {k for k in d if d[k]!=e[k]}=={'scripts/offline-cg/contract.mjs'}
 for m in ARMS:expected(m)
 print('OPENING_PAIR_1314_V3_RAW4_PRECHECK_EXACT_ALL_CURRENT_GATES_AND_KNOWN_ASSETS',flush=True)
def run(m):
 assert int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1))>=4194304
 o=out(m);fresh(o);v=json.loads((old(m)/'manifest.json').read_bytes());v['sourceRoot']=str(STAGE);v['sourceInventory']=NEW;v['outputDir']=str(o);v['toolPins']['baseViteConfigSha256']=PIN['newConfigSHA']
 if m!='historical':
  h=out('historical')/'worker/receipt.json';assert h.read_bytes()==expected('historical') and v['controls']['serialHistoricalReceipt']['sha256']==ARMS['historical']['worker/receipt.json'];v['controls']['serialHistoricalReceipt']['path']=str(h)
 p=P('/tmp/offline-cg-pack-opening-pair-private-1314-v3-'+m);mp=P(str(p)+'.manifest.json');lp=P(str(p)+'.log');vp=P(str(p)+'.verify.json')
 for q in (mp,lp,vp):fresh(q)
 env=dict(os.environ)
 for k in ('VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE'):env.pop(k,None)
 env.pop('NODE_OPTIONS',None)
 cmd=['node','scripts/offline-cg/make-manifest.mjs',v['admissionId'],v['sourceRoot'],v['native']['path'],v['outputDir'],*[k+'='+x['path']for k,x in v['controls'].items()]]
 raw=subprocess.check_output(cmd,cwd=STAGE,env=env);assert json.loads(raw)==v and raw==(json.dumps(v,ensure_ascii=False,indent=2)+'\n').encode();mp.write_bytes(raw)
 with lp.open('xb')as log:subprocess.run(['node','scripts/offline-cg/supervisor.mjs','--manifest',str(mp),'--sha256',H(raw)],cwd=STAGE,env=env,stdout=log,stderr=subprocess.STDOUT,check=True)
 assert (o/FS[0]).read_bytes()==raw and (o/FS[2]).read_bytes()==expected(m)and(o/FS[3]).read_bytes()==(old(m)/FS[3]).read_bytes()
 a=json.loads((old(m)/FS[1]).read_bytes());b=json.loads((o/FS[1]).read_bytes())
 assert b['preflight']=={**a['preflight'],'sourceInventory':NEW}and b['sourceAfter']==NEW and b['verified']==a['verified']and b['workerExit']==a['workerExit']and b['workerReceiptSha']==ARMS[m][FS[2]]and b['manifestSha']==H(raw)
 trace=[json.loads(x)for x in (o/'worker/trace.jsonl').read_bytes().splitlines()];assert [x['seq']for x in trace]==list(range(1,len(trace)+1))and sum(x['stage']=='terminal'for x in trace)==1
 r={'terminal':'OPENING_PAIR_1314_V3_RAW4_BYTE_EXACT_ONLY','mode':m,'rawSHA':ARMS[m][FS[3]],'workerReceiptSHA':ARMS[m][FS[2]],'sourceInventory':NEW,'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False,'normalZipAdmission':False}
 vp.write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r),flush=True)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['pre',*ARMS]);a=p.parse_args();pre()
 if a.mode!='pre':run(a.mode)
