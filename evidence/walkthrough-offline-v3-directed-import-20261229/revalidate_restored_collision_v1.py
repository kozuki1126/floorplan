"""Fresh restored private geometry gate; no camera/light creation or render.
Uses exact same prior finite rays, threshold and authored cut; independent
post-import B-directed mesh audit; compare earlier A witnesses, not simulation.
"""
import sys,json,math,hashlib,importlib.util
from pathlib import Path
sys.dont_write_bytecode=True
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
BASE=Path(__file__).resolve().parent
def read(p,h):
    b=p.read_bytes()
    if hashlib.sha256(b).hexdigest()!=h:raise ValueError("pin:"+str(p))
    return b
def load(name,p,h):
    read(p,h);s=importlib.util.spec_from_file_location(name,p);m=importlib.util.module_from_spec(s);sys.modules[name]=m;s.loader.exec_module(m);return m
r=load("exact_frame_driver",BASE/"render_private_directed_frame120_v1.py","fbe124e9b57328da5803d8db1dc86a79a091ba067c67ac2e7f8678a5b01ed04d")
FLAGS=r.FLAGS
A_SHA="0d6c2be4cc3403eaef50636cc40fe03b3c2046b3610081822c0e1a41222c16f1"
POSE="c5a476416dea7b7e18318b65b546c2c7ee976ff10abfa284a9075cae75c7a982"
# Independent numeric A/B comparison cap only; inherited collision thresholds
# remain 0.23m/0.35m/0.05m unchanged.
MAX_WITNESS_DELTA_M=1e-5
def main():
    out=Path(sys.argv[sys.argv.index("--")+1]);r.need(not out.exists() and out.resolve()==out,"fresh-output")
    report={"terminal":"HOLD_RESTORED_STATIC_GATE","source":r.PIN,**FLAGS}
    try:
        r.need(bpy.app.version_string=="4.3.2"and r.sha(Path(bpy.app.binary_path).read_bytes())==r.PIN["blender"],"binary")
        # Same explicit, pinned loader as the private frame driver; no arbitrary path.
        l=r.load("walkthrough_frame_ledger_v1",r.S/"walkthrough_frame_ledger_v1.py","32c3fd9daf0eff7a8b98fd445c8e380b083c8ac30766eee0e33a4797561c758a")
        r.load("walkthrough_package_preflight_v1",r.S/"walkthrough_package_preflight_v1.py","d32afe983880a79313fb9e4c327669595c0dd1528dfbdabd18408453720a2892")
        c=r.load("walkthrough_camera_math_v1",r.S/"walkthrough_camera_math_v1.py","276178e44df811f3e8e4c42ccee108d3e960d9ea4c5c728fa5351d6944585386")
        v=r.load("walkthrough_offline_package_v3",r.S/"walkthrough_offline_package_v3.py","021a5c95f92a0095c87933b0a6273b7f2615aae4c989adb1d66e27a93a1edd61")
        r.load("walkthrough_offline_preflight_v3",r.S/"walkthrough_offline_preflight_v3.py","ba47a0c8b2b352bdea08c25b65008b1a8287a6ec37cb3c522074e0c63e9ba173")
        o=r.load("walkthrough_offline_ledger_v3",r.S/"walkthrough_offline_ledger_v3.py","0e77b446f25bee9697dc256407fd671cc68c3bb7cc82aad298f08802d03f73bb")
        a=r.load("exact_directed_audit",BASE/"audit_private_import_v2_sibling.py","84573df02b08fa7e516d099ebee8438c68dbda738993d226d4dc7fedbfb2eb45")
        base=load("exact_bvh",r.T/"W5-camera-static-lineage"/"static-bvh-probe.py","bb4bc13b0c6a9a15b17af6deff921c43b092b49e64e9fce793c17c4097966704")
        oldgate=load("exact_40hz",r.T/"walkthrough-offline-v3-triangle-lineage"/"offline_v3_geometry_gate_collision_v2.py","f739fed2386b8047232cc97e0990d34eece63965dd828f629c8686f9b067bbf3")
        ctx,hand=r.inputs(l,v,o);prior=json.loads(r.exact(r.PRIVATE/"import-receipt-v2.json",r.PIN["importAudit"]));history=json.loads(r.exact(r.T/"floorplan-cafe-offline-v3-static-collision-v2.json",A_SHA))
        r.need(history["terminal"]=="OFFLINE_V3_STATIC_COLLISION_V2_PASS_ONLY" and history["visualFidelity"]=="HOLD_INVERSE_WINDING_SOURCE_FACE_REMOVAL" and history["thresholds"]=={"sampleMarginM":.23,"nearFrustumM":.35,"maxSegmentM":.05},"old-gate")
        r.exact(r.PRIVATE/"private-import-only.glb",r.PIN["derivative"])
        j,_=a.raw.decode(ctx["inputs"]["scene"]);actual=a.imported(r.PRIVATE/"private-import-only.glb",j);refs={x["node"]:x for x in prior["rows"]}
        r.need(set(actual)==set(refs) and all(a.digest(x["faces"])==refs[i]["B"]and a.digest(x["positions"])==refs[i]["rawDirectedPosition"]and x["materialSource"]==refs[i]["materialSource"] for i,x in actual.items()),"fresh-directed-import")
        del actual
        imported=list(bpy.context.scene.objects);start=base.digest(imported);verts=[];tris=[];tri_role=[];roles=[]
        for ob in imported:
            if ob.type!="MESH":continue
            r.need(not ob.hide_render,"hidden")
            idx=len(roles);roles.append(base.object_role(ob));n=len(verts);mesh=ob.data;mesh.calc_loop_triangles()
            verts.extend(tuple(ob.matrix_world@v.co)for v in mesh.vertices)
            for tr in mesh.loop_triangles:tris.append(tuple(n+i for i in tr.vertices));tri_role.append(idx)
        r.need(len(tris)==187018 and len(roles)==1070 and not any(x.type in ("CAMERA","LIGHT")for x in imported),"restored-roster")
        bvh=BVHTree.FromPolygons(verts,tris,all_triangles=True)
        def role(i):return roles[tri_role[i]]if i is not None and 0<=i<len(tri_role)else None
        doc=json.loads(ctx["inputs"]["native"]);side=json.loads(ctx["inputs"]["sidecar"]);coords,elev=c.native_context(doc,side)
        ids={f["id"]for f in doc["fixtures"]};seen={x["sourceId"]for x in roles if x["sourceProps"].get("importedAssetVerifiedSha256")}
        r.need(len(ids)==30 and seen==ids,"fixture-roster")
        poses=c.audit(ctx["inputs"]["native"],ctx["inputs"]["canonical"],ctx["inputs"]["sidecar"],v.PINS["native"],v.PINS["canonical"],v.PINS["sidecar"])
        r.need(poses["poseSetSha256"]==POSE and len(poses["frames"])==312 and poses["frames"][120]==hand["selected"]["pose"],"pose-lineage")
        B24=base.frame_probe(poses["frames"],bvh,role);B40=oldgate.sampled_40hz(c,doc,side,coords,elev,bvh,role,base)
        leaves=[x for x in roles if x["sourceId"]==oldgate.DOOR and x["sourceProps"].get("openingDoorLeaf")is True]
        r.need(len(leaves)==2 and {x["sourceProps"]["leafIndex"]for x in leaves}=={0,1},"closed-door-leaf")
        rays=[]
        for x in (.15,.95):
            hit=base.hit_summary(bvh.ray_cast(Vector((x,-6.15,1.62)),Vector((0,1,0)),.8),role)
            rays.append({"originM":[x,-6.15,1.62],"direction":[0,1,0],"maxM":.8,"hit":hit})
        A24=history["frame24"];A40=history["continuous40"];Adoor=history["door"]["rays"]
        def delta(x,y):return abs(x-y)
        def hitdelta(x,y):
            r.need((x is None)==(y is None),"hit-presence")
            if x is None:return 0.
            r.need(x["role"]==y["role"],"hit-source-role")
            return max(delta(x["distanceM"],y["distanceM"]),math.dist(x["pointM"],y["pointM"]))
        ds=[]
        for x,y in zip(A24["allFrameWitnesses"],B24["allFrameWitnesses"]):
            r.need(all(x[k]==y[k]for k in ("index","shotId","nearFrustumHitCount","firstSurfaceBeforeTarget")),"frame-control")
            ds.extend([delta(x["eyeMarginM"],y["eyeMarginM"]),hitdelta(x["firstForwardHit"],y["firstForwardHit"])])
        ds.extend(hitdelta(x["hit"],y["hit"])for x,y in zip(Adoor,rays))
        ds.extend(delta(A40[k],B40[k])for k in ("minEyeM","maxSegmentM"))
        report.update({"frame24":B24,"continuous40":B40,"door":{"rays":rays,"leafObjects":leaves,"noCrossCutInterpolation":True},"meshTriangles":len(tris),"meshObjects":len(roles),"sourceFixtureCount":len(seen),"priorACollisionReceiptSha256":A_SHA,"priorHeldVisual":"HOLD_INVERSE_WINDING_SOURCE_FACE_REMOVAL","maxABWitnessDeltaM":max(ds),"ABWitnessCapM":MAX_WITNESS_DELTA_M,"continuousWitnessShaExact":B40["witnessSha256"]==A40["witnessSha256"],"thresholds":history["thresholds"],"scope":"finite static ray/surface checks only; not human clearance, actual door operation, egress, visible fidelity, or renderer admission"})
        r.need(len(A24["allFrameWitnesses"])==len(B24["allFrameWitnesses"])==312 and B24["nearFrustumProbes"]==1560 and not B24["issues"]and B40["samples"]==522 and B40["segments"]==520 and B40["nearFrustumProbes"]==2610 and B40["issueCount"]==0 and max(ds)<=MAX_WITNESS_DELTA_M,"restored-geometry-gate")
        r.need(all(q["hit"] and q["hit"]["role"]["sourceId"]==oldgate.DOOR and q["hit"]["role"]["sourceProps"].get("openingDoorLeaf")is True for q in rays)and {q["hit"]["role"]["sourceProps"]["leafIndex"]for q in rays}=={0,1},"closed-door-rays")
        r.need(base.digest(imported)==start and r.inputs(l,v,o)[1]==hand,"source-after")
        r.exact(r.PRIVATE/"private-import-only.glb",r.PIN["derivative"])
        report["terminal"]="RESTORED_DIRECTED_STATIC_COLLISION_PASS_ONLY"
    except Exception as e:report["issue"]=str(e)
    with out.open("x")as f:json.dump(report,f,indent=2,allow_nan=False)
    print(report["terminal"])
    if report["terminal"]!="RESTORED_DIRECTED_STATIC_COLLISION_PASS_ONLY":raise SystemExit(2)
if __name__=="__main__":main()
