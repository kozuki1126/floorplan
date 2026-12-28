"""Independent PNG/mask readback, no Blender/renderer."""
import argparse,json,hashlib,pathlib,numpy as np
from PIL import Image
P=pathlib.Path;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
Q=P('/tmp/w5-sign-wall1-probe-actual');R=P('/tmp/w5-sign-wall1-render-actual')
def need(v,k):
 if not v:raise ValueError(k)
ap=argparse.ArgumentParser();ap.add_argument('probe_sha');ap.add_argument('render_sha');ap.add_argument('permit',type=P);ap.add_argument('permit_sha');a=ap.parse_args()
p=json.loads((Q/'receipt.json').read_bytes());r=json.loads((R/'receipt.json').read_bytes());need(H(Q/'receipt.json')==a.probe_sha and H(R/'receipt.json')==a.render_sha and H(a.permit)==a.permit_sha,'actual-pins')
need(p['terminal']=='PASS_SIGN_WALL1_ACTUAL_FACE_MASK_BINDING_ONLY'and r['terminal']=='CAPTURED_SIGN_WALL1_LOCAL_ONLY_PENDING_INDEPENDENT_REVIEW'and r['probeSHA']==a.probe_sha and r['permitSHA']==a.permit_sha,'actual-terminal')
for k in p:
 if k not in ('terminal','mode'):need(p[k]==r[k],'probe-replay:'+k)
need(H(Q/'source-from-package.glb')==H(R/'source-from-package.glb')==r['baseSceneSha256']=='c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09','actual-source')
need(H(Q/'owner-glyph-masks.npz')==H(R/'owner-glyph-masks.npz')==r['maskNPZSHA'],'actual-mask')
with np.load(R/'owner-glyph-masks.npz',allow_pickle=False)as z:
 rect=z['rect'];alpha=z['alpha'];gi=z['glyphId'];native=z['nativeOwner']
need(rect.shape==alpha.shape==gi.shape==native.shape==(360,640)and gi.max()<=9 and gi.min()==-1,'mask-shape')
names=json.load(open('/tmp/w5-v4-slot48-probe-actual/receipt.json'))['historical640Meta']['ownerNames']
need(np.all(native[rect]==names.index('wall-fictional-bakery-mugi-20261227-partition'))and all(int((gi==i).sum())>=10 for i in range(10)),'owner-glyphs')
fs={q['role']:q for q in r['frames']}
def image(role):
 q=R/(role+'.png');im=np.asarray(Image.open(q));need(H(q)==fs[role]['pngSHA']and hashlib.sha256(im.tobytes()).hexdigest()==fs[role]['decodedRGBSHA']and im.shape==(360,640,3)and im.dtype==np.uint8,'png:'+role);return im
A,B,A1=[image(k)for k in ('A0','B','A1')]
need(np.array_equal(A,A1)and np.array_equal(A,np.asarray(Image.open('/tmp/mugi-rimg-fixed-sales-render-A0-v1/actual.png')))and r['A0A1DecodedExact'],'historical-A0-rollback')
d=np.abs(A.astype(np.int16)-B.astype(np.int16));weights=np.array([.2126,.7152,.0722]);x=A@weights;y=B@weights;bg=rect&(alpha==0);rows=[]
for i in range(10):
 q=gi==i;rows.append({'glyph':i,'pixels':int(q.sum()),'changedLuma20Fraction':float((np.abs(y[q]-x[q])>=20).mean()),'BContrastToWallMedianDN':float(np.median(y[bg])-np.median(y[q]))})
controls={}
for k in ('bread-b','bread-c','cash'):
 q=native==names.index('fixture-fictional-bakery-mugi-20261227-'+k);controls[k]={'medianAbsDN':float(np.median(d[q])),'meanAbsDN':float(d[q].mean())}
g={'allGlyphChanged80Percent':all(q['changedLuma20Fraction']>=.8 for q in rows),'allGlyphContrast20DN':all(q['BContrastToWallMedianDN']>=20 for q in rows),'inkChangedPixels':int(np.any(d[gi>=0]>0,axis=1).sum())>=300,'allNonTargetSubjectMedian1Mean3':all(q['medianAbsDN']<=1 and q['meanAbsDN']<=3 for q in controls.values()),'clipIncreaseAtMostHalfPercent':float(((B>=250).all(-1)).mean()-((A>=250).all(-1)).mean())<=.005}
o={'glyphMetrics':rows,'nonTargetSubject':controls,'outsideRectChangedPixels':int(np.any(d[~rect]>0,axis=1).sum()),'gates':g};need(o==r['optical']and all(g.values()),'independent-optical-exact')
print(json.dumps({'terminal':'PASS_SIGN_WALL1_LOCAL_ONLY_VISUAL_HOLD_REVIEW_REQUIRED','actualReceiptSHA':a.render_sha,'probeSHA':a.probe_sha,'sourceSceneSHA':r['baseSceneSha256'],'optical':o,'A0A1DecodedExact':True,'scope':'separate lowres material-only proposal, source/native unchanged, no signage installation or brand approval','qualityAdmission':False,'videoAdmission':False,'ledgerAdmission':False},sort_keys=True,indent=2))
