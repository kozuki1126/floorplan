"""Predeclared targeted actual SVG viewport geometry and user interaction acceptance.
No source edits, candidate CSS, forced scroll, screenshot masks, or retries. Different scope from earlier whole viewport HOLD."""
import argparse,hashlib,json,threading,http.server,socketserver,functools,time,traceback,re
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('dist',type=Path);p.add_argument('--expected-build',required=True);p.add_argument('--source-stage',type=Path,required=True);p.add_argument('--input',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--widths',nargs='+',choices=[1440,1281,390,320],type=int,default=[1440,1281,390,320]);a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest();assert sha(a.dist/'index.html')==a.expected_build
assert a.dist.resolve()==(a.source_stage/'dist').resolve()
for src,h in {'src/components/Editor2D.tsx':'4011a39e7e91eab87a534dc2180c15d579fa1892e11df2cd894a0645e58cf643','src/components/Editor2D.test.tsx':'6589241e29554bdc9b4757f9d54bf266bbd6395ef68de23a859f12f1657d21dc','src/components/CheckoutReservationComparison.test.tsx':'ee585f71d57a95e22fbd2dc0056577151e1d54c3e63f748b71cad9881d2f756b'}.items():assert sha(a.source_stage/src)==h
assert sha(a.input)=='289e1cd911e34fa0ff3ce58de68bc370f91f83e5f14b976e502bcac2bfa7aaa2'
def canon(f):d=json.loads(f.read_text());d.pop('updatedAt',None);return d
original=canon(a.input);assert original['project']['id']=='business-sample-cafe-compact' and len(original['fixtures'])==26
out=a.out.resolve();out.mkdir(parents=True,exist_ok=False)
report={'scope':'targeted actual SVG geometry; 3 independent cold sessions each width; full viewport PNG noncertified evidence; prior whole UI HOLD unchanged; no native GPU/production/layer certification','build':a.expected_build,'inputSha':sha(a.input),'clock':'2026-12-25T13:35:00.000Z','widths':a.widths,'runs':{}}
# Predeclared samples in host ms relative to first View transition (or Fit click return).
OFFSETS=(2500,4000,5000)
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
 const pose={transform:g.getAttribute('transform'),ctm:matrix(vm),screenCTM:matrix(m),svgScreenCTM:matrix(sm),svgRect:rect(svg),containerClient:[editor.clientWidth,editor.clientHeight],editorRect:rect(editor),rightPanelRect:rect(right),bodyRect:rect(body),toolsRect:rect(toolbar),statusRect:rect(status),extentCount:ext.length,extentUnion:union};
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
   h={1440:900,1281:900,390:844,320:720}[w];mobile=w<=480;report['runs'][str(w)]=[]
   for i in range(3):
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
      # Three low-frequency terminal reads spanning 2.5s; exact pose/size/font/status, no pending autosave.
      last=rows[-3:];k=[stable_key(s)for s in last]
      stable=k[0] is not None and all(v==k[0]for v in k)
      # No transition timing/performance claim in this independent terminal geometry scope. Record observer wall time, not a pass of earlier observer SLO.
      observationSlow=any(s.get('observationMs',0)>10 for s in rows)
      r[tag]={'rows':rows,'stable':stable,'observerSlow':observationSlow,'terminal':rows[-1]}
      q=rows[-1]['pose'];sr=q['svgRect'];tr=q['toolsRect'];st=q['statusRect'];u=q['extentUnion']
      top=max(sr[1]+12,tr[5]+12);pb=min(sr[5]-12,st[1]-12);bottom=pb if pb-top>=96 else sr[5]-12
      r[tag]['safe12']=bool(u and u[0]>=sr[0]+12 and u[2]<=sr[4]-12 and u[1]>=top and u[3]<=bottom)
      f=sub/(tag+'-full.png');page.screenshot(path=str(f),caret='initial');r[tag]['fullViewportEvidenceSha256']=sha(f)
      # Scope is the full actual SVG element rect, defined before any trial.
      # No crop chosen from differences, no mask, no pixel tolerance.
      g=sub/(tag+'-svg.png');page.locator('svg.editor2d-svg').screenshot(path=str(g),caret='initial')
      after=page.evaluate(JS);r[tag]['svgSha256']=sha(g);r[tag]['afterCapture']=after
      r[tag]['captureStateExact']=stable_key(after)==stable_key(rows[-1])
      assert stable and r[tag]['captureStateExact'] and r[tag]['safe12'],tag+' not settled/safe'
     page.goto('http://127.0.0.1:'+str(srv.server_address[1]));close_right();page.locator('button[data-group-value=plan]').click()
     right('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(a.input));btn('読み込んで置き換える').click();right('表示')
     # Authentic import then first View. Mobile close drawer to show the
     # full SVG element before the natural terminal reading; no Fit action.
     if mobile:close_right()
     sample('natural')
     (btn('図面全体を表示').tap() if mobile else btn('図面全体を表示').click());sample('explicit-fit')
     # Canonical camera must also be the same natural vs explicit terminal
     # pose within the trial (screenshots remain separate phases).
     r['naturalExplicitPoseExact']=r['natural']['terminal']['pose']==r['explicit-fit']['terminal']['pose']
     assert r['naturalExplicitPoseExact']
     def normal(tag):
      right('出力');items={}
      for label,ext in [('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv')]:
       with page.expect_download(timeout=60000) as dl:page.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
       dest=sub/(tag+'.'+ext);dl.value.save_as(str(dest));items[ext]={'sha256':sha(dest),'bytes':dest.stat().st_size}
      return items
     r['normalBefore']=normal('before');assert canon(sub/'before.json')==original
     right('表示');close_right()
     # Return to exposed plan without Fit; verify unchanged geometry before user input.
     def v(t):
      m=re.fullmatch(r'translate\(([^ ]+) ([^)]+)\) scale\(([^)]+)\)',t)
      assert m,t
      return tuple(float(z)for z in m.groups())
     pre=page.evaluate(JS)['pose'];x,y,ss=v(pre['transform']);cw,ch=pre['containerClient'];px,py=cw/2,ch/2
     assert pre['transform']==r['explicit-fit']['terminal']['pose']['transform']
     scale=max(2,min(400,ss*1.25));expected=(px-(px-x)/ss*scale,py-(py-y)/ss*scale,scale)
     (btn('図面を拡大').tap() if mobile else btn('図面を拡大').click())
     page.wait_for_timeout(250);z=page.evaluate(JS);page.wait_for_timeout(1500);zz=page.evaluate(JS)
     r['manualZoom']={'expected':expected,'actual':v(z['pose']['transform']),'late':v(zz['pose']['transform'])}
     assert v(z['pose']['transform'])==expected==v(zz['pose']['transform'])
     if not mobile:
      # Trusted browser pointer wheel; retain actual event values, and compute
      # the original zoom formula with the same JS Number arithmetic.
      sr=zz['pose']['svgRect'];sx,sy=sr[0]+50,sr[1]+100
      page.mouse.move(sx,sy)
      page.evaluate("""()=>{window.qaFitWheelEvent=null;window.addEventListener('wheel',e=>{window.qaFitWheelEvent={trusted:e.isTrusted,clientX:e.clientX,clientY:e.clientY,deltaY:e.deltaY,deltaMode:e.deltaMode};},{capture:true,once:true,passive:true});}""")
      page.mouse.wheel(0,-79);page.wait_for_timeout(250);e=page.evaluate('window.qaFitWheelEvent');assert e and e['trusted'] and e['deltaY']==-79
      want=page.evaluate("""({e,p,sr})=>{const [x,y,s]=p;const df=e.deltaMode===1?16:e.deltaMode===2?sr[3]:1;const d=Math.min(240,Math.max(-240,e.deltaY*df));const scale=Math.min(400,Math.max(2,s*Math.exp(-d*0.0018)));const px=e.clientX-sr[0],py=e.clientY-sr[1];return [px-(px-x)/s*scale,py-(py-y)/s*scale,scale];}""",{'e':e,'p':expected,'sr':sr})
      wheel=page.evaluate(JS);page.wait_for_timeout(1500);wheel2=page.evaluate(JS);r['manualWheel']={'event':e,'expected':want,'actual':v(wheel['pose']['transform']),'late':v(wheel2['pose']['transform'])}
      assert v(wheel['pose']['transform'])==tuple(want)==v(wheel2['pose']['transform'])
      # Middle pointer pan: start from exposed left margin, no selection or edit.
      sx,sy=sr[0]+25,sr[1]+100;dx,dy=37,29
      page.mouse.move(sx,sy);page.mouse.down(button='middle');page.mouse.move(sx+dx,sy+dy,steps=3);page.mouse.up(button='middle');page.wait_for_timeout(250)
      pp=page.evaluate(JS);page.wait_for_timeout(1500);pp2=page.evaluate(JS);want=(want[0]+dx,want[1]+dy,want[2])
      r['manualPan']={'expected':want,'actual':v(pp['pose']['transform']),'late':v(pp2['pose']['transform'])}
      assert v(pp['pose']['transform'])==want==v(pp2['pose']['transform'])
     r['normalAfter']=normal('after');r['documentCanonicalExact']=canon(sub/'after.json')==original
     r['normalExportBytesExact']=all((sub/('before.'+ext)).read_bytes()==(sub/('after.'+ext)).read_bytes()for ext in ('json','svg','dxf','csv'))
     assert r['documentCanonicalExact'] and r['normalExportBytesExact']
     assert page.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0 and not r['errors']
    except Exception as e:r['errors'].append(str(e));r['traceback']=traceback.format_exc()
    finally:browser.close();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 finally:srv.shutdown();srv.server_close()
report['outcome']='OBSERVATION_COMPLETE' if all(not r['errors']for rs in report['runs'].values()for r in rs) and set(report['runs'])==set(map(str,a.widths))else'HOLD'
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(report['outcome'],{w:[(r.get('natural',{}).get('stable'),r.get('explicit-fit',{}).get('stable'),r['errors'])for r in rs]for w,rs in report['runs'].items()});raise SystemExit(0 if report['outcome']=='OBSERVATION_COMPLETE'else 1)
