"""Independent read-only actual B2 west baseboard crop verifier; writes fresh result JSON only."""
from pathlib import Path as P
import hashlib,json,importlib.util,numpy as np
from PIL import Image
H=lambda b:hashlib.sha256(b).hexdigest()
O=P('/tmp/atelier-b2-west-wall-baseboard-v1-actual')
HIST=P('/tmp/atelier-right2-successor-b2-v2-preview-actual')
def exact(p,sha):b=p.read_bytes();assert H(b)==sha,p;return b
def dilation(m,d):
 h,w=m.shape;p=np.pad(m,((0,0),(d,d)));a=np.logical_or.reduce([p[:,i:i+w]for i in range(2*d+1)])
 p=np.pad(a,((d,d),(0,0)));return np.logical_or.reduce([p[i:i+h]for i in range(2*d+1)])
def erode(m,d):
 h,w=m.shape;p=np.pad(m,d,constant_values=False);return np.logical_and.reduce([p[i:i+h,j:j+w]for i in range(2*d+1)for j in range(2*d+1)])
def exr(p):
 src=P('/tmp/atelier-u4-guide-source-v1/stream-exr.py');exact(src,'a8967584b359a903662bb1cf61c41672b4fd0a3c52054f7b0f74c25a2bc6b494')
 sp=importlib.util.spec_from_file_location('exr',src);m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m);v=np.empty((105,440,3),np.float32)
 def cb(row,b):v[row:row+len(b)]=b.transpose(0,2,1)
 h=m.stream(p,(440,105),list('RGB'),cb);assert set(h['channels'])==set('RGB')and np.isfinite(v).all()and v.min()>=0
 return v,{k:h[k]for k in ('dataWindow','displayWindow','channels','width','height')}
def main():
 out=O/'independent.json';assert not out.exists()
 g={};r0={'terminal':'HOLD_B2_WEST_WALL_BASEBOARD_V1_LOCAL','priorB2HOLDUnchanged':True,'newNativeMutation':False,'constructionAdmission':False,'wholeCGQualityAdmission':False,'videoAdmission':False}
 try:
  r=json.loads((O/'receipt.json').read_bytes());h=json.loads(exact(HIST/'receipt.json','d80e258081748298571f5adde7dff65b80368e7367927916ef65b8215145f021'))
  q=json.loads(exact(P('/tmp/atelier-b2-frame4-full96-v1-actual/independent.json'),'399eacd0830e44a879141a4d45c0500a0bd872dbdffa0a19cbda3d3a5a00d5f0'))
  agx=json.loads(exact(P('/tmp/atelier-b2-agx-distribution-v1-actual/independent.json'),'ae965c84c9f4c419af92301af8fd53cff99c298ef84462c33fb7c37c9977e0a0'))
  g['PriorSamplingHOLDAndAgXScopeUnchanged']=q['terminal']=='HOLD_B2_FRAME4_FULL96_LOCAL_QUALITY'and agx['priorB2HOLDUnchanged']and r['priorB2HOLDUnchanged']and r['priorAgXDiagnosisScopeOnly']
  assert r['terminal']=='CAPTURED_B2_WEST_WALL_BASEBOARD_V1_ABA_PENDING_INDEPENDENT'and r['priorPrereg']=='c4daa26b7a7ffbdada79ab069c1147014b54197e'
  g['HistoricalB2OpticsAndSourceExact']=all(r[k]==h[k]for k in ('canonicalSemanticSourceSHA','hiMaskSHA','hiOwnerDigest','lowOwnerDigest','pose','quaternion','richFingerprint','rightFingerprint'))and r['sourceTriangles']==71516
  g['CropAndFixed96']=r['cropXYXY']==[0,110,440,215]and r['cropSize']==[440,105]and r['sampleSequence']==[96,96,96]and r['seed']==17 and r['noDenoise']and r['noAdaptive'] and r['CPUThreads']==1
  g['SourceInverseExact']=r['sourceInverseExact']and r['sourceTrianglesABA']==[71516,71532,71516]and not any(r[k]for k in ('nativeMutation','constructionAdmission','wholeVisualAdmission','qualityAdmission','videoAdmission'))and r['priceContribution']==r['stockContribution']==0
  cand=r['candidate'];p=r['preflight'];fullProfile=[(-4.14,4.2),(-4.132,4.2),(-4.132,4.259),(-4.133,4.26),(-4.14,4.26)];v=np.asarray(cand['verts']);f=np.asarray(cand['faces'])
  edges={}
  for row in f:
   for i in range(3):
    k=tuple(sorted((int(row[i]),int(row[(i+1)%3]))));edges[k]=edges.get(k,0)+1
  volume=float(np.sum(np.einsum('ij,ij->i',v[f[:,0]],np.cross(v[f[:,1]],v[f[:,2]])))/6)
  refVolume=(.008*.060-.001*.001/2)*8.18
  g['ExactClosed16TriangleProfile']=v.shape==(10,3)and f.shape==(16,3)and np.array_equal(v,np.asarray([(x,y,z)for y in(-5.34,2.84)for x,z in fullProfile]))and all(x==2 for x in edges.values())and abs(volume-refVolume)<1e-9 and cand['triangles']==16
  g['ActualOneMaterialNoEmission']=cand['owner']=='CG_ONLY_ATELIER_WEST_BASEBOARD'and max(abs(a-b)for a,b in zip(cand['material']['baseColorLinear'],[.85499260812105,.8148465722120952,.7230551289161951,1]))<1e-6 and abs(cand['material']['roughness']-.55)<1e-6 and cand['material']['metallic']==cand['material']['emissionStrength']==0
  g['WorldBoundsExact']=np.max(abs(np.asarray(cand['worldBounds'])-np.array([[-4.14,-5.34,4.2],[-4.132,2.84,4.26]])))<=5e-7
  rolesExpected={'wall-atelier-facility-west-reference','Shell_Floor','wall-atelier-front','wall-atelier-stock-front'}
  expectedPlane={'wall-atelier-facility-west-reference':(0,-4.14),'Shell_Floor':(2,4.2),'wall-atelier-front':(1,-5.34),'wall-atelier-stock-front':(1,2.84)}
  g['ActualEightContactWitnesses']=len(p['contact'])==8 and all(row['owner']==row['hit']['owner'] and abs(row['hit']['pointM'][expectedPlane[row['owner']][0]]-expectedPlane[row['owner']][1])<=2e-5 for row in p['contact'])
  g['NoPositiveVolumeOrUnexpectedBVHContact']=set(p['BVHHostRoles'])<=rolesExpected and all(x[0]in rolesExpected and min(x[2])<=2e-5 for x in p['hostAABBContacts'])
  gaps=[x[2]for x in p['fixtureCGClearances']];g['AllFixtureCGClearanceAtLeast250mm']=bool(gaps)and min(gaps)>=.25 and min(gaps)==p['minFixtureCGClearanceM']
  g['All271RouteBodyAndNearGatesRetained']=p['routeCount']==271 and p['routeNearClear']==5 and p['route271MinBodyM']>=.34998
  file=O/'baseboard-owner-aba.npz';exact(file,p['ownerNPZSHA']);z=np.load(file,allow_pickle=False);a,b=z['A0'],z['B'];roles=z['roles'].tolist();assert a.shape==b.shape==(360,640)and z['cropXYXY'].tolist()==[0,110,440,215]
  oldPath=P('/tmp/atelier-b2-frame4-full96-v1-actual/b2-frame4-hi-owners.npz');exact(oldPath,'59c78a721a8ea956e89046daf3b665f81df0650d821cdeb2ff99cb375cdc905f');old=np.load(oldPath,allow_pickle=False)
  g['BaselineActualOwnerExact']=np.array_equal(a,old['owner'])and roles[:-1]==old['roles'].tolist()and H(a.tobytes())==p['baselineOwnerDigest']==h['hiOwnerDigest']and H(b.tobytes())==p['candidateOwnerDigest']
  wall=roles.index('wall-atelier-facility-west-reference')+1;floor=roles.index('Shell_Floor')+1;trim=roles.index('CG_ONLY_ATELIER_WEST_BASEBOARD')+1;changed=b==trim
  g['ProtectedExistingOwnerAllExact']=not np.any(changed&~((a==wall)|(a==floor)))and np.array_equal(a[~changed],b[~changed])and not np.any(b==0)
  crop=np.s_[110:215,0:440];n=changed[crop];g['TrimVisibleAtLeast1200px250ColumnsCompleteCrop']=int(n.sum())>=1200 and int(n.sum())==int(changed.sum())==p['actualTrimPixels'] and int(np.count_nonzero(n.any(0)))>=250 and int(np.count_nonzero(n.any(0)))==p['actualTrimColumns']
  fs=r['frames'];g['ActualThreeCaptureExactArms']=len(fs)==3 and [x['arm']for x in fs]==['A0','B','A1'] and [x['samples']for x in fs]==[96]*3 and [x['newSceneMeshes']for x in fs]==[0,1,0]and len({x['stateDigest']for x in fs})==len({x['cropStateDigest']for x in fs})==1 and [x['ownerDigest']for x in fs]==[p['baselineOwnerDigest'],p['candidateOwnerDigest'],p['baselineOwnerDigest']] and all(x['sourceImagesExact']and x['sourceFingerprintUnchanged']and x['exrSameRenderResult']for x in fs)
  L={};F={};headers={};raw={}
  for x in fs:
   k=x['arm'];pp=O/x['file'];ee=O/x['exrFile'];assert len(exact(pp,x['sha256']))==x['bytes']and len(exact(ee,x['exrSHA']))==x['exrBytes']
   with Image.open(pp)as im:assert im.mode=='RGB'and im.size==(440,105);L[k]=np.asarray(im)
   F[k],headers[k]=exr(ee);raw[k]={'pngSHA':x['sha256'],'exrSHA':x['exrSHA'],'floatSHA':H(F[k].tobytes())}
  g['AllCropEXRHeadersSame']=headers['A0']==headers['B']==headers['A1']
  g['A0A1DecodedPNGExact']=np.array_equal(L['A0'],L['A1']);g['A0A1FloatEXRExact']=F['A0'].tobytes()==F['A1'].tobytes()
  Y={k:v.astype(float)@np.array([.2126,.7152,.0722])for k,v in L.items()};V={k:v.astype(float)@np.array([.2126,.7152,.0722])for k,v in F.items()}
  far=~dilation(changed,16);cloth=[i+1 for i,k in enumerate(roles)if 'GARMENT_'in k and k.endswith('_cloth')]
  control={'floor':erode(a==floor,2)&far,'wall':erode(a==wall,2)&far,'cloth':np.logical_or.reduce([erode(a==i,2)for i in cloth])&far};roi={}
  for k,m in control.items():
   m=m[crop];cnt=int(m.sum());g[k+'ControlExactAtLeast100']=cnt==p['controlPixelCounts'][k]and cnt>=100
   dn=float(Y['B'][m].mean()-Y['A0'][m].mean());linear=float(V['B'][m].mean()/V['A0'][m].mean()-1);roi[k]={'pixels':cnt,'displayMeanDeltaDN':dn,'linearMeanRelativeDelta':linear}
   g[k+'ControlDisplayWithin3DN']=abs(dn)<=3;g[k+'ControlLinearMeanWithin5pct']=abs(linear)<=.05
  deltas=[];aContrast=[];bContrast=[];cols=[]
  for x in range(440):
   ys=np.flatnonzero(n[:,x])
   if len(ys)<3:continue
   top=int(ys[0]);wy=np.arange(max(0,top-5),top);wy=wy[b[wy+110,x]==wall]
   if len(wy)<2:continue
   cols.append(x);aContrast.append(float(np.median(Y['A0'][ys,x])-np.median(Y['A0'][wy,x])));bContrast.append(float(np.median(Y['B'][ys,x])-np.median(Y['B'][wy,x])));deltas.append(float(np.median(np.abs(Y['B'][ys,x]-Y['A0'][ys,x]))))
  g['EdgeSourceSupportExactAtLeast150Columns']=cols==p['eligibleEdgeColumns']and len(cols)>=150
  fraction=float(np.mean(np.abs(bContrast)>=4));g['TrimEdgeContrastAtLeast4DN60pctColumns']=fraction>=.6
  clip={k:float(np.mean(np.max(v,axis=2)>=250))for k,v in L.items()};g['NoClippingIncreaseAbove0p1PercentagePoint']=clip['B']-clip['A0']<=.001
  a0,bb,a1=fs;mean=(a0['seconds']+a1['seconds'])/2;rss=(a0['rssPeakKiB']+a1['rssPeakKiB'])/2
  g['BRenderTimeAtMost1p2x']=bb['seconds']<=1.2*mean;g['BRSSAtMost1p05x']=bb['rssPeakKiB']<=1.05*rss
  g['MemoryPre4GiBActualMin3GiB']=all(x['memAvailableBeforeKiB']>=4194304 and x['memAvailableMinKiB']>=3145728 for x in fs)
  r0.update(raw=raw,headers=headers,scope='Fixed B2 frame4 crop only; geometry and local visual metrics; no manual quality adoption, no whole scene, no construction/price/video, no correction of prior sampling HOLD.',physical={'meshVolumeM3':volume,'fixtureMinGapM':p['minFixtureCGClearanceM'],'routeMinM':p['route271MinBodyM'],'trimPixels':p['actualTrimPixels'],'trimColumns':p['actualTrimColumns']},controls=roi,edge={'eligibleColumns':len(cols),'fractionAbsContrastAtLeast4DN':fraction,'A0MedianAbsContrastDN':float(np.median(np.abs(aContrast))),'BMedianAbsContrastDN':float(np.median(np.abs(bContrast))),'medianPerColumnImageDifferenceDN':float(np.median(deltas))},clipping=clip,cost={'renderRatio':bb['seconds']/mean,'peakRSSRatio':bb['rssPeakKiB']/rss,'perArm':{x['arm']:{k:x[k]for k in ('seconds','captureSeconds','rssPeakKiB','memAvailableMinKiB')}for x in fs}})
 except Exception as e:g['CompleteActualSourceAudit']=False;r0['failure']=str(e)
 g={k:bool(v)for k,v in g.items()};r0['gates']=g;passed=bool(g)and all(g.values());r0['terminal']='B2_WEST_WALL_BASEBOARD_LOCAL_METRICS_PASS_PENDING_MANUAL_VISUAL_REVIEW'if passed else'HOLD_B2_WEST_WALL_BASEBOARD_V1_LOCAL'
 with out.open('x')as f:json.dump(r0,f,indent=2,allow_nan=False);f.write('\n')
 print(r0['terminal']);return 0 if passed else 2
if __name__=='__main__':raise SystemExit(main())
