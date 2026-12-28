"""Private SIGN-WALL1 source probe then separately permitted actual lowres A0/B/A1. No native writes."""
import argparse,hashlib,importlib.util,json,pathlib,struct,sys,time,traceback,types,ast,zlib
P=pathlib.Path;D=P(__file__).resolve().parent;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
import bpy,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
sys.path.insert(0,str(D));import material
RIMG=P('/tmp/mugi-rimg-fixed-sales-v1.py');W5=P('/tmp/w5-v4-slot48-benchmark-source/actual.py')
BASE=P('/tmp/mugi-rimg-fixed-sales-render-A0-v1/actual.png');LOW=P('/tmp/w5-bread32-presentation-replay-lowres-actual/source-owner-masks.npz')
FACE=D/'face-proof-actual.json';OID='wall-fictional-bakery-mugi-20261227-partition'
FLAGS={'rendererAdmission':False,'videoAdmission':False,'qualityAdmission':False,'nativePlacementAdmission':False,'ledgerAdmission':False}
def need(x,k):
 if not x:raise ValueError(k)
def canon(x):return json.dumps(x,sort_keys=True,separators=(',',':'),allow_nan=False,ensure_ascii=False).encode()
def sha(x):return hashlib.sha256(x).hexdigest()
def write(p,x):
 with p.open('x')as f:json.dump(x,f,sort_keys=True,indent=2,allow_nan=False);f.write('\n')
def module(p,h,name):
 need(H(p)==h,'source-pin:'+p.name);s=importlib.util.spec_from_file_location(name,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def source():
 w=module(W5,'e2fbc73b7e7d3acefe68f446d3a81b6a3bb75afd247c40c964782612f86f40ed','exact_w5')
 q,frame,raw=w.frozen();need(H(FACE)=='c6eb8669941c32e58c09a95d2dc849f9aeba3c981dc8b643ff8266bc4a59680c','raw-face-proof-pin')
 proof=json.loads(FACE.read_bytes());need(proof['terminal']=='PASS_SIGN_WALL1_RAW_FACE_GLYPH_PROJECTION_ONLY'and proof['sourceSceneSHA']==q['job']['sceneSha256'],'raw-face-proof-terminal')
 return w,q,frame,raw,proof
def actual_setup(w,q,frame,raw,proof,out):
 need(H(RIMG)=='4d406705130af58990919d55fb27d65017afe76775d9ca159fca6dda58434899'and H(BASE)=='f12946aaa6dc38234b8be361a5ea45ebf6c39ae2f8358d894bf36fb6542ebeca','legacy-source-pin')
 ns={'__name__':'exact_rimg','__file__':str(RIMG)};s=RIMG.read_text();cut="args=sys.argv[sys.argv.index('--')+1:]";need(s.count(cut)==1,'legacy-source-cut');exec(compile(s.split(cut)[0],str(RIMG),'exec'),ns)
 p=out/'source-from-package.glb';p.write_bytes(raw);need(H(p)==proof['sourceSceneSHA'],'zip-extracted-source');ns['A']=p
 scene,meta=ns['load']('A0');need(meta==json.loads(P('/tmp/w5-v4-slot48-probe-actual/receipt.json').read_bytes())['historical640Meta'],'historical-native-mask')
 graph=w.source_graph(scene);need(graph=='81ebc4ea112ddaf268776a9d039b677aca5a8c9a14d450824b6dc573b750e383','original-source-graph')
 ns['setup'](scene);bpy.context.view_layer.update();cfg=w.config(scene,frame)
 baseline=json.loads(P('/tmp/w5-v4-slot48-probe-actual/receipt.json').read_bytes())['configuration']
 need(cfg['size']==[640,360]and cfg['samples']==32 and cfg['seed']==17 and cfg['threads']==1 and cfg['rig']==baseline['rig']and cfg['world']==baseline['world']and cfg['bounces']==baseline['bounces']and not cfg['denoise']and not cfg['adaptive'],'fixed-lowres-rig')
 cam=scene.camera;rot=cam.matrix_world.to_quaternion();f=frame['pose'];need((cam.matrix_world.translation-Vector(f['blenderEyeM'])).length<=2e-6 and (rot@Vector((0,0,-1))-Vector(f['blenderForward'])).length<=2e-6 and (rot@Vector((0,1,0))-Vector(f['blenderUp'])).length<=2e-6,'slot48-camera')
 return scene,meta,cfg,ns,graph
def bbox(o):
 v=[o.matrix_world@q.co for q in o.data.vertices];return [list(min(x[k]for x in v)for k in range(3)),list(max(x[k]for x in v)for k in range(3))]
def approx(a,b):return len(a)==len(b)and all(abs(x-y)<=2e-6 for x,y in zip(a,b))
def actual_target(scene,ns):
 candidates=[]
 for o in scene.objects:
  if o.type!='MESH' or ns['owner'](o)!=OID:continue
  b=bbox(o);o.data.calc_loop_triangles()
  if len(o.data.loop_triangles)==12 and approx(b[0],[-.7,1.03,0])and approx(b[1],[2.45,1.17,3]):candidates.append(o)
 need(len(candidates)==1,'unique-actual-wall-box');o=candidates[0];need(len(o.data.materials)==1 and o.data.materials[0] and o.data.users==1,'actual-material-slot')
 m=o.data.materials[0];owners=[q.name for q in scene.objects if q.type=='MESH'and any(s.material==m for s in q.material_slots)];need(owners==[o.name],'actual-material-only-target')
 tri=[];nor=o.matrix_world.to_3x3().inverted().transposed()
 for q in o.data.loop_triangles:
  v=[o.matrix_world@o.data.vertices[k].co for k in q.vertices]
  if all(abs(k.y-1.03)<2e-6 for k in v)and (nor@q.normal).normalized().y<-.999999:tri.append([list(k)for k in v])
 need(len(tri)==2,'actual-front-two-triangles')
 return o,{'targetName':o.name,'sourceOwner':OID,'sourceBounds':bbox(o),'actualTriangleCount':12,'actualFrontTriangles':tri,'actualSourceMaterialName':m.name,'actualMaterialObjectUsers':owners,'selector':'unique raw-owner source box/face; no name guess'}
def geometry_hash(scene):
 h=hashlib.sha256()
 for o in sorted(scene.objects,key=lambda v:v.name):
  if o.type!='MESH':continue
  a=o.data;h.update(canon([o.name,[x for r in o.matrix_world for x in r],bool(o.hide_render)]))
  for x in a.vertices:h.update(canon(list(x.co)))
  for p in a.polygons:h.update(canon([list(p.vertices),int(p.material_index),bool(p.use_smooth)]))
  for u in a.uv_layers:
   h.update(u.name.encode())
   for q in u.data:h.update(canon(list(q.uv)))
 return h.hexdigest()
def owner_masks(scene,target,meta,ns):
 p=[];tris=[];owners=[]
 for o in sorted(scene.objects,key=lambda v:v.name):
  if o.type!='MESH':continue
  a=o.data;a.calc_loop_triangles();off=len(p);p.extend(tuple(o.matrix_world@v.co)for v in a.vertices)
  for q in a.loop_triangles:tris.append(tuple(off+k for k in q.vertices));owners.append(o)
 need(len(tris)==102162,'actual-source-triangle-count');b=BVHTree.FromPolygons(p,tris,all_triangles=True)
 need(H(LOW)=='e2f09d10b51f32c0495f9678772a9be6de5fe7b255d2b521442aa536337f4105','owner-mask-pin')
 with np.load(LOW,allow_pickle=False)as a:native=a['nativeOwner'].copy()
 need(sha(native.tobytes())==meta['maskSHA']and native.shape==(360,640),'legacy-native-mask-exact')
 rawink=(D/'ink-mask-u8.bin').read_bytes();glyph=json.loads((D/'glyph-receipt.json').read_bytes());need(sha(rawink)==glyph['maskPixelsSHA256'] and len(rawink)==230*1300,'exact-ink-pixel-bytes');ink=np.frombuffer(rawink,dtype=np.uint8).reshape(230,1300)
 rect=np.zeros((360,640),dtype=bool);alpha=np.zeros((360,640),dtype=np.uint8);gi=np.full((360,640),-1,dtype=np.int16)
 cam=scene.camera;eye=cam.matrix_world.translation;rot=cam.matrix_world.to_quaternion();f=rot@Vector((0,0,-1));rt=rot@Vector((1,0,0));up=rot@Vector((0,1,0));tan=.75;tv=.75*360/640;rect_count=0;oi=meta['ownerNames'].index(OID)
 # Projected bbox from exact prior source includes margin; no posthoc pixel exclusion.
 for y in range(45,108):
  for x in range(75,240):
   d=(f+rt*((2*(x+.5)/640-1)*tan)+up*((1-2*(y+.5)/360)*tv)).normalized()
   if abs(d.y)<1e-12:continue
   z=(1.03-eye.y)/d.y
   if z<=0:continue
   pos=eye+z*d
   if not(-.45<=pos.x<=2.15 and 2.42<=pos.z<=2.88):continue
   need(75<x<239 and 45<y<107,'rectangle-search-margin')
   hit=b.ray_cast(eye,d,z+.002);need(hit[0]is not None and owners[hit[2]]==target and abs(hit[0].y-1.03)<2e-6 and hit[1].y<-.999999 and native[y,x]==oi,'actual-first-wall-face-owner')
   rect[y,x]=True;rect_count+=1;ix=min(1299,max(0,int((pos.x+.45)/2.6*1300)));iy=min(229,max(0,int((1-(pos.z-2.42)/.46)*230)));alpha[y,x]=ink[iy,ix]
   if alpha[y,x]>=245:
    cand=[g['glyphIndex']for g in glyph['glyphs']if g['cellPx'][0]-7<=ix<=g['cellPx'][2]+7]
    need(len(cand)==1,'glyph-unique-body');gi[y,x]=cand[0]
 n=[int((gi==i).sum())for i in range(10)];need(rect_count>=3500 and all(v>=10 for v in n)and sum(n)>=300,'actual-glyph-visibility')
 return {'rectPixels':rect_count,'glyphBodyPixels':n,'inkBodyTotal':sum(n),'nativeOwnerSHA':sha(native.tobytes()),'rectSHA':sha(rect.tobytes()),'alphaSHA':sha(alpha.tobytes()),'glyphIdSHA':sha(gi.tobytes()),'allRectFirstHitsExactSourceTarget':True},(rect,alpha,gi,native)
def optical(A,B,m,meta):
 rect,alpha,gi,native=m;d=np.abs(A.astype(np.int16)-B.astype(np.int16));weights=np.array([.2126,.7152,.0722]);a=A@weights;v=B@weights;bg=rect&(alpha==0);rows=[]
 for i in range(10):
  q=gi==i;rows.append({'glyph':i,'pixels':int(q.sum()),'changedLuma20Fraction':float((np.abs(v[q]-a[q])>=20).mean()),'BContrastToWallMedianDN':float(np.median(v[bg])-np.median(v[q]))})
 control={}
 for x in ('bread-b','bread-c','cash'):
  key='fixture-fictional-bakery-mugi-20261227-'+x;q=native==meta['ownerNames'].index(key);control[x]={'medianAbsDN':float(np.median(d[q])),'meanAbsDN':float(d[q].mean())}
 gates={'allGlyphChanged80Percent':all(q['changedLuma20Fraction']>=.8 for q in rows),'allGlyphContrast20DN':all(q['BContrastToWallMedianDN']>=20 for q in rows),'inkChangedPixels':int(np.any(d[gi>=0]>0,axis=1).sum())>=300,'allNonTargetSubjectMedian1Mean3':all(q['medianAbsDN']<=1 and q['meanAbsDN']<=3 for q in control.values()),'clipIncreaseAtMostHalfPercent':float(((B>=250).all(-1)).mean()-((A>=250).all(-1)).mean())<=.005}
 return {'glyphMetrics':rows,'nonTargetSubject':control,'outsideRectChangedPixels':int(np.any(d[~rect]>0,axis=1).sum()),'gates':gates}
def png_decoder():
 old=P('/tmp/mugi-rimg-sales-bread1-source/actual.py');need(H(old)=='260b054b73bad058b1c23e50310ebf79c943ec11378fa88d74190453983870d8','historic-png-decoder-pin')
 tree=ast.parse(old.read_text());functions=[q for q in tree.body if isinstance(q,ast.FunctionDef)and q.name=='png_rgb'];need(len(functions)==1,'png-decoder-source')
 ns={'np':np,'struct':struct,'zlib':zlib};exec(compile(ast.Module(body=functions,type_ignores=[]),str(old),'exec'),ns);return ns['png_rgb']
def main():
 ap=argparse.ArgumentParser();ap.add_argument('mode',choices=['probe','render']);ap.add_argument('out',type=P);ap.add_argument('--probe',type=P);ap.add_argument('--probe-sha');ap.add_argument('--permit',type=P);ap.add_argument('--permit-sha');a=ap.parse_args(sys.argv[sys.argv.index('--')+1:])
 need(a.out==P('/tmp/w5-sign-wall1-'+a.mode+'-actual')and not a.out.exists()and not a.out.is_symlink(),'fresh-output');a.out.mkdir();r={'terminal':'HOLD_SIGN_WALL1_ACTUAL','mode':a.mode,**FLAGS};states=None
 try:
  w,q,frame,raw,fproof=source()
  if a.mode=='probe':need(a.probe is a.probe_sha is a.permit is a.permit_sha is None,'probe-no-permit')
  else:
   need(H(a.probe)==a.probe_sha and H(a.permit)==a.permit_sha,'permit-pins');old=json.loads(a.probe.read_bytes());permit=json.loads(a.permit.read_bytes())
   expected={'schema':'private-sign-wall1-one-lowres-aba-permit-v1','action':'one-private-local-sign-render-diagnostic','probeSha256':a.probe_sha,'driverSha256':H(__file__),'materialSha256':H(D/'material.py'),'inkMaskSha256':H(D/'ink-mask.png'),'baseSceneSha256':q['job']['sceneSha256'],'scope':'640x36032spp-seed17-no-base-ledger'}
   need(old['terminal']=='PASS_SIGN_WALL1_ACTUAL_FACE_MASK_BINDING_ONLY'and canon(permit)==canon(expected),'explicit-permit')
  scene,meta,cfg,ns,graph=actual_setup(w,q,frame,raw,fproof,a.out);target,binding=actual_target(scene,ns);before=geometry_hash(scene);other=w.source_graph(types.SimpleNamespace(objects=[o for o in scene.objects if o!=target]));mask,m=owner_masks(scene,target,meta,ns);np.savez_compressed(a.out/'owner-glyph-masks.npz',rect=m[0],alpha=m[1],glyphId=m[2],nativeOwner=m[3])
  state=material.attach(target)
  def guard():
   bpy.context.view_layer.update();need(geometry_hash(scene)==before and w.source_graph(types.SimpleNamespace(objects=[o for o in scene.objects if o!=target]))==other and canon(w.config(scene,frame))==canon(cfg) and H(a.out/'source-from-package.glb')==q['job']['sceneSha256'],'geometry-non-target-config-source')
  guard();mrec=state[-1];material.restore(target,state);guard();need(w.source_graph(scene)==graph,'restored-source-graph')
  proof={'baseSceneSha256':q['job']['sceneSha256'],'baseJobFingerprintSha256':q['jobFingerprintSha256'],'baseFrameIdentitySha256':frame['frameIdentitySha256'],'nativeRawSHA':q['job']['nativeRawSha256'],'actualCameraConfig':cfg,'sourceGraphSHA':graph,'sourceGeometrySHA':before,'nonTargetSourceGraphSHA':other,'sourceBinding':binding,'mask':mask,'materialBinding':mrec,'rawFaceProofSHA':H(FACE),'inkSHA':H(D/'ink-mask.png'),'maskNPZSHA':H(a.out/'owner-glyph-masks.npz')}
  r.update(proof)
  if a.mode=='probe':r['terminal']='PASS_SIGN_WALL1_ACTUAL_FACE_MASK_BINDING_ONLY'
  else:
   need(all(canon(old.get(k))==canon(v)for k,v in proof.items()),'fresh-actual-probe-exact')
   r['probeSHA']=a.probe_sha;r['permitSHA']=a.permit_sha;r['frames']=[];decode=png_decoder()
   def capture(role):
    guard();p=a.out/(role+'.png');need(not p.exists(),'fresh-png');scene.render.filepath=str(p);st=time.monotonic();bpy.ops.render.render(write_still=True);guard();im=decode(p);need(im.shape==(360,640,3)and im.dtype==np.uint8,'actual-png');r['frames'].append({'role':role,'pngSHA':H(p),'decodedRGBSHA':sha(im.tobytes()),'elapsedS':time.monotonic()-st});return im
   A=capture('A0');need(np.array_equal(A,decode(BASE)),'old-A0-decoded-exact')
   state=material.attach(target);need(state[-1]==mrec,'material-binding-repeat')
   def candidate_guard():
    need(material.snapshot(state[0])==state[3] and sha(json.dumps(material.snapshot(state[1]),sort_keys=True,separators=(',',':')).encode())==mrec['candidateGraphSHA'] and H(D/'ink-mask.png')==mrec['imageSHA'],'candidate-material-immutable')
   candidate_guard();B=capture('B');candidate_guard();o=optical(A,B,m,meta);r['optical']=o
   need(all(o['gates'].values()),'optical-first-HOLD')
   material.restore(target,state);guard();A1=capture('A1');need(np.array_equal(A,A1)and w.source_graph(scene)==graph,'A0-A1-source-rollback')
   r['A0A1DecodedExact']=True;r['terminal']='CAPTURED_SIGN_WALL1_LOCAL_ONLY_PENDING_INDEPENDENT_REVIEW'
 except Exception as x:r['issue']=repr(x);(a.out/'traceback.log').write_text(traceback.format_exc())
 write(a.out/'receipt.json',r);print(r['terminal']);return 2 if r['terminal'].startswith('HOLD')else 0
if __name__=='__main__':raise SystemExit(main())
