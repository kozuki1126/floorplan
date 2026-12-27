import json,copy,hashlib,pathlib,math,sys,zipfile
ROOT=pathlib.Path(sys.argv[1]).resolve()
def sha(b):return hashlib.sha256(b).hexdigest()
p=ROOT/'evidence/fictional-retail-tenant-convenience-20261227/localmart.floorplan.json';raw=p.read_bytes()
assert sha(raw)=='c386f9cf7ae453360be704bf6ed663dd489e4d9380c2030c9fa6ed41715988c0'
a=json.loads(raw);assert len(a['fixtures'])==21 and len(a['assets'])==10 and len(a['zones'])==8 and len(a['walls'])==6 and len(a['openings'])==5
route_audit=json.loads((ROOT/'evidence/fictional-retail-tenant-convenience-20261227/static-design-audit-v2.json').read_bytes())['stores']['localmart']
assert route_audit['fileSha256']==sha(raw)
mp=ROOT/'assets/pilots/galilei-mrs060fwsr2-15-closed-rear7435-reference-v0.1.0-candidate.zip';mr=zipfile.ZipFile(mp).read('source-research.json');m=json.loads(mr)
assert m['model']=='MRS-060FWSR2-15'and m['closedFixedReferenceEnvelopeMm']==[602,743.5,1500]and m['openDoorSourceOnly']=={'angleDegrees':110,'depthMm':1262,'sideProjectionMm':227}
f=next(f for f in a['fixtures']if f['id']=='fx-mart-freezer')
assert f['assetPresetId']==m['assetId']and [f[k]for k in ('x','y','width','depth','height','rotation')]==[9.52075,5.72925,.602,.7435,1.5,90]
b=copy.deepcopy(a);g=next(x for x in b['fixtures']if x['id']==f['id']);g['x']=9.87075;g['rotation']=270
rev=copy.deepcopy(b);g0=next(x for x in rev['fixtures']if x['id']==f['id']);g0['x']=f['x'];g0['rotation']=f['rotation'];assert rev==a
# Native source uses quarter-mm coordinates; exact 0.01mm grid preserves them, no rounding.
def grid(m):n=round(m*100000);assert abs(m*100000-n)<1e-5;return n
def rect(x,y,w,h):return (x,y,x+w,y+h)
def box(f):
 x,y,w,h=map(grid,(f['x'],f['y'],f['width'],f['depth']))
 if f['rotation']%180==0:return (x,y,x+w,y+h)
 assert f['rotation']%180==90 and (w-h)%2==0
 return (x+(w-h)//2,y+(h-w)//2,x+(w+h)//2,y+(h+w)//2)
def overlap(a,b):return min(a[2],b[2])>max(a[0],b[0])and min(a[3],b[3])>max(a[1],b[1])
def distance(a,b):return math.hypot(max(a[0]-b[2],b[0]-a[2],0),max(a[1]-b[3],b[1]-a[3],0))/100
def mm(r):return [x/100 for x in r]
R={r['name']:rect(*map(grid,r['rectM']))for r in route_audit['routes']}
A={f['id']:box(f)for f in a['fixtures']};B={f['id']:box(f)for f in b['fixtures']}
parts=[rect(0,214000,105000,12000),rect(215000,214000,115000,12000),rect(324000,0,12000,220000)]
for boxes in (A,B):
 assert not [(i,j)for i,a1 in boxes.items()for j,b1 in boxes.items()if i<j and overlap(a1,b1)]
 assert not [(i,j)for i,a1 in boxes.items()for j,b1 in R.items()if overlap(a1,b1)]
 assert not [(i,j)for i,a1 in boxes.items()for j,b1 in enumerate(parts)if overlap(a1,b1)]
 assert all(7500<=r[0]<r[2]<=1072500 and 7500<=r[1]<r[3]<=952500 for r in boxes.values())
fa=A[f['id']];fb=B[f['id']];assert mm(fa)==[9450,5800,10193.5,6402] and mm(fb)==[9800,5800,10543.5,6402]
# Official plan top sheet: closed 50+600+93.5, open 50+600+612, identical rear tab end datum. 
# 227 from right cabinet side at full open pose; bound extends beyond 602 max closed envelope conservatively.
# A rot90 front +X, right-of-front -Y; B rot270 front -X, right-of-front +Y.
extra=51850;lat=22700
oa=(fa[0],fa[1]-lat,fa[2]+extra,fa[3])
ob=(fb[0]-extra,fb[1],fb[2],fb[3]+lat)
assert mm(oa)==[9450,5573,10712,6402]and mm(ob)==[9281.5,5800,10543.5,6629]
assert all(not overlap(oa,r)for k,r in A.items()if k!=f['id'])and all(not overlap(ob,r)for k,r in B.items()if k!=f['id'])
assert all(not overlap(oa,r)for r in R.values())and all(not overlap(ob,r)for r in R.values())
innerX=1072500;rightR=R['右側回遊'];assert (innerX-fa[2])/100==531.5 and (innerX-oa[2])/100==13
assert (innerX-fb[2])/100==181.5 and (ob[0]-rightR[2])/100==31.5
assert (fa[0]-rightR[2])/100==200 and (fb[0]-rightR[2])/100==550
# Simple door-line approach box: existing receiving door width1100 and interior stock door x1050..2150 do not establish a clear delivery route.
doors={o['id']:o for o in a['openings']};assert doors['opening-mart-receiving']['width']==1.1 and doors['opening-mart-receiving']['height']==2.2 and doors['opening-mart-stock']['width']==1.1
receive=rect(110000,7500,110000,206500)
receive_hits=[k for k,r in A.items()if overlap(r,receive)]
assert set(receive_hits)=={'fx-mart-stock','fx-mart-receiving-rack'}
candidate=(json.dumps(b,ensure_ascii=False,indent=2)+'\n').encode()
proof={'status':'PASS_INDEPENDENT_CLOSED_AND_DECLARED_OPEN_POSE_BOUND_SOURCE_ONLY','original':{'path':str(p.relative_to(ROOT)),'sha256':sha(raw),'bytes':len(raw)},'candidate':{'sha256':sha(candidate),'bytes':len(candidate),'onlyChanges':{'fixtureId':f['id'],'xM':[f['x'],g['x']],'rotationDeg':[90,270]},'reverseExactOriginalObject':True,'fixtures':21,'assets':10,'dimensionsAllExact':True,'allOtherFieldsExact':True,'noNewModelOrStock':True},'manufacturer':{'sourcePDF':m['officialSources'][0],'sourcePage':m['officialSources'][1],'archivedPDFSHA256':m['sourceFilesSHA256']['drawing.pdf'],'archiveSourceResearchSHA256':sha(mr),'drawingDate':'2025-03-28','drawingInternalModel':'MRS-060FWSR2-15 (PDF metadata heading R1 differs; internal sheet R2-15 and page SKU R2-15)','closedNominalMm':[600,650,1500],'closedNativeEnvelopeMm':[602,743.5,1500],'closedSharedRearTabDatumMm':[50,600,93.5],'openSameRearTabDatumMm':[50,600,612],'openAngleDeg':110,'openTotalDepthMm':1262,'openDeltaFromClosedMm':518.5,'openRightLateralFromBodySideMm':227,'lateralConservativeBound':'extend 227 beyond maximum closed 602 width, ~1mm conservative if body W600','powerSourceConflict':'drawing cooling667/667W vs product page6,667/667W; do not impute circuit load until verified','otherSourceFacts':{'supply':'single-phase100V','groundedReceptacle':'2-pole 15A125V','breakerA':15,'heatDischargeW':[1360,1580],'ambientC':[5,35],'rearAirDischarge':'drawing rear black exhaust arrow; exact installed free distance unknown','massKg':110,'ratedVolumeL':205,'coolingVolumeL':280}},'geometry':{'A_closedMm':mm(fa),'A_openPoseBoundMm':mm(oa),'A_frontDirection':'+X toward inner wall','A_closedFrontToWallMm':531.5,'A_openFrontToWallMm':13,'A_rightRouteRearSideGapMm':200,'B_closedMm':mm(fb),'B_openPoseBoundMm':mm(ob),'B_frontDirection':'-X toward right aisle','B_rearTabToInnerWallMm':181.5,'B_openPoseToRightRouteMm':31.5,'B_closedFrontToRightRouteMm':550,'B_lateralTowardIslandMm':227,'B_openBoundToIslandMm':distance(ob,B['fx-mart-island']),'B_openBoundToAdjacentSingleShelfMm':distance(ob,B['fx-mart-wall-single2']),'A_openBoundToAdjacentSingleShelfMm':distance(oa,A['fx-mart-wall-single2']),'closedFixturePairOverlapA_B':[0,0],'closedFixtureRouteOverlapA_B':[0,0],'openPoseBoundOtherFixtureOverlapA_B':[0,0],'openPoseBoundRouteOverlapA_B':[0,0],'routesMm':{k:mm(r)for k,r in R.items()},'straightReceivingDoorProjectionMm':mm(receive),'straightReceivingProjectionFixtureHits':receive_hits,'warning':'Open-pose rectangular reference, not actual swing trajectory or service space. Clear route width/proximity is not access or collision safety certification; actual user/body, hinge, frame, walls, power cable, heat, product/stock not modeled. Straight receiving projection hit is a planning concern only, no delivery-path feasibility conclusion.'},'notAssessed':['actual install rear ventilation, power/wiring/drain, vehicle/door/turns, load/anchoring, operating cold capacity or glass optical quality, actual door swing/safety/accessibility/fire/evacuation, actual UI/GLB. BL-040/054/055 requirements are not fulfilled by a layout change.']}
print(json.dumps({'candidate':candidate.decode(),'proof':proof},ensure_ascii=False))
