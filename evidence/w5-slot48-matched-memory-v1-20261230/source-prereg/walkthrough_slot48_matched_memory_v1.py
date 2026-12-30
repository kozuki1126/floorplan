#!/usr/bin/env python3
"""Dormant slot48 memory comparison record contract. No bpy, I/O emission,
renderer launch, process creation, permit issuance, queue/ledger mutation or dispatch.
Future actual driver, full scene collector and independent monitor are not implemented.
"""
import hashlib, math, struct, zlib
from pathlib import Path
import walkthrough_frame_ledger_v1 as l
import walkthrough_private_v4_reference_queue_v1 as queue
import walkthrough_renderer_reference_gate_v1 as ref
import walkthrough_private_v4_job as job

H=lambda b: hashlib.sha256(b).hexdigest()
C=l.canonical
D=lambda x:H(C(x))
need=l.need
for mod,pin in (
 (l,"32c3fd9daf0eff7a8b98fd445c8e380b083c8ac30766eee0e33a4797561c758a"),
 (queue,"2b93a7af60077b933f6ae34705a7f4b0ef399e22d41b021f8ab57ef8628bbb66"),
 (ref,"644abe133b88cb2733e326b30da092ea94210470bf5d3a618c0ed1ac6ab00f7d"),
 (job,"bdb744694a53514e7cbe3de93ddf22f88c506a7c917f7e048c8cb64d5f5253fa")):
 need(H(Path(mod.__file__).read_bytes())==pin,"source-module-pin")
if not __debug__:raise RuntimeError("strict guards required")
SCHEMA="floorplan-private-w5-slot48-memory-comparison-plan-v1"
JOB="be74d646267d295da4d061410413b301d676fa14a8a7892b0332583aa48ff5fd"
FRAME_MANIFEST="37db3985894b88eee0c1b15fea0fdaea192dccf515aa721af3499737e500190c"
FRAME_ID="8e4f46e06c2f15baf59a83df851e4bfba58aa0148261717536419c99ee15f14f"
POSE_SHA="cfa204ceeed5488561666aa4e8169b8814f2ddc00292fd33be641381e99bfd81"
QUEUE_SHA="dffb2f47c0429f211324b25e172efeeefea5de8994de7392b8fc9c10e439c933"
QUEUE_COUNTS={"declaredSlots":144,"pendingUnrendered":143,"stagedOriginalPreviewOnly":1,"acceptedFrames":None,"renderedFrames":None,"stationaryHoldImageReuseCredit":0}
CANDIDATES=[0,23,47,71,95,96,119,143]
REF_RECEIPT="5296b76da9f44d77af0c18eac36eaba4575fd218fd8a97fdb9586d18b62c5b9b"
REF_BINDING="0612b8edfe97fa9e2ede41c0babc3bbb61e49bddf87ee4b0a01f991089e859da"
ORIGINAL="c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09"
ALIAS="ea741c8af100e2380d3704893445f1f9d9e3173d3e0207f74ecd45ca92b8264e"
CONFIG="ff62cd6487eb915ebf5bcefb5f56452e701908dcfe2284362804048363857e27"
MASK="afbdc3422195a8ce2d3bff4a2ebd2a1b311168c51b367ec4e774a129ba18ee59"
ORIGINAL_GRAPH="81ebc4ea112ddaf268776a9d039b677aca5a8c9a14d450824b6dc573b750e383"
BLENDER="0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4"
SETTINGS={"profile":"planned-private-v4-cycles-not-admitted","width":1280,"height":720,"samples":96,"seed":17}
INPUT_PINS={
 "archive":"4731388b5216fdbea6ecd4a4b6afc2e5ccc48efc6c9e7953c5bd1e3b94ee83d7",
 "native":"fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b",
 "originalSidecar":"81a7b8c26ba5b27dfb5e5417809b80ce6e13de28bc2efa7abd05a93a4db2a877",
 "worker":"2fefca6159cd8e8e41d88b6f46ae39a2bf852d06d409c8d1e15cb6f8af23d7c3",
 "supervisor":"8a929647b9042d90f65e889d784fed783c27df40383d8312553714a6c8c6a5d5"}
OBS_PINS={
 "job":"10d9403100f5402ad7d67d2954a054551df6577edd8ab4e3993087dd680e0554",
 "capture":"72e86372816e80fda0882cf3e9200c2c60cecce44a695939d7e19109f1b12986",
 "independent":"02d6bad69e510e3d9420ac5a3154f4bf582956cb8ec8ae488cdc1a124b8dfecb",
 "memory":"222e94bd7df3f6f5d4e0c66ffd28a546cf83e591093c1005a23c6de267472128",
 "permit":"f9042df2f0c1db2985e5476e501b54f17cb4327eb09acfda693c4d257f2bb08b",
 "png":"e0c52265c04f6e263d6e890ec9ca62f83bcfd17c29ac67076f73a1ab0c29d6f7"}
SOURCE_PINS={
 "slot48Driver":"e2fbc73b7e7d3acefe68f446d3a81b6a3bb75afd247c40c964782612f86f40ed",
 "fixedSalesLoader":"4d406705130af58990919d55fb27d65017afe76775d9ca159fca6dda58434899",
 "memoryGuardV2":"6e5a156e49dd7710be36fdde429ea8f85fa372ff0f1076c129ff56a236400e6d",
 "fixedStillJoin":"865e95747b2a80262590551b995a64cca956bd70b4a278f56a83c8cd3ccaae3a",
 "compositionReceipt":"db8a6fc00cb923aacdf36ce9e6d1c9dcd98a9ec1d7ecc3207da4a067a975ec15",
 "renderReceipt":"dadcf6c5d98782bf5a0b12c9a187c8cb1f5ced1f03c4337f2de494d161f5138d"}
FLAGS=dict(queue.FLAGS,ledgerAdmission=False,frameProgressMutation=False,actualRendererLaunched=False,
           resourceReservation=False,authorizationIssued=False)
ARMS=("A0","B","A1")
RESOURCES={"preLaunchAndPreRenderMinHostKiB":4500000,"postArmMinHostKiB":4500000,
 "liveHostReserveKiB":2097152,"liveOwnGroupRSSSoftKiB":2097152,
 "tmpMinFreeBytes":314572800,"workspaceMinFreeBytes":314572800,
 "finiteCgroupStartHeadroomKiB":4500000,"finiteCgroupLiveReserveKiB":2097152,
 "maxWallSecondsPerArm":1200,"pollIntervalSeconds":.25,"maxObservedSampleGapSeconds":1.0,
 "noParallelArms":True,"freshProcessAndSupervisorEachArm":True}
METRICS=("sampledBlenderRSSKiB","sampledBlenderVmHWMKiB","internalPreExitVmHWMKiB","freshSupervisorRuMaxRSSChildrenKiB")
MARGIN=32768
TIMING={"Date","RenderTime","cycles.ViewLayer.total_time","cycles.ViewLayer.render_time","cycles.ViewLayer.synchronization_time"}

def finite(x):return type(x) in (int,float) and math.isfinite(x)
def pos(x):return l.int_ok(x,1)
def eq(a,b):return l.same(a,b)
def shape(x,keys,why):need(l.shape(x,keys),why)
def pinned(raw,pin,cap=32*1024*1024):
 need(type(raw)is bytes and 0<len(raw)<=cap and l.sha_ok(pin) and H(raw)==pin,"wrong-artifact-pin")
def obj(raw,pin,cap=32*1024*1024):
 pinned(raw,pin,cap);x=l.strict_json(raw,"record-json");need(type(x)is dict,"record-object");return x
def pins_all(rows,pins,cap=32*1024*1024):
 need(type(rows)is dict and type(pins)is dict and set(rows)==set(pins),"artifact-roster")
 for k,v in rows.items():pinned(v,pins[k],cap)

def check_queue(raw):
 q=obj(raw,QUEUE_SHA,512*1024)
 need(C(q)==raw and all(q.get(k)==v for k,v in queue.FLAGS.items()),"queue-canonical-flags")
 need(q["integritySha256"]==D({k:v for k,v in q.items()if k!="integritySha256"}),"queue-integrity")
 need(q["state"]=="PREVIEW_BLOCKED_NO_DISPATCH" and q["cancelled"]is False and
      q["counts"]==QUEUE_COUNTS and q["benchmarkCandidateIndices"]==CANDIDATES and
      len(q["rows"])==144,"queue-state")
 identity=q["identity"]
 need(identity["jobFingerprintSha256"]==JOB and identity["frameManifestSha256"]==FRAME_MANIFEST and
      identity["settings"]==SETTINGS and identity["referenceReceiptSha256"]==REF_RECEIPT and
      identity["referenceBindingSha256"]==REF_BINDING and identity["sceneSha256"]==ORIGINAL and
      identity["reference"]["sha256"]==ALIAS,"queue-source")
 for i,r in enumerate(q["rows"]):
  need(r["slot"]["index"]==i and r["accepted"]is False and r["dispatchAllowed"]is False,"queue-slot")
  need(r["state"]==("STAGED_ORIGINAL_PREVIEW_ONLY" if i==48 else "PENDING_UNRENDERED"),"queue-observation-state")
 r=q["rows"][48];o=r["observation"]
 need(r["frameIdentitySha256"]==FRAME_ID and r["poseSha256"]==POSE_SHA and
      o["inputPins"]==OBS_PINS and o["observedOriginalSceneSha256"]==ORIGINAL and
      o["aliasRenderProved"]is False and o["visualAdmission"]is False and
      o["configurationSha256"]==CONFIG,"original-observation")
 need(q["futureExecution"]["command"]is None and q["futureExecution"]["authorizationIssued"]is False,
      "queue-no-execution")
 return q

def prepare(*,inputs,proofs,observation,queue_raw,sources):
 """Pure source qualification only; caller must resource-gate before reading.
 Returns canonical blocked comparison plan, not a scene, permit or command.
 """
 pins_all(inputs,INPUT_PINS,70*1024*1024);pins_all(observation,OBS_PINS,64*1024*1024)
 pins_all(sources,SOURCE_PINS,2*1024*1024)
 q=check_queue(queue_raw);raw=job.exact_zip(inputs["archive"])["scene.cg.glb"]
 need(H(raw)==ORIGINAL,"original-raw-scene")
 candidate,receipt=ref.prepare(raw,mode=ref.MODE,inputs=inputs,pins=INPUT_PINS,
                               settings=SETTINGS,expected_job_sha=JOB,expected_frame_manifest_sha=FRAME_MANIFEST,
                               proofs=proofs)
 need(H(candidate)==ALIAS and H(receipt)==REF_RECEIPT,"reference-exact-derivative")
 # Public queue and observation validators are replayed against immutable original.
 replay=queue.build(raw,mode=queue.MODE,inputs=inputs,pins=INPUT_PINS,settings=SETTINGS,
                    expected_job_sha=JOB,expected_frame_manifest_sha=FRAME_MANIFEST,
                    proofs=proofs,observations=[{"inputs":observation,"pins":OBS_PINS}])
 need(replay==queue_raw,"exact-private-queue-replay")
 cap=obj(observation["capture"],OBS_PINS["capture"])
 mem=obj(observation["memory"],OBS_PINS["memory"])
 need(D(cap["configuration"])==CONFIG and cap["sourceGraphSha256"]==ORIGINAL_GRAPH and
      cap["owner"]["maskSha256"]==MASK and cap["slot"]["frameIdentitySha256"]==FRAME_ID and
      cap["slot"]["poseSha256"]==POSE_SHA and cap["blenderBinarySha256"]==BLENDER,"historical-capture")
 need(mem["maxObservedIndividualVmHWMKiB"]==777020 and
      mem["elapsedS"]==991.1987457700016,"historical-memory")
 b={"schema":SCHEMA,"terminal":"PRIVATE_W5_SLOT48_MEMORY_PAIR_PLAN_RENDER_BLOCKED",
    "queueSHA":QUEUE_SHA,"queueCountsUnchanged":QUEUE_COUNTS,"nextCandidatesUnchanged":CANDIDATES,
    "referenceReceiptSHA":REF_RECEIPT,"referenceBindingSHA":REF_BINDING,
    "jobFingerprintSHA":JOB,"frameManifestSHA":FRAME_MANIFEST,"frameIdentitySHA":FRAME_ID,"poseSHA":POSE_SHA,
    "slot":cap["slot"],"configuration":cap["configuration"],"configurationSHA":CONFIG,
    "old640Meta":cap["historical640Meta"],"owner":cap["owner"],"ownerMaskSHA":MASK,
    "originalSourceGraphSHA":ORIGINAL_GRAPH,"blenderVersion":"4.3.2","blenderBinarySHA":BLENDER,
    "settings":SETTINGS,"sources":SOURCE_PINS,"inputs":INPUT_PINS,"historicalObservation":OBS_PINS,
    "arms":[{"arm":arm,"rawSceneSHA":ALIAS if arm=="B"else ORIGINAL,"importedImages":16 if arm=="B"else 365,
             "textureNodeUses":543,"triangles":102162}for arm in ARMS],
    "resourceLimits":RESOURCES,"memoryMetrics":list(METRICS),"minimumGainKiB":MARGIN,
    "maxControlSpreadKiB":MARGIN,"historicalPeakContextOnly":{"individualVmHWMKiB":777020,
        "sampledGroupRSSKiB":778936,"wallSeconds":991.1987457700016,"notNewBaseline":True},
    "futureRequirements":{"actualDriverCollectorMonitorImplementationPinned":True,
        "independentFreshArmProbe":True,"separateRootPermitPerArm":True,"freshResourceCheckEachArm":True,
        "command":None,"noUseOfHistoricalPermit":True,"fullActualVisualReviewSeparate":True},
    "scope":"private same-slot full-profile A0/B/A1 source, PNG and pipeline CPU process memory comparison plan only; no frame progress, video or quality admission",**FLAGS}
 return C({**b,"planIntegritySHA":D(b)})

def check_plan(raw,pin):
 p=obj(raw,pin,512*1024)
 need(C(p)==raw and p.get("schema")==SCHEMA and p.get("terminal")=="PRIVATE_W5_SLOT48_MEMORY_PAIR_PLAN_RENDER_BLOCKED" and
      p["planIntegritySHA"]==D({k:v for k,v in p.items()if k!="planIntegritySHA"}),"plan-source")
 need(all(p.get(k)==v for k,v in FLAGS.items()),"plan-admission-flags")
 need(p["queueSHA"]==QUEUE_SHA and p["queueCountsUnchanged"]==QUEUE_COUNTS and
      p["nextCandidatesUnchanged"]==CANDIDATES and p["frameIdentitySHA"]==FRAME_ID and
      p["jobFingerprintSHA"]==JOB and p["frameManifestSHA"]==FRAME_MANIFEST and p["poseSHA"]==POSE_SHA and
      p["configurationSHA"]==D(p["configuration"])==CONFIG and p["ownerMaskSHA"]==MASK and
      p["owner"]["maskSha256"]==MASK and p["settings"]==SETTINGS and
      p["resourceLimits"]==RESOURCES and p["memoryMetrics"]==list(METRICS) and
      p["minimumGainKiB"]==p["maxControlSpreadKiB"]==MARGIN and
      p["referenceReceiptSHA"]==REF_RECEIPT and p["referenceBindingSHA"]==REF_BINDING,"plan-invariants")
 need(p["arms"]==[{"arm":a,"rawSceneSHA":ALIAS if a=="B"else ORIGINAL,
                 "importedImages":16 if a=="B"else 365,"textureNodeUses":543,"triangles":102162}for a in ARMS],
      "plan-arm-roster")
 return p

def png_rgba(raw):
 """Strict original RGB8 profile, decode all PNG filters and expand alpha255.
 Returns bytes, chunk hashes excluding exactly the prior timing fields, timing values.
 """
 s=l.png_structure(raw,1280,720);need(s["colorType"]==2,"png-rgb8-only")
 idats=[];chunks=[];timing={};off=8
 while off<len(raw):
  n,k=struct.unpack_from(">I4s",raw,off);d=raw[off+8:off+8+n];off+=n+12
  if k==b"IDAT":idats.append(d)
  if k==b"tEXt":
   need(b"\0"in d,"png-text-profile");key,value=d.split(b"\0",1);key=key.decode("latin1")
   if key in TIMING:
    need(key not in timing,"png-timing-duplicate");timing[key]=value.decode("latin1");continue
  chunks.append([k.decode("ascii"),H(d)])
 need(set(timing)==TIMING,"png-timing-roster")
 # Prior ledger already enforced exact bounded inflate; independently decode.
 data=zlib.decompress(b"".join(idats));stride=1280*3
 need(len(data)==720*(stride+1),"png-scanline-size")
 prev=bytearray(stride);out=bytearray(1280*720*4)
 for y in range(720):
  at=y*(stride+1);f=data[at];row=bytearray(data[at+1:at+1+stride])
  for i in range(stride):
   a=row[i-3] if i>=3 else 0;b=prev[i];c=prev[i-3]if i>=3 else 0
   if f==0:pred=0
   elif f==1:pred=a
   elif f==2:pred=b
   elif f==3:pred=(a+b)//2
   else:
    p=a+b-c;pa=abs(p-a);pb=abs(p-b);pc=abs(p-c)
    pred=a if pa<=pb and pa<=pc else b if pb<=pc else c
   row[i]=(row[i]+pred)&255
  o=y*1280*4;rgba=bytearray(1280*4);rgba[0::4]=row[0::3];rgba[1::4]=row[1::3];rgba[2::4]=row[2::3];rgba[3::4]=b"\xff"*1280
  out[o:o+len(rgba)]=rgba;prev=row
 return bytes(out),chunks,timing,s

def graph_profile(g,arm,decoded):
 """Future producer records; no actual bpy collector here.
 Normalize exactly the imported Image object identifiers, nothing else.
 """
 shape(g,"meshRows materialRows imageUses importedImageNames geometryMatrixMaterialSlotSHA",
       "graph-fields")
 need(g["geometryMatrixMaterialSlotSHA"]=="03416b97e2de1464f4faf56dffa51408b7adc888669e6099ef86ca53b31d940e",
      "graph-old640-geometry")
 need(type(g["meshRows"])is list and g["meshRows"] and type(g["materialRows"])is list and g["materialRows"],
      "graph-incomplete")
 names=g["importedImageNames"];uses=g["imageUses"]
 need(type(names)is list and names==sorted(set(names)) and len(names)==(16 if arm=="B"else 365)
      and type(uses)is list and len(uses)==543,"graph-image-use-roster")
 byname={};seen=set();norm=[];packed=[]
 for u in uses:
  shape(u,"material node imageName state identity","graph-node-fields")
  k=(u["material"],u["node"]);n=u["imageName"];i=u["identity"]
  need(all(type(v)is str and v for v in k) and k not in seen and n in names and
       type(u["state"])is dict and set(u["state"])=={"sampler","mapping","imageUser","roles","inputs","links","colorMapping"},
       "graph-node-identity")
  seen.add(k)
  shape(i,"packedSHA packedBytes size colorspace alphaMode channels depth fileFormat isFloat useViewAsRender useHalfPrecision"+(" decodedFloatSHA floatElements"if decoded else ""),"graph-image-fields")
  need(l.sha_ok(i["packedSHA"])and pos(i["packedBytes"])and type(i["size"])is list and len(i["size"])==2 and
       all(pos(v)for v in i["size"])and pos(i["channels"])and pos(i["depth"])and
       all(type(i[k])is str and i[k]for k in ("colorspace","alphaMode","fileFormat"))and
       all(type(i[k])is bool for k in ("isFloat","useViewAsRender","useHalfPrecision")),"graph-image-record")
  if decoded:need(l.sha_ok(i["decodedFloatSHA"])and i["floatElements"]==i["size"][0]*i["size"][1]*i["channels"],"graph-image-decode")
  need(n not in byname or eq(byname[n],i),"graph-image-state-consistency");byname[n]=i
  norm.append({k:v for k,v in u.items()if k!="imageName"})
  packed.append(dict(u,identity={k:v for k,v in i.items()if k not in ("decodedFloatSHA","floatElements")}))
 need(set(byname)==set(names) and [(u["material"],u["node"])for u in uses]==sorted(seen),
      "graph-unaccounted-image")
 return ({k:v for k,v in g.items()if k not in ("importedImageNames","imageUses")}|{"imageUses":norm},
         dict(g,imageUses=packed))

def host(x):
 shape(x,"bootIdentitySHA machineProfileSHA cpuModelSHA kernelSHA runtimeLibrarySetSHA blenderVersion blenderBinarySHA affinity threads",
       "host-profile")
 need(all(l.sha_ok(x[k])for k in ("bootIdentitySHA","machineProfileSHA","cpuModelSHA","kernelSHA","runtimeLibrarySetSHA"))
      and x["blenderVersion"]=="4.3.2" and x["blenderBinarySHA"]==BLENDER and
      type(x["affinity"])is list and len(x["affinity"])==1 and l.int_ok(x["affinity"][0],0)and x["threads"]==1,
      "host-profile")

def process(x):
 shape(x,"pid startTicks","process-identity");need(pos(x["pid"])and pos(x["startTicks"]),"process-identity")
 return (x["pid"],x["startTicks"])

def source_state(x,p,arm):
 need(eq(x["configuration"],p["configuration"])and D(x["configuration"])==CONFIG and
      eq(x["owner"],p["owner"])and eq(x["old640Meta"],p["old640Meta"])and
      x["rawSceneSHA"]==(ALIAS if arm=="B"else ORIGINAL)and x["referenceReceiptSHA"]==REF_RECEIPT,
      "arm-physical-source-camera-owner")
 need(l.sha_ok(x["rawGraphSHA"])and (arm=="B"or x["rawGraphSHA"]==ORIGINAL_GRAPH),"arm-old-source-graph")

def check_mem_env(e,start=False):
 need(type(e)is dict and set(e)=={"memKiB","tmpFreeKiB","workspaceFreeKiB","cgroup"},"memory-env")
 m=e["memKiB"];need(type(m)is dict and set(m)=={"MemTotal","MemAvailable","SwapTotal","SwapFree"}and
                  all(l.int_ok(v,0)for v in m.values())and m["MemAvailable"]<=m["MemTotal"]and m["SwapFree"]<=m["SwapTotal"],
                  "memory-env-units")
 floor=RESOURCES["preLaunchAndPreRenderMinHostKiB"]if start else RESOURCES["liveHostReserveKiB"]
 need(l.int_ok(e["tmpFreeKiB"],0) and l.int_ok(e["workspaceFreeKiB"],0) and
      m["MemAvailable"]>=floor and e["tmpFreeKiB"]*1024>=RESOURCES["tmpMinFreeBytes"] and
      e["workspaceFreeKiB"]*1024>=RESOURCES["workspaceMinFreeBytes"],"memory-resource-gate")
 g=e["cgroup"];need(type(g)is dict and type(g.get("observable"))is bool,"cgroup-observation")
 if g["observable"]and g.get("maxBytes")is not None:
  need(pos(g["maxBytes"])and l.int_ok(g["currentBytes"],0)and
       g["maxBytes"]-g["currentBytes"]>=floor*1024,"cgroup-resource-gate")

def sample_metrics(raw,pid,elapsed):
 need(type(raw)is bytes and raw.endswith(b"\n")and len(raw)<=32*1024*1024,"samples-file-profile")
 peak=peak_h=group=0;minimum=None;last=0.;maxgap=0.;items=raw.splitlines();saw_live=False
 need(len(items)>=2 and len(items)<=10000,"samples-count")
 for i,line in enumerate(items,1):
  a=l.strict_json(line,"sample-line")
  need(a["sequence"]==i and finite(a["elapsedS"])and last<=a["elapsedS"]<=elapsed+1.0 and
       a["escapedObservedPids"]==[],"sample-sequence-scope")
  gap=a["elapsedS"]-last;need(gap<=RESOURCES["maxObservedSampleGapSeconds"],"sample-gap")
  maxgap=max(maxgap,gap);last=a["elapsedS"];check_mem_env(a["environment"])
  available=a["environment"]["memKiB"]["MemAvailable"];minimum=available if minimum is None else min(minimum,available)
  rows=a["processes"];need(type(rows)is list and len(rows)<=1,"sample-not-one-direct-blender")
  if rows:
   r=rows[0];need((r["pid"],r["startTicks"])==pid and r["pgid"]==r["sid"]==pid[0] and r["state"]!="Z" and
     pos(r["VmRSS"])and pos(r["VmHWM"])and r["VmHWM"]>=r["VmRSS"],"sample-process-identity")
   saw_live=True;peak=max(peak,r["VmRSS"]);peak_h=max(peak_h,r["VmHWM"]);tot=r["VmRSS"]
  else:tot=0
  need(a["sumConcurrentRSSKiB"]==tot and tot<=RESOURCES["liveOwnGroupRSSSoftKiB"],"sample-own-rss-gate")
  group=max(group,tot)
 need(saw_live and not rows and abs(elapsed-last)<=RESOURCES["maxObservedSampleGapSeconds"],"final-empty-owned-snapshot")
 return dict(sampledBlenderRSSKiB=peak,sampledBlenderVmHWMKiB=peak_h,groupRSSKiB=group,
             minAvailableKiB=minimum,samples=len(items),maxObservedSampleGapS=maxgap)

def compare(*,plan_raw,plan_sha,queue_raw,implementation_raw,implementation_sha,
            arm_artifacts,arm_pins,historical_png):
 """Compare independently produced and externally pinned actual arm artifacts.
 This function does not authorize, start, save or accept any render or frame.
 """
 p=check_plan(plan_raw,plan_sha);check_queue(queue_raw)
 impl=obj(implementation_raw,implementation_sha,65536)
 shape(impl,"schema planSHA driverSHA collectorSHA monitorSHA comparatorSHA originalSources sourceReviewComplete","future-implementation")
 need(impl["schema"]=="floorplan-private-slot48-matched-implementation-pins-v1"and impl["planSHA"]==plan_sha and
      impl["originalSources"]==SOURCE_PINS and impl["sourceReviewComplete"]is True and
      all(l.sha_ok(impl[k])for k in ("driverSHA","collectorSHA","monitorSHA","comparatorSHA"))and
      impl["comparatorSHA"]==H(Path(__file__).read_bytes()),"future-implementation-pin")
 pinned(historical_png,OBS_PINS["png"],l.PNG_MAX)
 old_pixels,_,_,_=png_rgba(historical_png)
 need(type(arm_artifacts)is dict and type(arm_pins)is dict and tuple(arm_artifacts)==tuple(arm_pins)==ARMS,
      "arms-order")
 h0=None;seen=set();prev_render_end=None;last_probe_end=None;norm0=None;pix0=None;chunk0=None;original_raw=None;rows=[]
 for arm in ARMS:
  raw=arm_artifacts[arm];pins=arm_pins[arm]
  need(set(raw)==set(pins)=={"probe","permit","capture","memory","samples","png","probeMask","captureMask","rawScene"},"arm-artifact-roster")
  pins_all(raw,pins,64*1024*1024)
  need(H(raw["rawScene"])==(ALIAS if arm=="B"else ORIGINAL),"actual-imported-raw-scene")
  if arm=="A0":original_raw=raw["rawScene"]
  if arm=="A1":need(raw["rawScene"]==original_raw,"original-raw-arm-byte-difference")
  probe=obj(raw["probe"],pins["probe"]);cap=obj(raw["capture"],pins["capture"]);perm=obj(raw["permit"],pins["permit"],65536)
  m=obj(raw["memory"],pins["memory"],65536)
  for x,t in ((probe,"PASS_SLOT48_MATCHED_PROBE_ONLY"),(cap,"CAPTURED_SLOT48_MATCHED_ARM_PENDING_COMPARE")):
   need(x["terminal"]==t and x["arm"]==arm and x["planSHA"]==plan_sha and x["implementationSHA"]==implementation_sha and
        x["driverSHA"]==impl["driverSHA"]and x["collectorSHA"]==impl["collectorSHA"]and
        x["frameIdentitySHA"]==FRAME_ID and all(x.get(k)==v for k,v in FLAGS.items()if k!="actualRendererLaunched"),
        "arm-source-identity")
   host(x["host"]);source_state(x,p,arm)
  need(probe["actualRendererLaunched"]is False and cap["actualRendererLaunched"]is True,"arm-observed-execution")
  for e in (probe["preLaunch"],probe["preImport"],probe["postProbe"]):check_mem_env(e,True)
  if h0 is None:h0=probe["host"]
  need(eq(h0,probe["host"])and eq(h0,cap["host"]),"not-same-host-profile")
  for x in (probe,cap):
   k=process(x["process"]);need(k not in seen,"process-reused");seen.add(k)
  need(probe["rawGraphSHA"]==cap["rawGraphSHA"]==cap["rawGraphAfterSHA"]and
       eq(probe["owner"],cap["owner"])and eq(probe["host"],cap["host"]),"probe-render-source-replay")
  pinned(raw["probeMask"],MASK,2*1024*1024);pinned(raw["captureMask"],MASK,2*1024*1024)
  need(len(raw["probeMask"])==1280*720*2 and raw["probeMask"]==raw["captureMask"],"owner-mask-exact")
  normalized,packed=graph_profile(probe["decodedGraph"],arm,True)
  graph_profile(cap["packedGraphBefore"],arm,False);graph_profile(cap["packedGraphAfter"],arm,False)
  need(eq(cap["packedGraphBefore"],packed)and eq(cap["packedGraphBefore"],cap["packedGraphAfter"]),
       "packed-probe-render-replay")
  if norm0 is None:norm0=normalized
  need(eq(normalized,norm0),"normalized-graph-difference")
  expected={"schema":"floorplan-private-slot48-matched-arm-local-permit-v1","action":"local-slot48-memory-observation-not-ledger",
            "arm":arm,"planSHA":plan_sha,"implementationSHA":implementation_sha,
            "probeSHA":pins["probe"],"frameIdentitySHA":FRAME_ID,
            "rawSceneSHA":cap["rawSceneSHA"],"configurationSHA":CONFIG,"hostSHA":D(h0)}
  need(eq(perm,expected)and cap["permitSHA"]==pins["permit"]and cap["probeSHA"]==pins["probe"],"fresh-arm-permit")
  # A distinct fresh process supervisor, direct Blender, exact raw sample trace.
  need(m["terminal"]=="CHILD_EXIT0_MEMORY_OBSERVATION_ONLY"and m["arm"]==arm and
       m["planSHA"]==plan_sha and m["implementationSHA"]==implementation_sha and m["monitorSHA"]==impl["monitorSHA"]and
       m["captureSHA"]==pins["capture"]and m["permitSHA"]==pins["permit"]and m["samplesSHA"]==pins["samples"]and
       m["exitCode"]==0 and m["stopReason"]is None and m["possibleSurvivors"]==[]and
       m["sampleIntervalS"]==.25 and m["ruMaxRSSChildrenKiBBefore"]==0 and
       all(m.get(k)==v for k,v in FLAGS.items()if k!="actualRendererLaunched"),"memory-monitor-terminal")
  need(eq(m["blenderProcess"],cap["process"]),"monitor-process-binding")
  k=process(m["supervisorProcess"]);need(k not in seen,"supervisor-reused");seen.add(k)
  need(pos(m["startMonotonicNs"])and m["endMonotonicNs"]>m["startMonotonicNs"]and
       pos(probe["startMonotonicNs"])and probe["endMonotonicNs"]>probe["startMonotonicNs"] and
       probe["endMonotonicNs"]<=m["startMonotonicNs"],"probe-before-render")
  if prev_render_end is not None:need(prev_render_end<=m["startMonotonicNs"],"render-overlap")
  prev_render_end=m["endMonotonicNs"]
  # All independent source probes must precede first render (check after collection).
  last_probe_end=max(last_probe_end or 0,probe["endMonotonicNs"])
  elapsed=m["elapsedS"];need(finite(elapsed)and 0<elapsed<=1200 and
      finite(cap["elapsedRenderS"])and 0<cap["elapsedRenderS"]<=elapsed and
      abs((m["endMonotonicNs"]-m["startMonotonicNs"])/1e9-elapsed)<=1.0,"memory-timing")
  for e in (m["preLaunch"],cap["preImport"],cap["preRender"],m["postArm"]):check_mem_env(e,True)
  v=sample_metrics(raw["samples"],process(cap["process"]),elapsed)
  for k in v:need(m[k]==v[k],"memory-summary-vs-raw")
  v["internalPreExitVmHWMKiB"]=cap["internalPreExitVmHWMKiB"]
  v["freshSupervisorRuMaxRSSChildrenKiB"]=m["ruMaxRSSChildrenKiBAfter"]
  need(all(pos(v[k])and v[k]<=RESOURCES["liveOwnGroupRSSSoftKiB"] for k in METRICS),"memory-metric")
  px,ch,timing,structure=png_rgba(raw["png"])
  need(cap["pngSHA"]==pins["png"]==structure["fileSha256"],"png-source")
  if pix0 is None:pix0=px;chunk0=ch
  need(px==pix0,"decoded-rgba-difference");need(ch==chunk0,"non-timing-chunks-difference")
  rows.append({"arm":arm,"captureSHA":pins["capture"],"probeSHA":pins["probe"],"memorySHA":pins["memory"],
               "pngSHA":pins["png"],"decodedRGBASHA":H(px),"historicalOriginalDecodedRGBAEqual":px==old_pixels,
               "timingExcluded":timing,"memory":v,"guardWallSeconds":elapsed,"renderSeconds":cap["elapsedRenderS"]})
 need(last_probe_end<=obj(arm_artifacts["A0"]["memory"],arm_pins["A0"]["memory"],65536)["startMonotonicNs"],
      "all-probes-before-render")
 decision={}
 for k in METRICS:
  a,b,c=[x["memory"][k]for x in rows];spread=abs(a-c);gain=min(a,c)-b
  decision[k]={"A0":a,"B":b,"A1":c,"controlSpreadKiB":spread,"minimumGainKiB":gain,
               "pass":spread<=MARGIN and gain>=MARGIN}
 ok=all(v["pass"]for v in decision.values())
 return {"terminal":"PASS_SLOT48_LOCAL_MATCHED_PIPELINE_CPU_MEMORY_AND_RGBA_ONLY"if ok else"HOLD_SLOT48_MEMORY_BENEFIT_UNPROVEN",
         "planSHA":plan_sha,"queueSHA":QUEUE_SHA,"queueCountsUnchanged":QUEUE_COUNTS,"nextCandidatesUnchanged":CANDIDATES,
         "rows":rows,"memoryDecision":decision,"localPipelineCPUMemoryBenefit":ok,"decodedRGBAExact":True,
         "nonTimingChunksExact":True,"ownerMasksExact":True,"normalizedGraphExact":True,
         "scope":"externally pinned actual record comparison only; no isolated GPU/Cycles-only memory, visual quality, video, queue credit or renderer permission",
         **FLAGS}
