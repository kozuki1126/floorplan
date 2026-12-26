"""Read-only same-build natural initial-fit observation and explicit user Fit.
No candidate CSS, source edits, app instrumentation, forced scroll, or retries."""
import argparse,hashlib,json,threading,http.server,socketserver,functools,time,traceback,re
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('dist',type=Path);p.add_argument('--expected-build',required=True);p.add_argument('--input',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--widths',nargs='+',choices=[1440,1281,390],type=int,default=[1440,1281,390]);a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest();assert sha(a.dist/'index.html')==a.expected_build and a.expected_build in {'1cb68494abf2c33112f4c05db7c8a1a389b709753b6c90d06d04780dcb9c7e61','a2c679385e8bfad189e1c6433317a92b65728c85b11fc3742c4934bc1de3513d'}
assert sha(a.input)=='289e1cd911e34fa0ff3ce58de68bc370f91f83e5f14b976e502bcac2bfa7aaa2'
def canon(f):d=json.loads(f.read_text());d.pop('updatedAt',None);return d
original=canon(a.input);assert original['project']['id']=='business-sample-cafe-compact' and len(original['fixtures'])==26
out=a.out.resolve();out.mkdir(parents=True,exist_ok=False)
report={'scope':'same-source initial fit determinism; 3 independent desktop browser processes each and 1 mobile observation; read-only DOM geometry/font/status, explicit public fit action separate; no production or layer candidate adoption','build':a.expected_build,'inputSha':sha(a.input),'clock':'2026-12-25T13:35:00.000Z','widths':a.widths,'runs':{}}
# Predeclared samples in host ms relative to first View transition (or Fit click return).
OFFSETS=(0,50,100,200,400,800,1200,1600,2000,2500,3500,5000)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
JS="""()=>{
 const t=performance.now(), svg=document.querySelector('svg.editor2d-svg');
 if(!svg)return {atMs:t,available:false};
 const groups=[...svg.querySelectorAll(':scope > g[transform]')]; if(groups.length!==1)return {atMs:t,available:false,groups:groups.length};
 const g=groups[0],m=g.getScreenCTM(),sm=svg.getScreenCTM(),vm=g.getCTM();
 const matrix=q=>q?[q.a,q.b,q.c,q.d,q.e,q.f]:null;
 const rect=q=>{if(!q)return null;const r=q.getBoundingClientRect();return [r.x,r.y,r.width,r.height,r.right,r.bottom]};
 const css=q=>{if(!q)return null;const s=getComputedStyle(q);return {display:s.display,position:s.position,width:s.width,height:s.height,overflow:s.overflow,transform:s.transform,font:s.font,fontFamily:s.fontFamily,lineHeight:s.lineHeight,boxSizing:s.boxSizing}};
 const ext=[...svg.querySelectorAll('[data-fit-extent="true"]')].map(rect).filter(q=>q&&q[2]>0&&q[3]>0);
 const union=ext.length?[Math.min(...ext.map(q=>q[0])),Math.min(...ext.map(q=>q[1])),Math.max(...ext.map(q=>q[4])),Math.max(...ext.map(q=>q[5]))]:null;
 const footer=document.querySelector('.autosave-status'),body=document.querySelector('#right-tabpanel'),editor=svg.parentElement,right=document.querySelector('.right-panel'),toolbar=document.querySelector('.editor2d-tools'),status=document.querySelector('.editor2d-status');
 const pose={transform:g.getAttribute('transform'),ctm:matrix(vm),screenCTM:matrix(m),svgScreenCTM:matrix(sm),svgRect:rect(svg),editorRect:rect(editor),rightPanelRect:rect(right),bodyRect:rect(body),toolsRect:rect(toolbar),statusRect:rect(status),extentCount:ext.length,extentUnion:union};
 const windowInfo={inner:[innerWidth,innerHeight],outer:[outerWidth,outerHeight],dpr:devicePixelRatio,visualViewport:visualViewport?[visualViewport.width,visualViewport.height,visualViewport.offsetLeft,visualViewport.offsetTop,visualViewport.scale]:null,screen:[screen.width,screen.height],coarse:matchMedia('(pointer: coarse)').matches,docClient:[document.documentElement.clientWidth,document.documentElement.clientHeight],svgCSS:css(svg),editorCSS:css(editor),rightCSS:css(right),bodyCSS:css(body)};
 const fonts={status:document.fonts.status,faces:[...document.fonts].map(f=>({family:f.family,status:f.status,weight:f.weight,style:f.style})),svgFont:getComputedStyle(svg).font};
 return {atMs:t,available:true,pose,windowInfo,fonts,autosave:footer?.textContent||null,status:status?.textContent||null,bodyScrollTop:body?.scrollTop??null,observationMs:performance.now()-t};
}"""
def stable_key(s):
 if not s.get('available') or s['fonts']['status']!='loaded' or not s.get('autosave') or '保存中' in s['autosave'] or '失敗' in s['autosave']:return None
 return json.dumps([s['pose'],s['windowInfo'],s['fonts'],s['autosave'],s['status'],s['bodyScrollTop']],ensure_ascii=False,sort_keys=True)
with sync_playwright()as pw:
 try:
  for w in a.widths:
   h={1440:900,1281:900,390:844}[w];mobile=w<=480;report['runs'][str(w)]=[]
   for i in range(1 if mobile else 3):
    sub=out/str(w)/str(i);sub.mkdir(parents=True);r={'index':i,'errors':[]};report['runs'][str(w)].append(r)
    # Natural cold process each time (no reuse), same actual source and UI.
    browser=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
    try:
     ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=mobile,has_touch=mobile,accept_downloads=True,reduced_motion='reduce');page=ctx.new_page();page.clock.set_fixed_time(report['clock']);page.set_default_timeout(25000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
     def btn(label):return page.get_by_role('button',name=label,exact=True)
     def right(tab):
      q=page.get_by_role('dialog',name='プロジェクト条件とゾーン',exact=True)
      if q.count()and q.is_visible():q.get_by_role('button',name='条件パネルを閉じる',exact=True).click()
      q=btn('編集パネルを開く')
      if q.count()and q.is_visible():q.click()
      page.get_by_role('tab',name=tab,exact=True).click()
     def close_right():
      if mobile:
       q=page.locator('.right-panel[role="dialog"]')
       if q.count()and q.is_visible():q.get_by_role('button',name='編集パネルを閉じる',exact=True).click();q.wait_for(state='hidden');page.locator('.panel-scrim').wait_for(state='hidden')
     def sample(tag):
      started=time.monotonic();rows=[]
      for target in OFFSETS:
       remaining=target-(time.monotonic()-started)*1000
       if remaining>0:page.wait_for_timeout(remaining)
       s=page.evaluate(JS);s['hostElapsedMs']=(time.monotonic()-started)*1000;s['scheduledMs']=target;rows.append(s)
      # Fixed final four samples spanning 2s or more; exact pose/size/font/status, no pending autosave.
      last=rows[-4:];k=[stable_key(s)for s in last]
      stable=k[0] is not None and all(v==k[0]for v in k)
      # Observer performance treated separately; any over-10ms sample flags possible observer perturbation.
      observationSlow=any(s.get('observationMs',0)>10 for s in rows)
      r[tag]={'rows':rows,'stable':stable,'observerSlow':observationSlow,'terminal':rows[-1]}
      f=sub/(tag+'.png');page.screenshot(path=str(f),caret='initial');r[tag]['pngSha256']=sha(f)
     page.goto('http://127.0.0.1:'+str(srv.server_address[1]));close_right();page.locator('button[data-group-value=plan]').click()
     right('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(a.input));btn('読み込んで置き換える').click();right('表示')
     # Natural first View, no exports or forced fit/scroll/waits before first observation.
     sample('natural')
     if mobile:close_right()
     # Explicit user Fit is separately observed for every run, never replaces natural evidence.
     btn('図面全体を表示').click();sample('explicit-fit')
     right('出力')
     with page.expect_download(timeout=60000)as dl:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click()
     f=sub/'after.json';dl.value.save_as(str(f));r['documentCanonicalExact']=canon(f)==original;assert r['documentCanonicalExact']
     assert page.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0 and not r['errors']
    except Exception as e:r['errors'].append(str(e));r['traceback']=traceback.format_exc()
    finally:browser.close();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 finally:srv.shutdown();srv.server_close()
report['outcome']='OBSERVATION_COMPLETE' if all(not r['errors']for rs in report['runs'].values()for r in rs) and set(report['runs'])==set(map(str,a.widths))else'HOLD'
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(report['outcome'],{w:[(r.get('natural',{}).get('stable'),r.get('explicit-fit',{}).get('stable'),r['errors'])for r in rs]for w,rs in report['runs'].items()});raise SystemExit(0 if report['outcome']=='OBSERVATION_COMPLETE'else 1)
