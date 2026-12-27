import pathlib,json,sys,hashlib,numpy as np
from PIL import Image
P=pathlib.Path(sys.argv[1]);H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();r=json.loads((P/'receipt.json').read_text())
assert r['terminal']=='MUGI_XFX12_PRESENTATION_A0_B_A1_IMAGES_ACTUAL_COMPARE_PENDING' and [x['arm']for x in r['arms']]==['A0','B','A1']
assert all(x['nativeSourceFingerprintUnchanged'] and H(P/(x['arm']+'.png'))==x['sha256']for x in r['arms'])
a,b,c=[np.asarray(Image.open(P/(n+'.png')).convert('RGB'),dtype=np.int16)for n in ['A0','B','A1']];assert a.shape==b.shape==c.shape==(180,320,3)
def summary(rgb):
 l=rgb@np.array([.2126,.7152,.0722]);return {'meanLumaDN':float(l.mean()),'medianLumaDN':float(np.median(l)),'below20Fraction':float(np.mean(l<20)),'allChannelClip250Fraction':float(np.mean(np.min(rgb,axis=2)>=250))}
A,B,C=map(summary,(a,b,c));delta=np.abs(a-c);new_clip=float(np.mean((np.min(b,axis=2)>=250)&(np.min(a,axis=2)<250)))
checks={'A0_A1DecodedRgbExact':bool(np.all(delta==0)),'medianIncreaseAtLeast20DN':bool(B['medianLumaDN']-A['medianLumaDN']>=20),'darkFractionDecreaseAtLeast20Points':bool(A['below20Fraction']-B['below20Fraction']>=.20),'newAllChannelClipNotOver1Percent':bool(new_clip<=.01)}
res={'terminal':'MUGI_XFX12_PRESENTATION_ANALYTIC_LIGHT_RESPONSE_DIAGNOSTIC_PASS_ONLY' if all(checks.values())else'HOLD_PRESENTATION_ANALYTIC_LIGHT_RESPONSE','checks':checks,'A0':A,'B':B,'A1':C,'decodedControlChangedPixels':int(np.count_nonzero(np.any(delta!=0,axis=2))),'decodedControlMaxDN':int(delta.max()),'newClipFraction':new_clip,'sourceReceiptSHA':H(P/'receipt.json'),'scope':'encoded RGB proxy, not lux/light compliance; native fixture OFF and passive ceiling unchanged; overall CGI quality separately reviewed'}
(P/'comparison.json').write_text(json.dumps(res,indent=2)+'\n');print(res['terminal'],checks,A,B,flush=True);sys.exit(0 if all(checks.values())else 1)
