# Current1255 exact sales setup already replayed. Same prior CG packages ALL arms, only camera changes.
import importlib.util,zlib
from pathlib import Path
CP=Path('/tmp/mugi-current1255-sales-composition-source');SP=Path('/tmp/mugi-current1255-packaged-stock-source');OLD=Path('/tmp/mugi-current1255-packaged-stock-actual')
assert H(CP/'static-camera.json')=='b2a12000f299a03ab0a10bbb65186f9197041ac7a2d1fce4b49a8d9e644848c3' and H(SP/'props.py')=='dd304bbfcd24d5b13bb3f6c2374c0ab45b4b3923ede0be0ae5d3cc0635728a0d'
assert H(OLD/'receipt.json')=='a992bd1a796b36075a2a6570a4c44a359fa5536896172f1b659ed0fce6e297fa'and H(OLD/'source-owner-masks.npz')=='d1cdc4ff7cfc82f3bd08ec389d9371fcb772e1219b7a25a9db42551eb1662e24'
prior=json.loads((OLD/'receipt.json').read_text());plan=json.loads((CP/'static-camera.json').read_text());assert plan['terminal']=='PASS_MUGI_MERCH_VIEW_SOURCE_CAMERA_STATIC_ONLY'and all(plan['gates'].values())
sp=importlib.util.spec_from_file_location('exact_previous_packages',SP/'props.py');package=importlib.util.module_from_spec(sp);sp.loader.exec_module(package)
C,props,rows=package.build(scene,bvh,triangle_owners,ancestor_value);guard();assert rows==prior['stockPreRender']['rows']
def package_digest():
 rr=[]
 for o in props:
  rr.append((o.name,tuple(tuple(float(v)for v in a)for a in o.matrix_world),tuple(tuple(float(v)for v in q.co)for q in o.data.vertices),tuple((tuple(p.vertices),p.material_index)for p in o.data.polygons),tuple((m.name,tuple(m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value),float(m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value),float(m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value),float(m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value))for m in o.data.materials),tuple((k,str(o[k]))for k in sorted(o.keys()))))
 return hashlib.sha256(repr(rr).encode()).hexdigest()
pf=package_digest();pv=[];pt=[];pi=[]
for i,o in enumerate(props):
 start0=len(pv);pv.extend(tuple(o.matrix_world@v.co)for v in o.data.vertices);pt.extend(tuple(start0+k for k in t.vertices)for t in o.data.loop_triangles);pi.extend([i]*len(o.data.loop_triangles))
assert len(pt)==3648;pbvh=BVHTree.FromPolygons(pv,pt,all_triangles=True)
# Editorial exact source, separate probe and four keyframes. No video.
from mathutils import Quaternion
PILOT=Path('/tmp/mugi-walkthrough-pilot-1255-source')
M=json.loads((PILOT/'camera-math-actual.json').read_text());S=json.loads((PILOT/'static-path-actual.json').read_text())
assert H(PILOT/'camera-math-actual.json')=='85b0e8eb581c425085a45b938a3bb024306229d247af6e55f7d6c0f2d6dd287d'
assert H(PILOT/'static-path-actual.json')=='b550e85699d3371a878c59c8e53b63bbd1e9a577d07ff8ea882661219ef62f85'
assert M['terminal']=='SOURCE_CAMERA_MATH_PASS_NO_PACKAGE_ADMISSION' and S['terminal']=='MUGI_PILOT_STATIC_PATH_AND_FRAME_MATH_PASS_ONLY'
assert M['identity']['frameCount']==24 and S['currentPrivateRawSha']==H(glb) and len(M['frames'])==24
assert M['poseSetSha256']=='b0d8f2f74558813949ed8e45cef1348be8cbbfce6b81581a42590cecd87e7ee3'
assert tuple(fixed['resolution'])==(640,360) and fixed['samples']==32 and fixed['seed']==17 and not fixed['denoise'] and fixed['threads']==1
assert initial=='334eef9d01141e7f80a90db5386f2df4ecff6656d9126fa4290a80fb486bb7e5'
assert pf=='9010b49b768c3af1ff3d95b66aed7df37d997adcc29a9e490ae3ed9afd85281c'
def vec(g):return Vector((g[0],-g[2],g[1]))
def basis(e,t,lens):
 f=(t-e).normalized();rt=f.cross(Vector((0,0,1))).normalized();u=rt.cross(f).normalized()
 return f,rt,u,18/lens,18/lens*9/16
def camera_for(row):
 e=Vector(row['blenderEyeM']);t=Vector(row['aim']['blenderTargetM']);lens=row['lens']['focalLengthMm']
 f,rt,u,hf,vf=basis(e,t,lens);assert (f-Vector(row['blenderForward'])).length<1e-6
 assert (u-Vector(row['blenderUp'])).length<1e-6 and row['lens']['nearClipM']==.05
 camdata.lens=lens;cam.location=e;cam.rotation_mode='QUATERNION';cam.rotation_quaternion=Quaternion(row['blenderQuaternionWXYZ']);bpy.context.view_layer.update()
 assert (cam.matrix_world.to_quaternion()@Vector((0,0,-1))-f).length<1e-6
 assert (cam.matrix_world.to_quaternion()@Vector((0,1,0))-u).length<1e-6
 assert abs(camdata.clip_start-.05)<1e-8 and camdata.sensor_width==36
 guard();assert package_digest()==pf
 return e,f,rt,u,hf,vf
def clearance(e,f,rt,u,hf,vf):
 n=bvh.find_nearest(e);p=pbvh.find_nearest(e);dist=min(float(n[3]),float(p[3]))
 near=[]
 for h,v in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]:
  d=(f+rt*h*hf+u*v*vf).normalized();q=bvh.ray_cast(e,d,.35);z=pbvh.ray_cast(e,d,.35)
  near.append({'native':q[0]is not None,'prop':z[0]is not None})
 return {'actualClearanceM':dist,'near5':near,'pass':dist>=.23 and not any(r['native']or r['prop']for r in near)}
continuous=[]
for shot in S['continuousWithinShotOnly']:
 lens=26 if shot['id']=='production-window' else 24
 rr=[];prev=None;segments=[]
 for a in shot['samples']:
  e=vec(a['eyeGltfM']);t=vec(a['targetGltfM']);row=clearance(e,*basis(e,t,lens))
  if prev is not None:
   d=e-prev;length=d.length;hit=length>0 and (bvh.ray_cast(prev,d.normalized(),length)[0]is not None or pbvh.ray_cast(prev,d.normalized(),length)[0]is not None)
   segments.append({'lengthM':length,'hit':bool(hit),'pass':length<=.0500001 and not hit})
  rr.append(row);prev=e
 continuous.append({'shot':shot['id'],'samples':rr,'segments':segments,'pass':all(r['pass']for r in rr+segments)})
frameClear=[]
for r0 in M['frames']:
 c=clearance(*camera_for(r0));frameClear.append({'index':r0['index'],**c})
proof.update(terminal='HOLD_MUGI_PILOT_ACTUAL_ROUTE_PENDING',pilotPlanSHA=H(PILOT/'mugi-pilot.floorplan-walkthrough.json'),pilotMathSHA=H(PILOT/'camera-math-actual.json'),pilotStaticSHA=H(PILOT/'static-path-actual.json'),packageFingerprint=pf,continuousActual=continuous,frameClear=frameClear,qualityAdmission=False,videoAdmission=False);save()
assert all(r['pass']for r in continuous+frameClear),'HOLD_MUGI_PILOT_ACTUAL_BVH_ROUTE'
# Four keyframe dense first-hit owner masks. Intermediate sales source only sparse ownership.
keys=(0,11,12,18);owners=sorted(fixture_ids);ownerIndex={k:i+1 for i,k in enumerate(owners)}
masks={};visibility=[]
def visible(row,dense=False):
 e,f,rt,u,hf,vf=camera_for(row);w,h=(640,360)if dense else(160,90)
 mask=np.zeros((h,w),np.int16);prop=np.full((h,w),-1,np.int16)
 for yy in range(h):
  for xx in range(w):
   d0=(f+rt*((xx+.5)/(w/2)-1)*hf+u*(1-(yy+.5)/(h/2))*vf).normalized();q=bvh.ray_cast(e,d0,100);z=pbvh.ray_cast(e,d0,100);sid=id_of(q)
   if sid in ownerIndex:mask[yy,xx]=ownerIndex[sid]
   elif sid==window_id:mask[yy,xx]=-1
   elif q[0]is None:mask[yy,xx]=-2
   if z[0]is not None and(q[0]is None or z[3]<q[3]-1e-6):prop[yy,xx]=pi[z[2]]
 first={k:int(np.sum((mask==i)&(prop<0)))for k,i in ownerIndex.items()}
 pc=int(np.sum(prop>=0));counts=np.bincount(prop[prop>=0],minlength=48);hosts={k:int(sum(int(counts[i])for i,q in enumerate(rows)if q['host']==byShort[k]))for k in ('bread-b','bread-c')}
 scale=16 if dense else 1;g={}
 if row['shotId']=='sales-approach':
  g={'breadBSource':first[byShort['bread-b']]>=25*scale,'breadCSource':first[byShort['bread-c']]>=25*scale,'checkoutSource':first[byShort['cash']]>=25*scale,'wrappedSource':pc>=20*scale,'bothWrappedShelfHosts':min(hosts.values())>=5*scale,'noCheckoutPropOcclusion':not bool(np.any((mask==ownerIndex[byShort['cash']])&(prop>=0)))}
 elif row['shotId']=='production-staff':
  g={'mixerSource':first[byShort['mixer']]>=25*scale,'prooferSource':first[byShort['proofer']]>=25*scale}
 # Reuse old independently frozen aperture / production floor ray sampler at exactly the editorial pose.
 extra=None
 if row['index'] in (12,18):
  p={'lensMm':row['lens']['focalLengthMm'],'blenderEyeM':row['blenderEyeM'],'blenderTargetM':row['aim']['blenderTargetM'],'hFovDeg':row['lens']['horizontalFovDeg'],'vFovDeg':row['lens']['verticalFovDeg'],'targets':[],'rawTargetProjectionBounds':{}}
  cam.rotation_mode='XYZ';extra=camera_probe('window'if row['index']==12 else'production',p)
  if row['index']==12:
   g['windowAperture']=extra['gates']['registeredViewAperture'];g['samePaneExitAtLeast100']=extra['samePaneExitRays']>=100;g['twoProductionOwnersThroughPane']=extra['gates']['straightBehindRegisteredProduction'];g['noPropsInFrame']=pc==0
  else:g['ovenReservationFloor']=extra['gates']['emptyOvenReservationFloorVisible']
  camera_for(row)
 if dense:masks.update({f'f{row["index"]}_native':mask,f'f{row["index"]}_props':prop})
 return {'index':row['index'],'resolution':[w,h],'nativeFirstHitCounts':first,'propFirstHitPixels':pc,'propHostPixels':hosts,'rawWindowOrStaffSampler':extra,'gates':g,'pass':all(g.values())}
for r0 in M['frames']:
 if r0['index'] in keys:visibility.append(visible(r0,True))
 elif r0['shotId']=='sales-approach':visibility.append(visible(r0,False))
np.savez_compressed(out/'keyframe-owner-masks.npz',**masks)
gate={'route45Samples':sum(len(q['samples'])for q in continuous)==45,'all24FrameClear':len(frameClear)==24 and all(q['pass']for q in frameClear),'allVisibility':all(q['pass']for q in visibility),'source48PropsAnd15Lights':len(rows)==48 and len(pt)==3648 and len(actual_rig)==15,'cutNotTraversed':S['noInterpolationAcrossCuts']}
G={'terminal':'PASS_MUGI_KEYFRAME_SOURCE_PROBE_ONLY'if all(gate.values())else'HOLD_MUGI_KEYFRAME_SOURCE_PROBE','gates':gate,'visibility':visibility,'continuousActual':continuous,'frameClear':frameClear,'fixtureOwnerLegend':owners,'maskSHA':H(out/'keyframe-owner-masks.npz'),'sourceFingerprint':initial,'packageFingerprint':pf,'sourceRawSHA':H(glb),'planSHA':proof['pilotPlanSHA'],'mathSHA':proof['pilotMathSHA'],'qualityAdmission':False,'videoAdmission':False,'scope':'actual Blender BVH (source+CG prop), straight-through window ray support; not physical transit, optical quality or operational proof'}
(out/'pilot-probe.json').write_text(json.dumps(G,indent=2,ensure_ascii=False)+'\n');proof.update(terminal=G['terminal'],pilotProbeSHA=H(out/'pilot-probe.json'));save()
assert all(gate.values()),G['terminal']
if os.environ['MUGI_PILOT_MODE']=='render':
 old=Path('/tmp/mugi-walkthrough-pilot-keyframe-probe-actual')
 assert os.environ['MUGI_PILOT_PROBE_SHA']==H(old/'pilot-probe.json')==H(out/'pilot-probe.json')
 assert H(old/'keyframe-owner-masks.npz')==H(out/'keyframe-owner-masks.npz')
 proof['terminal']='MUGI_ACTUAL_KEYFRAME_CAPTURE_PENDING';save()
 for idx in keys:
  r0=M['frames'][idx];camera_for(r0);f=out/f'frame-{idx:06d}.png';assert not f.exists()
  scene.render.filepath=str(f);t=time.monotonic();bpy.ops.render.render(write_still=True);guard();assert package_digest()==pf and f.stat().st_size>1000
  proof['frames'].append({'index':idx,'file':f.name,'sha256':H(f),'elapsedSec':time.monotonic()-t,'authoritativePose':r0,'sourceFingerprint':initial,'packageFingerprint':pf});save()
 proof['terminal']='MUGI_FOUR_NATIVE_KEYFRAMES_CAPTURED_REVIEW_REQUIRED';save()
print(proof['terminal'],flush=True)
