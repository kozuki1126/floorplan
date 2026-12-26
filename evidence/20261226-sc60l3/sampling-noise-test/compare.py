"""Independent SC60 sample-count source-pinned comparison, encoded RGB only."""
import argparse,json,statistics,math,hashlib
from pathlib import Path
from PIL import Image
p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True);a=p.parse_args();R=json.loads((a.out/'noise-receipt.json').read_text())
assert R['status']=='COMPLETE_PENDING_NOISE_AUDIT' and R['sourceVisualHOLD'] and not R['normalRegistry'] and not R['adaptiveSampling'] and not R['denoise']
assert R['rawSHA256']=='871b83f28a355e773923553998c3d05e785f46a781edd097b3301ae146582bd9' and R['geomMaterialSHA256']=='0bd1f52f09ea20286110c77cd321d155aec9592c9baec2ac009fafc4919abaa1'
expected=[('A0-42',24,42),('A0-43',24,43),('B-42',96,42),('B-43',96,43),('A1-42',24,42)]
assert [(f['tag'],f['samples'],f['seed'])for f in R['frames']]==expected and all(f['settingsExact']and f['sourceExact']for f in R['frames'])
roi={'flatMetal':[280,125,320,145],'glassTray':[230,200,280,220],'background':[20,20,48,48]}
edges=[[[160,100],[185,100]],[[140,110],[165,110]],[[119,120],[144,120]],[[110,130],[130,130]]]
assert R['roiXYXY']==roi and R['edgeSamplePairs']==edges
rs=R['sourceRoiAdmission'];assert rs['flatTopOpaqueHits']==rs['flatMetalSamples']==800 and rs['glassTraySamples']==1000 and rs['glassFirstHits']>=800 and rs['trayBehindHits']>=100 and rs['backgroundNonAssetHits']==rs['backgroundSamples']==784
assert len(rs['edgePairs'])==4 and all(all(x in ('world','floor')for x in e['outsideRoles'])and all(x=='SUS430_exterior_proxy'for x in e['insideRoles'])for e in rs['edgePairs'])
def lum(p):return .2126*p[0]+.7152*p[1]+.0722*p[2]
ims={}
for f in R['frames']:
 path=a.out/(f['tag']+'.png');assert hashlib.sha256(path.read_bytes()).hexdigest()==f['sha256'];im=Image.open(path).convert('RGBA');assert im.size==(600,600);ims[f['tag']]=im
out={'scope':'sample-count-only convergence/local noise presentation; no source optical/material/whole visual/native app certification','priorVisualHOLD':True,'normalRegistry':False,'checks':{},'noise':{},'edge':[]}
def ck(k,v):out['checks'][k]=bool(v)
ck('same-seed-A0-A1-decoded-RGBA-exact',ims['A0-42'].tobytes()==ims['A1-42'].tobytes())
for k,rect in roi.items():
 rows={tag:[lum(p)for p in im.crop(rect).getdata()]for tag,im in ims.items()};means={t:statistics.mean(v)for t,v in rows.items()}
 def stats(t,u):
  dif=[abs(x-y)for x,y in zip(rows[t],rows[u])]
  return {'MAE':statistics.mean(dif),'RMS':math.sqrt(statistics.mean(x*x for x in dif)),'mean':(means[t]+means[u])/2}
 A=stats('A0-42','A0-43');B=stats('B-42','B-43')
 out['noise'][k]={'A24':A,'B96':B,'meanDelta':B['mean']-A['mean']}
 ck(k+'-independent-seed-mean-preserved',abs(B['mean']-A['mean'])<=3)
 if k=='glassTray':
  ck(k+'-measurable-baseline',A['RMS']>=2 and A['MAE']>=.5)
  ck(k+'-RMS-and-MAE-at-most-70percent',B['RMS']<=.7*A['RMS'] and B['MAE']<=.7*A['MAE'])
 if k=='flatMetal':
  # A smooth top may already be below 1 encoded luma RMS; that is not noise-improvement evidence.
  # For measurable A, require reduction; otherwise require both B RMS and MAE remain below 1.
  if A['RMS']>=1:ck(k+'-measurable-noise-reduction',B['RMS']<=.7*A['RMS'] and B['MAE']<=.7*A['MAE'])
  else:ck(k+'-subunit-noise-retained-not-improvement-claim',B['RMS']<1 and B['MAE']<1)
def patch(im,p):
 x,y=p;return statistics.median(lum(v)for v in im.crop((x-1,y-1,x+2,y+2)).getdata())
for i,(outside,inside)in enumerate(edges):
 C={t:patch(im,inside)-patch(im,outside)for t,im in ims.items()};A=(C['A0-42']+C['A0-43'])/2;B=(C['B-42']+C['B-43'])/2
 out['edge'].append({'pair':i,'A24':A,'B96':B})
 ck('edge-'+str(i)+'-no-reversal-min90percent-contrast',abs(A)>=5 and A*B>0 and abs(B)>=.9*abs(A))
out['seconds']={x['tag']:x['seconds']for x in R['frames']}
out['pass']=all(out['checks'].values());out['status']='LOCAL_SAMPLING_NOISE_PASS_ONLY'if out['pass']else'HOLD'
(a.out/'noise-comparison.json').write_text(json.dumps(out,indent=2)+'\n');print(out['status'],out['checks'],out['noise']);raise SystemExit(0 if out['pass']else 1)
