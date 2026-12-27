"""Blender image.save_render color-management only. No bpy.ops.render, scene import, or geometry/lighting/material changes."""
import bpy,pathlib,sys,hashlib,json,os,struct
D=pathlib.Path(__file__).parent;R=pathlib.Path('/tmp/ex1-accent-hdr-actual');O=pathlib.Path('/usr/share/blender/datafiles/colormanagement')
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
args=sys.argv[sys.argv.index('--')+1:];assert len(args)==2 and args[0] in ('A0','B','A1');arm=args[0];out=pathlib.Path(args[1]);assert out.is_absolute() and out.is_relative_to(pathlib.Path('/tmp'));out.mkdir(exist_ok=False,parents=True)
p=out/'receipt.json';r={'terminal':'HOLD_DISPLAY_ONLY','arm':arm,'renderExecuted':False};p.write_text(json.dumps(r)+'\n')
try:
 assert bpy.app.version_string=='4.3.2' and H(pathlib.Path(bpy.app.binary_path))=='0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4'
 assert not os.environ.get('OCIO') or pathlib.Path(os.environ['OCIO']).resolve()==(O/'config.ocio').resolve()
 inv={str(x.relative_to(O)):H(x)for x in sorted(O.rglob('*'))if x.is_file()};assert inv==json.loads((D/'ocio-inventory.json').read_bytes()) and H(O/'config.ocio')=='6a072a5e34fb520a35ee858b3b46271504ddd325fc112d2a78a8be75ea333f56'
 exr=R/'linear-passes/Combined-0001.exr';assert H(exr)=='900f7baa9bab38771fe439c42def846329c1b91e258370829ec4c6c3e469b0fb'
 assert H(R/'HDR-capture-receipt.json')=='a3e7c9a87a147079593c5c5542b54d800d2a4507a68086ef720b5e774ca814d8' and H(R/'HDR-analysis.json')=='acc74c053c7fb4652d0c994348f889f1ae17c047049aadabdbb96c510a8dedd3'
 scene=bpy.data.scenes.new('C3_DISPLAY_ONLY');assert not scene.objects and scene.world is None
 frozen=D/'frozen-reference.json';assert H(frozen)=='381225b5626e5c41e68ec080e152dcbc26ae955f6f5cab819808a27095e52237';ref=json.loads(frozen.read_bytes());assert ref['terminal']=='PASS_C3_SOURCE_REFERENCE_ONLY' and ref['exposureEVFixed']==-4.8;ev=struct.unpack('f',struct.pack('f',-4.8 if arm=='B' else 0.0))[0]
 scene.display_settings.display_device='sRGB';scene.view_settings.view_transform='AgX';scene.view_settings.look='None';scene.view_settings.exposure=ev;scene.view_settings.gamma=1;scene.view_settings.use_curve_mapping=False
 scene.render.dither_intensity=1;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.image_settings.color_depth='8';scene.render.image_settings.compression=15
 if hasattr(scene.render.image_settings,'color_management'):scene.render.image_settings.color_management='FOLLOW_SCENE'
 scene.render.resolution_x=960;scene.render.resolution_y=540;scene.render.resolution_percentage=100;scene.render.film_transparent=False
 settings={'sourceColorspace':'Linear Rec.709','displayDevice':scene.display_settings.display_device,'viewTransform':scene.view_settings.view_transform,'look':scene.view_settings.look,'exposure':scene.view_settings.exposure,'gamma':scene.view_settings.gamma,'dither':scene.render.dither_intensity,'curveMapping':scene.view_settings.use_curve_mapping,'format':scene.render.image_settings.file_format,'mode':scene.render.image_settings.color_mode,'depth':scene.render.image_settings.color_depth,'compression':scene.render.image_settings.compression,'imageColorManagement':getattr(scene.render.image_settings,'color_management','not-exposed'),'size':[scene.render.resolution_x,scene.render.resolution_y],'sceneObjects':len(scene.objects),'sceneWorld':scene.world is not None}
 assert settings=={'sourceColorspace':'Linear Rec.709','displayDevice':'sRGB','viewTransform':'AgX','look':'None','exposure':ev,'gamma':1.0,'dither':1.0,'curveMapping':False,'format':'PNG','mode':'RGB','depth':'8','compression':15,'imageColorManagement':getattr(scene.render.image_settings,'color_management','not-exposed'),'size':[960,540],'sceneObjects':0,'sceneWorld':False}
 # Deliberate fail-fast guard: this diagnostic may not execute a Blender render.
 def forbid_render(*_):raise RuntimeError('C3_RENDER_FORBIDDEN')
 bpy.app.handlers.render_pre.append(forbid_render)
 im=bpy.data.images.load(str(exr),check_existing=False);assert tuple(im.size)==(960,540) and im.colorspace_settings.name=='Linear Rec.709' and im.is_float
 f=out/'display.png';im.save_render(str(f),scene=scene);assert f.is_file() and f.stat().st_size>1000 and H(exr)=='900f7baa9bab38771fe439c42def846329c1b91e258370829ec4c6c3e469b0fb' and not scene.objects and scene.world is None
 r.update(terminal='PASS_C3_DISPLAY_ENCODE_ONLY',inputSHA=H(exr),outputSHA=H(f),outputBytes=f.stat().st_size,settings=settings,configOCIOSHA=H(O/'config.ocio'),ocioInventorySHA=H(D/'ocio-inventory.json'),blenderSHA=H(pathlib.Path(bpy.app.binary_path)),scriptSHA=H(pathlib.Path(__file__)),frozenReferenceSHA=H(frozen),sourceFingerprint='1e180ba22787bce13f00391979589e7b7b7fb3dcb929405b3b7c2bfbdaf99fbd',contextFingerprint='57bcda9001bf59ed3928df58f2375d77b77840ed349f71ef3d34d8b35727ac14');p.write_text(json.dumps(r,indent=2)+'\n')
except BaseException as exc:
 r['failure']=repr(exc);p.write_text(json.dumps(r,indent=2)+'\n');raise
