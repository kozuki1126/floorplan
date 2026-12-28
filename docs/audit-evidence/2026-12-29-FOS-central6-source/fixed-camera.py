#!/usr/bin/env python3
"""Fixed source camera and explicit old source-light witness builder; run only after strict raw A0/B/A1."""
import ast,hashlib,json,struct,collections,sys
from pathlib import Path as P
import numpy as np
H=lambda b:hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
d=P(sys.argv[1]);proof=P(sys.argv[2]);expected=sys.argv[3];out=P(sys.argv[4]);need(out.parent==P('/tmp')and not out.exists(),'fresh camera output')
rawProof=proof.read_bytes();need(H(rawProof)==expected,'strict raw proof exact SHA')
pr=json.loads(rawProof);need(pr['terminal']=='LOCALMART_FOS6_RAW_A0_B_A1_STRICT_REFERENCE_PASS_ONLY'and pr['all27FixtureRawSubtreesExact']and pr['allRemainingRawGraphExact']and len(pr['customSix'])==6 and pr['sourceXfxOff'],'strict raw terminal')
driver=P('/tmp/render_industry_source_stills_hibiki.py').read_bytes();need(H(driver)=='7987daac13deb5caf08f4a6aff2ebd27ad510ebfd543e7c95ffa13ff32776ad8','exact raw parser source')
ctx=dict(np=np,json=json,struct=struct,collections=collections,need=need,bounds=lambda v:[v.min(axis=0).tolist(),v.max(axis=0).tolist()],EPS=2e-5)
exec(compile(ast.Module(body=[x for x in ast.parse(driver.decode()).body if isinstance(x,ast.FunctionDef) and x.name in ('quat','localmat','owner_props','glb_raw','raw_ray')],type_ignores=[]),'source-raw','exec'),ctx)
oldP=P('/tmp/localmart-xfx12-actor-plan-v2.json').read_bytes();need(H(oldP)=='f51b341a57096f7065be31a6d2a7fad782aa27b0755f4dab1c5dd36e54a0f094','prior source rig and actors exact')
old=json.loads(oldP);need(len(old['xfxActors'])==12 and len(old['lighting']['areaLights'])==3,'exact old explicit actor roster')
world=lambda p:np.array([p[0]/1000-5.4,4.8-p[1]/1000,p[2]/1000])
eye=[5213,8500,1620];aim=[5213,4300,900];lens=24;e=world(eye);f=world(aim)-e;f/=np.linalg.norm(f);right=np.cross(f,[0,0,1]);right/=np.linalg.norm(right);up=np.cross(right,f);scale=18/lens
ids=[f'fx-mart-gondola{i}-{j}'for i in(1,2)for j in(1,2,3)]
centers=[(x,y)for x in(3638,6788)for y in(3613,4913,6213)]
out.mkdir();report={'terminal':'HOLD_FIXED_FOS6_CAMERA','strictRawProofSha256':expected,'fixedEyePlanMmFL':eye,'fixedAimPlanMmFL':aim,'lensMm':lens,'arms':[],'noRouteOrPhysicalAdmission':True}
save=lambda: (out/'camera-preflight.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
save()
try:
 for arm in('A0','B','A1'):
  p=d/arm;rb=(p/'receipt.json').read_bytes();r=json.loads(rb);raw=(p/'offline-diagnostic.glb').read_bytes();b=arm=='B';ntri=99710 if b else 103406
  need(pr['arms'][arm]['rawSha256']==H(raw)and pr['arms'][arm]['rawReceiptSha256']==H(rb)and r['terminal']=='LOCALMART_1255_FOS6_RAW_ARM_REFERENCE_PASS_ONLY'and r['arm']==arm,'exact actual raw arm')
  native=P('/tmp/localmart-fos6-variant-v1.floorplan.json'if b else'/tmp/localmart-xfx12-industry-1255.floorplan.json').read_bytes();need(H(native)==r['nativeSha'] and H((p/'canonical-source.json').read_bytes())==r['canonicalSha'],'source exact actual')
  j,n,t,l,pts=ctx['glb_raw'](raw);need(len(t)==ntri and sum(v['lineSegments']for v in n.values())==48,'raw source total')
  near=[ctx['raw_ray'](t,l,e,f+x*scale*right+y*scale*9/16*up,.35)for x,y in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]]
  need(all(x is None for x in near),'near5 clear '+arm)
  targets=[]
  for i,id in enumerate(ids):
   cx,cy=centers[i];side=1 if i<3 else -1
   points=[(cx+side*440,cy-500,108),(cx+side*390,cy-500,658),(cx+side*390,cy-500,1208)] if b else [(cx+side*4,cy-500,z)for z in(200,650,1100)]
   for k,point in enumerate(points):
    delta=world(point)-e;dist=np.linalg.norm(delta);den=float(delta@f);need(den>0,'target camera in front')
    ndc=[float(delta@right)/den/scale,float(delta@up)/den/(scale*9/16)];need(max(abs(v)for v in ndc)<.97,'source target in-frame '+arm+' '+id)
    q=ctx['raw_ray'](t,l,e,delta,dist+.03);need(q and q['uniqueSourceOwner']==id and np.linalg.norm(np.asarray(q['pointM'])-world(point))<2e-5,'actual target first hit exact '+arm+' '+id+' '+str(point))
    targets.append({'ownerId':id,'pointPlanMmFL':list(point),'rawFirstHit':q,'ndc':ndc,'sourceRole':'B stage/upper rail reference'if b else'A old board reference'})
  need(len(targets)==18 and set(x['ownerId']for x in targets)==set(ids),'all six source-owner target witnesses')
  # Pre-render same fixed grid. Diagnostic mask is coarse owner attribution, not a segmentation image.
  grid=[];mask=collections.Counter()
  for y in np.linspace(-.9,.9,9):
   for x in np.linspace(-.9,.9,13):
    hit=ctx['raw_ray'](t,l,e,f+float(x)*scale*right+float(y)*scale*9/16*up)
    grid.append({'ndc':[float(x),float(y)],'rawFirstHit':hit})
    mask[(hit.get('uniqueSourceOwner')or'AMBIGUOUS')if hit else'NO_HIT']+=1
  actors=[]
  for a in old['xfxActors']:
   owner=a['sourceOwnerId'];need(len(t[l==owner])==1392,'source native OFF actor ownership')
   witnesses=[]
   for w in a['witnesses']:
    q=np.array(w['positionWorldM']);u=ctx['raw_ray'](t,l,q,[0,0,1],.01);dn=ctx['raw_ray'](t,l,q,[0,0,-1],3.)
    need(u and u['uniqueSourceOwner']==owner and abs(u['pointM'][2]-2.59)<2e-5 and dn and dn['distanceM']>.01,'source current actor diffuser/receiver witness '+arm+' '+owner)
    witnesses.append({'offsetMm':w['offsetMm'],'positionWorldM':w['positionWorldM'],'up':u,'down':dn})
   actors.append({**a,'witnesses':witnesses})
  # Per-arm extract references exact same strict three-arm audit; no independent claims fabricated.
  ir={'terminal':'LOCALMART_FOS6_RAW_ARM_FROM_STRICT_GRAPH_PASS_ONLY','arm':arm,'sourceRawSha':H(raw),'sourceNativeSha':r['nativeSha'],'canonicalSha':r['canonicalSha'],'physicalTriangles':ntri,'sourceRawReceiptSha':H(rb),'strictRawGraphProofSha':expected,'all27NonTargetExact':True,'sourceXfxOff':True}
  ib=(json.dumps(ir,ensure_ascii=False,indent=2)+'\n').encode();(out/(arm+'-independent.json')).write_bytes(ib)
  shot={'id':'LOCALMART-central-six-reference','label':'Fixed customer central aisle; both rows of full-source FOS reference or original bare KZ', 'levelId':'level_ground','eyePlanMmFL':eye,'aimPlanMmFL':aim,'lensMm':lens,'sourceCameraContext':'same fixed camera all arms; no walking route or real installed claim','targets':targets}
  cam={'terminal':'LOCALMART_FOS6_FIXED_SOURCE_CAMERA_OWNER_WITNESSES_ONLY','arm':arm,'sourceRawSha':H(raw),'sourceIndependentReceiptSha':H(ib),'eyePlanMmFL':eye,'targetPlanMmFL':aim,'lensMm':lens,'shots':[shot],'allShotsExact':True,'rawNear5':near,'maskGrid':grid,'maskOwnerCounts':dict(mask),'actors':actors,'noRoutePhotometrySafetyAdmission':True}
  cb=(json.dumps(cam,ensure_ascii=False,indent=2)+'\n').encode();(out/(arm+'-camera.json')).write_bytes(cb)
  plan={'schema':'industry-source-bound-still-plan-v1','sourceAuthority':'fictional-native-reference-only','projectId':'fiction-localmart','fixtureCount':33,'expectedRawTriangleCount':ntri,'arm':arm,'source':{'nativeSha256':r['nativeSha'],'canonicalSha256':r['canonicalSha'],'glbSha256':H(raw),'rawReceiptSha256':H(rb),'expectedRawTerminal':r['terminal'],'sourceInventory':r['sourceInventory'],'independentRaw':{'sha256':H(ib),'terminal':ir['terminal'],'canonicalField':'canonicalSha'},'cameraProof':{'sha256':H(cb),'terminal':cam['terminal'],'allShotsExact':True}},'shots':[{**shot,'targets':[{'ownerId':q['ownerId'],'pointPlanMmFL':q['pointPlanMmFL']}for q in targets]}],'lighting':old['lighting'],'profile':old['profile'],'xfxActors':actors,'limitations':['Same 12 explicit analytic CG-only source-linked actors ON for A0/B/A1 plus original external3. All native lights remain OFF. No stock/props/sign overlay; private source asset comparison only. No source physical installation, walking, load, IES/lux, budget or product appearance certification.']}
  pb=(json.dumps(plan,ensure_ascii=False,indent=2)+'\n').encode();(out/(arm+'-plan.json')).write_bytes(pb)
  report['arms'].append({'arm':arm,'planSHA':H(pb),'cameraSHA':H(cb),'independentSHA':H(ib),'sourceRawSHA':H(raw),'ownerTargets':len(targets),'near5Clear':True,'maskOwnerCounts':dict(mask),'actorWitnesses':36,'sourceNativeSha':r['nativeSha']});save()
 report['terminal']='LOCALMART_FOS6_FIXED_CAMERA_ALL3_SOURCE_RAYS_PASS_ONLY';save()
except Exception as exc:report['error']=str(exc);save();raise
print(report['terminal'])
