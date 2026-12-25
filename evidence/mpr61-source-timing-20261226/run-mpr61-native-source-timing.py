"""Static diagnostic runner: one ordinary cold MPR61 OFF/ON/OFF trial each.
No extra rendering/camera/export GLB, no timing gate change, no retries.
Run only under root's exclusive approved browser/CPU/GPU slot.
"""
import argparse,base64,hashlib,http.server,json,math,socketserver,threading,time,re
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser()
p.add_argument("dist",type=Path);p.add_argument("--source-root",type=Path,required=True)
p.add_argument("--expected-build",required=True);p.add_argument("--reference",type=Path,required=True);p.add_argument("--reference-sha",required=True);p.add_argument("--prior-receipt",type=Path,required=True);p.add_argument("--prior-sha",required=True)
p.add_argument("--lane",choices=["A0","B","A1"],required=True);p.add_argument("--output",type=Path,required=True)
a=p.parse_args();dist=a.dist.resolve();src=a.source_root.resolve();out=a.output.resolve()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
assert sha(dist/"index.html")==a.expected_build and sha(a.reference)==a.reference_sha and sha(a.prior_receipt)==a.prior_sha
manifest=src/"assets/samples/mini-super-mpr3-receiving-trial.json";assert sha(manifest)=="bcef20ef18c0bc385049d137e475de727c5dc70aad1c73312556c1e6563b144d"
reference=json.loads(a.reference.read_text());prior=json.loads(a.prior_receipt.read_text())["overviewDataset"]
assert reference["project"]["id"]=="business-sample-mini-super-mpr3-receiving-trial" and len(reference["fixtures"])==61
target=next(f for f in reference["fixtures"] if f.get("assetPresetId")=="makitech-mpr3-c-cage-8576561700-reference")
# Exact candidate source pin (do not compare build root that accidentally lacks patch).
source_path=src/"src/components/ThreePreview.tsx";assert sha(source_path)=="2a1555dc18214f6a077f80e318897541ac8cce15ef07e0afb927b1ae0af8fea5"
out.mkdir(parents=True,exist_ok=False);r=dict(lane=a.lane,build=a.expected_build,manifestSha=sha(manifest),sourceSha=sha(source_path),referenceSha=a.reference_sha,priorSha=a.prior_sha,errors=[],consoleErrors=[],cdpExceptions=[],outcome="HOLD",scope="isolated full-12 MPR61 software native source latency observation; no new gate")
def finite(v):
 try:return float(v) if math.isfinite(float(v)) else None
 except (TypeError,ValueError):return None
def strict(d):
 try:
  fr=int(d["candidateProgramStabilizationFrameCount"]);stable=int(d["candidateProgramStableFrameCount"]);ms=finite(d["candidateProgramStabilizationMs"])
  h=[x for x in json.loads(d["candidateProgramAuditHistory"]) if x.get("key")=="viewing:fast:work" and x.get("stage")=="fast"];last=h[-1]
  proof=json.loads(d["fastBuiltinBatchProof"])
  if any(d.get(k)!=prior.get(k) for k in ("fastBuiltinRequestedCount","fastBuiltinReadyCount","fastBuiltinFailedCount","fastBuiltinTriangles","fastBuiltinSourceTriangles","fastBuiltinTransparentMeshes","fastBuiltinDraws","fastBuiltinBytes")):return False
  if sorted(json.loads(d["fastBuiltinBudgetSkippedFixtureIds"]))!=sorted(json.loads(prior["fastBuiltinBudgetSkippedFixtureIds"])):return False
  return d.get("webglRendererClass")=="software" and d.get("fastBuiltinVariant")=="authenticated-native-lambert" and d.get("qualityBuildStage")=="rendered" and d.get("candidateProgramValidation")=="pass" and d.get("requestedQualityKey")==d.get("renderedQualityKey")=="viewing:fast:work" and d.get("qualityFallback")!="baseline-program-stabilization" and 3<=fr<=6 and 2<=stable<=fr-1 and ms is not None and 0<=ms<=3000 and d["candidatePreparedProgramCount"]==d["candidateRenderedProgramCount"] and int(d["candidatePreparedProgramCount"])>0 and d["candidateProgramCountDelta"]=="0" and last.get("valid") is True and last.get("outcome")=="pass" and last.get("delta")==0 and last.get("prepared")==last.get("rendered")==int(d["candidatePreparedProgramCount"]) and d.get("fastBuiltinBatchState")=="committed" and d.get("fastBuiltinReadyCount")=="12" and d.get("fastBuiltinBudgetSkippedCount")=="49" and d.get("fastBuiltinProofWebglError")=="0" and d.get("fastBuiltinProofContextLost")=="false" and proof["roots"]==12 and proof["expectedMeshes"]==proof["observedMeshes"] and proof["expectedNativeDraws"]==proof["observedNativeDraws"]==int(d["fastBuiltinDraws"]) and proof["preGlError"]==proof["postGlError"]==0 and proof["contextLost"] is False and proof["renderMs"]>0
 except (ValueError,TypeError,KeyError,IndexError):return False
def timing(d):
 raw=d.get("nativeSourceTimingDiagnostic")
 if a.lane!="B":return raw is None
 if not raw:return False
 v=json.loads(raw);rows=v.get("rows",[]);keys=("sourceWaitMs","rootPrepareMs","compileMs")
 assert v.get("version")==1 and v.get("scope")=="mpr61-existing-full-12-native-transaction" and v.get("state")=="complete"
 assert len(rows)==12 and [x["ordinal"] for x in rows]==list(range(12)) and all(type(x["cacheEntryHit"]) is bool and all(finite(x[k]) is not None and x[k]>=0 for k in keys) for x in rows)
 total={k:sum(x[k] for x in rows) for k in keys};assert all(finite(v[k]) is not None and v[k]>=0 for k in ("prepareWallMs","commitWallMs","totalWallMs"))
 assert sum(total.values())<=v["prepareWallMs"]+1 and v["prepareWallMs"]+v["commitWallMs"]<=v["totalWallMs"]+1 and v["totalWallMs"]>0
 r["timing"]=v;r["timingTotals"]=total;r["sourceWaitRatioOfPrepare"]=total["sourceWaitMs"]/v["prepareWallMs"] if v["prepareWallMs"]>0 else None
 return True
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
import functools
server=socketserver.TCPServer(("127.0.0.1",0),functools.partial(Quiet,directory=str(dist)));threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path="/tmp/gk-chromium/chromium",args=["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage"],headless=True);c=b.new_context(viewport={"width":1440,"height":900},accept_downloads=True);page=c.new_page();page.set_default_timeout(25000);page.on("pageerror",lambda e:r["errors"].append(str(e)));page.on("console",lambda e:r["consoleErrors"].append(e.text) if e.type=="error" else None);cdp=c.new_cdp_session(page);cdp.on("Runtime.exceptionThrown",lambda e:r["cdpExceptions"].append(e));cdp.send("Runtime.enable")
 def cap(name):
  f=out/(name+".png");f.write_bytes(base64.b64decode(cdp.send("Page.captureScreenshot",{"format":"png","fromSurface":True})["data"]));return sha(f)
 def doc(name):
  page.get_by_role("tab",name="出力").click()
  with page.expect_download(timeout=30000) as download:page.get_by_role("button",name=re.compile("^JSON プロジェクト保存")).click()
  path=out/name;download.value.save_as(str(path));return path,json.loads(path.read_text())
 try:
  page.goto("http://127.0.0.1:"+str(server.server_address[1])+"/?nativeSourceTiming="+("1" if a.lane=="B" else "0"));canvas=page.locator('canvas[aria-label="店舗3Dプレビュー"]')
  page.get_by_role("tab",name="出力").click();page.get_by_role("combobox",name="業態別設計サンプル").select_option("mini-super-mpr3-receiving-trial");page.get_by_role("button",name="選択中の業態サンプルを読み込む").click();page.get_by_role("button",name="読み込んで置き換える",exact=True).click();page.get_by_role("tab",name="編集").click();page.locator('button[data-group-value="plan"]').click();page.get_by_role("button",name="図面全体を表示").click()
  before,q=doc("loaded.json");assert q["fixtures"]==reference["fixtures"];page.get_by_role("tab",name="編集").click();page.locator('button[data-group-value="plan"]').click();f=page.locator("#floorplan-editor-fixture-"+target["id"]);f.focus();f.press("Enter");assert canvas.count()==0
  page.locator('button[data-group-value="viewing"]').click();page.wait_for_function("document.querySelector('button[data-group-value=viewing]')?.getAttribute('aria-pressed')==='true'");assert canvas.count()==0
  r["viewFirstNoContext"]=True;switch=time.monotonic();page.locator('button[data-group-value="three"]').click();canvas.wait_for();d={}
  while time.monotonic()-switch<45:
   page.wait_for_timeout(350);d=canvas.evaluate("(e)=>({...e.dataset})")
   if d.get("qualityBuildStage")=="failed" or d.get("qualityFallback")=="baseline-program-stabilization" or d.get("fastBuiltinBatchState")=="rolled-back":break
   if strict(d) and (a.lane!="B" or d.get("nativeSourceTimingDiagnostic")):break
  r["dataset"]=d;r["hostObservationMs"]=(time.monotonic()-switch)*1000
  r["overviewSha"]=cap("overview");assert strict(d),"ordinary strict gate unavailable"
  assert timing(d),"isolated timing state missing/unexpected"
  r["canvasBounds"]=canvas.bounding_box();r["canvasPixels"]=canvas.evaluate("(e)=>[e.width,e.height,window.devicePixelRatio]")
  r["cameraEvidence"]={k:v for k,v in d.items() if k.startswith("camera") or k.startswith("selectionFocus") or k in ("drawCalls","renderedTriangles","renderedLines","shaderProgramCount","pixelRatio","requestedQualityKey","renderedQualityKey")}
  after,_=doc("after.json");r["documentByteInvariant"]=before.read_bytes()==after.read_bytes();assert r["documentByteInvariant"] and not r["errors"] and not r["consoleErrors"] and not r["cdpExceptions"]
  r["outcome"]="STRICT_DIAGNOSTIC_OBSERVATION_PASS" if a.lane=="B" else "STRICT_CONTROL_PASS"
 except Exception as e:
  r["errors"].append(repr(e))
  try:r["failureScreenshotSha"]=cap("failure-observed")
  except Exception:pass
 finally:b.close();server.shutdown();server.server_close()
(out/"receipt.json").write_text(json.dumps(r,ensure_ascii=False,indent=2));print(r["outcome"],r.get("timingTotals"),r.get("sourceWaitRatioOfPrepare"),r["errors"])
raise SystemExit(0 if r["outcome"]!="HOLD" else 1)
