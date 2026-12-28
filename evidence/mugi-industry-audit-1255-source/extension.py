"""Executed after exact historical MUGI D source/anchor gate, before any original rendering."""
import numpy as np,subprocess,traceback
source=json.loads((HERE2/'static.json').read_text());assert source['terminal']=='PASS_MUGI_D_CURRENT1255_ASSET_BYTE_PARITY_AND_SOURCE_COMPOSITIONS_ONLY'and source['sourceFrozenActualCGSHA']==H(glb)
historical=json.loads(pathlib.Path('/tmp/mugi-xfx-presentation-actual/receipt.json').read_text());assert H(pathlib.Path('/tmp/mugi-xfx-presentation-actual/receipt.json'))=='7683dc5ef2e24fc64238a299ef70a3b93bc95b17c96d03388f27112caab1d6da' and initial==historical['sourceFingerprint'] and len(triangles)==source['fullSceneOriginalActualTriangleCount']==100902
mode=os.environ['MUGI_AUDIT_MODE'];selected=os.environ.get('MUGI_AUDIT_SHOTS','').split(',') if mode=='render' else [];assert mode in ('probe','render')
sourceRows={q['fixtureId']:q for q in r['rows']};assert len(sourceRows)==29 and len(source['fixtureRows'])==29
for q in source['fixtureRows']:assert H(pathlib.Path('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo')/q['sourcePath'])==q['sourceSHA']
byShort={k.split('20261227-')[-1]:k for k in fixture_ids if '20261227-'in k};assert len(byShort)==17
fixtures_actual={}
for obj in imported:
 if obj.type!='MESH':continue
 sid=ancestor_value(obj,'selectableId')
 if sid in fixture_ids:fixtures_actual.setdefault(sid,[]).extend(obj.matrix_world@v.co for v in obj.data.vertices)
assert set(fixtures_actual)==fixture_ids
def bbox_points(v):
 a=np.array(v);return [Vector(x)for x in itertools.product(*zip(a.min(0),a.max(0)))]
def id_of(hit):
 return ancestor_value(triangle_owners[hit[2]],'selectableId')if hit[2]is not None else None
def glass_of(hit):
 if hit[2]is None or id_of(hit)!=window_id:return False
 o=triangle_owners[hit[2]]
 return any(n.type=='BSDF_PRINCIPLED' and n.inputs.get('Transmission Weight') is not None and n.inputs['Transmission Weight'].default_value>.5 for slot in o.material_slots if slot.material and slot.material.use_nodes for n in slot.material.node_tree.nodes)
def setup_pose(p):
 camdata.lens=p['lensMm'];cam.location=p['blenderEyeM'];point(cam,p['blenderTargetM']);bpy.context.view_layer.update();e=cam.location.copy();f=(Vector(p['blenderTargetM'])-e).normalized();right=f.cross(Vector((0,0,1))).normalized();up=right.cross(f).normalized();hf=math.tan(math.radians(p['hFovDeg'])/2);vf=math.tan(math.radians(p['vFovDeg'])/2)
 return e,f,right,up,hf,vf
import itertools
def camera_probe(key,p):
 e,f,rt,u,hf,vf=setup_pose(p);near=[];n=bvh.find_nearest(e);clear=float(n[3]) if n[0]is not None else None
 for h,v in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]:
  d0=(f+rt*h*hf+u*v*vf).normalized();q=bvh.ray_cast(e,d0,.35);near.append(q[0] is not None)
 proj={}
 for short in p['targets']:
  fid=byShort[short];a=[]
  for q in bbox_points(fixtures_actual[fid]):
   d0=q-e;z=d0.dot(f);a.append([.5+d0.dot(rt)/(2*z*hf),.5+d0.dot(u)/(2*z*vf),z])
  a=np.array(a);box=[a[:,:2].min(0).tolist(),a[:,:2].max(0).tolist()];expected=p['rawTargetProjectionBounds'][short]['box'];drift=float(np.max(abs(np.array(box)-np.array(expected))));proj[short]={'actualBox':box,'expectedRawBox':expected,'maxDrift':drift,'minDepthM':float(a[:,2].min()),'pass':bool(drift<=2e-5 and a[:,2].min()>.35 and all(.05<=x<=.95 for row in box for x in row))}
 first={};counts={};aperture=0;paneHits=0;through=0;behind={};gapHits=0
 for yy in range(2,180,4):
  for xx in range(2,320,4):
   d0=(f+rt*((xx+.5)/160-1)*hf+u*(1-(yy+.5)/90)*vf).normalized();h=bvh.ray_cast(e,d0,100);sid=id_of(h);obj=None if h[2]is None else triangle_owners[h[2]]
   if sid in fixture_ids:first[sid]=first.get(sid,0)+1
   kind='world'if h[0]is None else 'source-fixture'if sid in fixture_ids else 'registered-window'if sid==window_id else 'other-native';counts[kind]=counts.get(kind,0)+1
   if key=='window'and d0.y>0:
    dist0=(1.1-e.y)/d0.y;q=e+d0*dist0
    if dist0>0 and -3.65<q.x<-.75 and 1.00<q.z<2.30:
     aperture+=1
     if glass_of(h):
      paneHits+=1;p1=h[0]+d0*2e-5;k=bvh.ray_cast(p1,d0,100-h[3])
      if glass_of(k)and k[3]>2e-5:
       through+=1;p2=k[0]+d0*2e-5;l=bvh.ray_cast(p2,d0,100-h[3]-k[3]);s0=id_of(l)
       if s0 in fixture_ids:behind[s0]=behind.get(s0,0)+1
   if key=='production'and h[0]is not None and sid not in fixture_ids:
    p0=h[0];px,py=(p0.x+4.8)*1000,(-p0.y+6.4)*1000
    if 4950<=px<=6150 and 300<=py<=1500 and -.005<=p0.z<=.05:gapHits+=1
 assert sum(counts.values())==3600
 gates={'eyeClearance':clear is not None and clear>=.23,'fiveNearFrustumClear':not any(near),'sourceProjection':all(q['pass']for q in proj.values())}
 if key=='sales':gates['nativeShelvesAndCheckout']=all(first.get(byShort[x],0)>=25 for x in p['targets'])
 if key=='window':
  gates['registeredViewAperture']=aperture>=1000 and paneHits>=100
  prod={k:v for k,v in behind.items()if k in [byShort[x]for x in ('blast','fridge','mixer','proofer','cart-a','cart-b','prep-large','prep-mid','prep-small','sink','ingredient-rack')]}
  gates['straightBehindRegisteredProduction']=sum(prod.values())>=20 and len(prod)>=2
 if key=='production':
  gates['nativeMixerAndProofer']=all(first.get(byShort[x],0)>=25 for x in p['targets']);gates['emptyOvenReservationFloorVisible']=gapHits>=10
 gates={k:bool(v)for k,v in gates.items()}
 return {'terminal':'PASS_MUGI_STILL_SOURCE_COMPOSITION_ONLY'if all(gates.values())else'HOLD_MUGI_STILL_SOURCE_COMPOSITION','gates':gates,'eyeClearanceM':clear,'nearHits':near,'actualTargetProjection':proj,'firstHitCounts':counts,'sourceFixtureFirstHits':first,'windowApertureRays':aperture,'registeredPaneFirstHits':paneHits,'samePaneExitRays':through,'straightBehindFixtureCounts':behind,'emptyOvenReservationFloorHits':gapHits,'scope':'synthetic independent fixed camera and source straight-ray visibility only; no physical route, glass optical or operational claim'}
results={k:camera_probe(k,v)for k,v in source['poses'].items()}
# Reproduce the previously accepted fixed reference B rig: 12 analytic presentation lights only, source OFF unchanged.
extra=[]
for row in light_rows:
 ld=bpy.data.lights.new('PRESENTATION_ONLY__'+row['id'],'AREA');ld.energy=36;ld.shape='RECTANGLE';ld.size=1.210;ld.size_y=.076;ld.color=(1,1,1);o=bpy.data.objects.new(ld.name,ld);scene.collection.objects.link(o);o.location=row['centerBlenderM'];o.rotation_euler=(0,0,0);extra.append(o)
bpy.context.view_layer.update();actual_rig=scene_lights();assert actual_rig==historical['arms'][1]['sceneLights'] and len(actual_rig)==15 and digest()==initial
scene.render.resolution_x=640;scene.render.resolution_y=360;scene.cycles.samples=32;scene.render.use_persistent_data=False
def settings():return {'engine':scene.render.engine,'device':scene.cycles.device,'resolution':[scene.render.resolution_x,scene.render.resolution_y],'samples':scene.cycles.samples,'seed':scene.cycles.seed,'threads':scene.render.threads,'denoise':scene.cycles.use_denoising,'adaptive':scene.cycles.use_adaptive_sampling,'view':scene.view_settings.view_transform,'look':scene.view_settings.look,'exposure':scene.view_settings.exposure,'gamma':scene.view_settings.gamma,'world':list(world.node_tree.nodes['Background'].inputs[0].default_value)+[world.node_tree.nodes['Background'].inputs[1].default_value],'maxBounces':scene.cycles.max_bounces,'diffuseBounces':scene.cycles.diffuse_bounces,'glossyBounces':scene.cycles.glossy_bounces,'transmissionBounces':scene.cycles.transmission_bounces}
fixed=settings()
def guard():assert digest()==initial and scene_lights()==actual_rig and settings()==fixed and not any(o.hide_render for o in imported)
guard();G={'terminal':'MUGI_INDUSTRY_SOURCE_PROBE_COMPLETE','sourceFingerprint':initial,'sourceStaticSHA':H(HERE2/'static.json'),'currentAssetBytesExact15':True,'historicalRawSourceNotFreshCurrentAppExport':True,'fixtureCount':29,'referenceRig':actual_rig,'setup':fixed,'results':results,'readyShots':[k for k,v in results.items()if all(v['gates'].values())],'scope':'independent fixed stills only, no final visual/renderer/video or operational certification'}
(out/'source-preflight.json').write_text(json.dumps(G,indent=2,ensure_ascii=False)+'\n')
proof.update(terminal='MUGI_INDUSTRY_ACTUAL_SOURCE_PROBE_COMPLETE_NO_RENDER',sourceScope=G['scope'],industrySourcePreflightSHA=H(out/'source-preflight.json'),readyShots=G['readyShots'],selectedShots=selected,frames=[]);save()
if mode=='render':
 old=pathlib.Path('/tmp/mugi-industry-audit-1255-probe-actual/source-preflight.json');assert os.environ['MUGI_AUDIT_PROBE_SHA']==H(old)==H(out/'source-preflight.json') and selected and len(set(selected))==len(selected)and all(k in G['readyShots']for k in selected)
 proof['terminal']='MUGI_INDUSTRY_ACTUAL_STILL_CAPTURE_PENDING';save()
 for key in selected:
  p=source['poses'][key];setup_pose(p);guard();file=out/(key+'.png');scene.render.filepath=str(file);t0=time.monotonic();bpy.ops.render.render(write_still=True);guard();assert file.is_file()and file.stat().st_size>1000
  proof['frames'].append({'role':key,'file':file.name,'pngSHA':H(file),'sourceFingerprint':initial,'seconds':time.monotonic()-t0,'pose':p});save()
 proof['terminal']='MUGI_INDUSTRY_STILLS_CAPTURED_VISUAL_REVIEW_REQUIRED';save()
print(proof['terminal'],G['readyShots'],flush=True)
