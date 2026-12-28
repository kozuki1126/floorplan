"""Root-gated actual SITE3 diagnostic only. No app/source edits or video."""
import pathlib,hashlib,json,os,ast,sys,importlib.util,math,time
D=pathlib.Path(__file__).parent;P=pathlib.Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
OR=P('/tmp/cafe-xfx3-cinematic264-stills-v1/xfx3_cinematic264_representative_stills.py')
assert H(OR)=='ddcac02ced675b63f3593a3f9d35aa4559cdb2b7a32007c837f0237b287c14ae'
SITE3=P('/tmp/cafe-cinematic48-SITE3-source');OLD=P('/tmp/cafe-cinematic48-SITE3-render-actual')
assert H(SITE3/'context.py')=='e589c4efded69a7bccfaf8021d430752b6e9d841dd475fac751ea64994ee2439' and H(OLD/'receipt.json')=='7fc4b49aa1de6e565c247203f4721cd68d8b6e238b848e1d03cab14d0818e333' and H(OLD/'context-geometry.json')=='071e02564f8274cd61dcddc3cdc9f8464b8554ea4de05a8eaa4ee0473698c72a' and H(OLD/'B.png')=='2eeb12f5b768f46527f45aafbdaeb97957d2708866650101dba66d6499b478de'
assert H(D/'pose.json')=='5268a0934b1adc88bb682bb5bb69d88f540e1133fb98a63020c39b92d0539596' and H(D/'static.json')=='803b8dd0e64fde1cd12b4aee8dccf1681d1b36a1bdadd2e29a76a8d1e647abe7' and H(D/'visibility.json')=='a4aaf7618431cc30b63165f05acd64106a8736c4a628ea1c53e50b5d664f7036'
assert H('/tmp/cafe-SITE3-oblique40-source/initial-hold.json')=='863a53c80a555d79925693ae56701067e1e21cede59f5393ddd84b5b11f95848'
MODE=os.environ['OBLIQUE_MODE'];assert MODE in ('probe','render')
def runner(a,o,rp,adj,cin,g,fresh,base,imported,poses,scene,cam,guard,camera_state,site_objs,ledger):
 import bpy,struct,numpy as np
 from mathutils import Vector
 from mathutils.bvhtree import BVHTree
 from collections import Counter
 spec=importlib.util.spec_from_file_location('site3_context_exact',SITE3/'context.py');ctx=importlib.util.module_from_spec(spec);spec.loader.exec_module(ctx)
 p=json.loads((D/'pose.json').read_text());st=json.loads((D/'static.json').read_text());vis=json.loads((D/'visibility.json').read_text());assert all(st['gates'].values()) and all(vis['gates'].values())
 hist=json.loads((OLD/'receipt.json').read_text());prior=json.loads((OLD/'context-geometry.json').read_text());assert hist['terminal']=='PASS_SITE3_ACTUAL_CONTEXT_LOCAL_REFERENCE_VISUAL_REVIEW_REQUIRED' and hist['A0A1DecodedExact'] and all(prior['gates'].values())
 assert o['priorReferenceRig']==hist['priorReferenceRig'] and o['settings']==hist['settings'] and base.digest(imported)==prior['sourceFingerprint']
 objs,rec=ctx.realize(imported,base);site_objs.extend(objs);fp=base.digest(objs);assert fp==prior['contextFingerprint'] and rec==prior['contextReceipt'];guard()
 def tree(objects):
  verts=[];tris=[];roles=[]
  for q in objects:
   if q.type!='MESH':continue
   idx=len(verts);verts.extend(tuple(q.matrix_world@v.co)for v in q.data.vertices);q.data.calc_loop_triangles();r=base.object_role(q)if not q.get('presentationContextOnly')else{'object':q.name,'role':'presentation-context','sourceRole':q['sourceRole'],'sourceId':None,'sourceProps':{}}
   for t in q.data.loop_triangles:tris.append(tuple(idx+i for i in t.vertices));roles.append(r)
  return BVHTree.FromPolygons(verts,tris,all_triangles=True),roles,len(tris)
 sb,sr,sn=tree(imported);cb,cr,cn=tree(objs);bb,br,bn=tree(imported+objs);assert (sn,cn,bn)==(191222,90,191312)
 def cast(b,r,e,d,maxdist=1000):
  x,n,i,t=b.ray_cast(e,d,maxdist);return None if x is None else{'p':list(map(float,x)),'distance':float(t),'owner':r[i]}
 def cat(r):
  if r is None:return 'none'
  p=r.get('sourceProps',{})
  if r.get('role')=='presentation-context':return r['sourceRole']
  if p.get('facadeRole')in ('signage-glyph','signage-glyph-return','sign-band','sign-reveal'):return 'sign'
  if r.get('sourceId')=='opening-fictional-cafe-morning-light-entry' or p.get('sourceOpeningId')=='opening-fictional-cafe-morning-light-entry':return 'entry'
  if r.get('role')=='glazing' or p.get('facadeRole')=='glazing':return 'glazing'
  if r.get('object')=='Shell_Floor':return 'floor'
  return 'other'
 actual=adj.set_camera(scene,cam,p);guard();candidateState=camera_state()
 # Exact raw node-to-native object identity inherited from current mode-aware lineage; source actual 1083 surfaces.
 lineage=json.loads(a.lineage.read_text());by={q['nodeIndex']:q['object']for q in lineage['rows']};assert len(by)==1083
 raw=a.scene.read_bytes();n=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+n]);left={by[i]for i,q in enumerate(j['nodes'])if q.get('extras',{}).get('exteriorShellSolid')and q['extras'].get('shellEdgeIndex')==3};assert len(left)==43
 groups={k:[]for k in ('all','sign','entry','side')}
 for z in imported:
  if z.type!='MESH':continue
  z.data.calc_loop_triangles()
  if not len(z.data.loop_triangles):continue
  v=[z.matrix_world@x.co for x in z.data.vertices];groups['all'].extend(v);q=cat(base.object_role(z))
  if q in ('sign','entry'):groups[q].extend(v)
  if z.name in left:groups['side'].extend(v)
 proj={};projg={}
 for k,v in groups.items():
  box=cin.actual_project(v,p);rawbox=st['sourceProjection'][k]['box'];delta=max(abs(x-y)for aa,bb0 in zip(box,rawbox)for x,y in zip(aa,bb0));width=box[1][0]-box[0][0];inside=all(.06<=x<=.94 for q in box for x in q)
  proj[k]={'box':box,'rawBox':rawbox,'maxDrift':delta,'width':width};projg[k]=delta<=1e-5 and inside and (.70<=width<=.90 if k=='all'else width>=.55 if k=='sign'else width>=.12 if k=='entry'else width>=.10)
 eye=Vector(p['blenderEyeM']);fw=Vector(p['blenderForward']).normalized();up=Vector(p['blenderUp']).normalized();right=fw.cross(up).normalized();hf=math.tan(math.radians(p['lens']['horizontalFovDeg'])/2);vf=math.tan(math.radians(p['lens']['verticalFovDeg'])/2)
 def V(x):return Vector((x[0],-x[2],x[1]))
 finite=[]
 for q in st['rawFiniteRays']:
  target=V(q['targetPointM']);d=(target-eye).normalized();L=(target-eye).length;s=cast(sb,sr,eye,d,L+.03);c=cast(cb,cr,eye,d,L+.03);b=cast(bb,br,eye,d,L+.03);want=by[q['hit']['node']];exact=s is not None and s['owner']['object']==want and abs(s['distance']-q['hit']['distanceM'])<=2e-5 and (Vector(s['p'])-V(q['hit']['pointM'])).length<=2e-5
  contextSafe=s is not None and (c is None or c['distance']>=s['distance']-2e-5)and b is not None and abs(b['distance']-s['distance'])<=2e-5 and b['owner']['object']==s['owner']['object']
  finite.append({'group':q['group'],'expectedSourceObject':want,'oldRoleVisible':q['targetRoleVisible'],'actualSource':s,'actualCombined':b,'contextHit':c,'rawSourceExact':exact,'contextSafe':contextSafe})
 side=[q['actualSource']['p'][1]for q in finite if q['group']=='side'and q['oldRoleVisible']and q['rawSourceExact']];sideSpan=max(side)-min(side)if side else 0.
 sourceCounts=Counter();contextCounts=Counter();allowed=[];forbidden=[];combinedIssues=[];targetCounts=Counter()
 for y in range(90):
  for x in range(160):
   d=(fw+right*((x+.5)/80-1)*hf+up*(1-(y+.5)/45)*vf).normalized();s=cast(sb,sr,eye,d);c=cast(cb,cr,eye,d);b=cast(bb,br,eye,d);role=cat(s['owner'])if s else'none';sourceCounts[role]+=1
   nearer=c is not None and (s is None or c['distance']<s['distance']-2e-5)
   if nearer:
    k=cat(c['owner']);contextCounts[k]+=1
    if s:
     row={'xy':[x,y],'source':s,'context':c}
     if role=='floor' and s['p'][2]<0 and k in ('entrance-approach','site-apron'):allowed.append(row)
     else:forbidden.append(row)
    exp=c
   else:exp=s
   if exp is None:
    if b is not None:combinedIssues.append([x,y,'unexpected'])
   elif b is None or abs(exp['distance']-b['distance'])>2e-5 or cat(exp['owner'])!=cat(b['owner']):combinedIssues.append([x,y,'distance-or-role'])
   if role in ('sign','entry','glazing')and not nearer:targetCounts[role]+=1
 nearest=[float(sb.find_nearest(eye)[3]),float(cb.find_nearest(eye)[3])];near=[]
 for x,y in base.DIRECTIONS:
  d=(fw+right*x*hf+up*y*vf).normalized();q=cast(bb,br,eye,d,.35)
  if q:near.append(q)
 gates={'sourceContextDigest':base.digest(imported)==prior['sourceFingerprint'] and base.digest(objs)==prior['contextFingerprint'],'actualProjection':all(projg.values()),'finiteRawSourceExact':all(q['rawSourceExact']for q in finite),'finiteContextSafe':all(q['contextSafe']for q in finite),'finiteTargetRoleCounts':sum(q['group']=='sign'and q['rawSourceExact']for q in finite)==12 and sum(q['group']=='entry'and q['rawSourceExact']for q in finite)==2 and len(side)>=4 and sideSpan>=5,'noForbiddenOcclusion':not forbidden,'combinedNearestExact':not combinedIssues,'sourceTargetsAllPreserved':all(sourceCounts[k]>0 and sourceCounts[k]==targetCounts[k]for k in ('sign','entry','glazing')),'contextVisible':all(contextCounts[k]>=3 for k in ('street','sidewalk','entrance-approach','shadow-receiving-ground')),'eyeNearClearance':min(nearest)>=.35 and not near}
 G={'terminal':'PASS_OBLIQUE40_ACTUAL_CAMERA_GEOMETRY_ONLY'if all(gates.values())else'HOLD_OBLIQUE40_ACTUAL_CAMERA_GEOMETRY','gates':gates,'sourceFingerprint':prior['sourceFingerprint'],'contextFingerprint':fp,'actualContextReceipt':rec,'sourceTriangles':sn,'contextTriangles':cn,'combinedTriangles':bn,'camera':actual,'actualProjection':proj,'finiteRays':finite,'actualSideDepthSpanM':sideSpan,'sourceCounts':dict(sourceCounts),'contextCounts':dict(contextCounts),'targetPreservedCounts':dict(targetCounts),'allowedSubFloorOcclusion':allowed,'forbiddenOcclusion':forbidden,'combinedIssues':combinedIssues,'nearestSourceContextM':nearest,'nearIssues':near,'scope':'independent fixed oblique pose, source/context unchanged, finite geometric probes no actual quality/site/video claim'}
 (a.out/'camera-geometry.json').write_text(json.dumps(G,indent=2)+'\n');assert all(gates.values()),G['terminal']+' '+str([k for k,v in gates.items()if not v])
 guard();assert camera_state()==candidateState
 if MODE=='probe':o.update({'terminal':G['terminal'],'geometrySHA':H(a.out/'camera-geometry.json')});return
 frozen=P('/tmp/cafe-SITE3-oblique40-V2-probe-actual/camera-geometry.json');assert H(frozen)==os.environ['OBLIQUE_PROBE_SHA'] and json.loads(frozen.read_text())==G
 def arm(name,pose):
  adj.set_camera(scene,cam,pose);guard();cs=camera_state();dst=a.out/(name+'.png');assert not dst.exists();scene.render.filepath=str(dst);t=time.monotonic();bpy.ops.render.render(write_still=True);guard();assert camera_state()==cs
  b=ledger.safe_read(dst,ledger.PNG_MAX);png=ledger.png_structure(b,640,360);px=adj.decode_rgb(b);o['frames'].append({'arm':name,'file':dst.name,'png':png,'decodedRgbSha256':hashlib.sha256(px).hexdigest(),'seconds':time.monotonic()-t,'cameraPose':pose,'sourceFingerprint':base.digest(imported),'contextFingerprint':base.digest(objs)});adj.receipt(rp,o);return px
 front=poses['frames'][48];A=arm('A0',front);assert A==adj.decode_rgb((OLD/'B.png').read_bytes()),'historical SITE3 B decoded mismatch'
 B=arm('B',p);assert B!=A,'no oblique image change';A1=arm('A1',front);assert A1==A,'A1 front camera restore decoded mismatch'
 o.update({'terminal':'PASS_OBLIQUE40_ACTUAL_LOCAL_CAMERA_REFERENCE_VISUAL_REVIEW_REQUIRED','historicalFrontDecodedExact':True,'A0A1DecodedExact':True,'sourceContextUnchanged':True,'qualityAdmission':False,'geometrySHA':H(a.out/'camera-geometry.json')})
# Original exact static/lighting/camera reconstruction; newly created technical permit defines this separate action.
s=OR.read_text();i=s.index(" permit=json.loads");j=s.index(" a.out.mkdir()",i)
s=s[:i]+""" permit=json.loads(exact(a.permit,a.expected_permit_sha256));need(permit==OBLIQUE_PERMIT,'separate OBLIQUE technical permit pins')
"""+s[j:]
s=s.replace("  def guard():need(","  site_objs=[]\n  def guard():need(").replace("sum(x.type=='MESH'for x in scene.objects)==mesh_count","sum(x.type=='MESH'for x in scene.objects)==mesh_count+len(site_objs)")
i=s.index("  hashes=set()");j=s.index(" except Exception as e:",i)
s=s[:i]+"""  OBLIQUE_RUN(a,o,rp,adj,cin,g,fresh,base,imported,poses,scene,cam,guard,camera_state,site_objs,ledger)
"""+s[j:]
s=s.replace("o['terminal']=='XFX3_CINEMATIC264_THREE_REPRESENTATIVE_STILLS_CAPTURED_ONLY'","o['terminal'] in ('PASS_OBLIQUE40_ACTUAL_CAMERA_GEOMETRY_ONLY','PASS_OBLIQUE40_ACTUAL_LOCAL_CAMERA_REFERENCE_VISUAL_REVIEW_REQUIRED')")
s=s.replace("'scope':'three nonadjacent source-exact representative stills; new 64spp raw profile, no continuity/visual-quality/video/producer acceptance; source exterior site not authored'","'scope':'SITE3 oblique40 separate camera-only fixed profile, existing six-role context unchanged; no app/native mutation or quality/video admission'")
permit=json.loads((D/'permit.json').read_text())
ast.parse(s);exec(compile(s,str(OR),'exec'),{'__name__':'__main__','__file__':str(OR),'OBLIQUE_RUN':runner,'OBLIQUE_PERMIT':permit})
