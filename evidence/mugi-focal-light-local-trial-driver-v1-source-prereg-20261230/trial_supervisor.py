"""One externally permitted step per invocation; do not launch this source-only
candidate. No queue, ledger, permission minting or retries. The independent
root owns authorization, current source/nonce and approval records.
"""
import argparse,copy,importlib.util,json,os,resource,signal,subprocess,time,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import trial_contract as tc
def load(name,path):
 s=importlib.util.spec_from_file_location(name,path);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def write(p,x):
 with p.open("x",encoding="utf8")as f:json.dump(x,f,sort_keys=True,indent=2,ensure_ascii=False,allow_nan=False);f.write("\n");f.flush();os.fsync(f.fileno())
def snapshots(old,workspace):
 e=old.env();s=os.statvfs(workspace);e["workspaceFreeBytes"]=s.f_bavail*s.f_frsize
 return e
def start_gate(old,e):
 old.gate(e,True);tc.resource_start(e["memKiB"]["MemAvailable"],e["workspaceFreeBytes"],e["tmpFreeKiB"]*1024)
 g=e["cgroup"]
 if g["observable"]and g["maxBytes"]is not None:tc.need(g["maxBytes"]-g["currentBytes"]>=tc.START_KIB*1024,"cgroup strictly retained")
def expected_cfg(probe,arm,expected):
 x=copy.deepcopy(probe["configuration"])
 if arm=="B":x["rig"]=expected["B"]["rig"];x["lightingScope"]=expected["B"]["lightingScope"]
 return tc.H(tc.canonical(x))
def donor_guard_check(root,paths,expected,baseline,guard):
 """Before any slot48 render, require the already completed guard triple.
 Reuse the exact previously archived comparator helpers; no render, no
 post-hoc point selection. Full two-view comparator still required at end."""
 c=load("focal_compare",paths["comparison"]);runs={a:c.load_arm(root,"production-guard",a)for a in c.ARMS};checks=[]
 c.config_checks(runs,"production-guard",expected,guard,baseline,checks)
 m=runs["A0"]["m"]
 for i in (1,2,3):
  v=m==i;n=int(v.sum());c.require(n>=1000,f"donor {i} source-fixed coverage",checks)
  if n==0:continue
  met=c.paired_metrics(runs,v);a,b=met["A0"],met["B"]
  c.require(.9*a["medianLumaDN"]<=b["medianLumaDN"]<=1.15*a["medianLumaDN"],f"donor {i} median retained",checks)
  c.require(b["p10LumaDN"]>=a["p10LumaDN"]-10,f"donor {i} dark tail",checks)
  c.require(c.stable_color(a,b)and c.stable_clipping(a,b)and c.stable_highpass(a,b),f"donor {i} retention",checks)
 return checks
def reduced_donor_independent(out,guard):
 """Independent post-worker arithmetic check of actual hit-position bytes;
 equivalent to pinned collect-donor-mask rule; not a new mesh/ray probe."""
 import numpy as np
 with np.load(out/"first-hit-world-position.npz",allow_pickle=False)as d:
  tc.need(set(d.files)=={"xyzM","hit"} and d["xyzM"].shape==(720,1280,3)and d["hit"].shape==(720,1280),"guard raw hit array")
  xyz=d["xyzM"];hit=d["hit"];tc.need(hit.dtype==bool and np.isfinite(xyz[hit]).all(),"guard hit finite")
  ok=hit&(xyz[:,:,2]>=-.02)&(xyz[:,:,2]<=2.8);outmask=np.zeros((720,1280),np.uint8);counts=[]
  for i,(x,y)in enumerate(guard["donorCentersBlenderXYM"],1):
   v=ok&(((xyz[:,:,0]-x)**2+(xyz[:,:,1]-y)**2)<=1.5**2);tc.need(not (v&(outmask!=0)).any(),"donor masks overlap");outmask[v]=i;counts.append(int(v.sum()))
  tc.need(min(counts)>=1000 and outmask.tobytes()==(out/"evaluation-mask-u8.bin").read_bytes(),"independent guard mask HOLD")
 return counts
def watch_one(old,cmd,workspace,mon,out,step,pre,paths,guard):
 """Reuse exact historical guard /proc/gate/check helpers. Stricter start.
 Own fresh session only; no global/escaped process kill. Partial retained."""
 before=resource.getrusage(resource.RUSAGE_CHILDREN);start=time.monotonic();known={};child=None;reason=None;rc=None;survivors=[];count=0;peakGroup=peakRSS=peakHWM=0;minimum=pre["memAvailableKiB"];hwm={}
 with (mon/"child.log").open("xb")as log,(mon/"rss-samples.jsonl").open("x")as samples:
  def observe():
   nonlocal count,peakGroup,peakRSS,peakHWM,minimum
   live,escaped=old.proc_snapshot(child.pid,known);e=snapshots(old,workspace);tot=sum(x["VmRSS"]for x in live)
   peakGroup=max(peakGroup,tot);peakRSS=max(peakRSS,max((x["VmRSS"]for x in live),default=0));peakHWM=max(peakHWM,max((x["VmHWM"]for x in live),default=0));minimum=min(minimum,e["memKiB"]["MemAvailable"]);count+=1
   for x in live:
    k=str(x["pid"])+":"+str(x["startTicks"]);hwm[k]=max(hwm.get(k,0),x["VmHWM"])
   old.emit(samples,{"sequence":count,"elapsedS":time.monotonic()-start,"processes":live,"escapedObservedPids":escaped,"sumConcurrentRSSKiB":tot,"environment":e})
   return live,escaped,e,tot
  def checked(obs):
   live=old.check_observation(obs,time.monotonic()-start);tc.need(obs[2]["workspaceFreeBytes"]>=tc.WORKSPACE_BYTES,"live workspace reserve");return live
  def terminate():
   for sig in (signal.SIGTERM,signal.SIGKILL):
    try:
     live,escaped,_,_=observe()
     if not live:return escaped
     if os.getpgid(child.pid)==os.getsid(child.pid)==child.pid:os.killpg(child.pid,sig)
     elif child.poll()is None:child.send_signal(sig)
    except ProcessLookupError:return []
    except Exception:
     if child.poll()is None:
      try:
       if os.getpgid(child.pid)==os.getsid(child.pid)==child.pid:os.killpg(child.pid,sig)
       else:child.send_signal(sig)
      except ProcessLookupError:return []
    end=time.monotonic()+3
    while time.monotonic()<end:
     try:
      live,escaped,_,_=observe()
      if not live:return escaped
     except Exception:pass
     time.sleep(old.INTERVAL)
   try:live,escaped,_,_=observe();return [x["pid"]for x in live]+escaped
   except Exception:return ["unknown"]
  def interrupt(sig,frame):raise RuntimeError("supervisor-signal-"+str(sig))
  handlers={s:signal.signal(s,interrupt)for s in (signal.SIGTERM,signal.SIGINT)}
  try:
   start_gate(old,snapshots(old,workspace))
   env=dict(os.environ);env["PYTHONDONTWRITEBYTECODE"]="1";env["OMP_NUM_THREADS"]="1";env["OPENBLAS_NUM_THREADS"]="1";env["MKL_NUM_THREADS"]="1"
   child=subprocess.Popen(cmd,stdout=log,stderr=subprocess.STDOUT,start_new_session=True,env=env)
   while True:
    checked(observe());rc=child.poll()
    if rc is not None:
     tc.need(not checked(observe()),"child exited with descendants");break
    time.sleep(old.INTERVAL)
  except BaseException as e:
   reason=str(e)or type(e).__name__
   for sig in handlers:signal.signal(sig,signal.SIG_IGN)
   old.emit(samples,{"event":"stop-requested","reason":reason,"elapsedS":time.monotonic()-start})
   if child is not None:
    survivors=terminate()
    try:rc=child.wait(timeout=4)
    except subprocess.TimeoutExpired:survivors.append(child.pid)
  finally:
   for sig,h in handlers.items():signal.signal(sig,h)
 after=resource.getrusage(resource.RUSAGE_CHILDREN)
 ok=reason is None and rc==0 and count>0 and not survivors
 if not ok and reason is None:reason="child-exit-or-monitor-incomplete:"+str(rc)
 capSha=None;post=snapshots(old,workspace)
 if ok:
  try:
   start_gate(old,post) # stricter post condition; no next arm if unavailable
   raw=out/"worker-capture.raw.json";rawSha=tc.file_sha(raw);c=json.loads(raw.read_bytes())
   expectedTerminal="PASS_FOCAL_PREFLIGHT_ONLY"if step[0]=="probe"else"CAPTURED_FOCAL_STILL_PENDING_INDEPENDENT_REVIEW"
   tc.need(c["terminal"]==expectedTerminal and c["step"]==list(step) and c["freshLocalPermitSha256"]==pre["permitSha256"] and c["permitNonce"]==pre["permitNonce"] and c["planSha256"]==pre["planSha256"] and c["environmentFingerprintSha256"]==pre["environmentFingerprintSha256"] and c["guardStopped"]is None,"raw child receipt")
   tc.need(c["renderLaunched"]==(step[0]=="render"),"no simulated renderer result")
   for name,key in (("owner-mask-i16le.bin","ownerMaskSha256"),("evaluation-mask-u8.bin","evaluationMaskSha256"),("source-authority.json","sourceAuthorityReceiptSha256")):
    tc.need(tc.file_sha(out/name)==c[key],"raw member pin "+name)
   if step[0]=="render":tc.need(tc.file_sha(out/"candidate.png")==c["pngSha256"],"actual PNG")
   if step[1]=="production-guard":
    tc.need(tc.file_sha(out/"first-hit-world-position.npz")==c["guardHitArraySha256"] and reduced_donor_independent(out,guard)==c["donorPixels"],"guard raw independent")
   c["guardStopped"]=False;c["workerRawReceiptSha256"]=rawSha
   write(out/"capture.json",c);capSha=tc.file_sha(out/"capture.json")
  except Exception as e:ok=False;reason=str(e)
 summary={"terminal":"CHILD_EXIT0_MEMORY_OBSERVATION_ONLY"if ok else"HOLD_FOCAL_RESOURCE_OR_CHILD","step":list(step),"planSha256":pre["planSha256"],"environmentFingerprintSha256":pre["environmentFingerprintSha256"],"exitCode":rc,"stopReason":reason,"possibleSurvivors":survivors,
 "captureSha256":capSha,"preflight":pre,"post":post,"samples":count,"elapsedS":time.monotonic()-start,"sampleIntervalS":old.INTERVAL,"maxSampleConcurrentGroupRSSKiB":peakGroup,"maxObservedIndividualRSSKiB":peakRSS,"maxObservedIndividualVmHWMKiB":peakHWM,"perObservedProcessVmHWMKiB":hwm,"ruMaxRSSChildrenKiBBefore":before.ru_maxrss,"ruMaxRSSChildrenKiBAfter":after.ru_maxrss,"minAvailableKiB":minimum,"scope":"sampled soft limits; no hard-limit guarantee, partial artifacts retained",**tc.FLAGS}
 write(mon/"summary.json",summary);return 0 if ok else 2
def main():
 p=argparse.ArgumentParser();p.add_argument("--plan",required=True,type=Path);p.add_argument("--plan-sha",required=True);p.add_argument("--permit",required=True,type=Path);p.add_argument("--permit-sha",required=True);p.add_argument("--mode",required=True);p.add_argument("--view",required=True);p.add_argument("--arm",required=True);a=p.parse_args()
 step=(a.mode,a.view,a.arm);tc.need(step in tc.ORDER,"step");plan=tc.json_pinned(a.plan,a.plan_sha);root,workspace,paths=tc.validate_plan(plan)
 tc.need(paths["supervisor"]==Path(__file__).resolve(),"supervisor path")
 envSha=tc.environment_fingerprint();prior=tc.prior_complete(root,step,a.plan_sha,envSha)
 expected=tc.json_pinned(paths["expectedRigs"],tc.PINS["expectedRigs"]);baseline=tc.json_pinned(paths["baselineReceipt"],tc.PINS["baselineReceipt"]);guard=tc.json_pinned(paths["guardCamera"],tc.PINS["guardCamera"])
 ph=auth=cfgSha=None
 if a.mode=="render":
  pp=root/"preflight"/a.view/"capture.json";ph=tc.file_sha(pp);probe=json.loads(pp.read_bytes())
  tc.need(probe["terminal"]=="PASS_FOCAL_PREFLIGHT_ONLY"and probe["guardStopped"]is False,"new actual preflight is required")
  auth=probe["sourceAuthorityReceiptSha256"];cfgSha=expected_cfg(probe,a.arm,expected)
  gp=json.loads((root/"preflight"/"production-guard"/"capture.json").read_bytes())
  tc.need(gp["terminal"]=="PASS_FOCAL_PREFLIGHT_ONLY"and gp["guardStopped"]is False and min(gp["donorPixels"])>=1000 and gp["minimumCameraBodyClearanceM"]>=.35,"actual guard preflight failed; no B")
 permit=tc.json_pinned(a.permit,a.permit_sha);tc.need(a.permit_sha!=tc.HIST_PERMIT and a.permit_sha not in [v["permitSha256"]for v in prior],"fresh external permit only")
 tc.validate_permit(permit,a.plan_sha,plan,step,envSha,prior,ph,auth,cfgSha)
 old=load("historic_guard",paths["historicGuard"]);e=snapshots(old,workspace);start_gate(old,e)
 out=tc.stage_dir(root,step);mon=tc.mon_dir(root,step)
 tc.need(not out.exists()and not mon.exists()and not out.is_symlink()and not mon.is_symlink(),"stage already attempted; never retry")
 seal={"planSha256":a.plan_sha,"environmentFingerprintSha256":envSha,"scope":"private-light-only-diagnostic-not-ledger"}
 if step==tc.ORDER[0]:
  tc.need(not root.exists(),"fresh root");root.mkdir()
  for name in ("preflight","production-guard","slot48","monitor"):(root/name).mkdir()
  write(root/"plan-seal.json",seal)
 else:
  tc.file_sha(root/"plan-seal.json");tc.need(json.loads((root/"plan-seal.json").read_bytes())==seal,"same sealed root")
 for folder in (root,root/"preflight",root/"production-guard",root/"slot48",root/"monitor"):
  tc.need(folder.is_dir() and not folder.is_symlink() and folder.resolve()==folder,"stage parent isolation")
 if step[0]=="render" and step[1]=="slot48":
  # Deterministic donor metric guard before every main arm; failed guard stops.
  checks=donor_guard_check(root,paths,expected,baseline,guard)
  gc=root/"guard-review.json"
  review={"checks":checks,"pass":all(r["pass"]for r in checks)}
  if not gc.exists():write(gc,review)
  else:
   tc.file_sha(gc);tc.need(json.loads(gc.read_bytes())==review,"guard review stale")
  tc.need(review["pass"],"donor guard actual retention HOLD; no main render")
 mon.mkdir()
 pre={"step":list(step),"permitSha256":a.permit_sha,"permitNonce":permit["nonce"],"planSha256":a.plan_sha,"environmentFingerprintSha256":envSha,"memAvailableKiB":e["memKiB"]["MemAvailable"],"workspaceFreeBytes":e["workspaceFreeBytes"],"tmpFreeBytes":e["tmpFreeKiB"]*1024,"resource":e}
 write(mon/"preflight.json",pre)
 cmd=[str(paths["blender"]),"--background","--factory-startup","--disable-autoexec","--threads","1","-P",str(paths["worker"]),"--","--plan",str(a.plan),"--plan-sha",a.plan_sha,"--permit",str(a.permit),"--permit-sha",a.permit_sha,"--mode",a.mode,"--view",a.view,"--arm",a.arm,"--monitor-preflight-sha",tc.file_sha(mon/"preflight.json")]
 return watch_one(old,cmd,workspace,mon,out,step,pre,paths,guard)
if __name__=="__main__":raise SystemExit(main())
