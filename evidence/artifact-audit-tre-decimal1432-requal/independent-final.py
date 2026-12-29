"""Read-only exact actual final independent evidence. No renderer or execution."""
import pathlib,json,hashlib
P=pathlib.Path;D=P('/tmp/artifact-audit-tre-decimal1432-requal');W=P('/workspace/scratch/ccdb7c42ce26/artifact-audit-tre-decimal1432-work');H=lambda b:hashlib.sha256(b).hexdigest()
m=json.loads((D/'plan.json').read_text());A=P(m['baseDir']);B=W/'candidate-private';candidate=m['candidateSource']
def inv(root,sub):
 q={p.relative_to(root).as_posix():[p.stat().st_size,H(p.read_bytes())]for p in (root/sub).rglob('*')if p.is_file()and not p.is_symlink()and '__pycache__'not in p.parts};return q,[len(q),H(''.join(k+'\0'+str(n)+'\0'+h+'\n'for k,(n,h)in sorted(q.items())).encode())]
old,oi=inv(A,'src');new,ni=inv(B,'src');assert oi==m['baseSource']and ni==candidate and {k for k in old if old[k]!=new[k]}==set(m['delta']);assert inv(A,'scripts')==inv(B,'scripts')and inv(B,'scripts')[1]==m['scripts']
assert (A/'vite.config.ts').read_bytes()==(B/'vite.config.ts').read_bytes()
proofs={}
for role in ('new-target','target','app-tsc','node-tsc','actual-reaudit','build-off','build-external','raw-A0','raw-B','raw-A1'):
 p=W/(role+'.json');r=json.loads(p.read_text());assert r['terminal']=='PASS_ONLY'and r['actualExit']==0 and r['source']==candidate and r['logSHA']==H((W/(role+'.log')).read_bytes());proofs[role]={'receiptSHA':H(p.read_bytes()),'logSHA':r['logSHA']}
assert '14 passed (14)' in (W/'new-target.log').read_text() and '49 passed (49)'in (W/'target.log').read_text()
detail=(W/'actual-reaudit-detail.json').read_bytes();resume=json.loads((W/'actual-reaudit-detail-receipt.json').read_text());assert resume['terminal']=='PASS_DISTINCT_DETAIL_RESUME_ONLY'and resume['detailSHA']==H(detail)and resume['oldWrapperReceiptSHA']==proofs['actual-reaudit']['receiptSHA']and resume['oldChildLogSHA']==proofs['actual-reaudit']['logSHA']
assert detail==(P(m['payload'])/'actual-reaudit.json').read_bytes()
modeCounts={}
for mode in ('off','external'):
 out=W/('dist-'+mode);prior=P(m['priorBuildDirs'][mode]);expected=m['priorBuildFiles'][mode]
 actual={p.relative_to(out).as_posix()for p in out.rglob('*')if p.is_file()and not p.is_symlink()};assert actual==set(expected)
 for k,v in expected.items():
  a=(out/k).read_bytes();b=(prior/k).read_bytes();assert a==b and len(a)==v['bytes']and H(a)==v['sha256']
 modeCounts[mode]=len(actual)
 assert json.loads((W/('build-'+mode+'-independent.json')).read_text())['allPriorByteExact']
rp=json.loads(P(m['rawPins']).read_text());ref=P(m['priorRawDir']);rawAliases=[]
for arm in ('A0','B','A1'):
 out=W/('raw-'+arm);r=json.loads((out/'receipt.json').read_text());assert r['terminal']=='PLACEMENT_TENANT_ISOLATED_RAW_'+arm+'_PASS_ONLY' and r['source']==(candidate if arm=='B'else m['baseSource'])
 for k,v in rp['raw'].items():
  a=(out/k).read_bytes();b=(ref/k).read_bytes();assert a==b and len(a)==v['bytes']and H(a)==v['sha256'];oid=hashlib.sha1(b'blob '+str(len(a)).encode()+bytes([0])+a).hexdigest();assert oid==v['git'];rawAliases.append({'path':'raw-'+arm+'/'+k,'git':oid,'sha256':H(a),'bytes':len(a)})
 assert json.loads((W/('raw-'+arm+'-independent.json')).read_text())['raw18DirectExact']
out={'terminal':'PASS_INDEPENDENT_TRE_DECIMAL_1432_STATIC_RAW54_AND_ACTUAL_SCOPE_ONLY','candidateSource':candidate,'scripts':m['scripts'],'baseCommit':m['adoptedCommit'],'rootReportedTree':m['rootReportedTree'],'modifiedSourcePaths':list(m['delta']),'newTarget14':True,'regression49':True,'tsc2':True,'buildModesAllArtifactByteExact':modeCounts,'all54RawDirectExact':True,'rawAliases':rawAliases,'actualDetailSHA':H(detail),'wrapperOriginalHoldRetained':True,'actualProofs':proofs,'noBrowserRendererPhysicalOrRuntimeAdmission':True}
p=W/'independent-final.json';assert not p.exists();p.write_text(json.dumps(out,indent=2)+'\n');print(out['terminal'],H(p.read_bytes()))
