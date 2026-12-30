"""Pure local trial contract; no subprocess, bpy, permits or render.
A correct SHA is integrity, not authority. Only independent root after explicit
approval may supply a permit and its trusted digest to the separate supervisor.
"""
import hashlib,json,os,re,stat
from pathlib import Path
START_KIB=4500000;WORKSPACE_BYTES=419430400;TMP_START_BYTES=419430400
ORDER=(("probe","production-guard","A0"),("probe","slot48","A0"),
 ("render","production-guard","A0"),("render","production-guard","B"),("render","production-guard","A1"),
 ("render","slot48","A0"),("render","slot48","B"),("render","slot48","A1"))
JOB="be74d646267d295da4d061410413b301d676fa14a8a7892b0332583aa48ff5fd"
FRAME_MANIFEST="37db3985894b88eee0c1b15fea0fdaea192dccf515aa721af3499737e500190c"
SLOT_ID="8e4f46e06c2f15baf59a83df851e4bfba58aa0148261717536419c99ee15f14f"
RAW_SCENE="c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09"
CANONICAL="2bb505687985b92e123b47481fb919fc1ac0b2ba77073f4950d8b53451a515a7"
HIST_GRAPH="81ebc4ea112ddaf268776a9d039b677aca5a8c9a14d450824b6dc573b750e383"
HIST_OWNER="afbdc3422195a8ce2d3bff4a2ebd2a1b311168c51b367ec4e774a129ba18ee59"
HIST_PERMIT="f9042df2f0c1db2985e5476e501b54f17cb4327eb09acfda693c4d257f2bb08b"
PINS={
 "archive":"4731388b5216fdbea6ecd4a4b6afc2e5ccc48efc6c9e7953c5bd1e3b94ee83d7",
 "native":"fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b",
 "originalSidecar":"81a7b8c26ba5b27dfb5e5417809b80ce6e13de28bc2efa7abd05a93a4db2a877",
 "workerEvidence":"2fefca6159cd8e8e41d88b6f46ae39a2bf852d06d409c8d1e15cb6f8af23d7c3",
 "supervisorEvidence":"8a929647b9042d90f65e889d784fed783c27df40383d8312553714a6c8c6a5d5",
 "historicDriver":"e2fbc73b7e7d3acefe68f446d3a81b6a3bb75afd247c40c964782612f86f40ed",
 "historicGuard":"6e5a156e49dd7710be36fdde429ea8f85fa372ff0f1076c129ff56a236400e6d",
 "loader":"4d406705130af58990919d55fb27d65017afe76775d9ca159fca6dda58434899",
 "aliasB":"ea741c8af100e2380d3704893445f1f9d9e3173d3e0207f74ecd45ca92b8264e",
 "C":"db8a6fc00cb923aacdf36ce9e6d1c9dcd98a9ec1d7ecc3207da4a067a975ec15",
 "R":"dadcf6c5d98782bf5a0b12c9a187c8cb1f5ced1f03c4337f2de494d161f5138d",
 "I":"ca75563800cc65457bbac0f99dc18ba036ba911dc789b3d9d29aadbf1b3f0bfc",
 "X":"9ba49201dcce866f9495cc06592e6966e9ebb103c86c2dd4329c60fb03979b77",
 "JOIN":"865e95747b2a80262590551b995a64cca956bd70b4a278f56a83c8cd3ccaae3a",
 "expectedRigs":"19f24eaceeeec5c755078d614742acdf9589eba653f61bfe26145564e6d17c14",
 "guardCamera":"38a9fd769ac88912a8d0bc4a860eaf6ac85cf053a8a680f2a0a32d1c8e7aaed8",
 "lightVariant":"09f82bff4a63329c1cda99623a352c1c56d13a852610af194cc1d48e4bc7df58",
 "comparison":"8b31703165b977106dc14c5087f2f701609be1a96de0412c8ed18c83cd0adce1",
 "collectDonor":"0377eef06ae452eb1333d5cc3a7d898e1bc842bb8073ac27e7cec7ca4acbc35a",
 "auditBaseline":"fcbbda09e5e549cdb1a620f6ca13936df801046400162563c61f050b344d2b2a",
 "baselineReceipt":"4043da70f5e9da60b6d400e293b2b65ab292c3c2975ce506e0afbde682484de9",
 "donorStatic":"b427cca1ef2ed3803362b4524fda09fccf578522b7166ce7c4db9c8f698f8c07",
 "walkthrough_private_v4_job.py":"bdb744694a53514e7cbe3de93ddf22f88c506a7c917f7e048c8cb64d5f5253fa",
 "walkthrough_frame_ledger_v1.py":"32c3fd9daf0eff7a8b98fd445c8e380b083c8ac30766eee0e33a4797561c758a",
 "walkthrough_camera_math_v1.py":"276178e44df811f3e8e4c42ccee108d3e960d9ea4c5c728fa5351d6944585386",
 "walkthrough_package_preflight_v1.py":"d32afe983880a79313fb9e4c327669595c0dd1528dfbdabd18408453720a2892",
 "verify_handoff_v4_bytes.py":"bdf7ab0f1ea2fda6fc23461e63aa33acf8b3d828496ba148da5adfa80dc3fc11",
 "blender":"0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4"}
# Historical guard, driver, loader all stay immutable. New code is pinned by
# externally reviewed plan, not a self-authorized manifest.
NEW=("contract","worker","supervisor","review")
FLAGS={"rendererAdmission":False,"qualityAdmission":False,"videoAdmission":False,"queueMutation":False,"frameAcceptedCount":None,"renderedFrameCredit":None}
def need(ok,why):
 if not ok:raise ValueError(why)
def hash64(s):return type(s) is str and re.fullmatch(r"[a-f0-9]{64}",s) is not None
def canonical(x):return json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(",",":"),allow_nan=False).encode()
def H(b):return hashlib.sha256(b).hexdigest()
def file_sha(p):
 p=Path(p);need(p.is_absolute() and p.is_file() and not p.is_symlink() and p.resolve()==p,"unverified-path:"+str(p))
 h=hashlib.sha256()
 with p.open("rb") as f:
  for b in iter(lambda:f.read(1024*1024),b""):h.update(b)
 return h.hexdigest()
def json_pinned(path,sha):
 need(hash64(sha) and file_sha(path)==sha,"json-pin")
 return json.loads(Path(path).read_bytes())
def trial_root(path):
 p=Path(path);need(p.parent==Path("/tmp") and re.fullmatch(r"mugi-focal-light-v1-trial-[a-z0-9]{16,48}",p.name) and not p.is_symlink(),"fresh-trial-root-name")
 return p
def stage_dir(root,step):
 mode,view,arm=step;need(step in ORDER,"stage-order")
 return root/("preflight" if mode=="probe" else view)/(view if mode=="probe" else arm)
def mon_dir(root,step):
 return root/"monitor"/("-".join(step))
def validate_plan(plan,verify=True):
 need(set(plan)=={"schema","root","workspace","paths","newCodeSha256","sourcePins","steps","scope"} and plan["schema"]=="mugi-focal-light-v1-local-trial-input-plan","plan-schema")
 root=trial_root(plan["root"]);workspace=Path(plan["workspace"]);need(workspace.is_absolute() and workspace.is_dir() and workspace.resolve()==workspace,"workspace")
 need(plan["sourcePins"]==PINS and plan["steps"]==[list(s)for s in ORDER] and plan["scope"]=="private-light-only-diagnostic-not-ledger","frozen-plan")
 need(set(plan["paths"])==set(PINS)|set(NEW) and set(plan["newCodeSha256"])==set(NEW) and all(hash64(v)for v in plan["newCodeSha256"].values()),"plan-paths")
 paths={k:Path(v)for k,v in plan["paths"].items()}
 need(len(set(paths.values()))==len(paths) and all(p.is_absolute() and root not in p.parents for p in paths.values()),"input-path-isolation")
 if verify:
  for k,p in paths.items():need(file_sha(p)==(PINS[k]if k in PINS else plan["newCodeSha256"][k]),"source-pin:"+k)
  bundle={paths[k].parent for k in PINS if k.endswith(".py")};need(len(bundle)==1,"same-pure-module-directory")
  need(paths["contract"].parent==paths["worker"].parent==paths["supervisor"].parent==paths["review"].parent,"same-new-code-directory")
  need(paths["comparison"].parent==paths["auditBaseline"].parent and paths["auditBaseline"].name=="audit-baseline.py","comparison-baseline-pair")
 return root,workspace,paths
def prior_complete(root,step,plan_sha=None,env_sha=None):
 index=ORDER.index(step);out=[]
 for s in ORDER[:index]:
  cap=stage_dir(root,s)/"capture.json";monitor=mon_dir(root,s)/"summary.json"
  h=file_sha(cap);mh=file_sha(monitor);c=json.loads(cap.read_bytes());m=json.loads(monitor.read_bytes())
  terminal="PASS_FOCAL_PREFLIGHT_ONLY" if s[0]=="probe" else "CAPTURED_FOCAL_STILL_PENDING_INDEPENDENT_REVIEW"
  need(c["terminal"]==terminal and c["step"]==list(s) and m["terminal"]=="CHILD_EXIT0_MEMORY_OBSERVATION_ONLY" and m["captureSha256"]==h and m["step"]==list(s),"prior-stage-hold")
  need(plan_sha is None or c["planSha256"]==plan_sha==m["planSha256"],"prior-plan-pin")
  need(env_sha is None or c["environmentFingerprintSha256"]==env_sha==m["environmentFingerprintSha256"],"prior-environment-pin")
  out.append({"step":list(s),"captureSha256":h,"monitorSha256":mh,"permitSha256":c["freshLocalPermitSha256"],"permitNonce":c["permitNonce"]})
 return out
def validate_permit(p,planSha,plan,step,envSha,prior,probeSha,sourceAuthoritySha,cfgSha):
 need(hash64(planSha) and hash64(envSha) and step in ORDER,"permit-bind")
 action="probe-only-not-render" if step[0]=="probe" else "capture-private-still-not-ledger"
 expected={"schema":"mugi-focal-light-v1-external-root-step-permit","scope":"private-light-only-diagnostic-not-ledger","action":action,"planSha256":planSha,"step":list(step),"environmentFingerprintSha256":envSha,"prior":prior,
 "workerSha256":plan["newCodeSha256"]["worker"],"blenderBinarySha256":PINS["blender"],"probeSha256":probeSha,"sourceAuthorityReceiptSha256":sourceAuthoritySha,"expectedConfigurationSha256":cfgSha}
 need(set(p)==set(expected)|{"nonce"} and all(p[k]==v for k,v in expected.items()) and re.fullmatch(r"[a-z0-9]{32,64}",str(p["nonce"])) is not None,"external-step-permit-structure")
 need(p["nonce"] not in [r["permitNonce"]for r in prior],"replayed permit nonce")
 need((step[0]=="probe" and probeSha is sourceAuthoritySha is cfgSha is None) or (step[0]=="render" and all(hash64(h)for h in (probeSha,sourceAuthoritySha,cfgSha))),"permit-probe-binding")
def resource_start(mem,workspace,tmp):
 need(mem>=START_KIB,"memory-start-hold");need(workspace>=WORKSPACE_BYTES,"workspace-start-hold");need(tmp>=TMP_START_BYTES,"tmp-start-hold")
def environment_fingerprint():
 import platform
 cpu=[]
 for line in Path("/proc/cpuinfo").read_text().splitlines():
  k,sep,v=line.partition(":")
  if sep and k.strip() in ("vendor_id","model name","flags"):cpu.append((k.strip(),v.strip()))
 need(cpu and hasattr(os,"sched_getaffinity"),"environment-proof-unavailable")
 boot=Path("/proc/sys/kernel/random/boot_id").read_text().strip();need(bool(re.fullmatch("[a-f0-9-]{36}",boot)),"boot-identity")
 return H(canonical({"boot":boot,"kernel":platform.release(),"arch":platform.machine(),"cpu":sorted(set(cpu)),"affinity":sorted(os.sched_getaffinity(0)),"blenderBinarySha256":PINS["blender"]}))
