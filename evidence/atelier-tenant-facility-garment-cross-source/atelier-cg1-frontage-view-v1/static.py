"""Fixed single camera proposal only: compare two source role grids, no render/model or source edits."""
import pathlib,json,hashlib,importlib.util,collections,itertools
import numpy as np
P=pathlib.Path;D=P(__file__).parent;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
A=P('/tmp/atelier-garment-cg1-source');B=P('/tmp/atelier-garment-cg1-actual');S=P('/tmp/atelier-v2-authority-B-diagnostic-source/static.py')
pins={A/'mesh-data.json':'229127714805e42f100a915631cb024a20533b56ad9869336e4a5d903d11ba98',A/'mesh-audit.json':'886841d06cdff9a083db6ed236bbdf249515c8dde8c25d0a0c26edcc6538fbb1',A/'actual.json':'92d39fb5af4f77e7cc7b0a8969044c04e5dc7b391bc3a43597612e75718e2152',B/'receipt.json':'952b32db2746ca837ee31c2bbc800d21bb3056c41a71dc50e86fe821278ca326',B/'B.png':'c092e146d94c0f0b7c36429486d863f5bbbd43fb5f13876061496c658cb1cd95',S:'3f6bdba3dc32c6f7eac5780f0e959201f2b7981651bf530cc2ee2a3153bd46f6'}
for p,h in pins.items():assert H(p)==h,p
pre=json.loads((D/'prereg.json').read_bytes());mesh=json.loads((A/'mesh-data.json').read_bytes());prop=json.loads((A/'actual.json').read_bytes());actual=json.loads((B/'receipt.json').read_bytes());assert actual['terminal']=='PASS_ATELIER_GARMENT_ACTUAL_CAPTURE_ONLY_PENDING_INDEPENDENT_REVIEW' and actual['garmentScope']['newPropCount']==4
ss=importlib.util.spec_from_file_location('source_raw',S);st=importlib.util.module_from_spec(ss);ss.loader.exec_module(st);tri,ids,rows,_=st.load();assert len(tri)==47576
ts=[tri];ii=[ids];roles=[q['presentationId']for q in prop['candidateProps']]
for q in mesh['objects']:
 t=np.asarray(q['verticesM'])[np.asarray(q['triangles'])];own=next(o for o in roles if q['name'].startswith(o+'_'));ts.append(t);ii.append(np.full(len(t),len(rows),dtype=ids.dtype));rows.append({'owner':own,'node':-1,'name':q['name'],'props':{}})
tri2=np.concatenate(ts);idx=np.concatenate(ii);assert len(tri2)==51336
old=next(x for x in actual['cameraProof']if x['id']=='interior-side-and-sales')
def V(x):return np.array([x[0]/1000-4.2,5.4-x[1]/1000,4.2+x[2]/1000])
def unit(x):return x/np.linalg.norm(x)
def bodyClear(e):
 # Source fixture volumes and garment envelope only; no physical access certification.
 halls=[]
 for own in {r['owner']for r in rows if r['owner'].startswith('fx-')}:
  r=[x for x in rows if x['owner']==own];a=np.min([x['worldBounds'][0]for x in r],0);b=np.max([x['worldBounds'][1]for x in r],0)
  # horizontal nearest rectangle edge, eye-height not enough for floor clearance
  dx=np.maximum(np.maximum(a[:2]-e[:2],e[:2]-b[:2]),0);halls.append((float(np.linalg.norm(dx)),own))
 return sorted(halls)
def camera(e,a,l):
 f,rt,u=st.basis(e,a);sx=18/l;sy=sx*9/16
 def ray(px,py):return st.ray(tri2,idx,rows,e,f+(px/320-1)*sx*rt+(1-py/180)*sy*u)
 def proj(p):
  q=p-e;z=np.dot(q,f);return [float(320*(1+np.dot(q,rt)/(sx*z))),float(180*(1-np.dot(q,u)/(sy*z)))]
 grid=[]
 for j in range(12):
  for i in range(20):
   h=ray((i+.5)*32,(j+.5)*30);grid.append({'cell':[i,j],'owner':h['owner']if h else 'unknown-world','hit':h})
 counts=collections.Counter(x['owner']for x in grid)
 near=[ray(x,y)for x,y in [(320,180),(0,0),(640,0),(0,360),(640,360)]]
 foot=st.ray(tri2,idx,rows,e,np.array([0,0,-1]))
 garment=[]
 for q in prop['candidateProps']:
  aa,bb=np.asarray(q['garmentEnvelopeM']);ps=np.array([proj(np.array(v))for v in itertools.product(*zip(aa,bb))]);b0,b1=ps.min(0),ps.max(0);vis=[]
  for x in np.linspace(b0[0]+.15*(b1[0]-b0[0]),b1[0]-.15*(b1[0]-b0[0]),5):
   for y in np.linspace(b0[1]+.15*(b1[1]-b0[1]),b1[1]-.15*(b1[1]-b0[1]),5):
    hit=ray(x,y)
    if hit and hit['owner']==q['presentationId']and hit['name'].endswith('_cloth'):vis.append([float(x),float(y)])
  garment.append({'owner':q['presentationId'],'bboxPxNoOcclusion':[b0.tolist(),b1.tolist()],'fixed25ClothFirstHits':len(vis),'hitsPx':vis})
 aperture=[]
 for x in (3300,4200,5100):
  for z in (400,1200,1800):
   p=V([x,10800,z]);uv=proj(p);v=p-e;dist=np.linalg.norm(v);h=st.ray(tri2,idx,rows,e,v);clear=h is None or h['distanceM']>=dist-2e-5
   aperture.append({'planMmFL':[x,10800,z],'pixel':uv,'clearToSourceOpeningPlane':bool(clear and 0<=uv[0]<640 and 0<=uv[1]<360),'firstHit':h})
 return {'eye':e.tolist(),'aim':a.tolist(),'lens':l,'gridFirstHits':dict(counts),'grid':grid,'nearFive':near,'foot':foot,'garment':garment,'entrySightSamples':aperture,'nearestFixtureHorizontalEnvelopeMm':[(round(x*1000,3),o)for x,o in bodyClear(e)[:3]]}
a=camera(np.asarray(old['cameraWorldM']),np.asarray(old['aimWorldM']),old['lens'])
b=camera(V(pre['eyePlanMmFL']),V(pre['aimPlanMmFL']),pre['lensMm'])
def opening(c):return sum(x['clearToSourceOpeningPlane']for x in c['entrySightSamples'])
def world(c):return c['gridFirstHits'].get('unknown-world',0)/240
def front(c):return sum(c['gridFirstHits'].get(k,0)for k in ('wall-atelier-front','opening-atelier-left-glass','opening-atelier-right-glass'))
g={'nearFive':all(q is None or q['distanceM']>.35 for q in b['nearFive']),'sourceFloor1p62':b['foot']and b['foot']['owner']=='Shell_Floor' and abs(b['foot']['distanceM']-1.62)<2e-5,'eyeClearHorizontalEnvelope':b['nearestFixtureHorizontalEnvelopeMm'][0][0]>=150,'allGarmentMargins':all(np.all(np.asarray(q['bboxPxNoOcclusion'][0])>=5)and np.all(np.asarray(q['bboxPxNoOcclusion'][1])<=[635,355])for q in b['garment']),'allClothVisible':all(q['fixed25ClothFirstHits']>=2 for q in b['garment']),'frontage15Grid':front(b)>=15,'leftGlass2Grid':b['gridFirstHits'].get('opening-atelier-left-glass',0)>=2,'entrySightAtLeast3':opening(b)>=3,'unknownWorldFractionReduction':world(a)-world(b)>=.10}
o={'terminal':'PASS_ATELIER_CG1_CAMERA_ONLY_STATIC_GEOMETRY'if all(g.values())else'HOLD_ATELIER_CG1_CAMERA_ONLY_STATIC_GEOMETRY','gates':{k:bool(v)for k,v in g.items()},'sourcePins':{str(p):h for p,h in pins.items()},'preregSHA':H(D/'prereg.json'),'sourceTriangles':47576,'sameExistingGarmentMeshTri':3760,'dataUnchanged':True,'A0':a,'B':b,'worldGridFractions':[world(a),world(b)],'frontageGridCounts':[front(a),front(b)],'entrySightCounts':[opening(a),opening(b)],'nativeAdmission':False,'rendered':False,'qualityAdmission':False}
print(json.dumps(o,indent=2,ensure_ascii=False));raise SystemExit(0 if all(g.values())else 2)
