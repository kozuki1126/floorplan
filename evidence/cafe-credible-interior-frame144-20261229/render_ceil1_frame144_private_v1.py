"""One actual private CEIL1 frame144 candidate after restored route PASS.
No renderer/quality/package admission. Native source/line semantics remain distinct.
"""
import argparse,collections,hashlib,importlib.util,json,math,sys,time
from pathlib import Path
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent
GATE="a5edcaa683579f44681f3fcf0e439d691d632a926038d759ed4eeaff6e019095"
BINARY="0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4"
PROFILE={"width":1280,"height":720,"samples":32,"threads":1,"device":"CPU","seed":17,"denoise":False}
HIST="cb1b2caa585877b39cd5426fa652440b52ba9c42e7f33117b02327fea49e77fb"
FLAGS={"rendererAdmission":False,"packageAdmission":False,"videoAdmission":False,"qualityAdmission":False,"audio":"none","video":"none"}
def sha(b):return hashlib.sha256(b).hexdigest()
def need(ok,code):
    if not ok:raise ValueError(code)
def exact(p,h):b=p.read_bytes();need(sha(b)==h,"pin:"+str(p));return b
def canonical(x):return json.dumps(x,sort_keys=True,separators=(",",":"),ensure_ascii=False,allow_nan=False).encode()
def load(name,p,h):
    exact(p,h);spec=importlib.util.spec_from_file_location(name,p);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
def patched(name,path,h,before,after):
    s=exact(path,h).decode();need(s.count(before)==1,"exact-source-patch")
    t=s.replace(before,after);need(t.replace(after,before)==s,"only-declared-patch")
    import types
    m=types.ModuleType(name);m.__file__=str(path);exec(compile(t,str(path),"exec"),m.__dict__)
    return m,sha(t.encode())
def permit_data(route,route_sha,driver_sha):
    return {"schema":"ceil1-credible-interior-one-private-frame-permit-v1","action":"render-one-private-CPU-frame144","source":route["source"],"routeReceiptSha256":route_sha,"routeDriverSha256":GATE,"privateDerivativeSha256":route["privateDerivativeSha256"],"directedImportReceiptSha256":route["directedImportReceiptSha256"],"rendererDriverSha256":driver_sha,"historicalLightingReceiptSha256":HIST,"binarySha256":BINARY,"frameIndex":144,"settings":PROFILE}
def main():
    raw=sys.argv[sys.argv.index("--")+1:];cin=load("ceil1_route",HERE/"revalidate_ceil1_restored_route.py",GATE);g=cin.module(Path(raw[raw.index("--prior48-gate")+1]))
    p=argparse.ArgumentParser();p.add_argument("--prior48-gate",type=Path,required=True);g.add_args(p)
    for k in ("old48-static","cinematic-sidecar","cinematic-math","cinematic-source-receipt","raw-projection","raw-rays","private-scene","directed-import-receipt","prior264-static","restored-route-receipt","permit","out"):p.add_argument("--"+k,type=Path,required=True)
    for k in ("expected-private-sha","expected-import-receipt-sha","expected-route-sha","expected-permit-sha"):p.add_argument("--"+k,required=True)
    a=p.parse_args(raw);need(a.out.resolve()==a.out and a.out.parent==Path("/tmp")and not a.out.exists(),"private-output")
    need(bpy.app.version_string=="4.3.2" and sha(Path(bpy.app.binary_path).read_bytes())==BINARY,"binary")
    old=json.loads(exact(a.restored_route_receipt,a.expected_route_sha));need(old["terminal"]=="CEIL1_RESTORED_CINEMATIC264_STATIC_PASS_ONLY"and old["privateDerivativeSha256"]==a.expected_private_sha and old["directedImportReceiptSha256"]==a.expected_import_receipt_sha and old["driverSha256"]==GATE and old["actualTriangleCount"]==191286 and old["lineMeshCount"]==3,"restored-route-admission")
    permit=json.loads(exact(a.permit,a.expected_permit_sha));need(permit==permit_data(old,a.expected_route_sha,sha(Path(__file__).read_bytes())),"explicit-permit")
    historical=json.loads(exact(Path("/tmp/cafe-frame144-lighting-actual-v2/receipt.json"),HIST));need(historical["terminal"]=="CAFE_FRAME144_LOCAL_LIGHTING_REFERENCE_PASS_VISUAL_REVIEW_PENDING"and historical["a0a1DecodedRgbExact"]and historical["localAudit"]["allLocalPass"],"B-local-only")
    B=next(x for x in historical["frames"]if x["arm"]=="B-dining-reference-rig")
    # Exact old lighting helper only change is passing the restored triangle
    # count. Original source anchors, raw roles/positions and tolerances remain.
    light,lightsha=patched("exact_lighting_restored",Path("/tmp/cafe-frame144-light-reference/render-lighting-v2.py"),"f3c85627be7165d4a074ca0e81b1455c1f680f41fc09e30eb0a05d771dc46811","len(tri)==191222","len(tri)==191286")
    adj,adjsha=patched("exact_adjacent_restored",Path("/tmp/cafe-xfx3-static-48-v1/xfx3_adjacent23_25_diagnostic.py"),"fe9fcfc7cbfdc5c1d3bcc799bc35ed3ecd523f28e7ca1c24ac3768c612daae24","dict(counts)==old_import['import']['counts'] and len(tri)==191222","dict(counts)==expected_restored_counts and len(tri)==191286")
    prior=json.loads(exact(a.local_light_receipt,g.REFERENCE_PINS["localLightReceipt"]));oldimport=json.loads(exact(a.import_reference,g.REFERENCE_PINS["importReference"]));lineage=json.loads(exact(a.lineage,g.LINEAGE))
    counts=dict(oldimport["import"]["counts"]);targets=[x for x in lineage["rows"]if x["meshIndex"]==1009];need(len(targets)==16 and all(x["orientedMissing"]==4 for x in targets),"restored-role-lineage")
    for x in targets:
        z=x["sourceRole"];k=z["role"]+"|"+str(z["sourceId"]);need(k in counts,"existing-role");counts[k]+=4
    adj.expected_restored_counts=counts
    pf=json.loads(exact(Path("/tmp/cafe-frame144-light-reference/source-preflight.receipt.json"),light.PREFLIGHT))
    need(pf["cameraPose"]==B["pose"],"camera-source")
    a.out.mkdir();rp=a.out/"receipt.json";report={"terminal":"HOLD","source":old["source"],"privateDerivativeSha256":a.expected_private_sha,"restoredRouteReceiptSha256":a.expected_route_sha,"permitSha256":a.expected_permit_sha,"settings":PROFILE,"patchedHelperSha256":[lightsha,adjsha],**FLAGS}
    adj.receipt(rp,report)
    try:
        fresh,base,imported,poses=cin.static_gate(a,g);need(canonical(fresh)==canonical(old),"fresh-restored-route-exact")
        scene=bpy.context.scene;fp=base.digest(imported);supp=light.supplemental(imported)
        emit=adj.emitter_recheck(imported,base,prior,oldimport)
        pose=poses["frames"][144];need(pose==B["pose"],"actual-frame144")
        proof=light.actual_preflight(imported,base,pf,pose,adj,a.scene)
        need(proof["sourceTriangleCount"]==191286,"actual-light-source-proof")
        # Independent native raster role patches formed from all previously
        # eligible source centers (not selected from new pixels).
        verts=[];tris=[];ids=[]
        for obj in imported:
            if obj.type!="MESH":continue
            mesh=obj.data;mesh.calc_loop_triangles();off=len(verts);r=base.object_role(obj);k=r["role"]+"|"+str(r["sourceId"]);verts.extend(tuple(obj.matrix_world@v.co)for v in mesh.vertices)
            for t in mesh.loop_triangles:tris.append(tuple(off+i for i in t.vertices));ids.append((k,obj.name))
        tree=BVHTree.FromPolygons(verts,tris,all_triangles=True)
        eye=Vector(pose["blenderEyeM"]);f=Vector(pose["blenderForward"]);up=Vector(pose["blenderUp"]);right=f.cross(up).normalized();hh=math.tan(math.radians(pose["lens"]["horizontalFovDeg"])/2);vv=math.tan(math.radians(pose["lens"]["verticalFovDeg"])/2)
        native={}
        for k,rows in proof["actualMasks"].items():
            native[k]=[]
            for q in rows:
                if not q["eligible"]:continue
                x,y=q["pixelXY"];cx,cy=2*x+1,2*y+1;hits=[]
                for yy in range(cy-1,cy+2):
                    for xx in range(cx-1,cx+2):
                        d=f+right*((xx+.5)/640-1)*hh+up*(1-(yy+.5)/360)*vv;hit=tree.ray_cast(eye,d.normalized(),100);hits.append(None if hit[0]is None else ids[hit[2]])
                ref=q["actualSamples"][0]["actualHit"];target=(ref["role"],ref["mesh"])
                native[k].append({"pixelXY":[cx,cy],"source":target,"roleHits":hits,"eligible":all(v==target for v in hits)})
            need(sum(x["eligible"]for x in native[k])>=3,"native-role-observability:"+k)
        report["native1280SourceMasks"]=native
        scene.world=bpy.data.worlds.new("REFERENCE W1 neutral world");scene.world.use_nodes=True;bg=scene.world.node_tree.nodes["Background"];bg.inputs[0].default_value=(.65,.65,.65,1);bg.inputs[1].default_value=.45
        lights=[adj.oldlight(scene,"REFERENCE W1 exterior key",(4.5,-9.775,5.88),2600,8,(0,0,1)),adj.oldlight(scene,"REFERENCE W1 overhead fill",(-3.15,2.3,8.4),1800,9,(0,0,0)),adj.oldlight(scene,"REFERENCE W1 rear fill",(3.6,8.05,5.6),1100,7,(0,0,1))]
        proxy=[adj.proxy(scene,i,c)for i,c in zip(adj.IDS,(1500,4500,7500))]
        fixed=[adj.oldrecord(z)for z in lights];pr=[adj.proxyrecord(z)for z in proxy]
        need(fixed==prior["settings"]["oldW1Lights"]and pr==prior["analyticProxies"],"old-rig")
        added=[light.new_light(scene,q,adj)for q in pf["newVirtualLights"]];rig=[light.light_row(z,q,adj)for z,q in zip(added,pf["newVirtualLights"])]
        need(rig==B["referenceLights"] and len(rig)==8,"B-rig")
        adj.configure(scene);scene.render.resolution_x=1280;scene.render.resolution_y=720
        cd=bpy.data.cameras.new("CEIL1 frame144 private");cam=bpy.data.objects.new(cd.name,cd);scene.collection.objects.link(cam);scene.camera=cam
        camera=adj.set_camera(scene,cam,pose);need(camera==B["actualCamera"],"camera-exact")
        need(scene.cycles.device=="CPU"and scene.cycles.samples==32 and scene.render.threads==1 and not scene.cycles.use_denoising,"actual-CPU-profile")
        camera_matrix=tuple(map(tuple,cam.matrix_world));camera_lens=(cam.data.lens,cam.data.sensor_width,cam.data.sensor_height,cam.data.clip_start,cam.data.sensor_fit)
        def render_state():
            return (scene.render.engine,scene.cycles.device,scene.cycles.samples,scene.cycles.seed,scene.cycles.use_denoising,scene.cycles.use_adaptive_sampling,scene.cycles.max_bounces,scene.cycles.diffuse_bounces,scene.cycles.glossy_bounces,scene.cycles.transmission_bounces,scene.render.threads_mode,scene.render.threads,scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage,scene.render.pixel_aspect_x,scene.render.pixel_aspect_y,scene.render.image_settings.file_format,scene.render.image_settings.color_mode,scene.render.image_settings.color_depth,scene.render.use_motion_blur,scene.view_settings.view_transform,scene.view_settings.look,scene.view_settings.exposure,scene.view_settings.gamma)
        def world_state():
            b=scene.world.node_tree.nodes["Background"];return (tuple(b.inputs[0].default_value),float(b.inputs[1].default_value))
        settings_fixed=render_state();world_fixed=world_state()
        def guard():
            need(render_state()==settings_fixed and world_state()==world_fixed and scene.camera==cam,"settings-world-camera")
            need(base.digest(imported)==fp and light.supplemental(imported)==supp and [adj.oldrecord(z)for z in lights]==fixed and [adj.proxyrecord(z)for z in proxy]==pr and [light.light_row(z,q,adj)for z,q in zip(added,pf["newVirtualLights"])]==rig and tuple(map(tuple,cam.matrix_world))==camera_matrix and (cam.data.lens,cam.data.sensor_width,cam.data.sensor_height,cam.data.clip_start,cam.data.sensor_fit)==camera_lens and sum(o.type=="MESH"for o in scene.objects)==1086 and sum(o.type=="LIGHT"for o in scene.objects)==14,"source-camera-rig")
        guard()
        config={"profile":PROFILE,"binarySha256":BINARY,"scene":old["source"],"privateDerivativeSha256":a.expected_private_sha,"referenceRig":{"world":[.65,.65,.65,.45],"lights":fixed,"proxies":pr,"new":rig},"view":"AgX","look":"None","exposure":0,"gamma":1,"motionBlur":False,"guides":"not emitted; previous native-guide HOLD must not be bypassed"}
        report.update(stage="BEFORE_RENDER",configuration=config,configurationSha256=sha(canonical(config)),pose=pose,poseSha256=sha(canonical(pose)),actualCamera=camera,actualLightingPreflight=proof,sourceFingerprint=fp,sourceSupplementalFingerprint=supp,emitterRays=len(emit))
        adj.receipt(rp,report)
        png=a.out/"candidate-frame-000144.png";scene.render.filepath=str(png);t=time.monotonic();bpy.ops.render.render(write_still=True);dt=time.monotonic()-t
        guard();import walkthrough_frame_ledger_v1 as ledger
        b=ledger.safe_read(png,ledger.PNG_MAX);header=ledger.png_structure(b,1280,720)
        # Native beauty only; guides intentionally not synthesized, no OIDN.
        q=scene.render.image_settings;rr=bpy.data.images.get("Render Result");need(rr is not None,"native-render-result")
        q.file_format="OPEN_EXR";q.color_mode="RGB";q.color_depth="32";q.exr_codec="ZIP";exr=a.out/"beauty.exr";need(not exr.exists(),"fresh-exr");rr.save_render(str(exr),scene=scene)
        q.file_format="PNG";q.color_mode="RGB";q.color_depth="8";guard()
        g.inputs(a);exact(a.restored_route_receipt,a.expected_route_sha);exact(a.private_scene,a.expected_private_sha)
        report.update(terminal="CEIL1_FRAME144_PRIVATE_RAW_CAPTURE_UNVERIFIED",stage="AFTER_RENDER",png=header,beautyEXR={"sha256":sha(exr.read_bytes()),"bytes":exr.stat().st_size,"nativeSameRenderResult":True},durationSecondsObserved=dt,sourceGeometryUnchanged=True,visualReview="PENDING human and source-role readback; line semantics and whole quality remain HOLD")
    except Exception as e:report.update(terminal="HOLD_CEIL1_FRAME144_PRIVATE_CAPTURE",issue=str(e))
    adj.receipt(rp,report);print(report["terminal"])
    if report["terminal"]!="CEIL1_FRAME144_PRIVATE_RAW_CAPTURE_UNVERIFIED":raise SystemExit(2)
if __name__=="__main__":main()
