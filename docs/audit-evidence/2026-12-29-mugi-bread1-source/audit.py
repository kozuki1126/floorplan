"""Independent source-owned mask and image audit; no rerender, no quality adoption."""
import json,pathlib,hashlib,sys,numpy as np
from PIL import Image
P=pathlib.Path;D=P('/tmp/mugi-rimg-sales-bread1-V2-actual');H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
r=json.loads((D/'receipt.json').read_text());assert r['rawSHA']=='c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09'and r['nativeSourceSHA']=='fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b'and r['sourceSupportStatus']=='excluded-reference-only'
result=dict(terminal='HOLD_BREAD1_V2_INDEPENDENT_INCOMPLETE_OR_FAILED',captureTerminal=r['terminal'],actualReceiptSHA=H(D/'receipt.json'),wholeQualityAdmission=False,videoAdmission=False)
if 'sourceMasks'in r:
 s=r['sourceMasks'];rows=s['rows'];assert len(rows)==32 and sum(len(q['supportRayDistancesMm'])for q in rows)==288 and sum(q['triangles']for q in rows)<=4992
 mm=D/'source-owner-masks.npz';assert H(mm)==s['maskSHA'];m=np.load(mm);o=m['propIndex'];n=m['nativeOwner'];assert o.shape==n.shape==(360,640)and o.min()==-1 and o.max()<32 and n.min()>=0 and n.max()<len(s['ownerNames'])
 assert hashlib.sha256(n.tobytes()).hexdigest()=='ab93508eaf6dee1c60380bd2ecc830e011da9e852bc6260ff1b2f7b2449fe247'
 assert r['sourceMeta']['geometryMatrixMaterialSlotSHA']=='03416b97e2de1464f4faf56dffa51408b7adc888669e6099ef86ca53b31d940e'
 counts=np.bincount(o[o>=0],minlength=32);assert counts.tolist()==s['counts'];vis=counts>=4;pre='fixture-fictional-bakery-mugi-20261227-';hosts={pre+h:[i for i,q in enumerate(rows)if q['host']==pre+h]for h in ('bread-b','bread-c')};roles={h:[i for i,q in enumerate(rows)if q['role']==h]for h in ('round_roll','elongated_loaf','paper_sleeve')}
 cp=n==s['ownerNames'].index(pre+'cash');ba=n==s['ownerNames'].index(pre+'bread-a');g=dict(sourceMetaExact=True,sourceSupport288=True,triangleBudget=True,propPixels=int((o>=0).sum())>=600,visibleCount=int(vis.sum())>=20,hostCount=all(int(vis[v].sum())>=6 for v in hosts.values()),roleCount=all(int(vis[v].sum())>=3 for v in roles.values()),hostPixels=all(int(counts[v].sum())>=100 for v in hosts.values()),cashNotOccluded=not bool(np.any((o>=0)&cp)),breadANotOccluded=not bool(np.any((o>=0)&ba)),cashControl=int(cp.sum())>=100)
 assert g==s['gates'];result.update(sourceGates=g,firstHitPixels=int((o>=0).sum()),visible=int(vis.sum()),maskSHA=H(mm))
 fs={q['role']:q for q in r['frames']}
 def read(role):
  p=D/(role+'.png');im=np.asarray(Image.open(p));assert im.shape==(360,640,3)and im.dtype==np.uint8 and H(p)==fs[role]['pngSHA']and hashlib.sha256(im.tobytes()).hexdigest()==fs[role]['decodedRGBSHA'];return im
 if 'A0'in fs:
  a=read('A0');hist=np.asarray(Image.open('/tmp/mugi-rimg-fixed-sales-render-A0-v1/actual.png'));assert np.array_equal(a,hist);result['historicalA0DecodedExact']=True
  if 'B'in fs:
   b=read('B');d=np.abs(a.astype(np.int16)-b.astype(np.int16));mask=o>=0
   hmask={h:np.isin(o,v)for h,v in hosts.items()};v=dict(propMedianDN=float(np.median(d[mask])),propChangedPixels=int(np.any(d[mask]>0,axis=1).sum()),hostMeanDN={h:float(d[q].mean())for h,q in hmask.items()},checkoutMedianDN=float(np.median(d[cp])),checkoutMeanDN=float(d[cp].mean()),outsideChangedPixels=int(np.any(d[~mask]>0,axis=1).sum()));g2=dict(propMedian=v['propMedianDN']>=3,changed=v['propChangedPixels']>=600,hostMeans=all(x>=2 for x in v['hostMeanDN'].values()),checkoutMedian=v['checkoutMedianDN']<=1,checkoutMean=v['checkoutMeanDN']<=3)
   assert r['optical']==dict(values=v,gates=g2);result.update(optical=v,opticalGates=g2)
   if 'A1'in fs:
    a1=read('A1');assert np.array_equal(a,a1)and r['A0A1DecodedExact'];result['A0A1DecodedExact']=True
    if all(g.values())and all(g2.values())and r['terminal']=='PASS_BREAD1_V2_LOCAL_ONLY_WHOLE_VISUAL_REVIEW':
     result['terminal']='PASS_BREAD1_V2_INDEPENDENT_LOCAL_ONLY_WHOLE_VISUAL_REVIEW'
print(json.dumps(result,indent=2,sort_keys=True));sys.exit(0 if result['terminal'].startswith('PASS')else 2)
