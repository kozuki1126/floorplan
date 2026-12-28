"""CEIL1 actual powdercoat material-only reference: historical A0, new B and independent A1 restoration. No quality/native admission."""
import argparse,collections,hashlib,importlib.util,json,math,sys,time
from pathlib import Path
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
sys.dont_write_bytecode=True
HERE=Path("/workspace/scratch/ccdb7c42ce26/cafe-ceil1-directed-static-01")
OLD_DRIVER="b11512fc79bdd9528efef02cc72bd8b6d7594d3adba8d2156bba86bd701c6616"
OLD_CAPTURE="fed1dde8b148274424d4aaac1c268cdc010cf7652965454fe1d908d81bb41919"
OLD_PNG="735fedf804a2e741a066cfb32e0ac1424056933e35c8e196bc4c2e28e8a838d4"
CANDIDATE="1c6f4453230a36aa63fc7553c9797ccde67829e85b5104601316c91f0f802ed9"
IMPORT_DRIVER="6ff919e9732fb88b9586059ef052a943ebc84e10cdd44c300c9e36e2df7507fd"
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
    for k in ("old48-static","cinematic-sidecar","cinematic-math","cinematic-source-receipt","raw-projection","raw-rays","private-scene","directed-import-receipt","prior264-static","restored-route-receipt","permit","out","powdercoat-candidate","powdercoat-import","powdercoat-import-driver","geometry-helper-material","new-permit"):p.add_argument("--"+k,type=Path,required=True)
    for k in ("expected-private-sha","expected-import-receipt-sha","expected-route-sha","expected-permit-sha","expected-powdercoat-import-sha","expected-new-permit-sha"):p.add_argument("--"+k,required=True)
    a=p.parse_args(raw);need(a.out.resolve()==a.out and a.out.parent==Path("/tmp")and not a.out.exists(),"private-output")
    need(bpy.app.version_string=="4.3.2" and sha(Path(bpy.app.binary_path).read_bytes())==BINARY,"binary")
    old=json.loads(exact(a.restored_route_receipt,a.expected_route_sha));need(old["terminal"]=="CEIL1_RESTORED_CINEMATIC264_STATIC_PASS_ONLY"and old["privateDerivativeSha256"]==a.expected_private_sha and old["directedImportReceiptSha256"]==a.expected_import_receipt_sha and old["driverSha256"]==GATE and old["actualTriangleCount"]==191286 and old["lineMeshCount"]==3,"restored-route-admission")
    permit=json.loads(exact(a.permit,a.expected_permit_sha));need(permit==permit_data(old,a.expected_route_sha,OLD_DRIVER),"explicit-permit")
    oldcap=json.loads(exact(Path("/tmp/ceil1-frame144-private-v1/receipt.json"),OLD_CAPTURE));oldpng=exact(Path("/tmp/ceil1-frame144-private-v1/candidate-frame-000144.png"),OLD_PNG)
    need(oldcap["terminal"]=="CEIL1_FRAME144_PRIVATE_RAW_CAPTURE_UNVERIFIED" and oldcap["sourceGeometryUnchanged"] and oldcap["settings"]==PROFILE,"exact historical actual A0")
    exact(a.powdercoat_candidate,CANDIDATE);imp=json.loads(exact(a.powdercoat_import,a.expected_powdercoat_import_sha))
    need(imp["terminal"]=="PASS_ACTUAL_CEIL1_POWDERCOAT_TWO_METALLIC_SCALARS_ONLY_NOT_RENDERED" and imp["sourceA"]==oldcap["privateDerivativeSha256"] and imp["sourceB"]==CANDIDATE and imp["allOtherSourceAndGraphsExact"],"actual material import admission")
    coat=load("exact_powdercoat_import",a.powdercoat_import_driver,IMPORT_DRIVER);mathelp=coat.helper(a.geometry_helper_material)
    permit2=json.loads(exact(a.new_permit,a.expected_new_permit_sha))
    need(permit2==dict(action="render-CEIL1-powdercoat-B-A1-only",sourceA=oldcap["privateDerivativeSha256"],sourceB=CANDIDATE,sourceA0PNG=OLD_PNG,sourceA0Receipt=OLD_CAPTURE,materialImportReceipt=a.expected_powdercoat_import_sha,driverSHA=sha(Path(__file__).read_bytes()),settings=PROFILE),"distinct explicit root grant permit")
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
        # New source-only mask selection: before B and never chosen from post-image.
        # Scan exact 1280 native role hits using projected triangle centroids, not RGB.
        from bpy_extras.object_utils import world_to_camera_view
        import numpy as np
        source_snapshot,targetmats=coat.snapshot(imported,mathelp,"A");need(source_snapshot==imp["A"],"fresh A exact imported material snapshot")
        source_user={q["object"]:k for k,rs in imp["A"]["sourceUsers"].items()for q in rs}
        def first(x,y):
            d=f+right*((x+.5)/640-1)*hh+up*(1-(y+.5)/360)*vv
            h=tree.ray_cast(eye,d.normalized(),100)
            return None if h[0]is None else ids[h[2]]
        fixed_targets={k:[]for k in targetmats}
        # deterministic source geometry scan: one patch per visible owner preferred; no actual image sampling.
        for obj in sorted(imported,key=lambda q:q.name):
            if obj.name not in source_user:continue
            key=source_user[obj.name];obj.data.calc_loop_triangles();role=base.object_role(obj);rid=role["role"]+"|"+str(role["sourceId"])
            candidates=set()
            for t in obj.data.loop_triangles:
                c=sum((obj.matrix_world@obj.data.vertices[i].co for i in t.vertices),Vector((0,0,0)))/3
                z=world_to_camera_view(scene,cam,c)
                x=int(z.x*1280);y=int((1-z.y)*720)
                if z.z>0 and 2<=x<1278 and 2<=y<718:candidates.add((x,y))
            for x,y in sorted(candidates,key=lambda q:(-q[1],q[0])):
                target=(rid,obj.name)
                hits=[first(xx,yy)for yy in range(y-1,y+2)for xx in range(x-1,x+2)]
                if all(v==target for v in hits) and all((x-q["pixel"][0])**2+(y-q["pixel"][1])**2>=64 for q in fixed_targets[key]):
                    fixed_targets[key].append(dict(pixel=[x,y],role=list(target),firstHits=[list(v)for v in hits]))
                    break
        need(all(len(v)>=3 for v in fixed_targets.values()),"source observable >=3 unique owner patches per SKU")
        controls=[]
        # Use actual historical source mask centers, chosen categories predeclared.
        for k in ("table1","table3","wall","floor","window-control","kitchen-control"):
            q=next(v for v in native[k] if v["eligible"]);x,y=q["pixelXY"];hits=[first(xx,yy)for yy in range(y-1,y+2)for xx in range(x-1,x+2)]
            need(all(v==tuple(q["source"])for v in hits),"exact non-target source role")
            controls.append(dict(group=k,pixel=[x,y],role=q["source"],firstHits=[list(v)for v in hits]))
        # Independent source material control on existing shell + foot/bumper, no RGB search.
        for group,materials in (("chair-shell",{"Dark polypropylene shell"}),("foot-or-bumper",{"Black polypropylene foot","Black bumper"})):
            found=None
            for obj in sorted(imported,key=lambda q:q.name):
                if obj.type!="MESH" or len(obj.material_slots)!=1 or obj.material_slots[0].material.name not in materials:continue
                role=base.object_role(obj);rid=role["role"]+"|"+str(role["sourceId"])
                if "fixture-fictional-cafe-morning-light-seat" not in rid:continue
                obj.data.calc_loop_triangles();candidates=set()
                for t in obj.data.loop_triangles:
                    c=sum((obj.matrix_world@obj.data.vertices[i].co for i in t.vertices),Vector((0,0,0)))/3
                    z=world_to_camera_view(scene,cam,c);x=int(z.x*1280);y=int((1-z.y)*720)
                    if z.z>0 and 2<=x<1278 and 2<=y<718:candidates.add((x,y))
                for x,y in sorted(candidates,key=lambda q:(-q[1],q[0])):
                    target=(rid,obj.name);hits=[first(xx,yy)for yy in range(y-1,y+2)for xx in range(x-1,x+2)]
                    if all(v==target for v in hits):
                        found=dict(group=group,pixel=[x,y],role=list(target),firstHits=[list(v)for v in hits]);break
                if found:break
            need(found is not None,"required independent source control not observable: "+group);controls.append(found)
        report["fixedTargetMasks"]=fixed_targets;report["fixedControls"]=controls;report["maskSource"]="Actual geometry centroid projections, first hits exact 3x3, no source/B image values used to select; at most one per physical owner."
        def guard(arm):
            need(render_state()==settings_fixed and world_state()==world_fixed and scene.camera==cam,"settings-world-camera")
            actual,_=coat.snapshot(imported,mathelp,arm);need(actual==imp[arm],"full source material+geometry snapshot exact "+arm)
            if arm=="A":need(base.digest(imported)==fp,"restore source digest")
            need(light.supplemental(imported)==supp and [adj.oldrecord(z)for z in lights]==fixed and [adj.proxyrecord(z)for z in proxy]==pr and [light.light_row(z,q,adj)for z,q in zip(added,pf["newVirtualLights"])]==rig and tuple(map(tuple,cam.matrix_world))==camera_matrix and (cam.data.lens,cam.data.sensor_width,cam.data.sensor_height,cam.data.clip_start,cam.data.sensor_fit)==camera_lens and sum(o.type=="MESH"for o in scene.objects)==1086 and sum(o.type=="LIGHT"for o in scene.objects)==14,"source-camera-rig")
            for q in [z for v in fixed_targets.values()for z in v]+controls:
                x,y=q["pixel"];need([list(first(xx,yy))for yy in range(y-1,y+2)for xx in range(x-1,x+2)]==q["firstHits"],"fixed role ray exact "+arm)
            exact(a.private_scene,a.expected_private_sha);exact(a.powdercoat_candidate,CANDIDATE)
        guard("A")
        config={"profile":PROFILE,"binarySha256":BINARY,"scene":old["source"],"privateDerivativeSha256":a.expected_private_sha,"referenceRig":{"world":[.65,.65,.65,.45],"lights":fixed,"proxies":pr,"new":rig},"view":"AgX","look":"None","exposure":0,"gamma":1,"motionBlur":False,"guides":"not emitted; previous native-guide HOLD must not be bypassed"}
        report.update(stage="BEFORE_RENDER",configuration=config,configurationSha256=sha(canonical(config)),pose=pose,poseSha256=sha(canonical(pose)),actualCamera=camera,actualLightingPreflight=proof,sourceFingerprint=fp,sourceSupplementalFingerprint=supp,emitterRays=len(emit))
        adj.receipt(rp,report)
        import walkthrough_frame_ledger_v1 as ledger
        def rgba_chunks(b):
            out=[];i=8
            import struct
            while i<len(b):
                size,k=struct.unpack_from(">I4s",b,i);out.append((k,b[i+8:i+8+size]));i+=12+size
            need(i==len(b),"PNG chunk structure");return out
        def apply(arm):
            for m in targetmats.values():
                n=next(q for q in m.node_tree.nodes if q.type=="BSDF_PRINCIPLED");n.inputs["Metallic"].default_value=(0. if arm=="B" else .11999999731779099)
            bpy.context.view_layer.update();guard(arm)
        def render(arm,name):
            apply(arm);png=a.out/(name+".png");need(not png.exists(),"fresh actual image");scene.render.filepath=str(png);t=time.monotonic();bpy.ops.render.render(write_still=True);dt=time.monotonic()-t;guard(arm)
            b=ledger.safe_read(png,ledger.PNG_MAX);z=adj.decode_rgb(b);report.setdefault("frames",[]).append(dict(arm=name,png=ledger.png_structure(b,1280,720),decodedRGBSHA=sha(z),seconds=dt));adj.receipt(rp,report);return z,b
        need(canonical(config)==canonical(oldcap["configuration"]) and canonical(pose)==canonical(oldcap["pose"]) and fp==oldcap["sourceFingerprint"] and supp==oldcap["sourceSupplementalFingerprint"] and canonical(proof)==canonical(oldcap["actualLightingPreflight"]) and canonical(native)==canonical(oldcap["native1280SourceMasks"]),"exact historical CEIL1 source/rig/pose/rays")
        report["historicalA0PNG"]=OLD_PNG;report["historicalA0Receipt"]=OLD_CAPTURE;report["frames"]=[]
        adj.W=1280;adj.H=720
        ar=adj.decode_rgb(oldpng);BR,BP=render("B","B-powdercoat-dielectric")
        aa=np.frombuffer(ar,np.uint8).reshape(720,1280,3).astype(float);bb=np.frombuffer(BR,np.uint8).reshape(720,1280,3).astype(float)
        def patch(z,c):
            x,y=c;return z[y-1:y+2,x-1:x+2]
        rows={};groupPass={}
        for key,vs in fixed_targets.items():
            rr=[]
            for v in vs:
                u=patch(aa,v["pixel"]);w=patch(bb,v["pixel"]);yu=float(np.median(u@np.array([.2126,.7152,.0722])));yw=float(np.median(w@np.array([.2126,.7152,.0722])));ratio=yw/yu if yu else None;delta=float(np.median(np.max(np.abs(u-w),axis=2)));clip=int(np.sum(np.all(w>=245,axis=2)&~np.all(u>=245,axis=2)))
                rr.append(dict(pixel=v["pixel"],role=v["role"],medianMaxAbsRgbDelta=delta,lumaRatio=ratio,newNearWhite=clip))
            rows[key]=rr;groupPass[key]=sum(v["medianMaxAbsRgbDelta"]>=3 for v in rr)>=math.ceil(2*len(rr)/3) and all(v["lumaRatio"] is not None and .75<=v["lumaRatio"]<=1.25 and v["newNearWhite"]==0 for v in rr)
        cr=[dict(pixel=q["pixel"],group=q["group"],exactRGB=bool(np.array_equal(patch(aa,q["pixel"]),patch(bb,q["pixel"]))))for q in controls];local=all(groupPass.values())and all(q["exactRGB"]for q in cr)
        report["localAudit"]=dict(rows=rows,groups=groupPass,controls=cr,allLocalPass=local,scope="Strict one-factor material-only visual response; no product finish or geometry approval")
        adj.receipt(rp,report);need(local,"weak material signal or control HOLD")
        A1,AP=render("A","A1-original-restored");need(A1==ar and [q for q in rgba_chunks(AP)if q[0]==b"IDAT"]==[q for q in rgba_chunks(oldpng)if q[0]==b"IDAT"],"actual A1 historical decoded and IDAT exact")
        report.update(terminal="PASS_LOCAL_CEIL1_POWDERCOAT_B_A1_ONLY_WHOLE_QUALITY_HOLD",a0a1DecodedRGBExact=True,a0a1IDATExact=True,sourceGeometryUnchanged=True)
    except Exception as e:report.update(terminal="HOLD_CEIL1_POWDERCOAT_ACTUAL_MATERIAL_OR_CONTROL",issue=str(e))
    adj.receipt(rp,report);print(report["terminal"])
    if report["terminal"]!="PASS_LOCAL_CEIL1_POWDERCOAT_B_A1_ONLY_WHOLE_QUALITY_HOLD":raise SystemExit(2)
if __name__=="__main__":main()
