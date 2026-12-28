"""COVER1-V3 alpha-only actual runner, actual only on root grant."""
import bpy,sys,ast,json,hashlib,math,time,subprocess,os,struct
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
P=Path(__file__).resolve().parent;BASE=Path('/tmp/mugi-diffuser-meshlight-prereg')
assert H(P/'render-prereg.json')=='81dea42ac9d60eb9f14828f1e0e952682857a08bcd4ec34cd2efc510b6d3f459'
q=json.loads((P/'render-prereg.json').read_text());assert H(P/'candidate.py')==q['candidateSHA']
PROBE=Path('/tmp/mugi-production-glass-COVER1-V2-probe-actual/probe.json');assert H(PROBE)==q['actualProbeSHA'];probe=json.loads(PROBE.read_text());assert probe['terminal']=='PASS_COVER1_V2_ACTUAL_SOCKET_CONTINUOUS_PANE_RAYS_ONLY' and all(probe['gates'].values())
assert H(BASE/'source-receipt.json')=='cb711263be1c5c49f377ae8f325bcc1093d3467e3f9b69a5fa838ebe67a7b80b'
sys.path.insert(0,str(P));import candidate as cover
h1=cover.h1;c=cover.l3;l4=cover.l5
PREV=Path('/tmp/mugi-diffuser-meshlight-L3-actual');H1=Path('/tmp/mugi-diffuser-hybrid-H1-actual');S64=Path('/tmp/mugi-diffuser-hybrid-H1-S64-actual');A64=Path('/tmp/mugi-diffuser-hybrid-H1-A64-match-actual');L5=Path('/tmp/mugi-diffuser-meshlight-L5-actual')
assert H(PREV/'receipt.json')=='896a11025ae98c43e1cfbe6380b405b910d0b5b665d9d974407f5576d7999dfc'
assert H(H1/'receipt.json')==q['H1ActualReceiptSHA'] and H(H1/'comparison.json')==q['H1ActualComparisonSHA'] and H(S64/'receipt.json')==q['H1B64ReceiptSHA'] and H(S64/'comparison.json')==q['H1B64ComparisonSHA'] and H(A64/'receipt.json')==q['analyticA64ReceiptSHA'] and H(A64/'comparison.json')==q['analyticA64ComparisonSHA']
oldL3=json.loads((PREV/'receipt.json').read_text());oldL5=json.loads((L5/'receipt.json').read_text());oldH1=json.loads((H1/'receipt.json').read_text());oldS64=json.loads((S64/'receipt.json').read_text());physical=q['H1B64']
assert H(S64/'B.png')==physical['pngSHA'] and H(S64/'B.exr')==physical['exrSHA'] and H(A64/'A.png')==q['analyticA64PNG'] and H(A64/'A.exr')==q['analyticA64EXR']
ORIG=Path('/tmp/mugi-shelf-dressing-HD-prereg/studio.py');HIST=Path('/tmp/mugi-shelf-dressing-HD-actual-NEW')
assert H(ORIG.parent/'props.py')=='0dcc28bef864f9ef48ac5a385a2d04408d4d891b80afe53a6fa4a4d1d5ad5bb8' and H(ORIG.parent/'static-receipt.json')=='691d9652572e72a4cc73e37d3c791312a6f4d5f117bf4547ab595692da1eb203' and H(ORIG.parent/'path.py')=='f5f7f7d883492ec605619fb745216199c46825722adf6d9d87ccde58aedf8e86'
assert H(ORIG)=='497eb8719eb47461e8d37c836a5df043a22ace9c420f4af808cb596c42dc875c' and H(HIST/'B.png')=='ec930c2fd43e3169079c522198a51bb7e31d2f9ab63c0deb3048c2d1b5f7eb52' and H(HIST/'receipt.json')=='18eed732d09bfeb38a3356cdd57d2e4726711d5368748fd256990dc864a9cb92'
old=json.loads((HIST/'receipt.json').read_text())
PYTHON='/opt/codex/runtimes/codex-primary-runtime/dependencies/python/bin/python';assert H(PYTHON)=='ffa91f4fb142089dcfe1b2b874ce8641ef1a6f55c2505b8a81ca687ed7b8e796'
import importlib.util
M=Path('/tmp/mugi-close-crust1-prereg/candidate.py');assert H(M)=='38a2cb98596d5a15dbb5c86e1453d3a9832a9b50a3ef4142098be16aecb01d86'
sp=importlib.util.spec_from_file_location('props_snapshot',M);ps=importlib.util.module_from_spec(sp);sp.loader.exec_module(ps)
def config(scene):
 c0=scene.cycles;r=scene.render;v=scene.view_settings
 return {'camera':[list(x)for x in scene.camera.matrix_world],'lens':scene.camera.data.lens,'sensorWidth':scene.camera.data.sensor_width,'resolution':[r.resolution_x,r.resolution_y,r.resolution_percentage],'samples':c0.samples,'seed':c0.seed,'cpu':c0.device,'threads':r.threads,'denoise':c0.use_denoising,'adaptive':c0.use_adaptive_sampling,'guiding':c0.use_guiding,'minBounces':c0.min_light_bounces,'maxBounces':c0.max_bounces,'diffuse':c0.diffuse_bounces,'glossy':c0.glossy_bounces,'transmission':c0.transmission_bounces,'AgX':[scene.display_settings.display_device,v.view_transform,v.look,v.exposure,v.gamma,v.use_curve_mapping],'PNG':[r.image_settings.file_format,r.image_settings.color_mode,r.image_settings.color_depth],'world':[list(scene.world.node_tree.nodes['Background'].inputs[0].default_value),scene.world.node_tree.nodes['Background'].inputs[1].default_value]}
def masks(objects,sourceBVH,verts,triangles,sourceOwners,ancestor,axes,HF,VF):
 pos,forward,right,up=axes;labels=sorted({o.name for o in sourceOwners}|{o.name for o in objects});assert len(labels)<65534
 idx={name:i+1 for i,name in enumerate(labels)};fixtureids=sorted(x['owner']for x in c.R['users'])
 vv=[];tt=[];oo=[]
 for o in objects:
  me=o.data;me.calc_loop_triangles();base=len(vv);vv.extend(tuple(o.matrix_world@v.co)for v in me.vertices)
  for tr in me.loop_triangles:tt.append(tuple(base+i for i in tr.vertices));oo.append(o)
 assert len(tt)==6208
 pb=BVHTree.FromPolygons(vv,tt,all_triangles=True)
 own=bytearray(640*360*2);emit=bytearray(640*360);house=bytearray(640*360);nV=0
 for y in range(360):
  for x in range(640):
   d=(forward+right*((x+.5)/640*2-1)*math.tan(math.radians(HF)/2)+up*(1-(y+.5)/360*2)*math.tan(math.radians(VF)/2)).normalized()
   a=sourceBVH.ray_cast(pos,d,100);b=pb.ray_cast(pos,d,100);p=y*640+x
   if b[2]is not None and (a[2]is None or b[3]<a[3]):struct.pack_into('<H',own,p*2,idx[oo[b[2]].name]);continue
   if a[2]is None:continue
   o=sourceOwners[a[2]];struct.pack_into('<H',own,p*2,idx[o.name]);owner=ancestor(o,'selectableId')
   if owner not in fixtureids:continue
   face=triangles[a[2]];va,vb,vc=[Vector(verts[i])for i in face];ng=(vb-va).cross(vc-va).normalized()
   diffuse=any(s.material and s.material.name==c.MATERIAL for s in o.material_slots)
   if diffuse and -ng.z>.5 and ng.dot(d)<0:emit[p]=fixtureids.index(owner)+1
   else:house[p]=fixtureids.index(owner)+1
 return labels,fixtureids,bytes(own),bytes(emit),bytes(house)
def save_linear(scene,p):
 q=scene.render.image_settings;old=(q.file_format,q.color_mode,q.color_depth,q.exr_codec)
 im=bpy.data.images.get('Render Result');assert im is not None
 try:
  q.file_format='OPEN_EXR';q.color_mode='RGB';q.color_depth='32';q.exr_codec='ZIP';im.save_render(str(p),scene=scene)
 finally:q.file_format=old[0];q.color_mode=old[1];q.color_depth=old[2];q.exr_codec=old[3]
 assert p.is_file()
def run(scene,out,imported,objects,proof,sourceBVH,verts,triangles,owners,ancestor,axes,HF,VF,digest,initial,scene_lights,rig):
 assert all(json.loads(json.dumps(proof[k]))==old[k]for k in proof if k not in ('terminal','arms')) and old['propEvidence']['objects']==48
 conf=config(scene);assert conf['resolution']==[640,360,100] and conf['samples']==16 and conf['seed']==17 and conf['cpu']=='CPU' and conf['threads']==1 and not conf['denoise']and not conf['adaptive']and not conf['guiding']
 shape=l4.shape_digest(imported);props=ps.snapshot(objects);matOff=c.material_snapshot(imported);lightOff=c.light_snapshot(scene)
 assert digest()==initial==old['sourceFingerprint']and scene_lights()==rig and conf==oldL3['config']
 base=masks(objects,sourceBVH,verts,triangles,owners,ancestor,axes,HF,VF);assert list(base[:2])==[oldL3['ownerLabels'],oldL3['fixtureLabels']]
 proof.update({'terminal':'COVER1_V3_SOURCE_MASK_PENDING','config':conf,'nativeGeometrySHA':shape,'propsSnapshotSHA':ps.digest(props),'historicalImageSHA':physical['pngSHA'],'historicalReceiptSHA':q['H1B64ReceiptSHA'],'preregSHA':H(P/'render-prereg.json'),'ownerLabels':base[0],'fixtureLabels':base[1],'arms':[]})
 def save():(out/'receipt.json').write_text(json.dumps(proof,indent=2)+'\n')
 def mask(arm):
  m=masks(objects,sourceBVH,verts,triangles,owners,ancestor,axes,HF,VF);assert m==base
  for k,z in zip(('owners','emitters','housing'),m[2:]):
   f=out/(arm+'-'+k+'.bin');assert not f.exists();f.write_bytes(z)
  save()
 def audit(mode):subprocess.run([PYTHON,str(P/'audit.py'),mode,str(out)],check=True,env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1'})
 def render(arm,expectedMaterial,expectedLight,expectedNative,expectedLayout):
  def check():
   assert config(scene)==conf and l4.shape_digest(imported)==shape and ps.snapshot(objects)==props and c.material_snapshot(imported)==expectedMaterial and c.light_snapshot(scene)==expectedLight and digest()==expectedNative and l4.material_layout(imported)==expectedLayout
  check()
  f=out/(arm+'.png');ex=out/(arm+'.exr');assert not f.exists()and not ex.exists();scene.render.filepath=str(f);t=time.monotonic();bpy.ops.render.render(write_still=True);elapsed=round(time.monotonic()-t,3);save_linear(scene,ex);check()
  proof['arms'].append({'arm':arm,'pngSHA':H(f),'linearEXRSHA':H(ex),'elapsedSeconds':elapsed,'nativeDigest':expectedNative,'geometrySHA':shape,'propSHA':ps.digest(props),'masksSHA':{k:H(out/(arm+'-'+k+'.bin'))for k in ('owners','emitters','housing')}});save()
 mat0=matOff;light0=lightOff;layout0=l4.material_layout(imported)
 assert digest()==initial==oldL3['sourceFingerprint'] and ps.digest(props)==oldL3['propsSnapshotSHA']
 assert conf==oldH1['config'] and shape==oldH1['nativeGeometrySHA'] and ps.digest(props)==oldH1['propsSnapshotSHA']
 state=h1.attach(scene,imported,ancestor);proof['candidateEvidence']=state[-1];matB=c.material_snapshot(imported);lightB=c.light_snapshot(scene);layoutB=l4.material_layout(imported);nativeB=digest();assert nativeB==physical['nativeDigest'] and state[-1]==oldH1['candidateEvidence']
 state5=state[0];alias=state5[0].name;oldGraph=state5[5][c.MATERIAL];newGraph=matB[alias];removed={'MESH_L1 world down dot','MESH_L1 outward down face predicate','MESH_L1 mask product'}
 import copy
 nodes=copy.deepcopy({k:v for k,v in oldGraph['nodes'].items() if k not in removed});scale='MESH_L1 matched nominal radiance';oldScale=state[1];changes=[i for i,x in enumerate(nodes[scale][1]) if x[1]==oldScale];assert len(changes)==1;nodes[scale][1][changes[0]][1]=q['fixedBudget']['storedFloat32MeshRadiance']
 assert newGraph['base'][1:]==oldGraph['base'][1:] and newGraph['nodes']==nodes
 expectedLinks=[x for x in oldGraph['links'] if x[0] not in removed and x[2] not in removed]+[['MESH_L1 front side only','Value','MESH_L1 matched nominal radiance','Value']]
 assert newGraph['links']==sorted(expectedLinks)
 assert matB[c.MATERIAL]==matOff[c.MATERIAL] and all(matB[k]==v for k,v in matOff.items()) and set(matB)==set(matOff)|{alias}
 for k,v in light0.items():assert lightB[k]==([*v[:3],q['fixedBudget']['storedFloat32ProxyEnergy'],*v[4:]] if k.startswith('PRESENTATION_ONLY__') else v)
 assert len(lightB)==15 and state[-1]['sourceFaceEvidence']==oldL5['candidateEvidence'] and state5[-1]['sourceShapeUVNormalSHA']==shape
 assert sum(v!=layout0[k] for k,v in layoutB.items())==12
 proof['independentCandidateChecks']={'aliasGraphExactL5ButRadiance':True,'originalOFFMaterialGraphExact':True,'otherMaterialsExact':True,'proxyPowerOnlyChanged':True,'changedMaterialLayouts':12,'shapeUVNormalExact':True,'priorL5SourceFaceEvidenceExact':True}
 proof['actualEnergyWitness']={'proxyCount':12,'proxyEnergies':[float(o.data.energy) for o in state5[2]],'storedMeshRadiance':float(state5[0].node_tree.nodes[scale].inputs[1].default_value),'sourceAreaM2':q['fixedBudget']['sourceDownwardAreaM2']}
 assert proof['independentCandidateChecks']==oldH1['independentCandidateChecks'] and proof['actualEnergyWitness']==oldH1['actualEnergyWitness']
 scene.cycles.samples=64;conf=config(scene);assert conf==q['config'];proof['config']=conf;proof['samples']=64;proof['historicalB64ExactSource']=True
 mask('A0');audit('maskA0');render('A0',matB,lightB,nativeB,layoutB);audit('RGB0')
 cstate=cover.attach(scene,imported,ancestor);proof['coverEvidence']=cstate[-1];matC=c.material_snapshot(imported);lightC=c.light_snapshot(scene);nativeC=digest()
 assert nativeC!=nativeB and l4.shape_digest(imported)==shape and l4.material_layout(imported)==layoutB and lightC==lightB and ps.snapshot(objects)==props
 name=q['actualTargetImportedMaterial'];assert cstate[0].name==name and cstate[-1]['object']==q['actualOwnerName'] and cstate[-1]['owner']==q['owner']
 expected=copy.deepcopy(matB[name]);x=[i for i,v in enumerate(expected['nodes']['Principled BSDF'][1])if v[0]=='Alpha'];assert len(x)==1 and expected['nodes']['Principled BSDF'][1][x[0]][1]==q['actualSocket']['alpha'];expected['nodes']['Principled BSDF'][1][x[0]][1]=1.
 assert matC[name]==expected and all(matC[k]==v for k,v in matB.items()if k!=name) and set(matC)==set(matB)
 proof['independentAlphaOnlyCheck']={'targetMaterial':name,'targetOwner':q['owner'],'changedSocket':'Alpha','alphaBefore':q['actualSocket']['alpha'],'alphaAfter':1.,'allOtherMaterialsExact':True,'allOtherNodesSocketValuesLinksExact':True,'sourceGeometryAndUVNormalExact':True,'lightsEnergyExact':True}
 mask('B');audit('maskB');render('B',matC,lightC,nativeC,layoutB)
 cover.detach(scene,imported,cstate);assert digest()==nativeB and c.material_snapshot(imported)==matB and c.light_snapshot(scene)==lightB and l4.material_layout(imported)==layoutB and l4.shape_digest(imported)==shape
 mask('A1');audit('maskA1');render('A1',matB,lightB,nativeB,layoutB)
 h1.detach(scene,imported,ancestor,state);assert digest()==initial and scene_lights()==rig and c.material_snapshot(imported)==matOff and c.light_snapshot(scene)==lightOff and l4.shape_digest(imported)==shape and l4.material_layout(imported)==layout0
 proof['originalOFFRestorationExact']=True;proof['terminal']='COVER1_V3_ACTUAL_THREE_ARMS_COMPARE_PENDING';save()
# Exact original source prefix and original B dressing proof, without original renders.
s=ORIG.read_text();start=s.index("for arm in ['A0','B','A1']:")
b=s.index('  collection,objects,rows=build_props',start);e=s.index(' else:\n',b)
block=s[b:e];assert block.count("proof['propEvidence']")==1
block='\n'.join(x[2:]if x.startswith('  ')else x for x in block.splitlines())+'\n'
s=s[:start]+block+"RUN(scene,out,imported,objects,proof,bvh,verts,triangles,triangle_owners,ancestor_value,camera_axes(sample),H_FOV,V_FOV,digest,initial,scene_lights,rig)\nremove_props(scene,collection,objects);assert digest()==initial and scene_lights()==rig\n"
ast.parse(s);exec(compile(s,str(ORIG),'exec'),{'__file__':str(ORIG),'__name__':'__main__','RUN':run})
