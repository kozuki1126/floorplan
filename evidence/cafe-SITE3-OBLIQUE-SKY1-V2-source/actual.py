"""Root-gated actual SITE3 diagnostic only. No app/source edits or video."""
import pathlib,hashlib,json,os,ast,sys,importlib.util,math,time
D=pathlib.Path(__file__).parent;P=pathlib.Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
OR=P('/tmp/cafe-xfx3-cinematic264-stills-v1/xfx3_cinematic264_representative_stills.py')
assert H(OR)=='ddcac02ced675b63f3593a3f9d35aa4559cdb2b7a32007c837f0237b287c14ae'
OBLIQUE=P('/tmp/cafe-SITE3-oblique40-V2-source/actual.py');OLD=P('/tmp/cafe-SITE3-oblique40-V2-render-actual')
assert H(OBLIQUE)=='c794ed5293b03d07ec1434af45dea6dab0b7799bc78f0de3dcc261fdaf293559' and H(OLD/'receipt.json')=='e2c980b113b9977554716a4eef045cd77269a6cba30287c70f7e6e07a66cdf73' and H(OLD/'B.png')=='63c8d605036f286e73cd23ef4c7889b7fcfca8e4be34d708958de32460de7cb3' and H(OLD/'camera-geometry.json')=='d1d13a66305cb3b8187d539cb2f4dcfbf7cbf2f55b15438fa623e3b711313e32'
assert H(D/'serialization-proof.json')=='f6d65314f37cd4f7f86fc71773cda9da1dc833bb9fd041136433974a3892a1d8'
assert H('/tmp/cafe-SITE3-OBLIQUE-SKY1-render-actual/receipt.json')=='9ae1b4a169430e1f4ad575a8f029f323310ef8b395b95f2792b11cf14bd540bb' and H('/tmp/cafe-SITE3-OBLIQUE-SKY1-setup-diagnosis-actual/receipt.json')=='78555dac5cbe00da24846f6fb5e75d9afb10a7643915c43353b415a05db3c4d1' and H('/tmp/cafe-SITE3-OBLIQUE-SKY1-setup-diagnosis-actual/setup-traceback.log')=='914168fec2da5e7e4f688bdb786ef925ebc9e6d216cc33c2fe1c3db18e3fb48a'
assert H(D/'anchor.json')=='0ac1c3d12ebddf6ca39b656406a7c156d42043a8c8d18f68b5adac1b7b303bd8' and H(D/'world.py')=='5a159abdcab73596fa79d2ba0faa24755634cb6700f8917b81ac4982183032a0'
MODE=os.environ['SKY1_MODE'];assert MODE in ('probe','render')
def runner(a,o,rp,adj,cin,g,fresh,base,imported,poses,scene,cam,guard,camera_state,site_objs,ledger,world_guard,world_state,world_fixed):
 import bpy,types,subprocess
 # exact prior native geometry and context probe, no rendering, leaves camera and site context active.
 oldmode=os.environ.get('OBLIQUE_MODE');os.environ['OBLIQUE_MODE']='probe'
 try:
  src=OBLIQUE.read_text().split('# Original exact static/lighting/camera reconstruction;')[0]
  mod=types.ModuleType('oblique_exact_probe_only');mod.__file__=str(OBLIQUE);exec(compile(src,str(OBLIQUE),'exec'),mod.__dict__)
  mod.runner(a,o,rp,adj,cin,g,fresh,base,imported,poses,scene,cam,guard,camera_state,site_objs,ledger)
 finally:
  if oldmode is None:os.environ.pop('OBLIQUE_MODE',None)
  else:os.environ['OBLIQUE_MODE']=oldmode
 assert o['terminal']=='PASS_OBLIQUE40_ACTUAL_CAMERA_GEOMETRY_ONLY' and H(a.out/'camera-geometry.json')==H(OLD/'camera-geometry.json')
 G=json.loads((a.out/'camera-geometry.json').read_text());assert len(site_objs)==6 and all(G['gates'].values()) and base.digest(site_objs)==G['contextFingerprint'] and base.digest(imported)==G['sourceFingerprint']
 o.update({'terminal':'HOLD_SKY1_PENDING','frames':[],'cameraGeometrySHA':H(a.out/'camera-geometry.json')});adj.receipt(rp,o)
 p=json.loads((OBLIQUE.parent/'pose.json').read_text());cs=camera_state();assert adj.set_camera(scene,cam,p)==G['camera'] and camera_state()==cs
 def load(n):
  spec=importlib.util.spec_from_file_location(n,D/(n+'.py'));m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
 masks=load('masks');world=load('world');old=adj.decode_rgb((OLD/'B.png').read_bytes());M=masks.freeze(imported,site_objs,base,p,a.out,old)
 def check_context():
  guard();assert camera_state()==cs and base.digest(site_objs)==G['contextFingerprint'] and base.digest(imported)==G['sourceFingerprint']
 oldWorld=scene.world;s0=world.snapshot(oldWorld)
 def setnew():
  state=world.attach(scene);world_guard[0]=lambda:scene.world==state['candidate'] and world.snapshot(state['candidate'])==state['candidateSnapshot'] and world.snapshot(state['old'])==state['oldSnapshot'];check_context();return state
 def reset(state):
  world.restore(scene,state);world_guard[0]=lambda:scene.world==oldWorld and world_state()==world_fixed and world.snapshot(oldWorld)==s0;check_context()
 state=setnew();W={'oldSnapshot':state['oldSnapshot'],'newSnapshot':state['candidateSnapshot'],'anchorSHA':H(D/'anchor.json'),'sourceMaskSHA':M['sourceMaskSHA'],'cameraGeometrySHA':H(a.out/'camera-geometry.json'),'sourceContextUnchanged':True};(a.out/'world-graph-proof.json').write_text(json.dumps(W,indent=2)+'\n');reset(state)
 o.update({'sourceMaskSHA':M['sourceMaskSHA'],'worldGraphSHA':H(a.out/'world-graph-proof.json'),'sourceContextUnchanged':True});adj.receipt(rp,o)
 if MODE=='probe':o['terminal']='PASS_SKY1_ACTUAL_SOURCE_WORLD_PROBE_ONLY';return
 frozen=P('/tmp/cafe-SITE3-OBLIQUE-SKY1-probe-actual');assert H(frozen/'source-mask-receipt.json')==os.environ['SKY1_MASK_SHA']and H(frozen/'world-graph-proof.json')==os.environ['SKY1_WORLD_SHA'],'frozen-probe-receipt-pins'
 assert all(isinstance(x,list)and len(x)==6 for x in M['ownerRows']),'ownerRows-explicit-list-schema'
 for n in ['camera-geometry.json','source-mask-receipt.json','source-masks.npz','world-graph-proof.json']:assert H(frozen/n)==H(a.out/n),'byte-exact-fresh-probe-'+n
 assert json.loads((frozen/'world-graph-proof.json').read_text())==W and json.loads((frozen/'source-mask-receipt.json').read_text())==M and H(frozen/'source-masks.npz')==M['sourceMaskSHA'],'frozen-full-proof-equality-v2'
 vl=bpy.context.view_layer;vl.use_pass_environment=True;assert vl.use_pass_environment,'env-pass-enabled'
 scene.use_nodes=True;scene.render.use_compositing=True;nt=scene.node_tree;nt.nodes.clear();rl=nt.nodes.new('CompositorNodeRLayers');rl.layer=vl.name;comp=nt.nodes.new('CompositorNodeComposite');nt.links.new(rl.outputs['Image'],comp.inputs['Image']);fo={}
 for k in ('Combined','Env'):
  q=rl.outputs.get('Image'if k=='Combined'else'Env')or (rl.outputs.get('Environment')if k=='Env'else None);assert q and q.enabled,'compositor-socket-enabled-'+k
  n=nt.nodes.new('CompositorNodeOutputFile');n.format.file_format='OPEN_EXR';n.format.color_mode='RGB';n.format.color_depth='32';n.format.exr_codec='ZIP';n.file_slots[0].path=k+'-';nt.links.new(q,n.inputs[0]);fo[k]=n
 def arm(k):
  check_context();q=a.out/k;q.mkdir();dest=a.out/(k+'.png');assert not dest.exists()
  for key,n in fo.items():n.base_path=str(q);assert n.format.file_format=='OPEN_EXR' and n.format.color_depth=='32' and n.format.color_mode=='RGB'
  assert scene.render.use_compositing and vl.use_pass_environment and len(nt.nodes)==4 and len(nt.links)==3,'compositor-roster';scene.render.filepath=str(dest);t=time.monotonic();bpy.ops.render.render(write_still=True);check_context()
  b=ledger.safe_read(dest,ledger.PNG_MAX);ledger.png_structure(b,640,360);rgb=adj.decode_rgb(b);hdr={key:H(q/(key+'-0001.exr'))for key in fo};o['frames'].append({'arm':k,'pngSHA':H(dest),'decodedRGBSHA':hashlib.sha256(rgb).hexdigest(),'hdr':hdr,'seconds':time.monotonic()-t,'sourceFingerprint':base.digest(imported),'contextFingerprint':base.digest(site_objs),'activeWorld':scene.world.name});adj.receipt(rp,o);return rgb
 def audit(mode):subprocess.run(['/opt/codex/runtimes/codex-primary-runtime/dependencies/python/bin/python',str(D/'audit.py'),str(a.out),mode],check=True,env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1'})
 A=arm('A0');assert A==old,'historical RGB mismatch';audit('A0')
 state=setnew();assert world.snapshot(state['candidate'])==W['newSnapshot'];B=arm('B');reset(state);assert B!=A;audit('B')
 A1=arm('A1');assert A1==A; audit('final')
 o.update({'terminal':'PASS_SKY1_LOCAL_WORLD_REFERENCE_VISUAL_REVIEW_REQUIRED','A0A1DecodedExact':True,'qualityAdmission':False,'sourceContextUnchanged':True})
# Original exact static/lighting/camera reconstruction; newly created technical permit defines this separate action.
s=OR.read_text();i=s.index(" permit=json.loads");j=s.index(" a.out.mkdir()",i)
s=s[:i]+""" permit=json.loads(exact(a.permit,a.expected_permit_sha256));need(permit==SKY1_PERMIT,'separate SKY1 technical permit pins')
"""+s[j:]
s=s.replace("  def guard():need(","  site_objs=[]\n  world_guard=[lambda:world_state()==world_fixed]\n  def guard():need(").replace("sum(x.type=='MESH'for x in scene.objects)==mesh_count","sum(x.type=='MESH'for x in scene.objects)==mesh_count+len(site_objs)")
i=s.index("  hashes=set()");j=s.index(" except Exception as e:",i)
s=s[:i]+"""  SKY1_RUN(a,o,rp,adj,cin,g,fresh,base,imported,poses,scene,cam,guard,camera_state,site_objs,ledger,world_guard,world_state,world_fixed)
"""+s[j:]
s=s.replace("o['terminal']=='XFX3_CINEMATIC264_THREE_REPRESENTATIVE_STILLS_CAPTURED_ONLY'","o['terminal'] in ('PASS_SKY1_ACTUAL_SOURCE_WORLD_PROBE_ONLY','PASS_SKY1_LOCAL_WORLD_REFERENCE_VISUAL_REVIEW_REQUIRED')")
s=s.replace("'scope':'three nonadjacent source-exact representative stills; new 64spp raw profile, no continuity/visual-quality/video/producer acceptance; source exterior site not authored'","'scope':'SKY1 fixed SITE3 oblique profile, world only, source/context unchanged; no app/native mutation or quality/video admission'")
permit=json.loads((D/'permit.json').read_text())
assert s.count('and world_state()==world_fixed and')==1;s=s.replace('and world_state()==world_fixed and','and world_guard[0]() and')
s=s.replace("except Exception as e:o.update({'terminal':'HOLD_XFX3_CINEMATIC264_STILL_RENDER_OR_CAPTURE','issue':str(e)})","except Exception as e:\n  import traceback; (a.out/'V2-traceback.log').write_text(traceback.format_exc());o.update({'terminal':'HOLD_SKY1_V2_RENDER_OR_CAPTURE','issue':str(e)})")
ast.parse(s);exec(compile(s,str(OR),'exec'),{'__name__':'__main__','__file__':str(OR),'SKY1_RUN':runner,'SKY1_PERMIT':permit})
