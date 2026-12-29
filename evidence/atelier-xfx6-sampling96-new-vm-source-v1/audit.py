"""Independent source/mask/ROI/edge/cost audit. No Blender; no image adjustment."""
import sys,json,hashlib,math
from pathlib import Path as P
import numpy as np
from PIL import Image
D=P('/tmp/atelier-xfx6-sampling96-new-vm-source-v1');O=P('/tmp/atelier-xfx6-sampling96-new-vm-actual-v1/sampling');H=P('/tmp/atelier-facility-xfx6-cg-actual-v1')
def sha(b):return hashlib.sha256(b).hexdigest()
def need(x,msg):
 if not x:raise ValueError(msg)
def pin(p,h):
 b=p.read_bytes();need(sha(b)==h,'SHA '+str(p));return b
def img(p):
 with Image.open(p) as im:
  need(im.size==(640,360) and im.mode=='RGB','native RGB PNG');return np.array(im)
def med(x):return float(np.median(x))
def luma(a):return a.astype(float)@np.array([.2126,.7152,.0722])
def noise(v):return med(np.abs(np.r_[np.diff(v,axis=0).ravel(),np.diff(v,axis=1).ravel()]))
def load():
 roi=json.loads(pin(D/'roi-freeze.json','e5c1895b5ee4337a31937f1bd652012547e1fa38558b693c070054781acefd88'))
 for name,h in roi['base'].items():pin(H/name,h)
 historic=json.loads((H/'receipt.json').read_bytes());hm=np.load(H/'owner-mask.npz',allow_pickle=False);owner=hm['owner'];masks=hm['masks'];base=img(H/'B.png');need(sha(base.tobytes())=='a2f288d5eece419315eb5bd37e39c02f7d9522a1cb0f58c2b2735e1628599cbc','historical RGB')
 return roi,historic,owner,masks,base
def material_rows_exact(a,b):
 def canonical(q):
  if not isinstance(q,list) or len(q)!=18:return None
  if any(not isinstance(x,dict) or set(x)!={'owner','material','emissionColor','emissionStrength'} for x in q):return None
  keys=[(x['owner'],x['material']) for x in q]
  if len(set(keys))!=18 or len(set(x[0] for x in keys))!=6:return None
  return sorted(json.dumps(x,sort_keys=True,separators=(',',':'),allow_nan=False) for x in q)
 x,y=canonical(a),canonical(b)
 return x is not None and y is not None and x==y
def capture(k,historic,owner,masks,basepath=None):
 basepath=O if basepath is None else basepath;d=basepath/k;rec=json.loads((d/'receipt.json').read_bytes());pf=rec['preflight'];hp=historic['preflight'];sig=pf['signature'][:];n=96 if k=='B' else 32
 need(sig[6]==n,'only samples');sig[6]=32
 need(sig==hp['signature'] and all(pf[a]==hp[a] for a in ('nativeFingerprint','allGeoFingerprint','nativeTriangles','presentationTriangles','sourceBarRays','sourceActorRays','camera','rawRolePixels','erodedPixels')) and material_rows_exact(pf['nativeOFFMaterials'],hp['nativeOFFMaterials']),'exact historical source/signature incl OFF-row multiset')
 need(rec['analyticActors']==historic['analyticActors'] and len(rec['analyticActors'])==6 and rec['terminal']=='CAPTURED_ATELIER_XFX6_B_SAMPLING_ARM_PENDING_INDEPENDENT','actual lighting/capture')
 for a in ('rawFinalReceiptSHA','rawSHA','nativeSHA','preregSHA'):need(rec[a]==historic[a],'exact '+a)
 for a in ('nativeMutation','physicalInstallationAdmission','luxAdmission','videoAdmission','wholeVisualAdmission'):need(rec[a] is False,'admission '+a)
 pin(d/'owner-mask.npz',pf['maskSHA']);m=np.load(d/'owner-mask.npz',allow_pickle=False);need(np.array_equal(owner,m['owner']) and np.array_equal(masks,m['masks']),'historical exact owner arrays')
 f=rec['frames'];need(len(f)==1 and f[0]['arm']==k and f[0]['file']==k+'.png' and f[0]['samples']==n,'single actual capture');pin(d/f[0]['file'],f[0]['sha256'])
 perf=json.loads((basepath/(k+'-perf.json')).read_bytes());need(perf['arm']==k and perf['returncode']==0 and perf['exitWasNormal'] and perf['peakRssKiB']>0 and perf['childWallSeconds']>0 and math.isfinite(f[0]['seconds']) and f[0]['seconds']>0,'actual process cost');need(perf['childWallSeconds']>=f[0]['seconds'],'whole child wall >= render')
 return img(d/f[0]['file']),{**perf,'renderSeconds':f[0]['seconds']}
def main():
 roi,hist,owner,masks,base=load()
 q0,pq0=capture('A0',hist,owner,masks,P('/tmp/atelier-xfx6-sampling96-actual-v2'));q1,pq1=capture('A1',hist,owner,masks,O.parent/'qualification')
 need(sha(q0.tobytes())=='3ca50e32a33ad5f5ac6c75aad78b96f9c5cc37c00837e89be6fe4f98bd927d5d','pinned V2 actual first new-VM A0');need(not np.array_equal(base,q0),'historical mismatch must remain explicit')
 need(np.array_equal(q0,q1),'new-VM qualification A0/A1 exact required')
 qual={'terminal':'PASS_NEW_VM_REPEAT_ONLY_HISTORICAL_PARITY_HOLD','historicalParity':False,'qualifiedDecodedRGBSHA':sha(q0.tobytes()),'A0':pq0,'A1':pq1,'wholeVisualAdmission':False}
 if len(sys.argv)==2 and sys.argv[1]=='--qualification-only':return qual
 need(json.loads((O.parent/'qualification'/'independent.json').read_bytes())==qual,'persisted qualification required')
 a,pa=capture('A0',hist,owner,masks);need(np.array_equal(q0,a),'fresh sampling A0 exact qualified new-VM baseline')
 if len(sys.argv)==2 and sys.argv[1]=='--a0-only':return {'terminal':'PASS_NEW_VM_SAMPLING_A0_EXACT_ONLY_HISTORICAL_PARITY_HOLD','actualDecodedRgbSHA':sha(a.tobytes()),'historicalParity':False}
 b,pb=capture('B',hist,owner,masks);c,pc=capture('A1',hist,owner,masks);ya,yb=luma(a),luma(b);g={'A0_QualifiedNewVMDecodedExact':True,'A1_QualifiedNewVMDecodedExact':bool(np.array_equal(a,c))};rows=[]
 roles={'floor':0,'wall':1,'cloth':2}
 for r in roi['roi']:
  x,y,X,Y=r['boxXYXY'];role=r['role'];i=roles[role];need(masks[i,y:Y,x:X].all(),'frozen interior ROI')
  u,v=ya[y:Y,x:X],yb[y:Y,x:X];p,q=noise(u),noise(v);m,t=med(u),med(v);need(abs(noise(luma(base)[y:Y,x:X])-r['adjacentDifferenceMedianDN'])<1e-9 and abs(med(luma(base)[y:Y,x:X])-r['medianLumaDN'])<1e-9,'freeze exact historical geometry/metrics provenance')
  rr={'role':role,'boxXYXY':r['boxXYXY'],'A0adjacentMedianDN':p,'BadjacentMedianDN':q,'ratio':q/p,'medianDriftDN':t-m};rows.append(rr);g[f'ROI{len(rows)}noise']=q<=p*(.70 if role=='floor' else .85);g[f'ROI{len(rows)}median']=abs(t-m)<=5
 def edge(z):
  w=[];f=[]
  for x,y in roi['edge']['points']:
   need(np.all(owner[y-2:y+1,x]==2) and np.all(owner[y+1:y+4,x]==1),'exact source seam');w.append(float(np.mean(z[y-2:y+1,x])));f.append(float(np.mean(z[y+1:y+4,x])))
  return abs(med(w)-med(f))
 ea,eb=edge(ya),edge(yb);need(abs(edge(luma(base))-roi['edge']['contrastDN'])<1e-9,'freeze historical edge provenance');g['edgeContrast']=eb>=ea*.8
 whites={role:float(np.mean(yb[masks[i]]>=250)) for role,i in roles.items()}
 for role,v in whites.items():g[role+'NearWhite']=v<=.02
 cost={'renderRatio':pb['renderSeconds']/pa['renderSeconds'],'childWallRatio':pb['childWallSeconds']/pa['childWallSeconds'],'peakRssRatio':pb['peakRssKiB']/pa['peakRssKiB']}
 g['renderCost']=cost['renderRatio']<=3.5;g['childWallCost']=cost['childWallRatio']<=3.5;g['peakRssCost']=cost['peakRssRatio']<=1.15
 return {'terminal':'PASS_NEW_VM_LOCAL_SAMPLING_ONLY_HISTORICAL_PARITY_WHOLE_VISUAL_HOLD' if all(g.values()) else 'HOLD_LOCAL_SAMPLING_STRICT','historicalParity':False,'qualifiedDecodedRGBSHA':sha(q0.tobytes()),'gates':g,'roi':rows,'edge':{'A0contrastDN':ea,'BcontrastDN':eb},'nearWhiteFractions':whites,'performance':{'A0':pa,'B':pb,'A1':pc,**cost},'actualDecodedRgbSHA':[sha(x.tobytes()) for x in (a,b,c)],'wholeVisualAdmission':False,'physicalLuxAdmission':False,'videoAdmission':False,'normalOutputAdmission':False}
if __name__=='__main__':
 try:
  result=main();print(json.dumps(result,indent=2,allow_nan=False));sys.exit(0 if result['terminal'].startswith('PASS') else 2)
 except Exception as e:
  print(json.dumps({'terminal':'HOLD_LOCAL_SAMPLING_STRUCTURE','error':str(e)}));sys.exit(2)
