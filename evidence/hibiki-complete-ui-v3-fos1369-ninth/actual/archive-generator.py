from pathlib import Path as P
import hashlib,json,tarfile,gzip,io,os
root=P('/tmp');prefix='hibiki-complete-ui-v3-fos1369-ninth'
A=root/(prefix+'-archive');A.mkdir()
H=lambda b:hashlib.sha256(b).hexdigest()
sha=lambda p:H(p.read_bytes())
actual={}
for p in root.glob(prefix+'-*'):
 if p.is_file()and p.suffix in ('.json','.log')and 'prereg-local'not in p.name:
  actual[p.name]=p
for a in ('A0','B','A1'):
 d=root/(prefix+'-raw-'+a)
 assert d.is_dir()
 for p in d.rglob('*'):
  if p.is_file():actual[p.relative_to(root).as_posix()]=p
ind=json.loads((root/(prefix+'-independent-raw.json')).read_bytes())
assert ind['terminal']=='HIBIKI_COMPLETE_PRIVATE_UI_V3_1369_RAW_SCOPE_ONLY' and ind['ordinary17EachDirectExact'] and ind['inheritedV2ArchiveAllArmsDirectExact']
assert ind['privateArchiveFiles']['private-linked-primary-reference.zip']['sha256']=='c02bc90df4eb4a6f2927a5a25fdb46c1026706e6ffdfc9ba3a68146cd786227f'
source=[1369,'06189158eae86d80517bf5d297a1590e294ba8d40dfdc0da7dcf7c61c1d35896']
for n in ['target','app-tsc','node-tsc','transformed-tsc']:
 j=json.loads((root/(prefix+'-'+n+'.json')).read_bytes());assert j['source']==source and j['actualExit']==0
builds={}
for n in ['off','floor','atelier','hibiki','complete']:
 j=json.loads((root/(prefix+'-build-'+n+'.json')).read_bytes());assert j['source']==source and j['actualExit']==0
 d=root/(prefix+'-dist-'+n);inv={p.relative_to(d).as_posix():[p.stat().st_size,sha(p)]for p in d.rglob('*')if p.is_file()};assert inv==j['artifacts'] and len(inv)==8
 builds[n]=inv
for i in range(9):
 j=json.loads((root/(prefix+'-build-conflict-'+str(i)+'.json')).read_bytes());assert j['source']==source and j['actualExit']!=0 and j['noDist']
for a in ('A0','B','A1'):
 d=root/(prefix+'-raw-'+a);j=json.loads((d/'receipt.json').read_bytes());assert j['terminal']=='HIBIKI_COMPLETE_UI_V3_1369_RAW_'+a+'_PASS_ONLY'
 assert sum(len(x['filesHash'])for x in j['cases'])==17 and j['privateRawArchiveProduced']
files={};unique={}
for name,p in sorted(actual.items()):
 b=p.read_bytes();h=H(b);files[name]={'bytes':len(b),'sha256':h,'tarMember':'sha256/'+h}
 unique.setdefault(h,b)
archive=A/'actual-evidence-dedup.tar.gz'
with archive.open('xb')as outer:
 with gzip.GzipFile(filename='',mode='wb',fileobj=outer,mtime=0,compresslevel=6)as gz:
  with tarfile.open(fileobj=gz,mode='w|')as t:
   for h,b in sorted(unique.items()):
    i=tarfile.TarInfo('sha256/'+h);i.size=len(b);i.mode=0o644;i.mtime=0;t.addfile(i,io.BytesIO(b))
with tarfile.open(archive,'r:gz')as t:
 assert {x.name for x in t.getmembers()}=={'sha256/'+h for h in unique}
 for i in t.getmembers():assert H(t.extractfile(i).read())==i.name.partition('/')[2]
manifest={'terminal':'HIBIKI_COMPLETE_PRIVATE_UI_V3_1369_NINTH_ACTUAL_RAW_AND_STATIC_SCOPE_ONLY','source':source,'sourcePreregGit':'2ae5b249fbdf9a6cc7698d08083ce44f84bd0192','baseCommit':'bf19e434054af27b086a5799a7a6c5e68a2676a7','actualFiles':len(files),'uniquePayloads':len(unique),'files':files,'derivedBuildArtifactRosters':builds,'derivedBuildBytesArchived':False,'derivedBuildNote':'Exact all build artifact files independently hashed against terminal receipts; build binaries reproducible from source and not included in compact raw/receipt archive.','archive':{'bytes':archive.stat().st_size,'sha256':sha(archive),'gitBlob':hashlib.sha1(b'blob '+str(archive.stat().st_size).encode()+b'\0'+archive.read_bytes()).hexdigest()},'runtimeActualSimulatedConsentSave':True,'browserActual':False,'realDownload':False,'formalJisCertification':False,'publicDeployment':False,'ordinaryDenseHoldPreserved':True,'wholeDrawingVisualHoldRow7Separate':True,'adoption':False}
(A/'manifest-local.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
print(len(files),len(unique),archive.stat().st_size,sha(archive),manifest['archive']['gitBlob'])
