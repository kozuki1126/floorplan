"""Exact frozen MUGI D source/current asset parity and auditable independent composition planning."""
import pathlib,json,hashlib,itertools,math,numpy as np,re
D=pathlib.Path(__file__).parent;P=pathlib.Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
repo=P('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo');native=P('/tmp/mugi-xfx-reference-prereg/bakery-D-xfx-OFF-reference.floorplan.json');raw=P('/tmp/mugi-xfx-reference-actual/B/cg-passive.glb');r=P('/tmp/mugi-xfx-reference-actual/B/passive-direct-raw.json');plan=repo/'evidence/fictional-bakery-foodretail-20261227/plans.json';asset=repo/'src/lib/builtinAssets.ts';oven=repo/'src/lib/mbco4ePlanningReference.ts';historical=P('/tmp/mugi-xfx-presentation-actual/receipt.json');cmp=P('/tmp/mugi-xfx-presentation-actual/comparison.json');path=repo/'evidence/MUGI-xfx-presentation-prereg/path.py';studio=repo/'evidence/MUGI-xfx-presentation-prereg/studio.py'
pins={native:'1d57f37ae36c3cf6a0f8a26932e0cef24deb93e8782f796ce6f1c6e45050f858',raw:'b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6',r:'ee1c5738ae9374f6bc4afdf54ece1a3710adb1078ea6c3e2592c0d0a982bc80d',plan:'49aa1d696dccf34d2e49cc11db0f589f3eac3e823ba2412a4d1c246ef4a2b77b',asset:'379bd089d9e70086f924d68a82351277479cddc68f0323b985f28848d2f1c733',oven:'b72dc4b7ced2236adf350b014ff70ea9565b665dcfb1f7a13989e09b28f2d255',historical:'7683dc5ef2e24fc64238a299ef70a3b93bc95b17c96d03388f27112caab1d6da',cmp:'944f9bf90e76b0e544112a3bba14f7c338050d3b47b9654ce88466c7dc862848',path:'f5f7f7d883492ec605619fb745216199c46825722adf6d9d87ccde58aedf8e86',studio:'c0a48c87f5c057e46c5101249785ce06d22c3b3d3fe0486100c761cb6583154b'};assert all(H(p)==h for p,h in pins.items())
p=json.loads(native.read_text());R=json.loads(r.read_text());s=json.loads(plan.read_text())['plans']['bakery'];hist=json.loads(historical.read_text());assert R['allNativeNear'] and R['fixtureCount']==29 and R['uniqueSourceAssets']==15 and hist['sourceFingerprint']=='334eef9d01141e7f80a90db5386f2df4ecff6656d9126fa4290a80fb486bb7e5' and all(json.loads(cmp.read_text())['checks'].values())
f={q['id']:q for q in p['fixtures']};assert len(f)==29 and set(f)==set(q['fixtureId']for q in R['rows']);assets={q['sourcePath']:q['sourceSha256']for q in R['rows']};assert len(assets)==15 and all(H(repo/k)==h for k,h in assets.items())
# Current registry source version and original selected metadata IDs agree, not a fresh app export claim.
t=asset.read_text();reg=[]
for q in R['rows']:
 x=f[q['fixtureId']];pid=x['assetPresetId'];ver=q['assetId'].split('-near-')[0].split('-')[-1];row=re.search(r"record\('"+re.escape(pid)+r"','near','[^']*',([A-Za-z0-9_]+)(?:,'([^']+)')?\)",t);assert row and (row.group(2) is None or row.group(2)==ver) and re.search(r"import "+re.escape(row.group(1))+r" from '\.\./"+re.escape(q['sourcePath'].removeprefix('src/'))+r"\?inline'",t)
 assert q['sourceTriangles']==q['actualTriangles'];reg.append({'fixtureId':q['fixtureId'],'assetId':q['assetId'],'sourcePath':q['sourcePath'],'sourceSHA':q['sourceSha256'],'fixtureDimensionsMm':[x['width']*1000,x['depth']*1000,x['height']*1000],'sourceTriangles':q['sourceTriangles'],'model':x.get('model'),'currentRegistryBytesExact':True})
assert sum(q['sourceTriangles']for q in reg)==61950
assert (p['project']['frontage'],p['project']['depth'],p['project']['ceilingHeight'])==(9.6,12.8,3)and len(p['ceilings'])==1 and len(p['walls'])==5 and len(p['openings'])==6
prod=next(q for q in p['zones']if q['id'].endswith('-production'));assert prod['frontWallAuthorityV1']['wallId'].endswith('-partition')
# Existing actual CAD alternate source and original strict HOLD retained; this is a separate image-only audit.
gap=next(x for x in s['gaps']if x[0]=='oven');assert gap[4]==[4950,300,1200,1200] and 'MBCO-4E' in oven.read_text() and "placementAdmission:'reference-only-support-unverified'"in oven.read_text() and 'mbco4e' not in t.lower()
X,Y,W,Dp=gap[4];over=[]
for q in f.values():
 if q.get('placementMode')=='ceiling':continue
 a=[q['x']*1000,q['y']*1000,q['x']*1000+q['width']*1000,q['y']*1000+q['depth']*1000];b=[X,Y,X+W,Y+Dp]
 if min(a[2],b[2])>max(a[0],b[0])and min(a[3],b[3])>max(a[1],b[1]):over.append(q['id'])
assert not over
gapAudit={'rectMm':gap[4],'actualRegisteredFixtureOverlap':over,'knownReferenceModel':'MBCO-4E','nominalMm':[770,645,610],'closedVisualReferenceMm':[805,740,610],'staticResidualMm':[395,460],'separateMaintenanceDoorArithmeticMm':[1270,1300],'arithmeticShortfallMm':[70,100],'officialReferencePriceExTaxYen':874000,'budgetIncluded':False,'registeredOrPlaced':False,'scope':'source dossier only; combined opening/installation/support/load/electrical/exhaust not verified; no fixture demand fulfilled'}
# Original physical geometry, separate three stills, no implied walking path.
import importlib.util
sp=importlib.util.spec_from_file_location('original_mugi_camera',path);old=importlib.util.module_from_spec(sp);sp.loader.exec_module(old);prior=old.camera(13.5)
poses={'sales':{'eyePlanM':[1.2,12.1,1.62],'aimPlanM':[5.2,9.1,1.15],'lensMm':24.,'targets':['bread-b','bread-c','cash'],'role':'customer diagonal sales/checkout'},'window':{'eyePlanM':prior['planXYZm'],'aimPlanM':prior['planTargetXYZm'],'lensMm':26.,'targets':[],'role':'registered production view aperture, customer side'},'production':{'eyePlanM':[4.8,4.9,1.62],'aimPlanM':[4.8,.8,1.15],'lensMm':24.,'targets':['mixer','proofer'],'role':'independent production interior / oven reservation (not public route)'}}
def bl(v):return [v[0]-4.8,-(v[1]-6.4),v[2]]
def unit(v):return v/np.linalg.norm(v)
by={q['fixtureId'].split('20261227-')[-1]:q for q in R['rows']if '20261227-'in q['fixtureId']}
for k,p0 in poses.items():
 E=np.array(bl(p0['eyePlanM']));T=np.array(bl(p0['aimPlanM']));F=unit(T-E);right=unit(np.cross(F,[0,0,1]));up=np.cross(right,F);L=p0['lensMm'];out={}
 for id in p0['targets']:
  q=by[id];v=np.array(list(itertools.product(*zip(*q['rawWorldBboxMeters']))))[:,[0,2,1]];v[:,1]*=-1;d=v-E;z=d@F;xy=np.stack([.5+(d@right)/z*L/36,.5+(d@up)/z*L/36*16/9],1);box=[xy.min(0).tolist(),xy.max(0).tolist()];assert z.min()>.35 and all(.05<=x<=.95 for q in box for x in q)
  out[id]={'box':box,'minDepthM':float(z.min())}
 p0.update({'blenderEyeM':E.tolist(),'blenderTargetM':T.tolist(),'hFovDeg':math.degrees(2*math.atan(18/L)),'vFovDeg':math.degrees(2*math.atan(18*9/16/L)),'rawTargetProjectionBounds':out})
rec={'terminal':'PASS_MUGI_D_CURRENT1255_ASSET_BYTE_PARITY_AND_SOURCE_COMPOSITIONS_ONLY','sourcePins':{str(k):v for k,v in pins.items()},'currentSourceFileCount':sum(1 for q in (repo/'src').rglob('*')if q.is_file()),'sourceFrozenNativeSHA':H(native),'sourceFrozenActualCGSHA':H(raw),'currentAssetBytesNotCurrentAppRegeneratedGLB':True,'fixtureRows':reg,'assetCount':len(assets),'floorFixtureCount':17,'ceilingLightFixtureCount':12,'nativeFixtureTriangleCount':61950,'fullSceneOriginalActualTriangleCount':100902,'registeredCeilingSourceUnchanged':True,'knownUnfulfilledOriginalRequirements':s['gaps'],'originalPlanningRoutes':s['routes'],'ovenGap':gapAudit,'poses':poses,'renderProfile':{'width':640,'height':360,'samples':32,'seed':17,'threads':1,'denoise':False,'nativeLightsOFF':True,'referenceRig':hist['arms'][1]['sceneLights'],'newSourceGeometryOrProps':False},'scope':'independent actual frozen D render future; all current registry selected asset bytes exact, no fresh current app GLB/export verification or operations/physical compliance claim'}
assert rec['currentSourceFileCount']==1255
(D/'static.json').write_text(json.dumps(rec,indent=2,ensure_ascii=False)+'\n');print(rec['terminal'],len(reg),len(assets),gapAudit['arithmeticShortfallMm'])
