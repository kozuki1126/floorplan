"""Independent literal support receipt and fixed shot2 A0/B/A1 readback. No rendering."""
import pathlib,hashlib,json,sys
P=pathlib.Path;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
stage=P('/tmp/mugi-qt300-support-stage-NEW.json')
sp=P('/tmp/mugi-qt300-support-actual-NEW.json')
def walk(q):
 if isinstance(q,dict):
  yield q
  for z in q.values():yield from walk(z)
 elif isinstance(q,list):
  for z in q:yield from walk(z)
def support():
 st=json.loads(stage.read_text());assert st['terminal']=='PASS_MUGI_QT300_PRIVATE_SUPPORT_WORKER_EXECUTED_RECEIPT_REVIEW_REQUIRED' and st['actualExit']==0 and st['receiptSha']==H(sp)
 assert st['sourceInventoryBeforeAfter']==[1303,'05bbf436c4bd5dc25f6b8826ad19ab718eb9848661ca02f0e85e7fa1cc8696f1']
 assert st['workerGit']=='5f5b7d7203e5e817c055577bc78c1c848fd703bb' and H(P('/tmp/mugi-qt300-support-actual-NEW.log'))==st['logSha']
 d=json.loads(sp.read_text());rows=list(walk(d))
 a=[r for r in rows if r.get('status')=='reference-projection-contained-only'and r.get('ok') is True]
 b=[r for r in rows if r.get('issue')=='overhang'and r.get('ok') is False]
 assert len(a)==len(b)==1,(len(a),len(b));a,b=a[0],b[0]
 for r in (a,b):
  assert all(r[k] is False for k in ('nativeAdmission','supportAdmission','fixtureCreated','physicalAdmission','rendererAdmission','videoAdmission'))
  assert r['collision']=='not-assessed' and all(r[k]=='unknown' for k in ('load','installation','operation','electrical'))
 ga,gb=a['geometry'],b['geometry']
 assert ga['role']=='staff-main-exposed' and ga['baseFlMm']==900 and ga['topFlMm']==1319 and ga['deviceScreenDirectionPlan']=={'x':0,'y':1}
 assert abs(ga['marginsMm']['left']-398.3)<1e-6 and abs(ga['marginsMm']['right']-398.3)<1e-6 and ga['marginsMm']['front']==ga['marginsMm']['rear']==60
 assert gb['role']=='customer-small-top' and gb['baseFlMm']==1100 and gb['topFlMm']==1519 and gb['marginsMm']['front']==gb['marginsMm']['rear']==-40
 assert H(P('/tmp/mugi-bl039-link-v1.floorplan.json'))=='fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b'
 return dict(stageSha=H(stage),workerReceiptSha=H(sp),staff=a,lip=b,terminal='PASS_MUGI_QT300_SUPPORT_ARITHMETIC_ONLY_NOT_ADMISSION')
assert len(sys.argv) in (3,5); mode,out=sys.argv[1:3];out=P(out);assert not out.exists()and str(out).startswith('/tmp/')
try:
 r=support()
 if mode=='support':assert len(sys.argv)==3
 else:
  assert mode=='render'and len(sys.argv)==5
  import numpy as np
  from PIL import Image
  prob,cap=map(P,sys.argv[3:5]);p=json.loads((prob/'receipt.json').read_text());c=json.loads((cap/'receipt.json').read_text())
  assert p['terminal']=='PASS_QT300_REFERENCE_ACTUAL_PROBE_ONLY' and c['terminal']=='PASS_QT300_REFERENCE_LOCAL_ACTUAL_STILL_ONLY_WHOLE_VISUAL_HOLD_NOT_PLACED'
  assert c['sourceProof']==p['sourceProof']and c['actorProof']==p['actorProof']
  assert c['sourceSha']==p['sourceSha']=='c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09'
  gp=p['actorProof'];assert len(gp['support9'])==9 and gp['occupiedVolumeSourceTriangleCandidates']==0 and gp['meshes']==4 and gp['triangles']==1020
  assert gp['staffOffScreenWitnesses']['count']>=6 and gp['customerRearShellWitnesses']['count']>=9
  for x in gp['support9']:assert abs(x[2]-.9)<=2e-6
  pa=np.load(prob/'masks.npz');ca=np.load(cap/'masks.npz');o=np.load('/tmp/mugi-bread-story-v3-probe-1924/shot-2-masks.npz')
  assert set(pa.files)==set(ca.files)=={'actor','native','props'} and all(np.array_equal(pa[k],ca[k])for k in pa.files)
  assert np.array_equal(pa['native'],o['nativeOwner'])and np.array_equal(pa['props'],o['propIndex'])
  m=pa['actor'];t=m>0;assert gp['actorPixelCount']==int(t.sum())>=20 and gp['rearShellPixelCount']==int((m==1).sum())>=9 and hashlib.sha256(m.tobytes()).hexdigest()==gp['actorMaskSHA']
  def pix(f):
   with Image.open(f)as im:
    assert im.mode=='RGB' and im.size==(640,360)
    return np.array(im)
  ims=[]
  for i,k in enumerate(('A0','B','A1')):
   f=cap/(k+'.png');a=pix(f);ims.append(a);q=c['frames'][i];assert q['role']==k and q['pngSHA']==H(f) and q['decodedRGBSHA']==hashlib.sha256(a.tobytes()).hexdigest()
  a,b,a1=ims;old=P('/tmp/mugi-bread-story-v3-render-1925/shot-2.png');assert H(old)=='026c988bbd1b4aeac436c6bac82e4535575e59166fa26875ef94b1929975e235'and np.array_equal(a,a1)and np.array_equal(a,pix(old))
  d=np.abs(a.astype(np.int16)-b.astype(np.int16));idx=p['sourceProof']['sourceMeta']['ownerNames'].index('opening-fictional-bakery-mugi-20261227-entry');ctrl=(pa['native']==idx)&~t
  q=dict(actorMedianDN=float(np.median(d[t])),actorChangedPixels=int(np.any(d[t]>0,axis=1).sum()),entryMedianDN=float(np.median(d[ctrl])),entryMeanDN=float(d[ctrl].mean()),outsideChangedPixels=int(np.any(d[~t]>0,axis=1).sum()))
  assert q==c['localComparison'] and q['actorMedianDN']>=3 and q['actorChangedPixels']>=20 and q['entryMedianDN']<=1 and q['entryMeanDN']<=3
  r.update(terminal='PASS_MUGI_QT300_INDEPENDENT_LOCAL_REFERENCE_STILL_ONLY_WHOLE_VISUAL_HOLD',probeReceiptSha=H(prob/'receipt.json'),renderReceiptSha=H(cap/'receipt.json'),sameHistoricDecoded=True,A0A1DecodedExact=True,localComparison=q,artifactSha={k:H(cap/(k+'.png'))for k in ('A0','B','A1')},nativePlaced=False,realSupport=False,video=False)
except Exception as e:
 import traceback
 r=dict(terminal='HOLD_MUGI_QT300_INDEPENDENT',error=repr(e),traceback=traceback.format_exc())
out.write_text(json.dumps(r,indent=2,sort_keys=True)+'\n');print(r['terminal']);sys.exit(0 if r['terminal'].startswith('PASS')else 2)
