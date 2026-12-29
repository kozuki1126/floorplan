"""Independent A0/B/A1 actual image and fixed geometry mask gates; no renderer admission."""
import sys,json,hashlib,numpy as np
from pathlib import Path as P
from PIL import Image
D=P('/tmp/atelier-left1-props-source-v1');O=P('/tmp/atelier-left1-props-actual-v1');S=P('/tmp/atelier-xfx6-sampling96-new-vm-actual-v1/sampling');H=P('/tmp/atelier-facility-xfx6-cg-actual-v1')
def sha(b):return hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
def pin(p,h):
 b=p.read_bytes();need(sha(b)==h,'SHA '+str(p));return b
def img(p):
 with Image.open(p)as x:need(x.mode=='RGB'and x.size==(640,360),'RGB exact dimensions');return np.array(x)
def canonical(a):need(len(a)==18 and len({(x['owner'],x['material'])for x in a})==18,'material rows');return sorted(json.dumps(x,sort_keys=True)for x in a)
def cap(k,static,m,h):
 d=O/k;r=json.loads((d/'receipt.json').read_bytes());p=r['preflight'];hp=h['preflight'];need(r['terminal']=='CAPTURED_ATELIER_LEFT1_PROPS_PENDING_INDEPENDENT' and p['signature']==hp['signature'] and r['analyticActors']==h['analyticActors'],'same camera/lighting/samples')
 need(all(p[i]==hp[i]for i in ('nativeFingerprint','allGeoFingerprint','nativeTriangles','presentationTriangles','sourceBarRays','sourceActorRays','camera','rawRolePixels','erodedPixels'))and canonical(p['nativeOFFMaterials'])==canonical(hp['nativeOFFMaterials']),'historical base exact')
 for i in ('nativeMutation','physicalInstallationAdmission','luxAdmission','videoAdmission','wholeVisualAdmission'):need(r[i] is False,'admission '+i)
 ex=r['extraProps'];need(ex['added']==(16 if k=='B'else 0)and ex['triangles']==(63496 if k=='B'else 59736)and ex['candidateFingerprint']==static['candidateFingerprint'if k=='B'else'baselineFingerprint']and ex['stockContribution']==ex['priceContribution']==0,'exact candidate only')
 pin(d/'arm-owner.npy',ex['armOwnerSha256']);am=np.load(d/'arm-owner.npy',allow_pickle=False);need(np.array_equal(am,m['candidate'if k=='B'else'baseline']),'fixed actual arm mask')
 f=r['frames'][0];need(len(r['frames'])==1 and f['samples']==32 and f['arm']==k,'same exact 32 spp');pin(d/f['file'],f['sha256']);a=img(d/f['file']);perf=json.loads((O/(k+'-perf.json')).read_bytes());need(perf['returncode']==0 and perf['peakRssKiB']>0 and perf['childWallSeconds']>=f['seconds']>0,'actual cost')
 return a,perf,f['seconds']
def main():
 static=json.loads(pin(P('/tmp/atelier-left1-props-static-v1/receipt.json'),'ccdce5c7c24c1d0173742abe6dacae7e64571c99b119a1e3ec569584f67989f9'));need(static['terminal']=='PASS_LEFT1_PRESENTATION_STATIC_SUPPORT_OWNERSHIP_ONLY'and len(static['sourceSupportRays'])==16,'static support gate')
 mp=P('/tmp/atelier-left1-props-static-v1/owner-masks.npz');pin(mp,'bbfbde16871689343c8aa1cbe0e755695c28db0f83458dbc2d5dcf8fa86fe663');m=np.load(mp,allow_pickle=False);h=json.loads(pin(H/'receipt.json','10e712d1b445efd892b41cb8905993576548d3b7e9251b0cc908058f640cff3a'))
 a,pa,ta=cap('A0',static,m,h);need(sha(a.tobytes())=='3ca50e32a33ad5f5ac6c75aad78b96f9c5cc37c00837e89be6fe4f98bd927d5d','exact qualified newVM A0')
 if sys.argv[1:]==['--a0-only']:return {'terminal':'PASS_LEFT1_A0_EXACT_ONLY','historicalParity':False}
 b,pb,tb=cap('B',static,m,h);c,pc,tc=cap('A1',static,m,h);g={'restorationExact':np.array_equal(a,c)};ya=a.astype(float)@np.array([.2126,.7152,.0722]);yb=b.astype(float)@np.array([.2126,.7152,.0722]);d=np.max(np.abs(a.astype(int)-b.astype(int)),axis=2);rows=[]
 for k in range(1,5):
  mask=m['candidate']==10+k;need(int(mask.sum())==static['clothOccupancy'][k-1]['clothPixels'],'frozen owner count');x=float(np.mean(d[mask]>=15));g['cloth'+str(k)+'VisibleSignal']=x>=.35;rows.append({'prop':k,'pixels':int(mask.sum()),'maxRGBDeltaGe15Fraction':x})
 allcloth=(m['candidate']>=11)&(m['candidate']<=14);g['allClothVisibleSignal']=float(np.mean(d[allcloth]>=15))>=.4
 roi=json.loads(pin(D/'roi-freeze.json','e5c1895b5ee4337a31937f1bd652012547e1fa38558b693c070054781acefd88'));controls=[]
 for i in (0,1,2,4,5):
  r=roi['roi'][i];x,y,X,Y=r['boxXYXY'];need(not m['new'][y:Y,x:X].any(),'no new owner in control ROI');delta=float(np.median(yb[y:Y,x:X])-np.median(ya[y:Y,x:X]));g['control'+str(i+1)+'Median']=abs(delta)<=5;controls.append({'boxXYXY':r['boxXYXY'],'role':r['role'],'medianDriftDN':delta})
 g['renderCost']=tb/ta<=1.2;g['childWallCost']=pb['childWallSeconds']/pa['childWallSeconds']<=1.2;g['peakRssCost']=pb['peakRssKiB']/pa['peakRssKiB']<=1.15
 return {'terminal':'PASS_LEFT1_LOCAL_DENSITY_ONLY_WHOLE_VISUAL_HOLD'if all(g.values())else'HOLD_LEFT1_LOCAL_DENSITY_STRICT','gates':{k:bool(v)for k,v in g.items()},'propSignal':rows,'controls':controls,'renderRatio':tb/ta,'wallRatio':pb['childWallSeconds']/pa['childWallSeconds'],'rssRatio':pb['peakRssKiB']/pa['peakRssKiB'],'historicalParity':False,'priorSamplingHOLD':True,'wholeVisualAdmission':False,'physicalSupportVerified':False,'stockContribution':0,'priceContribution':0}
if __name__=='__main__':
 try:r=main();print(json.dumps(r,indent=2,allow_nan=False));sys.exit(0 if r['terminal'].startswith('PASS')else 2)
 except Exception as e:print(json.dumps({'terminal':'HOLD_LEFT1_STRUCTURE','error':str(e)}));sys.exit(2)
