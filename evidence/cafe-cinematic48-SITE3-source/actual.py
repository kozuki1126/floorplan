"""Root-gated actual SITE3 diagnostic only. No app/source edits or video."""
import pathlib,hashlib,json,os,ast,sys,importlib.util,math,time
D=pathlib.Path(__file__).parent;P=pathlib.Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
OR=P('/tmp/cafe-xfx3-cinematic264-stills-v1/xfx3_cinematic264_representative_stills.py')
assert H(OR)=='ddcac02ced675b63f3593a3f9d35aa4559cdb2b7a32007c837f0237b287c14ae'
assert H(D/'context.py')=='e589c4efded69a7bccfaf8021d430752b6e9d841dd475fac751ea64994ee2439'
assert H(D/'static.json')=='f356c2012981cad86d479cec1a96164f68894dd2728149555f7979fd802038fe'
OLD_HOLD=P('/tmp/cafe-cinematic48-SITE2-probe-actual/context-geometry.json');assert H(OLD_HOLD)=='438ceff42fcf8a1b5a9914565f5504ae00d6a60b2b15c69b90b6a1373edab26a'
oldhold=json.loads(OLD_HOLD.read_text());assert oldhold['terminal']=='HOLD_SITE2_ACTUAL_CONTEXT_GEOMETRY' and len(oldhold['forbiddenOcclusion'])==154 and [k for k,v in oldhold['gates'].items()if not v]==['noForbiddenOcclusion']
MODE=os.environ['SITE3_MODE'];assert MODE in ('probe','render')
def runner(a,o,rp,adj,cin,g,fresh,base,imported,poses,scene,cam,guard,camera_state,site_objs,ledger):
 import bpy
 from mathutils import Vector
 from mathutils.bvhtree import BVHTree
 spec=importlib.util.spec_from_file_location('site3_context',D/'context.py');ctx=importlib.util.module_from_spec(spec);spec.loader.exec_module(ctx)
 from collections import Counter
 expected='32673ce4b56e8580a563ae0eaafa89a3cf5cf7852b99612ca4ee64afd22b12e1';historical=P('/tmp/cafe-xfx3-cinematic264-stills-v1/frame48-checkpoint');oldpng=historical/'candidate-frame-000048.png';oldr=json.loads((historical/'receipt-checkpoint.json').read_text());assert H(oldpng)=='186745b38d7915b38a105e3f30e5d02a74f5a452a4da980cca66b84fe366281e'and oldr['frames'][0]['png']['fileSha256']==H(oldpng)
 assert o['priorReferenceRig']==oldr['priorReferenceRig'] and o['settings']==oldr['settings'] and o['importedFingerprint']==expected
 p=poses['frames'][48];actual=adj.set_camera(scene,cam,p);assert actual==oldr['frames'][0]['actualCamera'];guard();camera_fixed=camera_state()
 def tree(objects):
  verts=[];tris=[];roles=[]
  for q in objects:
   if q.type!='MESH':continue
   idx=len(verts);verts.extend(tuple(q.matrix_world@v.co)for v in q.data.vertices);q.data.calc_loop_triangles();r=base.object_role(q) if not q.get('presentationContextOnly') else {'object':q.name,'role':'presentation-context','sourceRole':q['sourceRole'],'sourceId':None,'sourceProps':{}}
   for t in q.data.loop_triangles:tris.append(tuple(idx+i for i in t.vertices));roles.append(r)
  return BVHTree.FromPolygons(verts,tris,all_triangles=True),roles,len(tris)
 sb,sr,sn=tree(imported);assert sn==191222
 def cat(r):
  if r is None:return 'none'
  p=r.get('sourceProps',{})
  if r.get('role')=='presentation-context':return r['sourceRole']
  if p.get('facadeRole')in ('signage-glyph','signage-glyph-return','sign-band','sign-reveal'):return 'sign'
  if r.get('sourceId')=='opening-fictional-cafe-morning-light-entry' or p.get('sourceOpeningId')=='opening-fictional-cafe-morning-light-entry':return 'entry'
  if r.get('role')=='glazing' or p.get('facadeRole')=='glazing':return 'glazing'
  if r.get('object')=='Shell_Floor':return 'floor'
  return 'other'
 def cast(b,r,e,d,maxdist=1000):
  q,n,i,t=b.ray_cast(e,d,maxdist)
  return None if q is None else {'p':list(map(float,q)),'distance':float(t),'owner':r[i]}
 def attach():
  objs,rec=ctx.realize(imported,base);site_objs.extend(objs);guard();return objs,rec,base.digest(objs)
 def detach():
  mats=[];meshes=[]
  for q in list(site_objs):
   meshes.append(q.data);mats.extend(x.material for x in q.material_slots);bpy.data.objects.remove(q,do_unlink=True)
  site_objs.clear()
  for m in meshes:assert m.users==0;bpy.data.meshes.remove(m)
  for m in mats:assert m.users==0;bpy.data.materials.remove(m)
  c=bpy.data.collections.get('CINE48_SITE3_FICTIONAL_CG_ONLY');assert c and len(c.objects)==0;bpy.data.collections.remove(c)
  bpy.context.view_layer.update();guard()
 def geometry(rec,fp):
  cb,cr,cn=tree(site_objs);bb,br,bn=tree(imported+site_objs);assert cn==90 and bn==191312
  eye=Vector(p['blenderEyeM']);f=Vector(p['blenderForward']).normalized();u=Vector(p['blenderUp']).normalized();right=f.cross(u).normalized();hf=math.tan(math.radians(p['lens']['horizontalFovDeg'])/2);vf=math.tan(math.radians(p['lens']['verticalFovDeg'])/2)
  oldForbidden={tuple(q['xy']):q for q in oldhold['forbiddenOcclusion']};resolved=[];oldRayIssues=[]
  sourceCounts=Counter();contextCounts=Counter();allowed=[];forbidden=[];combinedIssues=[];foreground=[];targets={k:[]for k in ('sign','entry','glazing')}
  for y in range(90):
   for x in range(160):
    d=(f+right*((x+.5)/80-1)*hf+u*(1-(y+.5)/45)*vf).normalized();s=cast(sb,sr,eye,d);c=cast(cb,cr,eye,d);b=cast(bb,br,eye,d);role=cat(s['owner'])if s else 'none';sourceCounts[role]+=1
    nearer=c is not None and (s is None or c['distance']<s['distance']-2e-5)
    if (x,y) in oldForbidden:
     old=oldForbidden[x,y]['source'];same=s is not None and s['owner']['object']==old['owner']['object']=='Shell_Floor' and abs(s['distance']-old['distance'])<=2e-5 and max(abs(a-b)for a,b in zip(s['p'],old['p']))<=2e-5
     if not same or (nearer and cat(c['owner']) not in ('entrance-approach','site-apron')):oldRayIssues.append({'xy':[x,y],'source':s,'context':c})
     else:resolved.append({'xy':[x,y],'sourceFLMm':s['p'][2]*1000,'contextFirstRole':cat(c['owner'])if nearer else None})
    if nearer:
     k=cat(c['owner']);contextCounts[k]+=1
     if s is None:foreground.append([x,y,k])
     else:
      row={'xy':[x,y],'source':s,'context':c}
      if role=='floor' and s['p'][2]<0 and k in ('entrance-approach','site-apron'):allowed.append(row)
      else:forbidden.append(row)
     exp=c
    else:exp=s
    if exp is None:
     if b is not None:combinedIssues.append([x,y,'unexpected'])
    elif b is None or abs(exp['distance']-b['distance'])>2e-5 or cat(exp['owner'])!=cat(b['owner']):combinedIssues.append([x,y,'distance-or-role'])
    if role in targets:
     targets[role].append([x,y,s['owner']['object'],round(s['distance'],8),not nearer])
  # Existing 96 camera frames and independently re-evaluated continuous source exterior 40Hz.
  c,_,continuous,doc,*_=g.inputs(a);plan=json.loads(a.cinematic_sidecar.read_text());coords,elev=c.native_context(doc,plan);shot=plan['shots'][0];assert shot['id']=='whole-facade' and shot['durationSeconds']==4
  prev=None;prevq=None;minEye=1000.;nearIssues=[];segIssues=[];nray=0
  def clearance(row,tag):
   nonlocal minEye,nray
   e=Vector(row['blenderEyeM']);f=Vector(row['blenderForward']).normalized();up=Vector(row['blenderUp']).normalized();right=f.cross(up).normalized();hit=cb.find_nearest(e);assert hit[0]is not None;minEye=min(minEye,float(hit[3]));h=math.tan(math.radians(row['lens']['horizontalFovDeg'])/2);v=math.tan(math.radians(row['lens']['verticalFovDeg'])/2)
   for x,y in base.DIRECTIONS:
    d=(f+right*(x*h)+up*(y*v)).normalized();q=cb.ray_cast(e,d,.35);nray+=1
    if q[0]is not None:nearIssues.append([tag,x,y,float(q[3])])
   return e
  for row in poses['frames'][:96]:clearance(row,['frame',row['index']])
  for i in range(161):
   row,prevq=c.frame_pose(shot,{'index':i,'localFrame':i},40,plan['aspect'],coords,elev,prevq);q=clearance(row,['tick40',i])
   if prev is not None and (q-prev).length>0:
    hit=cb.ray_cast(prev,(q-prev).normalized(),(q-prev).length)
    if hit[0]is not None:segIssues.append([i,float(hit[3])])
   prev=q
  gates={'sourceFingerprint':base.digest(imported)==expected,'contextFingerprint':base.digest(site_objs)==fp,'noForbiddenOcclusion':not forbidden,'original154ForbiddenRaysResolved':len(resolved)==154 and not oldRayIssues,'combinedNearestExact':not combinedIssues,'sourceTargetsAllPreserved':all(len(v)>0 and all(x[-1]for x in v)for v in targets.values()),'visibleContextRoles':all(contextCounts[k]>=3 for k in ('street','sidewalk','entrance-approach','shadow-receiving-ground')),'contextCameraClearance':minEye>=.35 and not nearIssues and not segIssues and nray==1285}
  result={'terminal':'PASS_SITE3_ACTUAL_CONTEXT_GEOMETRY_ONLY'if all(gates.values())else'HOLD_SITE3_ACTUAL_CONTEXT_GEOMETRY','gates':gates,'sourceTriangles':sn,'contextTriangles':cn,'combinedTriangles':bn,'contextReceipt':rec,'sourceFingerprint':expected,'contextFingerprint':fp,'sourceCounts':dict(sourceCounts),'contextCounts':dict(contextCounts),'allowedSubFloorOcclusion':allowed,'forbiddenOcclusion':forbidden,'combinedIssues':combinedIssues,'originalSITE2HoldSHA':H(OLD_HOLD),'original154RaysResolved':resolved,'originalRayIssues':oldRayIssues,'sourceTargets':targets,'guaranteedBackgroundContext':foreground,'actualExteriorCameraClearance':{'frames96':96,'ticks40':161,'nearFrustumRays':nray,'minEyeM':minEye,'nearIssues':nearIssues,'segmentIssues':segIssues},'scope':'finite geometric rays, no source mutation, photometry/real site/visual quality/video claims'}
  return result
 objs,rec,fp=attach();G=geometry(rec,fp);(a.out/'context-geometry.json').write_text(json.dumps(G,indent=2)+'\n');detach();assert all(G['gates'].values()),G['terminal']
 if MODE=='probe':o.update({'terminal':G['terminal'],'contextGeometrySHA':H(a.out/'context-geometry.json'),'sourceGeometryUnchanged':True});return
 frozen=P('/tmp/cafe-cinematic48-SITE3-probe-actual/context-geometry.json');assert H(frozen)==os.environ['SITE3_PROBE_SHA'] and json.loads(frozen.read_text())==G,'fresh complete context proof exact'
 def arm(k):
  guard();assert camera_state()==camera_fixed;dest=a.out/(k+'.png');assert not dest.exists();scene.render.filepath=str(dest);t=time.monotonic();bpy.ops.render.render(write_still=True);guard();assert camera_state()==camera_fixed
  b=ledger.safe_read(dest,ledger.PNG_MAX);r=ledger.png_structure(b,640,360);pix=adj.decode_rgb(b);o['frames'].append({'arm':k,'file':dest.name,'png':r,'decodedRgbSha256':hashlib.sha256(pix).hexdigest(),'seconds':time.monotonic()-t,'contextObjects':len(site_objs),'sourceFingerprint':base.digest(imported)});adj.receipt(rp,o);return pix
 A=arm('A0');assert A==adj.decode_rgb(oldpng.read_bytes()),'historical frame48 RGB mismatch'
 objs,rec,fp=attach();G2=geometry(rec,fp);assert G2==G,'B geometry/replay mismatch'
 B=arm('B');detach();assert B!=A,'no B pixel effect'
 # source-grid context foreground fixed pre-render. 4× native pixels per ray cell; no synthetic image.
 import numpy as np
 aa=np.frombuffer(A,dtype=np.uint8).reshape(360,640,3).astype(float);bb=np.frombuffer(B,dtype=np.uint8).reshape(360,640,3).astype(float);diff=abs((bb-aa)@np.array([.2126,.7152,.0722]));vals=[]
 for x,y,k in G['guaranteedBackgroundContext']:vals.append(float(diff[y*4:y*4+4,x*4:x*4+4].mean()))
 assert len(vals)>0;effect=float(np.mean(vals));o['visualMetric']={'contextBackgroundMeanAbsDN':effect,'sourceGeometryAllExact':True,'guaranteedBackgroundGridCells':len(vals),'wholeVisualReviewPending':True};adj.receipt(rp,o);assert effect>=3,'B background context effect below fixed3DN'
 A1=arm('A1');assert A1==A,'A1 restoration RGB mismatch';o.update({'terminal':'PASS_SITE3_ACTUAL_CONTEXT_LOCAL_REFERENCE_VISUAL_REVIEW_REQUIRED','sourceGeometryUnchanged':True,'A0HistoricalDecodedExact':True,'A0A1DecodedExact':True,'contextGeometrySHA':H(a.out/'context-geometry.json'),'qualityAdmission':False})
# Original exact static/lighting/camera reconstruction; newly created technical permit defines this separate action.
s=OR.read_text();i=s.index(" permit=json.loads");j=s.index(" a.out.mkdir()",i)
s=s[:i]+""" permit=json.loads(exact(a.permit,a.expected_permit_sha256));need(permit==SITE3_PERMIT,'separate SITE3 technical permit pins')
"""+s[j:]
s=s.replace("  def guard():need(","  site_objs=[]\n  def guard():need(").replace("sum(x.type=='MESH'for x in scene.objects)==mesh_count","sum(x.type=='MESH'for x in scene.objects)==mesh_count+len(site_objs)")
i=s.index("  hashes=set()");j=s.index(" except Exception as e:",i)
s=s[:i]+"""  SITE3_RUN(a,o,rp,adj,cin,g,fresh,base,imported,poses,scene,cam,guard,camera_state,site_objs,ledger)
"""+s[j:]
s=s.replace("o['terminal']=='XFX3_CINEMATIC264_THREE_REPRESENTATIVE_STILLS_CAPTURED_ONLY'","o['terminal'] in ('PASS_SITE3_ACTUAL_CONTEXT_GEOMETRY_ONLY','PASS_SITE3_ACTUAL_CONTEXT_LOCAL_REFERENCE_VISUAL_REVIEW_REQUIRED')")
s=s.replace("'scope':'three nonadjacent source-exact representative stills; new 64spp raw profile, no continuity/visual-quality/video/producer acceptance; source exterior site not authored'","'scope':'SITE3 frame48 separate fixed profile, fictional six-role context only; no app/native mutation or quality/video admission'")
permit=json.loads((D/'permit.json').read_text())
ast.parse(s);exec(compile(s,str(OR),'exec'),{'__name__':'__main__','__file__':str(OR),'SITE3_RUN':runner,'SITE3_PERMIT':permit})
