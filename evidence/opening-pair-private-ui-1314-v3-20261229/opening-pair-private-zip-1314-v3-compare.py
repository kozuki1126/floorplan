"""Actual offline private opening pair ZIP raw verification; no UI download claim."""
from pathlib import Path as P
import hashlib,json,sys,zipfile,io,stat
H=lambda b:hashlib.sha256(b).hexdigest()
EXPECTED=[1314,'7fbb0ac2030a53a36052f594c5d1fcc62d0485fe9f94f49fdd611e9d93632795']
PRIOR=P('/tmp/opening-location-panel-actual-quarter1309')
CASES={'fos6':('/tmp/localmart-fos6-variant-v1.floorplan.json','7933813b078442ffeb6623f5dcc39f2ef2f07116be09251c7de7bebbce005f25'),'wallpair':('/tmp/localmart-fos-wall-pair-variant-v2.floorplan.json','91bf8bd6fa56dcffd7c53db7d3d22ba99e2acafb739ad932712c4fbe9aec78df')}
NAMES=['ordinary-plan.svg','plan.dxf','fixtures.csv','zones.csv','native.json']
MEMBERS=['FP-01.svg','FP-01-O01.svg','manifest.json']
NEG=['missing-host','duplicate-id','clamped-offset','passage','missing-fifth','width-unsafe-title','width-unsafe-host-label','changed-source-await','cancel-confirmation','stale-confirmation','lease-stale-before','lease-stale-during']
def read(p):return p.read_bytes()
def check(p,w):
 b=read(p);assert len(b)==w['bytes']and H(b)==w['sha256'],str(p);return b
root=P(sys.argv[1]);r=json.loads(read(root/'receipt.json'))
assert r['terminal']=='OPENING_PAIR_PRIVATE_ZIP_ACTUAL_SOURCE_WRITTEN_ONLY'and r['source']==EXPECTED and not r['browser']and r['actualDownloadCount']is None
assert r['oneArchiveArtifactPerCase']and r['atomicBatchRename']and not r['wholeDrawingSetComplete']and not r['physicalAdmission']and not r['ordinaryPublicAdmission']
old_raw=read(PRIOR/'receipt.json');assert H(old_raw)==r['priorReceiptSHA']=='24ea8307bffd2dca6656ee1ba876243eb1de4481757a0d65cfb4de7fb1ad6e81'
old=json.loads(old_raw);assert old['terminal']=='OPENING_LOCATION_PANEL_V2_ACTUAL_WRITTEN_ONLY'and old['source']==[1309,'dfc3eb0e8bf34c01368612b0151bc740aebc6a08525eecf9ef2930e1c4e7e430']
assert H(read(P('/tmp/opening-location-panel-actual-quarter1309-compare.log')))==r['priorCompareSHA']=='cdee55a73b443ce66d5d0731e81c72d860a2ae4828366e915cc53e040508aeaa'
assert [(x['case'],x['id'])for x in r['negative']]==[(c,n)for c in CASES for n in NEG]and all(x['outputFiles']==0 and x['issue']for x in r['negative'])
for n in r['negative']:
 if n['id'] in ('missing-host','duplicate-id','clamped-offset','passage','missing-fifth'):assert n['issue']=='unsupported-source-scope'
 if n['id'] in ('changed-source-await','lease-stale-before','lease-stale-during'):assert n['issue']=='stale-source'
 if n['id']=='cancel-confirmation':assert n['issue']=='cancelled'
 if n['id']=='stale-confirmation':assert n['issue']=='hold'
 if n['id']=='width-unsafe-host-label':assert n['issue']=='detail-panel-source-text-width-hold'
assert set(p.name for p in root.iterdir())=={'receipt.json','atomic-archives'}
assert set(p.name for p in (root/'atomic-archives').iterdir())==set(CASES)
out=[]
for c in r['cases']:
 tag=c['id'];d=root/'atomic-archives'/tag;p=PRIOR/'atomic-pairs'/tag;oc=next(x for x in old['cases']if x['id']==tag)
 assert c['oneArchiveArtifact']and c['archiveDeterministic']and c['exactThreeMembers']==MEMBERS and c['confirmationCount']==1 and c['ordinaryA0A1Exact']and c['negativeCount']==12
 want={'input.floorplan.json','opening-pair-reference.zip',*['members/'+n for n in MEMBERS],*[a+'/'+n for a in ('ordinary-A0','ordinary-A1')for n in NAMES]}
 assert set(c['files'])==want=={str(f.relative_to(d))for f in d.rglob('*')if f.is_file()}
 for n,w in c['files'].items():check(d/n,w)
 path,sha=CASES[tag];assert c['nativeSHA']==sha and read(d/'input.floorplan.json')==read(P(path))==check(p/'input.floorplan.json',oc['files']['input.floorplan.json']) and H(read(d/'input.floorplan.json'))==sha
 for arm in ('ordinary-A0','ordinary-A1'):
  for n in NAMES:
   name=arm+'/'+n;assert read(d/name)==check(p/name,oc['files'][name])
 for n in NAMES:assert read(d/'ordinary-A0'/n)==read(d/'ordinary-A1'/n)
 archive=read(d/'opening-pair-reference.zip');prior_zip=read(P('/tmp/opening-pair-private-zip-actual-1314')/'atomic-archives'/tag/'opening-pair-reference.zip');assert H(prior_zip)=={'fos6':'b15601ace36c27958c789aba073807b782cb4b9da4a187fee352b9dbf4e22452','wallpair':'8c5ebf10137efff4f5660b02fdf68ea6d7fa0883567ede57c2088f9b35d36230'}[tag] and archive==prior_zip;assert 0<len(archive)<=1048576 and H(archive)==c['repeatArchiveSHA256']
 with zipfile.ZipFile(io.BytesIO(archive))as z:
  assert z.namelist()==MEMBERS and z.testzip()is None
  for info in z.infolist():
   assert not info.is_dir() and info.compress_type==zipfile.ZIP_DEFLATED and info.date_time==(2000,1,1,0,0,0)
   assert not stat.S_ISLNK(info.external_attr>>16)
   b=z.read(info.filename);assert b==read(d/'members'/info.filename)==check(p/info.filename,oc['files'][info.filename])
   assert len(b)<=(262144 if info.filename=='manifest.json'else 524288)
  m=json.loads(z.read('manifest.json'));assert m['pairComplete'] and not m['drawingSetComplete']and not m['physicalAdmission']and not m['jisCertification']
  assert [f['name']for f in m['files']]==MEMBERS[:2]
  for f in m['files']:
   b=z.read(f['name']);assert len(b)==f['bytes'] and H(b)==f['sha256']
  assert m['source']['documentSHA256']==H(read(d/'ordinary-A0'/'native.json'))
  assert m['source']['levelId']=='level_ground'and len(m['detailPanel']['rows'])==5
 out.append({'case':tag,'oneArchiveArtifact':True,'archiveBytes':len(archive),'archiveSHA256':H(archive),'exactThreeMembers':MEMBERS,'CRCAndRawMemberBytesExactPriorV2':True,'deterministicRepeatExact':True,'sourceAndOrdinaryFivePlusInputExact':True,'actualConfirmationCallbackOnce':True,'negativeNoArchive':12,'browserDownloadAdmission':False})
assert [x['case']for x in out]==list(CASES)
print(json.dumps({'terminal':'OPENING_PAIR_PRIVATE_ZIP_ACTUAL_SOURCE_RAW_TARGET_ONLY_PASS','source':EXPECTED,'cases':out,'oneArchiveArtifactPerCase':True,'negativeNoArchive':24,'browser':False,'actualDownloadCount':None,'publicActivation':False,'wholeDrawingSetComplete':False,'physicalAdmission':False,'adoption':False},indent=2))
