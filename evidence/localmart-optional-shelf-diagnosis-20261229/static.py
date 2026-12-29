"""Source-only LOCAL MART three anonymous bulk cartons on one actual standard base stage."""
import ast,hashlib,struct,json,pathlib,numpy as np,sys
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
RAW=P('/tmp/localmart-xfx12-raw-v2/offline-diagnostic.glb');N=P('/tmp/localmart-xfx12-industry-1255.floorplan.json');R=P('/tmp/localmart-cold-stock-actual-v2/receipt.json');C=P('/tmp/localmart-cold-stock-manifest-v2.json');A=P('/tmp/localmart-cold-stock-actual-v2-audit.json');LIB=P('/tmp/render_industry_source_stills_hibiki.py');PNG=P('/tmp/localmart-cold-stock-actual-v2/B-LOCALMART-sales-whole.png');PLAN=P('/tmp/localmart-xfx12-actor-plan-v2.json')
pins={RAW:'0d75ab973016cc892fe5bdfe5f55c029b017653ebd27f01dfaf15ef90f56808b',N:'29fd6955f3e94f915dd76383e03dd050028fd39de8c7d4cbf42217c5e850b4e7',R:'9cfc5a24c74ae3a6060826bca89dc7bb166936c715b5b612a3d52343f4bd25b5',C:'a8dffde6e1f57e62d6f6a949ed272f319d5dc079f7249559652784102d954f7c',A:'82741672392f69a993204e92ccb6fc5b41bf4d6d5694faca91b0a3d6b2df32c8',LIB:'7987daac13deb5caf08f4a6aff2ebd27ad510ebfd543e7c95ffa13ff32776ad8',PNG:'be572c4aea6b715845ebfedc2ac77f57870ed00ed3a9964d3e6f03779a19130a',PLAN:'f51b341a57096f7065be31a6d2a7fad782aa27b0755f4dab1c5dd36e54a0f094'}
for p,h in pins.items():assert H(p.read_bytes())==h,p
n=json.loads(N.read_bytes());r=json.loads(R.read_bytes());c=json.loads(C.read_bytes());a=json.loads(A.read_bytes())
assert len(n['fixtures'])==33 and r['import']['rawTriangles']==r['import']['actualTriangles']==103406 and r['stockScope']['fictionalRenderPropCount']==len(c['props'])==126 and r['stockScope']['ownerCount']==6 and r['stockScope']['shelfCount']==18 and r['stockScope']['sourceSupportWitnessCount']==630 and r['stockScope']['noGondolaShelfAddition'] and a['A0A1Exact']and all(q['pass']for q in a['sourceProjectedOwnerMetrics'])
assert c['sourceRawSha']==pins[RAW] and c['sourceNativeSha']==pins[N] and c['sourcePlanSha']==pins[PLAN] and r['actorScope']['currentRaw']==pins[RAW]
# Exact parser functions extracted without importing bpy or any Blender runtime.
tree=ast.parse(LIB.read_text());names={'need','bounds','quat','localmat','owner_props','glb_raw','raw_ray'};funcs=[q for q in tree.body if isinstance(q,ast.FunctionDef)and q.name in names];assert len(funcs)==len(names)
ns={'np':np,'struct':struct,'json':json,'EPS':2e-5};exec(compile(ast.Module(body=funcs,type_ignores=[]),str(LIB),'exec'),ns)
j,rows,t,labels,pts=ns['glb_raw'](RAW.read_bytes());assert len(t)==103406
mn=t.min(1);mx=t.max(1);e1=t[:,1]-t[:,0];e2=t[:,2]-t[:,0];norm=np.cross(e1,e2)
by=[];off=0
for i,q in rows.items():by.extend([i]*q['triangles']);off+=q['triangles']
assert len(by)==len(t);by=np.array(by,int)
HOST='fx-mart-gondola2-1';f=next(q for q in n['fixtures']if q['id']==HOST)
root=[(i,q)for i,q in enumerate(j['nodes'])if q.get('extras',{}).get('selectableId')==HOST and 'importedAssetVerifiedSha256'in q.get('extras',{})];assert len(root)==1 and root[0][0]==1019
ex=root[0][1]['extras'];assert ex['importedAssetVerifiedSha256']=='e59d895709fce2bbef029a8c71dac5020213f3e09471970ec02dcade94575adf'and ex['importedAssetOptionalShelvesState']=='absent'and ex['importedAssetReferenceStageCount']==2 and ex['importedAssetReferenceStageDepthMm']==400 and ex['importedAssetReferenceStageElevationMm']==110 and ex['importedAssetSupportSurfaceStatus']=='excluded-reference-only'and ex['importedAssetSupportLoadStatus']=='unverified'and [f['width'],f['depth'],f['height'],f['rotation']]==[1.226,.876,1.2,90]
faceidx=np.flatnonzero((labels==HOST)&(by==1025)&(np.ptp(t[:,:,2],axis=1)<1e-6)&(norm[:,2]>0)&(abs(t[:,0,2]-.11)<1e-6)&(t[:,:,0].max(1)<1.36));assert len(faceidx)==2
face=t[faceidx];lo=face.reshape(-1,3).min(0);hi=face.reshape(-1,3).max(0);assert np.all(np.abs(lo-np.array([.95,.6003,.11]))<2e-6)and np.all(np.abs(hi-np.array([1.35,1.7737,.11]))<2e-6)
assert rows[1025]['name']=='Batch_Powder_coated_steel_frame_and_stages'
# Stage raw source is floor board only, not a certified support or optional shelf.
def first(o,v,dist):
 o=np.array(o,float);v=np.array(v,float);d=v/np.linalg.norm(v);end=o+d*dist
 ii=np.flatnonzero(np.all((mx>=np.minimum(o,end)-1e-7)&(mn<=np.maximum(o,end)+1e-7),axis=1))
 if not len(ii):return None
 h=np.cross(np.broadcast_to(d,e2[ii].shape),e2[ii]);det=(e1[ii]*h).sum(1);ok=abs(det)>1e-12;inv=np.divide(1,det,out=np.zeros_like(det),where=ok);q=o-t[ii,0];u=(q*h).sum(1)*inv;z=np.cross(q,e1[ii]);v=z@d*inv;distances=(e2[ii]*z).sum(1)*inv
 good=np.flatnonzero(ok&(u>=-1e-9)&(v>=-1e-9)&(u+v<=1+1e-9)&(distances>=0)&(distances<=dist))
 if not len(good):return None
 dm=float(distances[good].min());ks=ii[good[abs(distances[good]-dm)<=2e-5]]
 return {'owners':sorted(set(str(labels[k])for k in ks)),'triangles':[int(k)for k in ks],'nodes':sorted(set(int(by[k])for k in ks)),'pointM':(o+d*dm).tolist(),'distanceM':dm}
def overlap(a,b):return all(min(a[1][k],b[1][k])-max(a[0][k],b[0][k])>1e-7 for k in range(3))
cam=r['cameraProof'][0];eye=np.array(cam['eyeWorldM']);F=np.array(cam['aimWorldM'])-eye;F/=np.linalg.norm(F);RT=np.cross(F,[0,0,1]);RT/=np.linalg.norm(RT);UP=np.cross(RT,F);tan=36/(2*28);tv=tan*360/640
def project(pt):
 v=np.array(pt)-eye;z=v@F;assert z>0;return [320*(1+v@RT/(z*tan)),180*(1-v@UP/(z*tv))]
def bbox_proj(q):
 a,b=q;points=[project([x,y,z])for x in (a[0],b[0])for y in (a[1],b[1])for z in (a[2],b[2])]
 return [np.min(points,0).tolist(),np.max(points,0).tolist()]
def box(x,y,z,w,d,h):return [[x-w/2,y-d/2,z],[x+w/2,y+d/2,z+h]]
# Compare only historical static sightline of a fixed equal-envelope diagnostic box,
# not rendered actual nor candidate quality. Final one owner is right far board.
sight=[]
for k in (1,2,3):
 for side in (1,2):
  host=f'fx-mart-gondola{side}-{k}';x=-1.524 if side==1 else 1.15;y=1.187-1.3*(k-1);bounds=[bbox_proj(box(x,y+dy,.111,.24,.28,.34))for dy in (-.34,0,.34)]
  sight.append({'host':host,'projectedBoundsPx':bounds,'allThreeWith5pxMargin':all(5<=v[0]<=635 and 5<=v[1]<=355 for b in bounds for v in b)})
assert [x['host']for x in sight if x['allThreeWith5pxMargin']]==[HOST]
spec=[('bulk_kraft_box',[-.34,.24,.28,.34],'#B99A70','#4F7466'),('paper_carton_case',[0,.25,.29,.30],'#E8DFCF','#7E909E'),('sealed_bulk_bundle',[.34,.23,.26,.33],'#D7D9D1','#B97C53')]
oldboxes=[[q['minM'],q['maxM']]for q in c['props']];oldproj=[bbox_proj(q)for q in oldboxes]
props=[]
for k,(role,(dy,w,d,h),base,band)in enumerate(spec):
 x=1.15;y=1.187+dy;q=box(x,y,.111,w,d,h);a0,b0=np.array(q)
 margins=[a0[0]-lo[0],hi[0]-b0[0],a0[1]-lo[1],hi[1]-b0[1]];assert min(margins)>=.018
 assert not np.any(np.all((mx>=a0+1e-6)&(mn<=b0-1e-6),axis=1))and not any(overlap(q,o)for o in oldboxes)and not any(overlap(q,z['boxM'])for z in props)
 rays=[]
 for dx,dy2 in ((0,0),(-.4,-.4),(-.4,.4),(.4,-.4),(.4,.4)):
  hit=first([x+dx*w,y+dy2*d,.112],[0,0,-1],.005)
  assert hit and hit['owners']==[HOST]and set(hit['triangles'])<=set(map(int,faceidx))and hit['nodes']==[1025]and abs(hit['pointM'][2]-.11)<2e-6
  rays.append(hit)
 bb=bbox_proj(q);assert all(5<=v[0]<=635 and 5<=v[1]<=355 for v in bb)
 # Existing cold stock projected boxes must not overlap the new proposal projection.
 intersects=[i for i,b in enumerate(oldproj)if all(min(bb[1][z],b[1][z])-max(bb[0][z],b[0][z])>0 for z in range(2))]
 assert not intersects
 points=[[a0[0],y,.111+h*.55],[x,a0[1],.111+h*.55],[x,y,b0[2]]];vis=[]
 for point in points:
  d0=np.array(point)-eye;hit=first(eye,d0,np.linalg.norm(d0)-.003);pix=project(point);assert 0<=pix[0]<640 and 0<=pix[1]<360
  vis.append({'pointM':point,'projectedPx':pix,'firstSourceBeforeCandidate':hit})
 assert sum(v['firstSourceBeforeCandidate']is None for v in vis)>=2
 props.append({'presentationId':'CG_ONLY_LOCALMART_BASE_STAGE_MERCH_'+str(k+1),'visualHostFixtureId':HOST,'geometryRole':role,'boxM':q,'sizeMXYZ':[w,d,h],'worldCenterM':[x,y,.111+h/2],'baseColorSrgb':base,'bandColorSrgb':band,'brandOrSku':None,'supportWitnesses':rays,'clearanceToStageEdgesM':margins,'projectedBoxPx':bb,'projectedBoxAreaPx2NoOcclusion':float((bb[1][0]-bb[0][0])*(bb[1][1]-bb[0][1])),'projectedOverlapExisting126ColdProps':intersects,'sourceVisibilitySamples':vis})
# Static visibility samples also checked against the two other candidate boxes (conservative AABB).
def raybox(o,pt,b):
 v=np.array(pt)-o;dist=np.linalg.norm(v);d=v/dist;lo,hi=np.asarray(b);near=0.;far=dist-.003
 for i in range(3):
  if abs(d[i])<1e-12:
   if not lo[i]<=o[i]<=hi[i]:return False
  else:
   a=(lo[i]-o[i])/d[i];b=(hi[i]-o[i])/d[i];near=max(near,min(a,b));far=min(far,max(a,b))
   if far<near:return False
 return near<=far
for p in props:
 for v in p['sourceVisibilitySamples']:v['otherCandidateBoxesClear']=not any(raybox(eye,v['pointM'],q['boxM'])for q in props if q is not p)
 p['clearSamples']=sum(v['firstSourceBeforeCandidate']is None and v['otherCandidateBoxesClear']for v in p['sourceVisibilitySamples'])
gates={'exactSourceAndRegisteredHost':True,'onlyStandardStageNoAddedShelves':True,'all15RawStageSupportRays':sum(len(p['supportWitnesses'])for p in props)==15,'sourceAndExistingPropAabbClear':True,'allThreeFullFrameWith5pxMargin':True,'noProjectedOverlapPrior126ColdProps':True,'allThreeAtLeastTwoClearSamples':all(p['clearSamples']>=2 for p in props)}
out={'terminal':'PASS_LOCALMART_BASE_STAGE_MERCH1_STATIC_ONLY'if all(gates.values())else'HOLD_LOCALMART_BASE_STAGE_MERCH1_STATIC','sourceRawSHA':pins[RAW],'nativeSHA':pins[N],'sourcePlanSHA':pins[PLAN],'priorColdStockReceiptSHA':pins[R],'priorColdStockManifestSHA':pins[C],'priorColdStockAuditSHA':pins[A],'sourceFingerprint':r['import']['sourceFingerprint'],'sourceTriangles':len(t),'priorColdStock':{'existingCGProps':126,'existingShelves':18,'existingColdOwners':6,'supportWitnesses':630},'host':{'id':HOST,'sourceRootNode':1019,'sourceAssetSHA':ex['importedAssetVerifiedSha256'],'stageMeshNode':1025,'stageTriangleIndices':[int(x)for x in faceidx],'stageFaceTrianglesM':face.tolist(),'stageBoundsM':[lo.tolist(),hi.tolist()],'optionalShelvesAbsent':True,'supportStatus':'excluded-reference-only','stageElevationStatus':ex['importedAssetReferenceStageElevationStatus'],'loadUnverified':True},'camera':cam,'historicalStaticSightlineComparison':sight,'candidateObjects':props,'gates':gates,'scope':'three anonymous fictional bulk packages on only source standard floor board; no upper shelves/stock/cost/SKU/support/cooling or physical design claim; prior 126 cold props preserved, FOS6 separate source not substituted; no actual Blender or render','rendererAdmission':False,'qualityAdmission':False,'rendered':False}
print(json.dumps(out,indent=2,sort_keys=True,default=lambda q:q.item()));raise SystemExit(0 if all(gates.values())else 2)
