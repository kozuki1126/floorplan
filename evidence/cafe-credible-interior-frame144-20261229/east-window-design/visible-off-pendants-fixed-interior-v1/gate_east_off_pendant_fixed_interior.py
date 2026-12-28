#!/usr/bin/env python3
"""Separate fixed interior-only pendant static preflight; stable original + independent overlay BVHs. Combined route HOLD preserved. No lights/render."""
import argparse,hashlib,importlib.util,json,math,runpy,sys
from pathlib import Path
sys.dont_write_bytecode=True
import bpy
from mathutils import Vector
D=Path('/tmp');P=Path
H=lambda b:hashlib.sha256(b).hexdigest()
ANCHOR_METHOD='65832538d64e3474906edf1dc831fbc6867c4ea9feaaf21b6dd70d5b895bcb35'
ANCHOR='f24281933b0e34011be9e88fd9eba1f74fb3c834babc3edf6e7a214ae09cb2d1'
OLD_METHOD='f10c30bd3f217e950f68e74a3bc7b44f2c7f94ccd27e7528f17bfd2c175b117d'
OLD_ACTUAL='6dc30e9acd7ea56aa6086cb986c54ec389539135c7efa2cedd3bc3b1a460815c'
OLD_WARM_HOLD='d660561f712936505c5831c43686797c95e06d18722c7e2c61e6248eecf8b697'
PRIOR_CONTEXT_STILL='7d9b65c29ac143deed1c65dc4300bfcb4d18aacda3455a5d9147f10ae58ce143'
EPS=2e-5
def need(v,m):
 if not v:raise ValueError(m)
def exact(p,h):
 b=P(p).read_bytes();need(H(b)==h,'pin '+str(p));return b
def module(p,h):
 exact(p,h);spec=importlib.util.spec_from_file_location('exact_'+p.stem,p);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
def jd(p,h):return json.loads(exact(p,h))
def bbox(o):
 pts=[o.matrix_world@v.co for v in o.data.vertices];return [[min(p[k]for p in pts)for k in range(3)],[max(p[k]for p in pts)for k in range(3)]]
def positive_overlap(a,b):return all(min(a[1][k],b[1][k])-max(a[0][k],b[0][k])>EPS for k in range(3))
def same(a,b):
 return a is None and b is None or a is not None and b is not None and a['role']==b['role'] and abs(a['distanceM']-b['distanceM'])<=EPS and (Vector(a['pointM'])-Vector(b['pointM'])).length<=EPS
def source_ray(tree,role,base,e,d,l=100):
 return base.hit_summary(tree.ray_cast(e,d.normalized(),l),role)
def basis(p):
 e=Vector(p['blenderEyeM']);f=Vector(p['blenderForward']).normalized();u=Vector(p['blenderUp']).normalized();r=f.cross(u).normalized();return e,f,u,r
def camera_checks(name,e,f,u,r,oldTree,oldRole,newTree,newRole,base,refs,add,legacy):
 nearest=[float(t.find_nearest(e)[3])for t in (oldTree,newTree)]
 need(min(nearest)>=.23,'camera near surface '+name)
 for t in (oldTree,newTree):
  need(all(t.ray_cast(e,(f+r*x*.75+u*y*.75*9/16).normalized(),.35)[0]is None for x,y in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]),'camera near5 '+name)
 visible=[];bounds=[];hits=[]
 for ref in refs:
  i=ref['referenceId'];group=[o for o in add if o['cgReferenceId']==i];pts=[o.matrix_world@v.co-e for o in group for v in o.data.vertices];depth=[d.dot(f)for d in pts];xy=[[d.dot(r)/(z*.75),d.dot(u)/(z*.75*9/16)]for d,z in zip(pts,depth)if z>.05]
  b=[min(v[k]for v in xy)for k in (0,1)]+[max(v[k]for v in xy)for k in (0,1)]if xy else None
  full=bool(b and min(depth)>.05 and min(b[:2])>=-.95 and max(b[2:])<=.95)
  bounds.append({'referenceId':i,'wholeNdcBounds':b,'minDepthM':min(depth),'wholeWithinMargin':full})
  if full:
   visible.append(i);x,y,_=ref['planMmFL']
   for role,fl in [('Globe_Opal_Closed_OFF',1865),('Cord_White_OD6_Reference',2300),('Flange_White_95mm_Reference',2690)]:
    d=legacy.V([x,y,fl])-e;h=source_ray(newTree,newRole,base,e,d,d.length+.02)
    need(h and h['role']['sourceId']==i and h['role']['sourceProps']['cgReferenceRole']==role,'camera actual source role '+name+' '+i+' '+role)
    hits.append({'referenceId':i,'role':role,'hit':h})
 return {'camera':name,'nearestA0BM':nearest,'near5BothClear':True,'fullReferences':visible,'bounds':bounds,'sourceRoleFirstHits':hits,'fullRoleWitnessCount':len(hits),'geometryOnlyNotRaster':True}
class RoleAdapter:
 def __init__(self,base):self.base=base
 def __getattr__(self,k):return getattr(self.base,k)
 def object_role(self,o):
  if o.get('cgReferenceId'):
   i=o['cgReferenceId'];return {'object':o.name,'ancestorNames':[o.name],'sourceProps':{'cgReferenceId':i,'cgReferenceRole':o['cgReferenceRole'],'sourceOff':True,'nativeRegistered':False},'role':'cg-off-pendant-reference','sourceId':i}
  return self.base.object_role(o)
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--out',required=True,type=P);a=ap.parse_args(sys.argv[sys.argv.index('--')+1:]);need(a.out.parent==D and a.out.resolve()==a.out and not a.out.exists(),'fresh output')
 r={'terminal':'HOLD_EAST_OFF_PENDANT_FIXED_INTERIOR_STATIC','scope':'separate fixed frame144 interior-only explicit fictional CG OFF geometry, stable native BVH plus separate overlay nearest, with independent combined target ray witnesses. Exterior combined strict route HOLD retained, no route admission. No camera/light objects/render.','rendererAdmission':False,'qualityAdmission':False,'nativeAdmission':False,'packageAdmission':False,'videoAdmission':False};restore=None;added=[]
 try:
  h=module(D/'gate_east_light_anchors.py',ANCHOR_METHOD);g,route,base,j,mapping,imported,restore,fp0=h.prepare()
  anchor=jd(D/'east-court-light-anchors-v1.json',ANCHOR);current,adj,light,pf,prior,hb,pane=h.anchor_check(g,route,base,j,mapping,imported);need(current=={k:v for k,v in anchor.items()if k!='A1Exact'},'exact prior rig anchor evidence, no actual lights')
  ctx=g.module(D/'realize_east_context.py',g.CONTEXT_METHOD);oldsite,newsite,ctxr=ctx.realize(imported,base,D/'cafe-cinematic48-SITE3-source/descriptor.json',D/'cafe-cinematic48-SITE3-render-actual/context-geometry.json',D/'east-court-context-source-v1.json');need(ctxr==route['context'],'current exact court')
  sceneSource=imported+oldsite+newsite;original=base.digest(imported);oldfp=base.digest(oldsite);newfp=base.digest(newsite);supp=light.supplemental(sceneSource)
  t0,role0,n0,o0=g.geometry(sceneSource,base,pane);need((n0,o0)==(190800,987),'current native/context roster')
  oldHold=jd(D/'east-court-off-pendant-static-v2.json','cf063baa64d1b598ff82e3b035fe5397f531d0c185ec2ce88436f65050c0adeb');diag=jd(D/'east-court-off-pendant-grid-diagnostic-v1.json','4d384a921aedc96f6c5338cb431b6abac195f6975fc397bb05b1e55fa7064605');need(oldHold['terminal']=='HOLD_EAST_OFF_PENDANT_STATIC'and diag['terminal']=='HOLD_EAST_OFF_PENDANT_STATIC'and diag['firstUnexpectedGridRay']['independentOffReferenceOnly'] is None and diag['firstUnexpectedGridRay']['frame']==26,'original exterior route HOLD exact, source tie proof');r['originalCombinedRouteHoldPreserved']=True;r['routeAdmission']=False
  old=module(D/'cafe-p0-dining-pendant-static-v2-source/probe-dining-cg-reference-v2.py',OLD_METHOD);previous=jd(D/'cafe-p0-dining-pendant-static-v2-actual.json',OLD_ACTUAL);warm=jd(D/'cafe-p0-dining-pendant-still-v2-actual-review.json',OLD_WARM_HOLD)
  need(previous['terminal']=='PASS_DINING_CG_REFERENCE_ACTUAL_STATIC_ONLY' and warm['terminal']=='HOLD_DINING_LOCAL_CG_WARM_LIGHT_STRICT','prior geometry PASS / warm actual HOLD')
  refs=jd(D/'cafe-p0-dining-pendant-source/cafe-p0-dining-pendant.cg-reference.json',old.SIDE)['references'];need(len(refs)==4,'original explicit OFF references')
  srcpath=D/'slb15081w-static-off-v010-actual/slb15081w-drop-1000-off-near.glb';exact(srcpath,old.MODEL)
  raw=jd(D/'slb15081w-static-off-v010-raw-audit.json',old.MODELRAW);studio=jd(D/'slb15081w-static-off-v010-studio-v3-actual/receipt.json',old.STUDIO);review=jd(D/'slb15081w-static-off-v010-studio-v3-pixel-review.json',old.STUDIOREV)
  need(raw['terminal']=='PENDANT_OFF_RAW_GEOMETRY_REFERENCE_PASS_ONLY'and studio['sourceGlbSha']==old.MODEL and review['terminal']=='PENDANT_OFF_LOCAL_STUDIO_READABILITY_REFERENCE_PASS_ONLY'and review['registration']is False and review['appearanceAdmission']is False,'official source OFF only')
  helper=module(D/'cafe-p0-ceil1-bvh-source/probe-ceil1-import-camera.py',old.HELPER);generator=D/'slb15081w-static-off-source-prereg/generate-pendant.py';exact(generator,old.GEN);src=runpy.run_path(str(generator))['build'](1000,'near')
  doc=jd(D/'cafe-east-court-v1.floorplan.json',g.NATIVE);oldDoc=jd(D/'cafe-p0-ceil1-xfx3-native-source/cafe-P0-CEIL1-XFX3-off-reference.floorplan.json',old.NATIVE)
  need(doc['fixtures']==oldDoc['fixtures'] and doc['ceilings']==oldDoc['ceilings']and doc['assets']==oldDoc['assets'],'native 34 tables/ceiling/assets literal exact')
  non=jd(D/'east-court-raw-nontarget.json',g.NONTARGET_RECEIPT);need(len(non['exact35Subtrees'])==35 and non['bSha']==g.RAW,'raw fixture/ceiling subtrees exact')
  fixtures={f['id']:f for f in doc['fixtures']};ceilings={x['id']:x for x in doc['ceilings']}
  records=[];r['priorRoleComparisonDiagnostics']=[];sigs={};oldby={x['referenceId']:x for x in previous['import']['references']}
  for ref in refs:
   f=fixtures[ref['sourceTableId']];ce=ceilings[ref['sourceCeilingId']];x,y,z=ref['planMmFL']
   need(ref['nativeRegistered']is False and ref['installationVerified']is False and ref['state']=='original-static-off-unregistered-reference-only' and round(1000*(f['x']+f['width']/2))==x and round(1000*(f['y']+f['depth']/2))==y and round(f['height']*1000)==750 and round(ce['elevation']*1000)==2740 and z==1740 and ref['overallDropMm']==1000,'explicit exact table/ceiling anchor')
   group,rows=old.import_pendant(srcpath,src,sigs,helper,ref);added.extend(group);need(sum(v['triangles']for v in rows.values())==2624,'each exact 2624tri')
   for k,v in rows.items():
    pv=oldby[ref['referenceId']]['rows'][k];sameTri=v['triangles']==pv['triangles'];sameShader=g.canon(v['shaderStructure'])==g.canon(pv['shaderStructure']);boundDelta=max(abs(x-y)for a,b in zip(v['worldBoundsM'],pv['worldBoundsM'])for x,y in zip(a,b));r['priorRoleComparisonDiagnostics'].append({'referenceId':ref['referenceId'],'role':k,'actualTriangles':v['triangles'],'priorTriangles':pv['triangles'],'actualShaderCanonicalSha256':H(g.canon(v['shaderStructure'])),'priorShaderCanonicalSha256':H(g.canon(pv['shaderStructure'])),'shaderCanonicalExact':sameShader,'maxBoundsDeltaM':boundDelta,'sameTriangles':sameTri});need(sameTri and sameShader and boundDelta<=EPS,'prior asset role bounds/material exact')
   records.append({'referenceId':ref['referenceId'],'sourceTableId':ref['sourceTableId'],'sourceCeilingId':ref['sourceCeilingId'],'rows':rows})
  need(len(added)==12 and not any(o.type in ('LIGHT','CAMERA')for o in bpy.context.scene.objects),'12 OFF visible meshes only')
  originalMesh=[(o,bbox(o))for o in sceneSource if o.type=='MESH'and len(o.data.vertices)]
  collisions=[]
  for q in added:
   b=bbox(q)
   for o,z in originalMesh:
    if positive_overlap(b,z):collisions.append([q.name,o.name])
   for o in added:
    if o['cgReferenceId']!=q['cgReferenceId']and positive_overlap(b,bbox(o)):collisions.append([q.name,o.name])
  need(not collisions,'actual source/reference positive AABB overlap')
  adapter=RoleAdapter(base);t1,role1,n1,o1=g.geometry(sceneSource+added,adapter,pane);need((n1,o1)==(201296,999),'combined exact 10496 triangles/12 mesh delta')
  r['import']={'nativeAndContextTriangles':n0,'combinedTriangles':n1,'addedMeshes':12,'references':records,'positiveAabbOverlaps':collisions,'actualNoLightsOrCamera':True}
  # Fresh exact East plan route and hard cuts. No old accepted-route inheritance.
  scripts=P('/workspace/scratch/ccdb7c42ce26/east-court-native-proof-1239-private/scripts')
  for k,pin in g.PINS.items():exact(scripts/k,pin)
  sys.path.insert(0,str(scripts));import walkthrough_camera_math_v1 as c
  sr=exact(D/'cafe-east-court-v1-cinematic-11s.floorplan-walkthrough.json',g.SIDE)
  poses=c.audit(exact(D/'cafe-east-court-v1.floorplan.json',g.NATIVE),exact(D/'cafe-east-court-native-proof-v1/canonical-native.json',g.CANON),sr,g.NATIVE,g.CANON,g.SIDE);frames=poses['frames'];need(poses['poseSetSha256']==route['cameraSource']['poseSetSha256']and poses['framesSha256']==route['cameraSource']['framesSha256'],'current pose lineage')
  tp,rp,np_,op=g.geometry(added,adapter,pane);need((np_,op)==(10496,12),'independent separate OFF-only geometry')
  def arbitrate(e,d,l=100):
   aa=source_ray(t0,role0,base,e,d,l);bb=source_ray(tp,rp,base,e,d,l)
   if aa and bb:
    need(abs(aa['distanceM']-bb['distanceM'])>EPS,'ambiguous native/pendant distance; fixed interior HOLD')
    return bb if bb['distanceM']<aa['distanceM'] else aa
   return bb or aa
  def controlled(e,d,l=100):
   stable=arbitrate(e,d,l);actual=source_ray(t1,role1,base,e,d,l)
   need(same(stable,actual),'fixed interior target independent stable/combined ray disagreement')
   return stable
  # Only frame144 relevant explicit source target rays, no claim about exterior/full route.
  tableRows=[]
  for q in route['target60']:
   if q['frame']!=144:continue
   eye=Vector(frames[144]['blenderEyeM']);pt=Vector(q['referencePoint']);bb=controlled(eye,pt-eye,(pt-eye).length+.03)
   need(same(q['actualNewSource']['new-court']['hit'],bb),'fixed frame144 native table source preserved')
   tableRows.append({'sourceTarget':q['target'],'pointM':q['referencePoint'],'hit':bb})
  need(len(tableRows)==10,'10 exact fixed frame144 native table rays');r['nativeTableRays10']=tableRows
  still=jd(D/'east-court-context-stills-v1/receipt.json',PRIOR_CONTEXT_STILL);e,f,u,right=basis(frames[144]);need(still['pose']==frames[144],'fixed context image camera')
  count=0;windowRows=[]
  for q in still['fixedPreRenderLowresMasks']:
   if not q['eligible']:continue
   for zz in q['samples']:
    x,y=zz['xy'];d=(f+right*((x+.5)/320-1)*.75+u*(1-(y+.5)/180)*.75*9/16).normalized();h0=controlled(e,d);need(same(h0,zz['B']['first']),'existing native pane first hit')
    h1=controlled(Vector(h0['pointM'])+d*EPS,d,100-h0['distanceM']);need(same(h1,zz['B']['exit']),'existing native pane exit hit')
    h2=controlled(Vector(h1['pointM'])+d*EPS,d,100-h0['distanceM']-h1['distanceM']);need(same(h2,zz['B']['next']),'existing source courtyard next hit');count+=1
    windowRows.append({'xy':[x,y],'pane':q['nativePane'],'contextRole':q['contextRole'],'first':h0,'exit':h1,'next':h2})
  need(count==45,'all fixed window 45 actual stable/combined rays retained');r['existingWindowStraightRays45']=windowRows
  # All four reference geometry receiving roles and ceiling underside: 5 actual rays per anchor.
  anchors=[]
  for ref in refs:
   i=ref['referenceId'];x,y,z=ref['planMmFL'];center=old.V([x,y,1739])
   for dx,dy in [(0,0),(-60,0),(60,0),(0,-60),(0,60)]:
    p=old.V([x+dx,y+dy,1739]);up=source_ray(t1,role1,base,p,Vector((0,0,1)),.12);dn=source_ray(t1,role1,base,p,Vector((0,0,-1)),2)
    need(up and up['role']['sourceId']==i and up['role']['sourceProps']['cgReferenceRole']=='Globe_Opal_Closed_OFF' and up['distanceM']>.0009 and dn and dn['role']['sourceId']==ref['sourceTableId']and abs(dn['distanceM']-.989)<=EPS,'own OFF globe and native FL750 table receiver')
    ce=source_ray(t0,role0,base,old.V([x+dx,y+dy,2739]),Vector((0,0,1)),.12)
    need(ce and ce['role']['sourceId']==ref['sourceCeilingId'] and abs(ce['distanceM']-.001)<=EPS,'actual source ceiling FL2740 underside')
    anchors.append({'referenceId':i,'samplePlanMmFL':[x+dx,y+dy,1739],'globe':up,'table':dn,'ceilingUnderside':ce})
  need(len(anchors)==20,'20 geometry anchors');r['anchors']=anchors
  k=camera_checks('fixed-East-frame144',e,f,u,right,t0,role0,t1,role1,base,refs,added,old);need(len(k['fullReferences'])>=2 and k['fullRoleWitnessCount']>=6,'current fixed camera at least two complete visible references');r['fixedFrame144']=k
  # Predeclare actual 3x3 globe interior image patches from source geometry only, before any image B.
  imagePatches=[];qual=[]
  for ref in refs:
   i=ref['referenceId'];x,y,_=ref['planMmFL'];q=old.V([x,y,1865]);v=q-e;depth=v.dot(f)
   if depth<=.05:continue
   cx=round(320*(1+v.dot(right)/(depth*.75))-.5);cy=round(180*(1-v.dot(u)/(depth*.75*9/16))-.5)
   if not(1<=cx<639 and 1<=cy<359):continue
   rr=[]
   for yy in range(cy-1,cy+2):
    for xx in range(cx-1,cx+2):
     dr=(f+right*((xx+.5)/320-1)*.75+u*(1-(yy+.5)/180)*.75*9/16).normalized();aa=source_ray(t0,role0,base,e,dr);bb=controlled(e,dr)
     ok=bool(aa and bb and bb['role']['sourceId']==i and bb['role']['sourceProps'].get('cgReferenceRole')=='Globe_Opal_Closed_OFF'and aa['distanceM']>bb['distanceM']+EPS)
     rr.append({'xy':[xx,yy],'A0':aa,'B':bb,'eligible':ok})
   ok=i in k['fullReferences'] and all(z['eligible']for z in rr);imagePatches.append({'referenceId':i,'center':[cx,cy],'completeInFrame':i in k['fullReferences'],'qualified':ok,'rays':rr})
   if ok:qual.append(i)
  need(len(qual)>=2,'at least two full visible globe pure 3x3 actual patches')
  r['predeclaredGlobeRasterPatches']=imagePatches;r['qualifiedGlobeReferences']=qual
  r['futurePixelGate']={'scope':'separate fixed frame144 actual still only; no route admission; original strict exterior HOLD retained','sourceA0PriorRawDecodedSHA256':'9b1bc8664b79b2802557a274149cb27038373ca17ce43774983a12a0db500c75','A0A1DecodedExactRequired':True,'allQualifiedGlobePatchMedianMaxChannelDeltaMinDN':8,'allQualifiedGlobeNewNearWhiteMaxFraction':1/3,'allFiveFrozenWindowPatchesMedianAbsLumaDeltaMaxDN':6,'allFiveFrozenWindowPatchesMeanRGBDeltaMaxDN':6,'noNewWindowNearWhiteFractionMax':1/3,'sourceAndLightingExact':True,'wholeFrameChangedPixelsDescriptiveOnly':'OFF geometry may cast physical/indirect changes, no all-outside exact B claim','wholeCGQualityAdmission':False}
  need(base.digest(imported)==original==route['context']['sourceFingerprint'] and base.digest(oldsite)==oldfp and base.digest(newsite)==newfp and light.supplemental(sceneSource)==supp and not any(o.type in ('LIGHT','CAMERA')for o in bpy.context.scene.objects),'all native/context source exact; no lights or camera')
  # Remove exact added references only, retain private pane rollback responsibility.
  for o in added:bpy.data.objects.remove(o,do_unlink=True)
  added=[];bpy.context.view_layer.update();need(base.digest(imported)==original and base.digest(oldsite)==oldfp and base.digest(newsite)==newfp and light.supplemental(sceneSource)==supp,'OFF overlay rollback exact')
  r['overlayRollbackExact']=True;r['terminal']='EAST_COURT_OFF_PENDANT_FIXED_INTERIOR_STATIC_ONLY'
 except Exception as e:r['error']=str(e)
 finally:
  for o in added:
   try:bpy.data.objects.remove(o,do_unlink=True)
   except Exception as e:r['cleanupError']=str(e)
  if restore is not None:
   try:restore();need(base.digest(imported)==fp0,'private pane rollback exact');r['privatePaneA1Exact']=True
   except Exception as e:r['rollbackError']=str(e);r['terminal']='HOLD_EAST_OFF_PENDANT_FIXED_INTERIOR_STATIC'
 with a.out.open('x')as f:json.dump(r,f,indent=2,allow_nan=False);f.write('\n')
 print(r['terminal']);return 0 if r['terminal']=='EAST_COURT_OFF_PENDANT_STATIC_GEOMETRY_ROUTE_VISIBILITY_PASS_ONLY'else 2
if __name__=='__main__':raise SystemExit(main())
