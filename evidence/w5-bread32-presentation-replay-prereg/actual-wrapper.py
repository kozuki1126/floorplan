"""Reuse exact historical BREAD1 V2 actual driver with separate W5 companion admission. No base write."""
import argparse,ast,importlib.util,json,pathlib,sys,types,hashlib
P=pathlib.Path;D=P(__file__).resolve().parent
sys.path.insert(0,str(D))
import binding as bind
H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
OLD=P('/tmp/mugi-rimg-sales-bread1-source/actual.py');OLD_SHA='260b054b73bad058b1c23e50310ebf79c943ec11378fa88d74190453983870d8'
W5=P('/tmp/w5-v4-slot48-benchmark-source/actual.py');W5_SHA='e2fbc73b7e7d3acefe68f446d3a81b6a3bb75afd247c40c964782612f86f40ed'
HIST=P('/tmp/mugi-rimg-sales-bread1-V2-actual')
def replace(s,a,b):assert s.count(a)==1,a;return s.replace(a,b)
def transformed():
 assert H(OLD)==OLD_SHA;s=OLD.read_text()
 s=replace(s,"assert str(out)=='/tmp/mugi-rimg-sales-bread1-V2-actual' and not out.exists();out.mkdir()","assert str(out)=='/tmp/w5-bread32-presentation-replay-lowres-actual' and not out.exists() and not out.is_symlink();out.mkdir();A=out/'source-from-package.glb';A.write_bytes(W5_SOURCE_BYTES);assert H(A)==PINS['A0']")
 s=replace(s,"scope='original fictional CG visual bread silhouettes only; no SKU/stock/price/hygiene/capacity/physical approval, no source edits, no renderer/video/whole-quality admission',sourceSupportStatus='excluded-reference-only',frames=[])","scope='private lowres companion exact replay only; not base W5 frame, native, inventory, price, quality or video admission',sourceSupportStatus='excluded-reference-only',frames=[],presentationBinding=W5_BINDING,**W5_FLAGS)")
 s=replace(s,"scene,meta=load('A0');assert meta==jr['meta'];setup(scene);bpy.context.view_layer.update()","scene,meta=load('A0');assert meta==jr['meta'];W5_ORIGINAL_GRAPH=W5_GRAPH(scene);assert W5_ORIGINAL_GRAPH==W5_BINDING['source']['sourceGraphSha256'];setup(scene);bpy.context.view_layer.update();W5_CAMERA_PROOF=W5_CHECK_CAMERA(scene);rec['w5CameraProof']=W5_CAMERA_PROOF;rec['w5SourceGraphSHA']=W5_ORIGINAL_GRAPH;save()")
 s=replace(s,"  assert H(A)==PINS['A0']","  assert H(A)==PINS['A0'];assert W5_GRAPH(scene)==W5_ORIGINAL_GRAPH;assert W5_CHECK_CAMERA(scene)==W5_CAMERA_PROOF")
 s=replace(s," C,props,rows=prop.build(scene,bv,os,anc);guard()"," C,props,rows=prop.build(scene,bv,os,anc);W5_CHECK_PROPS(props,rows);guard()")
 s=replace(s," assert all(gates.values()),('source masks HOLD',gates)"," assert all(gates.values()),('source masks HOLD',gates);W5_CHECK_MASK(m,native);rec['historicCompanionMasksDecodedExact']=True;save()")
 s=replace(s," C,props,rows2=prop.build(scene,bv,os,anc);assert rows2==rows;guard()"," C,props,rows2=prop.build(scene,bv,os,anc);assert rows2==rows;W5_CHECK_PROPS(props,rows2);guard()")
 s=replace(s," b=capture('B');v,g=optical(a,b,m,cp,rows);rec['optical']=dict(values=v,gates=g);save()"," b=capture('B');assert np.array_equal(b,png_rgb(W5_HIST/'B.png'));rec['historicCompanionBDecodedExact']=True;v,g=optical(a,b,m,cp,rows);rec['optical']=dict(values=v,gates=g);save()")
 s=replace(s," source_bvh(scene);rec['A0A1DecodedExact']=True;rec['terminal']='PASS_BREAD1_V2_LOCAL_ONLY_WHOLE_VISUAL_REVIEW';save()"," source_bvh(scene);W5_REVALIDATE();rec['A0A1DecodedExact']=True;rec['terminal']='PASS_BREAD1_V2_LOCAL_ONLY_WHOLE_VISUAL_REVIEW';rec['presentationReplayTerminal']='CAPTURED_W5_COMPANION_LOCAL_REPLAY_PENDING_INDEPENDENT';save()")
 ast.parse(s);return s
def main():
 import bpy,numpy as np
 from mathutils import Vector
 p=argparse.ArgumentParser();p.add_argument('base',type=P);p.add_argument('base_sha');p.add_argument('audit',type=P);p.add_argument('audit_sha');p.add_argument('selection',type=P);p.add_argument('selection_sha');a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
 args=(a.base,a.base_sha,a.audit,a.audit_sha,a.selection,a.selection_sha)
 manifest,candidate,baseline,raw=bind.admission(*args)
 assert H(W5)==W5_SHA and H(HIST/'receipt.json')=='aac04d8129ca0afd26aad8bfae8ad1462aca9e553ad770ed33cad987645934cc'and H(HIST/'B.png')=='a5890d058ed765c2b5491ebb08ebf75f4002737f76ddd97d57e97915695d6975'and H(HIST/'source-owner-masks.npz')=='e2f09d10b51f32c0495f9678772a9be6de5fe7b255d2b521442aa536337f4105'
 sp=importlib.util.spec_from_file_location('exact_w5_source_graph',W5);w=importlib.util.module_from_spec(sp);sp.loader.exec_module(w)
 ids={q['presentationObjectId']for q in candidate['props']};rows_h=json.loads((HIST/'receipt.json').read_bytes())['sourceMasks']['rows'];pose=baseline['slot']['pose']
 def graph(scene):
  authored=[o for o in scene.objects if o.name.startswith('CG_ONLY_BREAD_REFERENCE_')]
  assert not authored or set(o.name for o in authored)==ids
  return w.source_graph(types.SimpleNamespace(objects=[o for o in scene.objects if o.name not in ids]))
 def camera(scene):
  cfg=w.config(scene,baseline['slot']);cam=scene.camera;rot=cam.matrix_world.to_quaternion()
  assert (cam.matrix_world.translation-Vector(pose['blenderEyeM'])).length<=2e-6 and (rot@Vector((0,0,-1))-Vector(pose['blenderForward'])).length<=2e-6 and (rot@Vector((0,1,0))-Vector(pose['blenderUp'])).length<=2e-6
  assert cfg['size']==[640,360]and cfg['samples']==32 and cfg['seed']==17 and cfg['threads']==1 and not cfg['adaptive']and not cfg['denoise']and cfg['engine']=='CYCLES'and cfg['device']=='CPU'and cfg['display']==['AgX','None',0.0,1.0]and cfg['rig']==baseline['configuration']['rig']and cfg['world']==baseline['configuration']['world']and cfg['bounces']==baseline['configuration']['bounces']
  assert cfg['actualCamera']['lens']==24 and cfg['actualCamera']['sensorWidth']==36 and cfg['actualCamera']['sensorFit']=='HORIZONTAL'and abs(cfg['actualCamera']['near']-.05)<1e-7
  return cfg
 def props_check(props,rows):
  assert rows==rows_h and len(props)==32 and set(o.name for o in props)==ids
  for o,p,q in zip(props,candidate['props'],rows):
   assert o.name==p['presentationObjectId']==q['id']and o.get('visualHostReference')==p['visualHostFixtureId']and o.get('authoredRole')==p['geometryRole']and o.get('selectableId')is None and o.get('importedAssetId')is None and o.parent is None
   assert (o.location-Vector(p['worldCenterBlenderM'])).length<=2e-6 and tuple(o.scale)==(1,1,1)and tuple(o.rotation_euler)==(0,0,0)
  # Independently re-check imported source triangle AABBs against every exact prop bbox.
  # Same conservative interior-overlap epsilon as original frozen raw support check.
  lo=[];hi=[]
  for obj in sorted(bpy.context.scene.objects,key=lambda x:x.name):
   if obj.type!='MESH' or obj.name in ids:continue
   me=obj.data;me.calc_loop_triangles();v=[obj.matrix_world@q.co for q in me.vertices]
   for t in me.loop_triangles:
    q=np.asarray([v[k]for k in t.vertices],dtype=np.float64);lo.append(q.min(axis=0));hi.append(q.max(axis=0))
  lo=np.asarray(lo);hi=np.asarray(hi);assert lo.shape==hi.shape==(102162,3)
  for q in rows:
   a,b=np.asarray(q['bbox'],dtype=np.float64);assert not np.any(np.all((hi>=a+1e-6)&(lo<=b-1e-6),axis=1)),q['id']

 def mask_check(m,native):
  with np.load(HIST/'source-owner-masks.npz',allow_pickle=False)as old:assert np.array_equal(m,old['propIndex'])and np.array_equal(native,old['nativeOwner'])
 def revalidate():
  m,c,r,b=bind.admission(*args);assert m==manifest and c==candidate and r==baseline and b==raw
 out='/tmp/w5-bread32-presentation-replay-lowres-actual';assert not P(out).exists();script=transformed()
 # Legacy driver is isolated exact source; only output path, closure/identity guards and evidence additions differ.
 sys.argv=[str(OLD),'--',out]
 ns={'__name__':'__main__','__file__':str(OLD),'W5_BINDING':manifest,'W5_SOURCE_BYTES':raw,'W5_FLAGS':bind.FLAGS,'W5_GRAPH':graph,'W5_CHECK_CAMERA':camera,'W5_CHECK_PROPS':props_check,'W5_CHECK_MASK':mask_check,'W5_HIST':HIST,'W5_REVALIDATE':revalidate}
 exec(compile(script,str(OLD),'exec'),ns)
if __name__=='__main__':main()
