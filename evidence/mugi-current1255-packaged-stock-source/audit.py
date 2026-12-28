"""Independent read-only actual current MUGI packaged stock A0/B/A1 and source-mask comparison."""
import pathlib,hashlib,json,numpy as np
from PIL import Image
P=pathlib.Path;D=P('/tmp/mugi-current1255-packaged-stock-actual');H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
r=json.loads((D/'receipt.json').read_text());assert r['terminal']in('MUGI_CURRENT1255_CG_ONLY_PACKAGES_LOCAL_PASS_WHOLE_VISUAL_REVIEW','HOLD_MUGI_CURRENT1255_CG_ONLY_PACKAGES_LOCAL_VISUAL')
s=r['stockPreRender'];assert all(s['gates'].values())and s['maskSha']==H(D/'source-owner-masks.npz')and r['sourceGLBSHA']=='8d6ad1d2b52ec053a34c5eaedf9a1449e653539560ec17e8328da1bd8075f69a'
assert r['packageScope']['nativeStockChanged']is False and r['packageScope']['nativeFixtureChanged']is False and r['packageScope']['nativePriceChanged']is False and r['A0A1DecodedExact']
assert len(s['rows'])==48 and sum(q['triangles']for q in s['rows'])==3648 and sum(len(q['supportRayDistancesMm'])for q in s['rows'])==432
for i,q in enumerate(s['rows']):
 a,b=q['bbox'];assert len(a)==len(b)==3 and all(x<y for x,y in zip(a,b))
 for p in s['rows'][:i]:
  c,d=p['bbox'];assert not all(min(b[k],d[k])-max(a[k],c[k])>1e-7 for k in range(3))
m=np.load(D/'source-owner-masks.npz');o=m['propIndex'];ctrl=m['checkoutNativeMask']>0
assert o.shape==ctrl.shape==(360,640)and o.min()==-1 and o.max()<48
counts=np.bincount(o[o>=0],minlength=48);assert counts.tolist()==s['firstHitPixelCounts'] and int((o>=0).sum())==s['propFirstHitPixels'] and int(ctrl.sum())==s['checkoutSourcePixels']
assert not np.any((o>=0)&ctrl)
frames={q['role']:q for q in r['frames']};assert set(frames)=={'A0','B','A1'}
def read(role):
 q=frames[role];p=D/q['file'];a=np.asarray(Image.open(p));assert a.shape==(360,640,3) and a.dtype==np.uint8 and H(p)==q['pngSHA']and hashlib.sha256(a.tobytes()).hexdigest()==q['decodedRGBSHA'];return a
a,b,a1=map(read,['A0','B','A1']);assert np.array_equal(a,a1)and frames['A0']['decodedRGBSHA']=='122cd5715806c7b47b0b796c2a1a5994a5bc249e76f91a52b391b14c3744d27c'
d=np.abs(a.astype(np.int16)-b.astype(np.int16));mask=o>=0
v={'visiblePropMedianAbsoluteComponentDN':float(np.median(d[mask])),'visiblePropChangedPixels':int(np.any(d[mask]>0,axis=1).sum()),'checkoutMeanAbsoluteComponentDN':float(d[ctrl].mean()),'checkoutMedianAbsoluteComponentDN':float(np.median(d[ctrl])),'outsidePropFirstHitChangedPixels':int(np.any(d[~mask]>0,axis=1).sum())}
assert all(v[k]==r['stockLocalVisual'][k]for k in v)
g={'visiblePropMedianAtLeast3DN':v['visiblePropMedianAbsoluteComponentDN']>=3,'visiblePropChangedAtLeast300Pixels':v['visiblePropChangedPixels']>=300,'checkoutMedianAtMost1DN':v['checkoutMedianAbsoluteComponentDN']<=1,'checkoutMeanAtMost3DN':v['checkoutMeanAbsoluteComponentDN']<=3}
assert g==r['stockLocalVisual']['gates']
result={'terminal':'PASS_MUGI_PACKAGED_STOCK_ACTUAL_LOCAL_VISUAL_ONLY'if all(g.values())else'HOLD_MUGI_PACKAGED_STOCK_ACTUAL_LOCAL_VISUAL','actualReceiptSha':H(D/'receipt.json'),'sourceMaskSha':s['maskSha'],'sourceSupport432':True,'nativeUnchanged':True,'A0A1DecodedExact':True,'sourceFirstHitProps':int((counts>=4).sum()),'sourcePropFirstHitPixels':int(mask.sum()),'sourceCheckoutPixels':int(ctrl.sum()),'localMetrics':v,'gates':g,'sourceMaskAllPass':True,'sourceSupportStatus':'excluded-reference-only','scope':'original generic sealed CG-only package presentation; not real stock/fixtures/hygiene/price/support, no source model or ordinary output mutation; no overall visual/renderer/video approval','qualityAdmission':False}
p=D/'independent-audit.json';assert not p.exists();p.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n');print(result['terminal'])
