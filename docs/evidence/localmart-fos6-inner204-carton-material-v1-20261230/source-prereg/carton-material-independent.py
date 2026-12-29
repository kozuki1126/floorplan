"""Read-only independent FOS6 material triad. Fixed historical actual sampled masks only."""
import json,hashlib,struct,zlib,numpy as np
from pathlib import Path as P
from PIL import Image
D=P('/tmp/fos6-inner204-material-v1');H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();J=lambda p:json.loads(p.read_bytes())
roi=J(D/'fixed-roi-source.json');assert H(D/'fixed-roi-source.json')=='320e560b45addc85ce5e64c722ada05c60a166340486f70aa5442ba6df885958'
st=J(D/'actual-static/receipt.json');assert st['terminal']=='PASS_FOS6_CARTON_MATERIAL_ACTUAL_STATIC_ONLY'and st['variantActive']and st['static']['grid4HistoricalMismatches']==0 and st['static']['fixedROISHA']==H(D/'fixed-roi-source.json')
rows=[];raw=[];images=[]
for arm in ('A0','B','A1'):
 O=D/('actual-'+arm);r=J(O/'receipt.json');assert r['terminal']=='CAPTURED_FOS6_CARTON_MATERIAL_ARM_PENDING_INDEPENDENT'and r['arm']==arm and r['static']==st['static'] and r['variantActive']==(arm=='B') and len(r['frames'])==1
 assert r['targetMaterialSHA']==(st['targetMaterialSHA']if arm=='B'else st['static']['targetOriginalMaterialSHA'])
 f=O/(arm+'.png');x=r['frames'][0];assert x['arm']==arm and H(f)==x['sha256']and f.stat().st_size==x['bytes']and x['preRenderMemAvailableKiB']>=4500000
 img=np.asarray(Image.open(f).convert('RGB'));assert img.shape==(360,640,3);images.append(img);raw.append(f.read_bytes());rows.append({'arm':arm,'receiptSHA':H(O/'receipt.json'),'pngSHA':H(f),'decodedSHA':hashlib.sha256(img.tobytes()).hexdigest()})
def chunks(b):
 assert b[:8]==b'\x89PNG\r\n\x1a\n';i=8;out=[]
 while i<len(b):
  n,t=struct.unpack_from('>I4s',b,i);d=b[i+8:i+8+n];crc=struct.unpack_from('>I',b,i+8+n)[0];assert len(d)==n and zlib.crc32(t+d)&0xffffffff==crc;out.append((t,d,crc));i+=12+n
 assert i==len(b)and out[-1][0]==b'IEND';return out
x,y=chunks(raw[0]),chunks(raw[2]);assert [v[0]for v in x]==[v[0]for v in y]
allowed={'Date','RenderTime','cycles.ViewLayer.total_time','cycles.ViewLayer.render_time','cycles.ViewLayer.synchronization_time'};dif=[];oth=True
for a,b in zip(x,y):
 if a==b:continue
 k=a[1].split(b'\0',1)[0].decode(errors='replace');l=b[1].split(b'\0',1)[0].decode(errors='replace')
 if a[0]==b[0]==b'tEXt'and k==l and k in allowed:dif.append(k)
 else:oth=False
gates={'A0A1DecodedExact':bool(np.array_equal(images[0],images[2])),'A0A1IDATExact':all(a==b for a,b in zip(x,y)if a[0]==b'IDAT'),'A0A1NonVolatileExact':oth}
delta=images[1].astype(np.int16)-images[0].astype(np.int16);lum=delta@np.array([.2126,.7152,.0722]);maxdn=np.max(abs(delta),axis=-1);by={}
for group,direction in [('slate-lower',-1),('slate-upper',1),('ochre-lower',1),('ochre-upper',-1)]:
 q=[v['xy']for v in roi['fixedTargetRows']if v['group']==group];assert len(q)==roi['fixedGroupCounts'][group];v=np.array([lum[y,x]for x,y in q])*direction
 by[group]={'n':len(v),'medianSignedLumaDN':float(np.median(v)),'correctSignFraction':float((v>0).mean())};gates[group+'Median6']=by[group]['medianSignedLumaDN']>=6;gates[group+'Sign70pct']=by[group]['correctSignFraction']>=.70
for group in ('slate-center','ochre-center'):
 q=[v['xy']for v in roi['fixedTargetRows']if v['group']==group];v=np.array([maxdn[y,x]for x,y in q]);by[group]={'n':len(v),'medianMaxAbsDN':float(np.median(v)),'p90MaxAbsDN':float(np.percentile(v,90))};gates[group+'MedianMax3']=by[group]['medianMaxAbsDN']<=3;gates[group+'P90Max15']=by[group]['p90MaxAbsDN']<=15
for k in ('nativeSourceOrWorld','otherSyntheticProp'):
 q=[v['xy']for v in roi['fixedNonTargetControls']if v['kind']==k];v=np.array([maxdn[y,x]for x,y in q]);by[k]={'n':len(v),'medianMaxAbsDN':float(np.median(v)),'p90MaxAbsDN':float(np.percentile(v,90))};gates[k+'MedianMax2']=by[k]['medianMaxAbsDN']<=2;gates[k+'P90Max12']=by[k]['p90MaxAbsDN']<=12
prior=np.asarray(Image.open(D/'historical-stock-B.png').convert('RGB'));assert prior.shape==images[0].shape;oldDifference=int(np.any(prior!=images[0],axis=2).sum())
o={'terminal':'PASS_FOS6_CARTON_MATERIAL_LOCAL_PIXEL_ONLY'if all(gates.values())else'HOLD_FOS6_CARTON_MATERIAL_LOCAL_PIXEL','scope':'Private original 204 CG objects, 42 carton-only procedural band experiment, fixed historical sampled grid; no whole quality/native/stock/price/physical/video admission.','sourceStaticSHA':H(D/'actual-static/receipt.json'),'fixedROISHA':H(D/'fixed-roi-source.json'),'arms':rows,'gates':gates,'values':by,'A0A1RawExact':raw[0]==raw[2],'predeclaredVolatileMetadataDifferences':dif,'historicalBComparedToFreshA0PixelDifferenceDiagnostic':oldDifference,'wholeVisualQualityAdmission':False,'visualReviewPending':True}
p=D/'actual-independent.json';assert not p.exists();p.write_text(json.dumps(o,indent=2)+'\n');print(o['terminal'],flush=True);raise SystemExit(0 if all(gates.values())else 2)
