"""Ordinary actual trusted SVG pointer gesture; no WebGL, optimization, or retries."""
import argparse,base64,hashlib,http.server,json,math,socketserver,threading,time,re,functools
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument("dist",type=Path);p.add_argument("--source-root",required=True,type=Path);p.add_argument("--expected-build",required=True);p.add_argument("--lane",required=True,choices=["A0","B","A1"]);p.add_argument("--sample",required=True,choices=["mini-super-mpr3-receiving-trial","bakery-nkb120-display-trial"]);p.add_argument("--output",type=Path,required=True);a=p.parse_args()
src=a.source_root.resolve();dist=a.dist.resolve();out=a.output.resolve();sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
assert sha(dist/"index.html")==a.expected_build
source=src/"src/components/Editor2D.tsx";assert sha(source)=="9ca9f1717ff68f0f89067ba49014d6cad1f8c3591654398a8c71cad2e1efb72c"
manifest=src/"assets/samples"/(a.sample+".json");pin={"mini-super-mpr3-receiving-trial":("bcef20ef18c0bc385049d137e475de727c5dc70aad1c73312556c1e6563b144d","stock0",61),"bakery-nkb120-display-trial":("a563d11608beab1014868fd20e0e4426bb3851146f29c9ce3f4569289d44ec2b","rack",11)}[a.sample];assert sha(manifest)==pin[0]
sample=json.loads(manifest.read_text());fid="fixture-"+a.sample+"-"+pin[1];sf=next(f for f in sample["fixtures"] if f["key"]==pin[1]);assert sf["nominalMm"]==[1500,600,1850] and sf["rotationDeg"]==0 and len(sample["fixtures"])==pin[2]
out.mkdir(parents=True,exist_ok=False);r=dict(lane=a.lane,sample=a.sample,build=a.expected_build,sourceSha=sha(source),manifestSha=pin[0],gesture="trusted actual pointer; 16 moves of +125mm Y, snap .25m, no modifiers; one Undo",scope="2D pure drawing-reference expressions for committed render, DOM mutation not paint/cpu latency",errors=[],consoleErrors=[],cdpExceptions=[],outcome="HOLD")
def canonical(d):return {k:v for k,v in d.items() if k!="updatedAt"}
def percentile(values,p):assert values;return sorted(values)[math.ceil(len(values)*p)-1]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=socketserver.TCPServer(("127.0.0.1",0),functools.partial(Quiet,directory=str(dist)));threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path="/tmp/gk-chromium/chromium",args=["--no-sandbox","--disable-gpu","--disable-webgl","--disable-dev-shm-usage"],headless=True);c=browser.new_context(viewport={"width":1440,"height":900},accept_downloads=True);page=c.new_page();page.set_default_timeout(25000);page.on("pageerror",lambda e:r["errors"].append(str(e)));page.on("console",lambda x:r["consoleErrors"].append(x.text) if x.type=="error" else None);cdp=c.new_cdp_session(page);cdp.on("Runtime.exceptionThrown",lambda e:r["cdpExceptions"].append(e));cdp.send("Runtime.enable")
 def cap(name):
  f=out/(name+".png");f.write_bytes(base64.b64decode(cdp.send("Page.captureScreenshot",{"format":"png","fromSurface":True})["data"]));return sha(f)
 def doc(name):
  page.get_by_role("tab",name="出力").click()
  with page.expect_download(timeout=30000) as download:page.get_by_role("button",name=re.compile("^JSON プロジェクト保存")).click()
  f=out/name;download.value.save_as(str(f));return json.loads(f.read_text())
 def edit():
  page.get_by_role("tab",name="編集").click();page.locator('button[data-group-value="plan"]').click()
 def settle():
  # Observation only, wait for React/SVG mutations and existing autosave; no app draw/control change.
  page.wait_for_timeout(200);page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
 try:
  page.goto("http://127.0.0.1:"+str(server.server_address[1])+"/?drawingReferenceTiming="+("1" if a.lane=="B" else "0"))
  page.get_by_role("tab",name="出力").click();page.get_by_role("combobox",name="業態別設計サンプル").select_option(a.sample);page.get_by_role("button",name="選択中の業態サンプルを読み込む").click();page.get_by_role("button",name="読み込んで置き換える",exact=True).click();edit()
  page.locator('button[data-group-value="editing"]').click();page.get_by_role("button",name="図面全体を表示").click();page.wait_for_timeout(1200)
  snap=page.get_by_role("button",name="マグネットスナップ、グリッド間隔0.25メートル");assert snap.get_attribute("aria-pressed")=="true" and snap.is_enabled()
  svg=page.locator('svg[aria-label="2D平面エディタ"]');assert svg.count()==1 and page.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0
  before=doc("loaded.json");lookup={f["id"]:f for f in before["fixtures"]};assert len(lookup)==pin[2]
  assert set(lookup)=={"fixture-"+a.sample+"-"+f["key"] for f in sample["fixtures"]}
  for f in sample["fixtures"]:
   q=lookup["fixture-"+a.sample+"-"+f["key"]];assert [q["x"],q["y"],q["width"],q["depth"],q["height"],q["rotation"]]==[f["xMm"]/1000,f["yMm"]/1000,*[x/1000 for x in f["nominalMm"]],f["rotationDeg"]]
  t=lookup[fid];assert not t.get("locked") and not t.get("supportFixtureId") and not any(f.get("supportFixtureId")==fid for f in lookup.values())
  edit();page.get_by_role("button",name="図面全体を表示").click();page.wait_for_timeout(1200)
  target=page.locator("#floorplan-editor-fixture-"+fid);assert target.count()==1
  # Native SVG transform, no injected coordinate changes. Exact real hit and full path in viewport.
  path=target.evaluate("""r=>{const m=r.getScreenCTM(),svg=r.ownerSVGElement,b=svg.getBoundingClientRect();const x=+r.getAttribute('x')+(+r.getAttribute('width'))/2,y=+r.getAttribute('y')+(+r.getAttribute('height'))/2;
   const at=(dy)=>{const p=new DOMPoint(x,y+dy).matrixTransform(m);return {x:p.x,y:p.y}};
   const start=at(0),points=Array.from({length:16},(_,i)=>at((i+1)*.125));const top=document.elementFromPoint(start.x,start.y)?.closest('[data-editor-entity="fixture"]');
   return {start,points,matrix:[m.a,m.b,m.c,m.d,m.e,m.f],inside:[start,...points].every(p=>p.x>=b.left+4&&p.x<=b.right-4&&p.y>=b.top+4&&p.y<=b.bottom-4),hit:top?.id};}""")
  assert path["inside"] and path["hit"]=="floorplan-editor-fixture-"+fid and path["matrix"][0]>0 and abs(path["matrix"][1])<1e-7 and abs(path["matrix"][2])<1e-7 and path["matrix"][3]>0
  r["path"]=path;r["beforeImage"]=cap("before");r["beforeSvgSha"]=hashlib.sha256(svg.inner_html().encode()).hexdigest()
  # External capture/mutation recorder uses same page monotonic time; no app state or DOM writes.
  target.evaluate("""r=>{const svg=r.ownerSVGElement,events=[];let active=false,latest=null,invalid=false;
   const xy=()=>[r.getAttribute('x'),r.getAttribute('y')];
   const down=e=>{if(!e.isTrusted||e.button!==0){invalid=true;return;}active=true};
   const move=e=>{if(!active)return;if(events.length>=24){invalid=true;return;}
     latest={ordinal:events.length,eventTimeMs:e.timeStamp,captureMs:performance.now(),trusted:e.isTrusted,client:[e.clientX,e.clientY],before:xy(),mutationMs:null,after:null};events.push(latest)};
   const up=()=>{active=false}; const cancel=()=>{invalid=true;active=false};
   svg.addEventListener('pointerdown',down,true);svg.addEventListener('pointermove',move,true);svg.addEventListener('pointerup',up,true);svg.addEventListener('pointercancel',cancel,true);
   const observer=new MutationObserver(records=>{if(latest&&records.some(x=>x.attributeName==='x'||x.attributeName==='y')){
     const now=xy();if(now[0]!==latest.before[0]||now[1]!==latest.before[1]){if(latest.mutationMs===null)latest.mutationMs=performance.now();latest.after=now;}
   }});
   observer.observe(r,{attributes:true,attributeFilter:['x','y']});
   window.__snapObservation={events,finish:()=>{observer.disconnect();svg.removeEventListener('pointerdown',down,true);svg.removeEventListener('pointermove',move,true);svg.removeEventListener('pointerup',up,true);svg.removeEventListener('pointercancel',cancel,true);return {events,invalid}}};
   }""")
  page.mouse.move(path["start"]["x"],path["start"]["y"]);page.mouse.down();settle();assert target.get_attribute("aria-pressed")=="true"
  steps=[]
  for i,np in enumerate(path["points"]):
   start=time.monotonic();page.mouse.move(np["x"],np["y"],steps=1);host=(time.monotonic()-start)*1000
   settle()
   actual=target.evaluate("""r=>({position:[r.getAttribute('x'),r.getAttribute('y')],guides:[...r.ownerSVGElement.querySelectorAll('line[stroke="#00a98f"]')].map(l=>({line:['x1','y1','x2','y2'].map(k=>l.getAttribute(k)),label:l.parentElement.querySelector('text')?.textContent??null})),selected:r.getAttribute('aria-pressed')})""")
   assert actual["selected"]=="true";steps.append({"ordinal":i,"hostCDPDispatchMs":host,"position":actual["position"],"guides":actual["guides"],"svgSha":hashlib.sha256(svg.inner_html().encode()).hexdigest()})
  page.mouse.up();settle();r["externalObservation"]=page.evaluate("()=>window.__snapObservation.finish()");events=r["externalObservation"]["events"]
  assert not r["externalObservation"]["invalid"] and len(events)==16 and all(x["trusted"] and x["ordinal"]==i for i,x in enumerate(events))
  r["steps"]=steps;assert len(set(tuple(x["position"]) for x in steps))>=8 and any(x["guides"] for x in steps)
  assert all(x["after"]==steps[i]["position"] if x["mutationMs"] is not None else x["before"]==steps[i]["position"] for i,x in enumerate(events))
  matched=[(i,x["mutationMs"]-x["captureMs"]) for i,x in enumerate(events) if x["mutationMs"] is not None]
  assert len(matched)>=8 and all(v>=0 and math.isfinite(v) for i,v in matched)
  r["appMutationMatchedCount"]=len(matched);r["appMutationP95Ms"]=percentile([v for i,v in matched],.95)
  assert svg.get_attribute("data-magnetic-snap-timing-diagnostic") is None
  raw=svg.get_attribute("data-drawing-reference-timing-diagnostic")
  if a.lane=="B":
   assert raw;v=json.loads(raw);rows=v.get("rows",[])
   assert v["version"]==1 and v["scope"]=="fixture-drawing-reference-pure-committed" and v["state"]=="completed-gesture" and len(rows)==16
   assert all(x["ordinal"]==i and x["eventTimeMs"]==events[i]["eventTimeMs"] and x["fixtureCount"]==pin[2] and x["referenceCalls"]==pin[2]*17 and math.isfinite(x["pureMs"]) and x["pureMs"]>=0 and math.isfinite(x["renderEntryToLayoutEffectMs"]) and x["renderEntryToLayoutEffectMs"]>=x["pureMs"] for i,x in enumerate(rows))
   p95=percentile([rows[i]["pureMs"] for i,_ in matched],.95);ratio=p95/r["appMutationP95Ms"] if r["appMutationP95Ms"]>0 else 0
   r.update(referenceReceipt=v,pureReferenceP95AllMs=percentile([x["pureMs"] for x in rows],.95),pureReferenceP95MatchedMs=p95,referenceRatioOfAppMutationP95=ratio,renderEntryToLayoutEffectP95Ms=percentile([x["renderEntryToLayoutEffectMs"] for x in rows],.95),cacheCandidateEligible=p95>=10 and ratio>=.2)
  else:assert raw is None
  page.wait_for_timeout(1100);r["movedImage"]=cap("moved");r["movedSvgSha"]=hashlib.sha256(svg.inner_html().encode()).hexdigest();after=doc("moved.json");moved={f["id"]:f for f in after["fixtures"]}
  assert moved.keys()==lookup.keys() and all(moved[k]==lookup[k] for k in lookup if k!=fid) and {k:v for k,v in moved[fid].items() if k not in ("x","y")}=={k:v for k,v in lookup[fid].items() if k not in ("x","y")}
  assert moved[fid]["x"]==float(steps[-1]["position"][0]) and moved[fid]["y"]==float(steps[-1]["position"][1]) and (moved[fid]["x"],moved[fid]["y"])!=(t["x"],t["y"])
  assert {k:v for k,v in canonical(after).items() if k!="fixtures"}=={k:v for k,v in canonical(before).items() if k!="fixtures"}
  edit();undo=page.get_by_role("button",name="元に戻す",exact=True);assert undo.is_enabled();undo.click();page.wait_for_timeout(1100);r["undoImage"]=cap("undo");r["undoSvgSha"]=hashlib.sha256(svg.inner_html().encode()).hexdigest();restored=doc("undo.json")
  assert canonical(restored)==canonical(before) and not r["errors"] and not r["consoleErrors"] and not r["cdpExceptions"] and page.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0
  r["oneUndoExact"]=True;r["outcome"]="STRICT_REFERENCE_OBSERVATION_PASS" if a.lane=="B" else "STRICT_CONTROL_PASS"
 except Exception as e:
  r["errors"].append(repr(e))
  try:r["failureScreenshot"]=cap("failure-observed")
  except Exception:pass
 finally:browser.close();server.shutdown();server.server_close()
(out/"receipt.json").write_text(json.dumps(r,ensure_ascii=False,indent=2));print(r["outcome"],r.get("pureReferenceP95MatchedMs"),r.get("appMutationP95Ms"),r["errors"])
raise SystemExit(0 if r["outcome"]!="HOLD" else 1)
