"""Explicit one-frame CPU private diagnostic using topology-preserving import.
No ledger write, renderer binding, quality approval, encoding or video.
Run only when operator grants new exact driver permit.
"""
import collections,hashlib,importlib.util,json,math,os,sys,time
from pathlib import Path
sys.dont_write_bytecode=True
import bpy
W=Path(__file__).resolve().parent.parent
S=W/"floorplan-recovered-repo"/"scripts"
T=Path("/tmp")
SRC=T/"W5b-recovered-inputs"
PROD=T/"offline-cg-result-pack-sar-header-1227-historical"
ROOT=T/"floorplan-cafe-offline-v3-ledger-actual"
PRIVATE=T/"cafe-directed-private-v3"
PIN={
"blender":"0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4",
"archive":"8933e28cab98c12364cf8ab03af33b9520095f55af2753003ecbd8fc9ea905e5",
"job":"b7692d5b674ca179f583d08d02b421c9352c3fb641a3ba425fbebbc48e142100",
"preflight":"5a36c7c658f6239b95a23f9a96562e9a86268f0874bd2c625d58ff518c491661",
"journal":"4a73ad63deed3922933f54b184df44a5b859da301cfb47cb71b98f380071e045",
"scene":"12d92d61afc1c8c19f6066fe8c53d0962a2b109d64d6090bed11275f19313701",
"derivative":"acc76d954750dbe97b7a41e637cc6635c6fd4781a94069b92547404b328f7cb3",
"rawLineage":"e39ab4317ad334e649ed0b1c7f704afa75d9b5d6d11d6b680a73f220e8dc4c02",
"importAudit":"0cf421d417be6dcb6183cf42bc18236479626ae13ca223304bae6b065afaffa8",
"handoffFile":"f75a7deaef4ff4f5e862b54ab837d3b8b0b23f68190ef95b5efedbcc6cc63ce8",
"handoff":"c38bdb1187a2783619d2da95495caca2abc6656019ff1bafe37565580bfff53a",
"plan":"dbcde142c51fd77a2401246fb87e8ea6ad5b21b1c6eb770f39451afa59aa6316",
"historicalHeld":"cc1792e537e4798bd69d8e5d90a4184e58fa3d6f9649db2e95583edf167c33cd",
}
FLAGS={"rendererAdmission":False,"packageAdmission":False,"videoAdmission":False,"audio":"none","video":"none"}
def sha(b):return hashlib.sha256(b).hexdigest()
def need(q,msg):
    if not q:raise ValueError(msg)
def exact(p,h):
    need(p.resolve()==p and p.is_file(),"regular-input:"+str(p))
    b=p.read_bytes();need(sha(b)==h,"input-pin:"+str(p));return b
def load(name,p,h):
    exact(p,h);spec=importlib.util.spec_from_file_location(name,p);need(spec and spec.loader,"module-loader")
    m=importlib.util.module_from_spec(spec);sys.modules[name]=m;spec.loader.exec_module(m);return m
def inputs(l,v,o):
    paths={"native":SRC/"cafe.floorplan.json","canonical":SRC/"cafe-canonical-source.json","sidecar":SRC/"cafe-walkthrough-plan-v1.json","scene":PROD/"worker/offline-diagnostic.glb","producerManifest":PROD/"manifest.json","supervisor":PROD/"supervisor.json","worker":PROD/"worker/receipt.json"}
    source={k:exact(p,v.PINS[k])for k,p in paths.items()}
    ctx={"receipt":exact(T/"floorplan-cafe-offline-v3-preflight-receipt.json",PIN["preflight"]),"receiptSha":PIN["preflight"],"jobSha":PIN["job"],"archive":exact(T/"floorplan-cafe-offline-v3-frozen1227.zip",PIN["archive"]),"archiveSha":PIN["archive"],"inputs":source,"settings":{"width":1280,"height":720,"samples":32,"profile":"planned-blender-cycles-offline-v3-not-admitted"}}
    h=o.cold_handoff(ROOT,ctx,PIN["journal"],mode="benchmark",expected_plan_sha=PIN["plan"],benchmark_index=120)
    old=json.loads(exact(ROOT/"benchmark-frame120.json",PIN["handoffFile"]))
    need(l.same(h,old)and h["handoffSha256"]==PIN["handoff"]and h["selected"]["slot"]["index"]==120,"fresh-handoff")
    need(h["plan"]["counts"]=={"pending":312,"verified":0,"missing":0,"failed":0},"cold-only")
    return ctx,h
def snapshot(a):
    rows=[];cache={}
    for ob in sorted(bpy.context.scene.objects,key=lambda x:x.name):
        if ob.type!="MESH":continue
        k=ob.data.as_pointer()
        if k not in cache:
            fs,ps=a.read_mesh(ob.data);cache[k]=(a.digest(fs),a.digest(ps),sum(ps.values()))
        rows.append((ob.name,tuple(tuple(v for v in row)for row in ob.matrix_world),cache[k],tuple(slot.material.name if slot.material else None for slot in ob.material_slots)))
    return rows
def main():
    base=Path(__file__).resolve().parent
    permit_path,permit_sha,collision_path,collision_sha,out=map(str,sys.argv[sys.argv.index("--")+1:]);out=Path(out)
    need(out.resolve()==out and not out.exists()and out.parent==T,"private-new-output")
    need(bpy.app.version_string=="4.3.2"and sha(Path(bpy.app.binary_path).read_bytes())==PIN["blender"],"blender-pin")
    permit=json.loads(exact(Path(permit_path),permit_sha))
    expected={"schema":"floorplan-private-directed-one-frame-permit-v1","action":"one-private-cpu-frame-diagnostic-no-admission","driverSha256":sha(Path(__file__).read_bytes()),"pins":PIN,"frameIndex":120,"settings":{"width":1280,"height":720,"samples":32,"threads":1,"device":"CPU"}}
    expected["restoredStaticCollisionReceiptSha256"]=collision_sha
    expected["restoredStaticGateDriverSha256"]="c5e98dba1e8ae6e1ad96d1406370db9daf961cee7eb62372efb1c97f270904e8"
    exact(base/"revalidate_restored_collision_v1.py",expected["restoredStaticGateDriverSha256"])
    need(permit==expected,"permit-exact")
    collision=json.loads(exact(Path(collision_path),collision_sha))
    need(collision["terminal"]=="RESTORED_DIRECTED_STATIC_COLLISION_PASS_ONLY" and collision["source"]==PIN and collision["meshTriangles"]==187018 and collision["meshObjects"]==1070 and collision["frame24"]["frames"]==312 and collision["frame24"]["nearFrustumProbes"]==1560 and not collision["frame24"]["issues"] and collision["continuous40"]["samples"]==522 and collision["continuous40"]["segments"]==520 and collision["continuous40"]["nearFrustumProbes"]==2610 and collision["continuous40"]["issueCount"]==0 and collision["maxABWitnessDeltaM"]<=collision["ABWitnessCapM"]==1e-5 and collision["thresholds"]=={"sampleMarginM":.23,"nearFrustumM":.35,"maxSegmentM":.05} and all(collision[k] is False for k in ("rendererAdmission","packageAdmission","videoAdmission")),"restored-static-collision-gate")
    # Explicit exact library modules; no arbitrary global search path.
    l=load("walkthrough_frame_ledger_v1",S/"walkthrough_frame_ledger_v1.py","32c3fd9daf0eff7a8b98fd445c8e380b083c8ac30766eee0e33a4797561c758a")
    load("walkthrough_package_preflight_v1",S/"walkthrough_package_preflight_v1.py","d32afe983880a79313fb9e4c327669595c0dd1528dfbdabd18408453720a2892")
    load("walkthrough_camera_math_v1",S/"walkthrough_camera_math_v1.py","276178e44df811f3e8e4c42ccee108d3e960d9ea4c5c728fa5351d6944585386")
    v=load("walkthrough_offline_package_v3",S/"walkthrough_offline_package_v3.py","021a5c95f92a0095c87933b0a6273b7f2615aae4c989adb1d66e27a93a1edd61")
    load("walkthrough_offline_preflight_v3",S/"walkthrough_offline_preflight_v3.py","ba47a0c8b2b352bdea08c25b65008b1a8287a6ec37cb3c522074e0c63e9ba173")
    o=load("walkthrough_offline_ledger_v3",S/"walkthrough_offline_ledger_v3.py","0e77b446f25bee9697dc256407fd671cc68c3bb7cc82aad298f08802d03f73bb")
    a=load("exact_directed_audit",base/"audit_private_import_v2_sibling.py","84573df02b08fa7e516d099ebee8438c68dbda738993d226d4dc7fedbfb2eb45")
    h=load("exact_historical_reference_rig",T/"walkthrough-offline-v3-benchmark-render-candidate"/"offline_v3_benchmark_render.py","14f55c8d8fd01f461dddffa25a6777fbd91a93848a975e67c6d6a876ed3019f8")
    ctx,hand=inputs(l,v,o);old=json.loads(exact(T/"floorplan-cafe-offline-v3-frame120-collision-v2-unverified"/"receipt.json",PIN["historicalHeld"]))
    proof=json.loads(exact(PRIVATE/"raw-lineage.json",PIN["rawLineage"]));prior=json.loads(exact(PRIVATE/"import-receipt-v2.json",PIN["importAudit"]))
    exact(PRIVATE/"private-import-only.glb",PIN["derivative"])
    need(proof["allDirectedAttributesAndMaterialsExact"] and prior["terminal"]=="DIRECTED_IMPORT_GEOMETRY_PASS_ONLY" and prior["B"]==187018 and prior["restoredFaces"]==64 and prior["privateDerivativeSha256"]==PIN["derivative"] and old["visualFidelity"]=="HOLD_INVERSE_WINDING_SOURCE_FACE_REMOVAL","prior-proof")
    out.mkdir();rp=out/"receipt.json"
    receipt={"terminal":"HOLD","stage":"START","pins":PIN,"permitSha256":permit_sha,"restoredStaticCollisionReceiptSha256":collision_sha,**FLAGS,"scope":"private source-preserved CPU frame diagnostic, prior visual HOLD separate; no physical/quality/producer admission"}
    h.write_receipt(rp,receipt)
    try:
        j,_=a.raw.decode(ctx["inputs"]["scene"])
        regen,r=a.raw.build(ctx["inputs"]["scene"])
        need(sha(regen)==PIN["derivative"]and r["allDirectedAttributesAndMaterialsExact"],"private-derivative-recreate")
        meshrows=a.imported(PRIVATE/"private-import-only.glb",j)
        refs={x["node"]:x for x in prior["rows"]}
        need(set(meshrows)==set(refs)and all(a.digest(x["faces"])==refs[i]["B"]and x["materialSource"]==refs[i]["materialSource"]and a.digest(x["positions"])==refs[i]["rawDirectedPosition"]for i,x in meshrows.items()),"fresh-B-directed-import")
        need(sum(sum(x["positions"].values())for x in meshrows.values())==187018,"fresh-B-total")
        del meshrows
        before=snapshot(a);need(len(before)==1070,"before-roster")
        scene=bpy.context.scene
        scene.world=bpy.data.worlds.new("REFERENCE neutral world");scene.world.use_nodes=True
        bg=scene.world.node_tree.nodes["Background"];bg.inputs[0].default_value=(.65,.65,.65,1);bg.inputs[1].default_value=.45
        W,D,H=9.,11.5,2.8
        lights=[h.light(scene,"REFERENCE W1 exterior key",(W*.5,-D*.85,H*2.1),2600,8,(0,0,1)),h.light(scene,"REFERENCE W1 overhead fill",(-W*.35,D*.2,H*3),1800,9,(0,0,0)),h.light(scene,"REFERENCE W1 rear fill",(W*.4,D*.7,H*2),1100,7,(0,0,1))]
        rig=[h.serial_light(x)for x in lights];pose=hand["selected"]["pose"];cam=h.camera_settings(scene,pose);settings=h.settings(scene)
        need(settings==old["configuration"]["render"]and rig==old["configuration"]["referenceLights"] and pose==old["configuration"]["cameraPose"],"historical-reference-settings-and-pose")
        need(settings["device"]=="CPU"and settings["engine"]=="CYCLES"and settings["threads"]==1 and snapshot(a)==before,"pre-render-geometry")
        config={"render":settings,"referenceLights":rig,"worldReferenceColor":[.65,.65,.65],"worldReferenceStrength":.45,"originalSceneSha256":PIN["scene"],"privateDerivativeSha256":PIN["derivative"],"producerDriverSha256":expected["driverSha256"],"blenderBinarySha256":PIN["blender"],"lensAndPosePolicy":"exact verified slot pose, separate hash; no interpolation across cuts"}
        receipt.update(stage="BEFORE_RENDER",configuration=config,configurationSha256=sha(l.canonical(config)),pose=pose,poseSha256=sha(l.canonical(pose)),device={"requested":"CPU","configured":"CPU","gpuClaim":False},freshSourceGeometry=True)
        h.write_receipt(rp,receipt)
        png=out/"candidate-frame-000120.png";need(not png.exists(),"new-png");scene.render.filepath=str(png)
        start=time.monotonic();bpy.ops.render.render(write_still=True);elapsed=time.monotonic()-start
        data=l.safe_read(png,l.PNG_MAX);structure=l.png_structure(data,1280,720)
        need(snapshot(a)==before and [h.serial_light(x)for x in lights]==rig and scene.cycles.device=="CPU","post-render-source")
        inputs(l,v,o);exact(PRIVATE/"private-import-only.glb",PIN["derivative"]);exact(Path(collision_path),collision_sha)
        receipt.update(terminal="PRIVATE_DIRECTED_CPU_FRAME_CAPTURED_UNVERIFIED",stage="AFTER_RENDER",frame={"index":120,"path":png.name,**structure},durationSecondsObserved=elapsed,sourceGeometryUnchanged=True,visualQuality="PENDING independent actual review; coincident inverse-facing surface behavior and collision safety not certified")
    except Exception as e:
        receipt.update(terminal="HOLD_PRIVATE_DIRECTED_FRAME",issue=str(e))
    h.write_receipt(rp,receipt)
    print(receipt["terminal"])
    if receipt["terminal"]!="PRIVATE_DIRECTED_CPU_FRAME_CAPTURED_UNVERIFIED":raise SystemExit(2)
if __name__=="__main__":main()
