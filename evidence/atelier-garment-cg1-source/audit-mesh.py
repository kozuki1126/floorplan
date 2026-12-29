"""Independent fixed source/camera verification of pure mesh recipe; no Blender, actual render or physical load claim."""
import pathlib,hashlib,json,importlib.util,math
import numpy as np
P=pathlib.Path;D=P(__file__).parent;H=lambda b:hashlib.sha256(b).hexdigest()
p=D/'actual.json';s=json.loads(p.read_bytes());m=json.loads((D/'mesh-data.json').read_bytes());assert s['terminal']=='PASS_ATELIER_ONE_RACK_GARMENT_PROPOSAL_STATIC_ONLY'and m['sourceStaticSha256']==H(p.read_bytes())and m['propCount']==4 and m['meshCount']==16 and m['triangleCount']<=5000
src=P('/tmp/atelier-v2-authority-B-diagnostic-source/static.py');assert H(src.read_bytes())=='3f6bdba3dc32c6f7eac5780f0e959201f2b7981651bf530cc2ee2a3153bd46f6'
spec=importlib.util.spec_from_file_location('source_raw',src);st=importlib.util.module_from_spec(spec);spec.loader.exec_module(st);tri,ids,rows,_=st.load();assert len(tri)==47576
shot=json.load(open('/tmp/atelier-industry-1255-B-stills/receipt.json'))['cameraProof'][1];assert shot['id']==s['camera']and shot['lens']==24;eye=np.array(shot['cameraWorldM']);aim=np.array(shot['aimWorldM']);f,rt,u=st.basis(eye,aim);sx=.75;sy=sx*9/16
def cross(a,b,c):return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
def polygon_area(poly):return abs(sum(poly[i][0]*poly[(i+1)%len(poly)][1]-poly[(i+1)%len(poly)][0]*poly[i][1]for i in range(len(poly)))/2)if len(poly)>=3 else 0.
def clip(poly,a,b):
 if not poly:return []
 o=[]
 for i,q in enumerate(poly):
  p=poly[i-1];dp,dq=cross(a,b,p),cross(a,b,q);pi=dp>=0;qi=dq>=0
  if pi!=qi:o.append(p+(q-p)*dp/(dp-dq))
  if qi:o.append(q)
 return o
barRow=next(i for i,q in enumerate(rows)if q['owner']==s['selectedHost']and q['node']==93)
bar=tri[ids==barRow];z=bar[:,:,2];cx,cy,cz=s['sourceBarCenterWorldM'];section=bar[(z.min(1)>5.32)&(bar[:,:,0].min(1)<cx)&(bar[:,:,0].max(1)>cx)]
# Actual source cross-section vertices; round only 1nm numerical copies of same coordinates.
barpoly=np.unique(np.round(section.reshape(-1,3)[:,1:],9),axis=0);assert len(barpoly)==32
barpoly=barpoly[np.argsort(np.arctan2(barpoly[:,1]-cz,barpoly[:,0]-cy))]
assert abs(barpoly[:,0].max()-barpoly[:,0].min()-.018)<2e-6
mn,mx=tri.min(1),tri.max(1);alltri=[tri];allids=[ids];records=[];parts={}
for q in m['objects']:
 v=np.array(q['verticesM']);f0=np.array(q['triangles']);tt=v[f0];a,b=v.min(0),v.max(0);assert q['closedManifold'] and q['signedVolumeM3']>0 and q['minimumTriangleAreaM2']>1e-12
 own=q['name'].rsplit('_',1)[0];part=q['name']
 # Hanger left/right need the garment owner prefix, not their last role suffix
 own=next(x['presentationId']for x in s['candidateProps']if part.startswith(x['presentationId']+'_'))
 parts.setdefault(own,[]).append(part)
 aabb=(np.all(mx>a+.000002,axis=1)&np.all(mn<b-.000002,axis=1));foreign=int((aabb&(ids!=barRow)).sum());ownBar=int((aabb&(ids==barRow)).sum())
 maxArea=0.;contact=None
 if part.endswith('_hook'):
  # The only intended source interface is the exact 32-sided bar. Projection
  # clip of every generated hook triangle against source cross-section bounds overlap.
  for t in tt:
   poly=list(t[:,1:]-[cy,cz])
   bp=barpoly-[cy,cz]
   for k,c in enumerate(bp):poly=clip(poly,c,bp[(k+1)%len(bp)])
   maxArea=max(maxArea,polygon_area(poly))
  top=next(x for x in s['candidateProps']if x['presentationId']==own)['barFourWitnesses'][0]['pointM'][2]
  dist=np.linalg.norm(v-np.array([next(x for x in s['candidateProps']if x['presentationId']==own)['positionWorldM'][0],cy,top]),axis=1)
  contact=float(dist.min())
 else:assert ownBar==0
 records.append({'name':part,'sourceForeignAabbOverlap':foreign,'sourceBarAabbOverlap':ownBar,'crossSectionOverlapMaxTriangleAreaM2':maxArea,'contactPointDistanceM':contact,'geometryBoundsM':[a.tolist(),b.tolist()]})
 allids.append(np.full(len(tt),len(rows),dtype=ids.dtype));alltri.append(tt);rows.append({'owner':own,'node':-1,'name':part,'props':{}})
ts=np.concatenate(alltri);ii=np.concatenate(allids)
# fixed 5x5 candidate projection sample positions from prereg source bounds
# (not post-hoc selected rendered pixels); count actual proposed mesh first hits.
visibility=[]
for q in s['candidateProps']:
 b0,b1=np.array(q['projectedBoundsNoOcclusionPx']);hits=[]
 for xx in np.linspace(b0[0]+.15*(b1[0]-b0[0]),b1[0]-.15*(b1[0]-b0[0]),5):
  for yy in np.linspace(b0[1]+.15*(b1[1]-b0[1]),b1[1]-.15*(b1[1]-b0[1]),5):
   d=f+(xx/320-1)*sx*rt+(1-yy/180)*sy*u;hit=st.ray(ts,ii,rows,eye,d)
   if hit and hit['owner']==q['presentationId']and hit['name'].endswith('_cloth'):hits.append({'pixel':[float(xx),float(yy)],'hit':hit})
 visibility.append({'id':q['presentationId'],'fixed25ActualProposedMeshFirstHitCount':len(hits),'hits':hits})
g={'everyNonBarRawAabbClear':all(x['sourceForeignAabbOverlap']==0 for x in records),'onlyHookBarAabbAllowed':all(x['sourceBarAabbOverlap']==0 for x in records if not x['name'].endswith('_hook')),'actualBarPolygonNoPositiveAreaHookIntersection':all(x['crossSectionOverlapMaxTriangleAreaM2']<=1e-12 for x in records),'hookContactWithin2um':all(x['contactPointDistanceM']<=2e-6 for x in records if x['contactPointDistanceM']is not None),'allFourActualRecipeMeshAtLeast2Of25FixedSamplesVisible':all(x['fixed25ActualProposedMeshFirstHitCount']>=2 for x in visibility)}
o={'terminal':'PASS_ATELIER_GARMENT_RECIPE_GEOMETRY_CAMERA_ONLY'if all(g.values())else'HOLD_ATELIER_GARMENT_RECIPE_GEOMETRY_CAMERA','gates':g,'records':records,'cameraVisibility':visibility,'barPolygonUniqueVertexCount':len(barpoly),'generatedTriangleCount':m['triangleCount'],'noBlender':True,'noNativeModification':True,'physicalSupportAdmission':False,'stockAdmission':False,'wholeQualityAdmission':False}
print(json.dumps(o,indent=2,ensure_ascii=False));raise SystemExit(0 if all(g.values())else 2)
