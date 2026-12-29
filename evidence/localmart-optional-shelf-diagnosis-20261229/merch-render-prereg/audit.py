"""Independent private rendered-image and mask checks. No renderer or source edits."""
import hashlib,json,pathlib,sys
import numpy as np
from PIL import Image
P=pathlib.Path;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
d=P(sys.argv[1]);r=json.loads((d/'receipt.json').read_bytes());assert r['terminal']=='CAPTURED_LOCALMART_BASE_STAGE_MERCH1_PENDING_INDEPENDENT_REVIEW'
q=r['baseStageScope'];assert q['newCount']==3 and q['oldCold126Exact'] and q['new15SupportRays']==15 and q['oldCold630SupportRays']==630 and H(d/'owner-mask.npz')==q['maskSHA']
m=np.load(d/'owner-mask.npz',allow_pickle=False);a=m['A0'];b=m['B'];assert a.shape==b.shape==(360,640)and set(np.unique(a))<=set([0,1])and set(np.unique(b))<=set(range(5))
counts=[int((b==k).sum())for k in (2,3,4)]
assert counts==q['visibleCounts'];old=P('/tmp/localmart-cold-stock-actual-v2/B-LOCALMART-sales-whole.png');assert H(old)=='be572c4aea6b715845ebfedc2ac77f57870ed00ed3a9964d3e6f03779a19130a'
imgs={k:np.array(Image.open(d/(k+'-LOCALMART-sales-whole.png')).convert('RGB'),np.int16)for k in ('A0','B','A1')}
hist=np.array(Image.open(old).convert('RGB'),np.int16)
for x in r['frames']:assert H(d/x['file'])==x['sha256']
delta=np.abs(imgs['B']-imgs['A0']).max(axis=2);tar=b>=2;outside=~tar;control=a==1
stats=lambda z:{'pixels':int(z.sum()),'medianMaxRGBDN':float(np.median(delta[z])),'meanMaxRGBDN':float(np.mean(delta[z])),'shareAtLeast20DN':float((delta[z]>=20).mean())}
st={k:stats(v)for k,v in [('target',tar),('allOther',outside),('oldCold',control)]};per=[stats(b==k)for k in (2,3,4)]
g={'A0A1HistoricalDecodedExact':bool(np.array_equal(hist,imgs['A0'])and np.array_equal(hist,imgs['A1'])),'oldColdMasksExact':bool(np.array_equal(a==1,b==1)),'actualVisibleCounts':sum(counts)>=1800 and min(counts)>=400,'targetVisibleSignal':all(x['medianMaxRGBDN']>=3 or x['shareAtLeast20DN']>=.30 for x in per),'allOtherControl':st['allOther']['medianMaxRGBDN']<=1 and st['allOther']['meanMaxRGBDN']<=3,'oldColdControl':st['oldCold']['medianMaxRGBDN']<=1 and st['oldCold']['meanMaxRGBDN']<=3,'noNativeAdmission':not(q['nativeMutation']or q['nativeInventoryChanged']or q['nativePriceChanged']or q['physicalSupportVerified']or r['qualityAdmission'])}
print(json.dumps({'terminal':'PASS_LOCALMART_BASE_STAGE_MERCH1_LOCAL_ONLY_VISUAL_REVIEW_REQUIRED'if all(g.values())else'HOLD_LOCALMART_BASE_STAGE_MERCH1_OPTICAL','gates':g,'sourceReceiptSHA':H(d/'receipt.json'),'newVisibleCounts':counts,'metrics':st,'perObject':per,'wholeQualityAdmission':False},indent=2,sort_keys=True))
sys.exit(0 if all(g.values())else 2)
