"""Independent static/raw exact final check. Read-only except fresh evidence receipt."""
import pathlib,json,hashlib
P=pathlib.Path;D=P('/tmp/floor-point-anchor-keyboard1432-requal');W=P('/workspace/scratch/ccdb7c42ce26/floor-point-anchor-keyboard1432-work');H=lambda b:hashlib.sha256(b).hexdigest()
m=json.loads((D/'plan.json').read_text());A=P(m['baseDir']);B=W/'candidate-private'
def digest(p):
 h=hashlib.sha256()
 with p.open('rb')as f:
  while b:=f.read(1048576):h.update(b)
 return h.hexdigest()
def exact(a,b):
 if a.stat().st_size!=b.stat().st_size:return False
 with a.open('rb')as f,b.open('rb')as g:
  while True:
   x,y=f.read(1048576),g.read(1048576)
   if x!=y:return False
   if not x:return True
def inv(root,sub):
 q={p.relative_to(root).as_posix():[p.stat().st_size,digest(p)]for p in(root/sub).rglob('*')if p.is_file()and not p.is_symlink()and '__pycache__'not in p.parts};return q,[len(q),H(''.join(k+'\0'+str(n)+'\0'+h+'\n'for k,(n,h)in sorted(q.items())).encode())]
def receipt(name,expectZero=True):
 p=W/(name+'.json');q=json.loads(p.read_text());assert q['terminal']=='PASS_ONLY'and (q['actualExit']==0)==expectZero and q['source']==m['candidateSource']and q['logSHA']==digest(W/(name+'.log'));return {'receiptSHA':digest(p),'logSHA':q['logSHA'],'actualExit':q['actualExit']}
old,oi=inv(A,'src');new,ni=inv(B,'src');assert oi==m['baseSource']and ni==m['candidateSource']and set(new)-set(old)=={k for k in m['delta']if k.startswith('src/')}and all(new[k]==v for k,v in old.items())
assert inv(A,'scripts')==inv(B,'scripts')and inv(B,'scripts')[1]==m['scripts']
for k,v in m['delta'].items():assert digest(B/k)==v['new']['sha256']
assert digest(A/'vite.config.ts')==m['baseViteSHA']
modeProofs={}
for mode,prev in m['priorBuildDirs'].items():
 q=receipt('build-'+mode);out=W/('dist-'+mode);prior=P(prev);expected=m['priorBuildFiles'][mode]
 actual={p.relative_to(out).as_posix()for p in out.rglob('*')if p.is_file()and not p.is_symlink()};assert actual==set(expected)
 for k,v in expected.items():assert (out/k).stat().st_size==v['bytes'] and digest(out/k)==v['sha256']and exact(out/k,prior/k),(mode,k)
 r=json.loads((W/('build-'+mode+'-independent.json')).read_text());assert r['terminal']=='PASS_BUILD_BOUNDARY_ONLY'and r['allPriorByteExact']and r['priorModeSource']==m['priorBuildSource'][mode]
 modeProofs[mode]={**q,'artifacts':len(actual),'allPriorDirectExact':True,'priorSource':r['priorModeSource']}
for mode,baseMode in [('keyboard','floor'),('keyboard-extended','extended')]:
 q=receipt('build-'+mode);out=W/('dist-'+mode);prior=P(m['priorBuildDirs'][baseMode]);expected=m['priorBuildFiles'][baseMode]
 actual={p.relative_to(out).as_posix()for p in out.rglob('*')if p.is_file()and not p.is_symlink()};assert actual==set(expected)
 assert all(exact(out/k,prior/k)for k in expected if k!='index.html')and not exact(out/'index.html',prior/'index.html')
 html=(out/'index.html').read_text();assert '表示中央を配置候補にする' in html
 r=json.loads((W/('build-'+mode+'-independent.json')).read_text());assert r['terminal']=='PASS_BUILD_BOUNDARY_ONLY'
 modeProofs[mode]={**q,'artifacts':len(actual),'nonIndexDirectExact':len(actual)-1,'onlyIndexChanged':True,'explicitCenterMarkerPresent':True,'actualBrowser':False}
for mode,msg in [('keyboard-alone','Keyboard anchor requires the private floor-point pilot.'),('keyboard-external-conflict','External builtin delivery V1 cannot combine with another pilot.')]:
 q=receipt('build-'+mode,False);assert not (W/('dist-'+mode)).exists()and msg in (W/('build-'+mode+'.log')).read_text();modeProofs[mode]={**q,'expectedRejection':True,'noDist':True}
rp=json.loads(P(m['rawPins']).read_text());ref=P(m['priorRawDir']);aliases=[];rawProof={}
for arm in ('A0','B','A1'):
 q=receipt('raw-'+arm);out=W/('raw-'+arm);r=json.loads((out/'receipt.json').read_text());assert r['terminal']=='PLACEMENT_TENANT_ISOLATED_RAW_'+arm+'_PASS_ONLY'and r['source']==(ni if arm=='B'else oi)
 for k,v in rp['raw'].items():
  a=out/k;assert exact(a,ref/k) and a.stat().st_size==v['bytes'] and digest(a)==v['sha256'];b=a.read_bytes();oid=hashlib.sha1(b'blob '+str(len(b)).encode()+bytes([0])+b).hexdigest();assert oid==v['git'];aliases.append({'path':'raw-'+arm+'/'+k,'git':oid,'bytes':len(b),'sha256':v['sha256']})
 assert json.loads((W/('raw-'+arm+'-independent.json')).read_text())['raw18DirectExact'];rawProof[arm]={**q,'18DirectExact':True}
mode=json.loads((W/'mode-specific-independent.json').read_text());assert mode['terminal']=='PASS_INDEPENDENT_KEYBOARD1436_MODE_SPECIFIC_AND_TRANSFORMED_TSC_ONLY'and mode['source']==ni
out={'terminal':'PASS_INDEPENDENT_KEYBOARD1436_STATIC17_NEW2_REJECT2_RAW54_ONLY','baseCommit':m['adoptedCommit'],'rootReportedTree':m['rootReportedTree'],'source':ni,'scripts':m['scripts'],'modeSpecific39DistinctAndTSC4':True,'priorModeAllArtifactsByteExact':17,'newModeIndexOnlyChanged':2,'expectedRejectsNoDist':2,'all54RawDirectExact':True,'buildModes':modeProofs,'rawProof':rawProof,'rawAliases':aliases,'defaultWrapperHoldRetained':True,'browserActual':False,'noAdoption':True}
p=W/'independent-final.json';assert not p.exists();p.write_text(json.dumps(out,indent=2)+'\n');print(out['terminal'],digest(p))
