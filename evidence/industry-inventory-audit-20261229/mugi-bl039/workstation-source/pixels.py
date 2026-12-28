"""Independent pixel review of fixed actual source-ray workstation masks. No synthetic imagery."""
import pathlib,hashlib,json,sys,numpy as np
from PIL import Image
from scipy.ndimage import binary_erosion
P=pathlib.Path;OUT=P('/tmp/mugi-bl039-workstation-v1');R=OUT/'render-receipt.json';PR=OUT/'probe.json';M=OUT/'probe-mask.npz';O=OUT/'pixel-audit.json'
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();assert not O.exists()
r=json.loads(R.read_text());q=json.loads(PR.read_text());assert r['terminal']=='MUGI_BL039_WORKSTATION_CAPTURED_PIXEL_REVIEW_PENDING' and r['sourceProbeSHA']==H(PR) and r['sourceMaskSHA']==H(M)==q['maskSHA']
result={'terminal':'HOLD_MUGI_BL039_LOCAL_VISUAL','sourceProbeSHA':H(PR),'renderReceiptSHA':H(R),'scope':'actual scale contrast and old A rollback only; full lighting/appearance and physical operations unverified; non-target B reflected/shadow changes observed, not blanket zero condition'}
try:
 imgs=[]
 for arm,row in zip(('A0','B','A1'),r['frames']):
  p=OUT/(arm+'.png');assert row['arm']==arm and H(p)==row['pngSHA']
  im=Image.open(p);assert im.mode=='RGB'and im.size==(640,360);imgs.append(np.array(im))
 a,b,c=imgs;assert np.array_equal(a,c),'A0/A1 decoded RGB exact rollback'
 mask=np.load(M,allow_pickle=False);names=mask['names'].tolist();target=mask['scale'];roles=mask['rolesB']
 core=binary_erosion(target,iterations=2);lcd=binary_erosion(roles==names.index('scale-lcd'),iterations=1);pan=binary_erosion(roles==names.index('scale-pan'),iterations=1)
 assert core.sum()>=1000 and lcd.sum()>=40 and pan.sum()>=200,'source-visible core area insufficient'
 diff=np.max(np.abs(a.astype(np.int16)-b.astype(np.int16)),axis=2)
 metric={'targetCorePixels':int(core.sum()),'medianMaxChannelDN':float(np.median(diff[core])),'fractionOver4DN':float((diff[core]>4).mean()),'lcdCorePixels':int(lcd.sum()),'panCorePixels':int(pan.sum()),'lcdMedianRGB':np.median(b[lcd],axis=0).tolist(),'panMedianRGB':np.median(b[pan],axis=0).tolist(),'outsideSourceSilhouetteChanged':int((diff[~target]>0).sum()),'outsideSourceSilhouetteMedianMaxChannelDN':float(np.median(diff[~target]))}
 metric['lcdPanMedianMaxChannelDN']=float(np.max(np.abs(np.median(b[lcd],axis=0)-np.median(b[pan],axis=0))))
 result['metrics']=metric
 assert metric['medianMaxChannelDN']>=8 and metric['fractionOver4DN']>=.70 and metric['lcdPanMedianMaxChannelDN']>=8,'target visual change/role contrast HOLD'
 result['terminal']='MUGI_BL039_LOCAL_LINK_VISUAL_PASS_ONLY';result['wholeAppearance']='HOLD_UNVERIFIED'
except Exception as e:result['error']=str(e)
finally:O.write_text(json.dumps(result,indent=2)+'\n')
print(result['terminal'],result.get('error',''));sys.exit(0 if result['terminal']=='MUGI_BL039_LOCAL_LINK_VISUAL_PASS_ONLY'else 2)
