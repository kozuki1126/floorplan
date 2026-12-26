"""Exact validation location action labels, native focus and source geometry A0/B/A1."""
import argparse,hashlib,json,re,threading,http.server,socketserver,functools,sys,time,copy,os
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
p=argparse.ArgumentParser();p.add_argument('--stage',type=Path,required=True);p.add_argument('--pin',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--lane',choices=['CAL1','CAL2','CAL3','CAL4','CAL5'],required=True);p.add_argument('--widths',nargs='+',type=int,choices=[1281],default=[1281]);p.add_argument('--case',choices=['mpr'],default='mpr');p.add_argument('--oracle',type=Path,required=True);a=p.parse_args()
D=a.stage.resolve();W=D.parent;O=a.out.resolve();assert not O.exists();O.mkdir();sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
pin=json.loads(a.pin.read_text());assert set(pin)=={'base','baseBuild','baselineFiles','oracleSHA256'};isB=False;build=pin['baseBuild'];sourceFiles=pin['baselineFiles'];assert pin['base']==str(D)and build==sha(D/'dist/index.html')
def inventory():return {str(f.relative_to(D)):sha(f)for k in ('src','assets','scripts','public')for f in (D/k).rglob('*')if f.is_file()}
assert inventory()==sourceFiles
oracle=json.loads(a.oracle.read_text());assert pin['oracleSHA256']==sha(a.oracle)
source_path=W/oracle['sourceDoc'];assert sha(source_path)==oracle['sourceSHA']
source=json.loads(source_path.read_text())
input_path=source_path
if a.case=='long-level':
 input_path=W/oracle['longDoc'];assert sha(input_path)==oracle['longSHA'];expected=copy.deepcopy(source);expected['levels'][0]['name']=oracle['longLevelName'];assert json.loads(input_path.read_text())==expected
 source=expected
def canon(doc):
 d=copy.deepcopy(doc);d.pop('updatedAt',None);return d
report={'scope':'Baseline-only five independent browser processes, 1281 MPR adopted ordinary UI. No candidate permitted. Fixed initial neutral-pointer snapshot, exact published validation workflow/source/AX/geometry/Fit/7 raw; witness actual Fit/Crosshair button and glyph border conditions immediately before and after screenshot. Desktop known prior 34px controls negative explicitly retained as separate pre-existing fact, not certification.','lane':a.lane,'case':a.case,'build':build,'pinSHA256':sha(a.pin),'runnerSHA256':sha(Path(__file__)),'oracleSHA256':sha(a.oracle),'inputSHA256':sha(input_path),'clock':'2026-12-26T04:35:00.000Z','widths':a.widths,'runs':{},'pass':False}
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(D/'dist')));threading.Thread(target=srv.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{srv.server_address[1]}'
exports={'json':('JSON','プロジェクト保存・再読込用'),'svg':('SVG図面','A3・標準尺度・mm寸法'),'dxf':('DXF','R12・1単位=1m／取込時にm指定・自動倍率非保証'),'fixtures.csv':('什器表CSV','階ID・階名付き什器一覧'),'zones.csv':('面積表CSV','階ID・階名付きゾーン一覧'),'specifications.csv':('仕様根拠CSV','現在階・登録寸法差／価格出典（参考）'),'pdf':('A3設計図PDF','標準尺度・100%印刷用（規格適合未認証）')}
chrome=W/'restore-browser/chromium/chromium';assert sha(chrome)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121';report['chromiumSHA256']=sha(chrome);assert a.widths==[1281]
try:
 with sync_playwright()as pw:
  browser=pw.chromium.launch(executable_path=str(chrome),headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage']);assert browser.version=='158.0.8127.0';report['chromiumVersion']=browser.version;report['driverPID']=os.getpid()
  browserCDP=browser.new_browser_cdp_session();proc=browserCDP.send('SystemInfo.getProcessInfo')['processInfo'];browserCDP.detach();browserIds=[p['id']for p in proc if p['type']=='browser'];assert len(browserIds)==1;report['browserPID']=browserIds[0]
  try:
   cohort=[(width,a.case)for width in a.widths]
   for width,sid in cohort:
    h={1440:900,1281:900,768:1024,390:844,320:720}[width];tag=f'{sid}-{width}';sub=O/tag;sub.mkdir();r={'checks':{},'errors':{},'downloads':{},'metrics':{},'screens':{}};report['runs'][tag]=r
    ctx=browser.new_context(viewport={'width':width,'height':h},device_scale_factor=1,has_touch=width<=1280,accept_downloads=True,reduced_motion='reduce')
    ctx.route('**/*',lambda q:q.continue_()if q.request.url.startswith(origin+'/')or q.request.url.startswith(('blob:','data:'))else q.abort())
    pg=ctx.new_page();cdp=ctx.new_cdp_session(pg);pg.clock.set_fixed_time(report['clock']);pg.set_default_timeout(25000);pg.on('pageerror',lambda e:r['errors'].update({'pageerror':str(e)}))
    # Passive event witness only, never intercepts or changes app behavior.
    pg.add_init_script("""(()=>{const tag=e=>e instanceof Element?{tag:e.tagName,id:e.id,role:e.getAttribute('role'),aria:e.getAttribute('aria-label'),klass:e.getAttribute('class')}:null;window.__fitCalPointer=null;for(const type of ['pointermove','pointerdown','pointerup'])addEventListener(type,e=>{window.__fitCalPointer={type:e.type,x:e.clientX,y:e.clientY,buttons:e.buttons,button:e.button,pointerType:e.pointerType,trusted:e.isTrusted,target:tag(e.target)}},{capture:true,passive:true});})();""")

    def ck(k,v):r['checks'][k]=bool(v);assert v,k
    def btn(label,scope=None):return (pg if scope is None else scope).get_by_role('button',name=label,exact=True)
    def close_drawer():
     for cls,label in (('.sidebar','条件パネルを閉じる'),('.right-panel','編集パネルを閉じる')):
      x=pg.locator(cls+'[role="dialog"]')
      if x.count()and x.is_visible():btn(label,x).click();x.wait_for(state='hidden');pg.locator('.panel-scrim').wait_for(state='hidden')
    def right(tab):
     close_drawer();x=pg.locator('.right-panel')
     if not (x.count()and x.is_visible()):btn('編集パネルを開く').click();expect(x).to_be_visible()
     x.get_by_role('tab',name=tab,exact=True).click();return x
    def left():
     close_drawer();x=pg.locator('.sidebar')
     if not (x.count()and x.is_visible()):btn('条件パネルを開く').click();expect(x).to_be_visible()
     return x
    def dl(kind,name):
     x=right('出力').locator('[data-role="standard-plan-exports"]');title,note=exports[kind];loc=x.get_by_role('button',name=re.compile('^'+re.escape(title)+r'\s*'+re.escape(note)+'$'));expect(loc).to_have_count(1)
     with pg.expect_download(timeout=60000)as ev:loc.click()
     f=sub/name;ev.value.save_as(str(f));r['downloads'][f.name]={'sha256':sha(f),'bytes':f.stat().st_size};return f
    def normal(prefix):return {k:dl(k,prefix+'.'+k)for k in exports}
    def fit_pose(tag):
     close_drawer();btn('図面全体を表示').click();pg.mouse.move(1,1);pg.evaluate('async()=>{await document.fonts.ready;return document.fonts.status}')
     # Existing adopted Fit witness observes the same predeclared 2500/4000/5000ms.
     # No waiting/selection until a value matches, and no old raw string claim.
     start=time.monotonic();observations=[]
     for off in (2500,4000,5000):
      delay=off-1000*(time.monotonic()-start)
      if delay>0:pg.wait_for_timeout(delay)
      value=pg.evaluate("""()=>{const svg=document.querySelector('svg.editor2d-svg'),g=svg?.querySelector(':scope > g[transform]');if(!g)return null;const m=z=>[z.a,z.b,z.c,z.d,z.e,z.f],rect=e=>{const q=e.getBoundingClientRect();return[q.x,q.y,q.width,q.height,q.right,q.bottom]};const ext=[...svg.querySelectorAll('[data-fit-extent=true]')].map(rect).filter(q=>q[2]>0&&q[3]>0),editor=svg.parentElement;return {transform:g.getAttribute('transform'),computedTransform:getComputedStyle(g).transform,ctm:m(g.getCTM()),screen:m(g.getScreenCTM()),svgScreen:m(svg.getScreenCTM()),svgRect:rect(svg),extentCount:ext.length,extentUnion:[Math.min(...ext.map(z=>z[0])),Math.min(...ext.map(z=>z[1])),Math.max(...ext.map(z=>z[4])),Math.max(...ext.map(z=>z[5]))],selection:[...svg.querySelectorAll('[data-editor-entity][aria-pressed=true]')].map(z=>z.id),container:[editor.clientWidth,editor.clientHeight],font:document.fonts.status};}""")
      observations.append(value)
     ck(tag+'-settled-observations-available',all(z and z['font']=='loaded'for z in observations))
     def geometry(z):return{k:v for k,v in z.items()if k not in ('transform','computedTransform')}
     result=geometry(observations[-1]);ck(tag+'-settled-actual-CTM-extent-exact',all(geometry(z)==result for z in observations))
     r.setdefault('fitObservations',{})[tag]={'fixedOffsetsMs':[2500,4000,5000],'raw':observations,'rawTransformStable':len({z['transform']for z in observations})==1,'computedTransformStable':len({z['computedTransform']for z in observations})==1}
     return result
    def screen(name):
     f=sub/(name+'.png');pg.screenshot(path=str(f),caret='initial');r['screens'][name]=sha(f)

    def settle():pg.evaluate('async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}')
    def fit_border_witness():
     target=btn('図面全体を表示');expect(target).to_have_count(1);expect(target).to_be_visible()
     q=target.evaluate("""e=>{const ident=n=>n instanceof Element?{tag:n.tagName,id:n.id,role:n.getAttribute('role'),name:n.getAttribute('aria-label'),title:n.getAttribute('title'),klass:n.getAttribute('class')}:null,rect=n=>{const r=n.getBoundingClientRect();return[r.x,r.y,r.width,r.height,r.right,r.bottom]},mat=m=>m?[m.a,m.b,m.c,m.d,m.e,m.f]:null,cols=['width','height','boxSizing','borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth','borderTopColor','borderRightColor','borderBottomColor','borderLeftColor','borderTopStyle','borderRightStyle','borderBottomStyle','borderLeftStyle','borderTopLeftRadius','borderTopRightRadius','borderBottomRightRadius','borderBottomLeftRadius','backgroundColor','color','position','transform','filter','backdropFilter','backgroundImage','clipPath','opacity','visibility','display','boxShadow','outlineStyle','outlineColor','outlineWidth','outlineOffset','pointerEvents','fontSize','fontFamily','lineHeight'],style=n=>Object.fromEntries(cols.map(k=>[k,getComputedStyle(n)[k]])),state=n=>({hover:n.matches(':hover'),active:n.matches(':active'),focus:n.matches(':focus'),focusVisible:n.matches(':focus-visible'),pressed:n.getAttribute('aria-pressed'),disabled:n.disabled??null}),a=[];for(let n=e.parentElement;n;n=n.parentElement)a.push({identity:ident(n),box:rect(n),transform:getComputedStyle(n).transform,filter:getComputedStyle(n).filter,backdropFilter:getComputedStyle(n).backdropFilter,backgroundColor:getComputedStyle(n).backgroundColor,backgroundImage:getComputedStyle(n).backgroundImage,borderRadius:getComputedStyle(n).borderRadius,clipPath:getComputedStyle(n).clipPath,opacity:getComputedStyle(n).opacity,overflow:[getComputedStyle(n).overflowX,getComputedStyle(n).overflowY],scroll:[n.scrollLeft,n.scrollTop,n.scrollWidth,n.scrollHeight,n.clientWidth,n.clientHeight]});const g=e.querySelector('svg'),gbox=g.getBBox(),toolbar=e.closest('[role=toolbar]'),ptr=window.__fitCalPointer;return{identity:ident(e),box:rect(e),state:state(e),style:style(e),html:e.outerHTML,text:e.textContent,rootActive:ident(document.activeElement),toolbar:toolbar?{identity:ident(toolbar),box:rect(toolbar),children:[...toolbar.querySelectorAll('button')].filter(n=>rect(n)[2]>0&&rect(n)[3]>0).map(n=>({identity:ident(n),box:rect(n),state:state(n),style:style(n)}))}:null,ancestors:a,glyph:{html:g.outerHTML,box:rect(g),svgBBox:[gbox.x,gbox.y,gbox.width,gbox.height],ctm:mat(g.getCTM()),screen:mat(g.getScreenCTM()),color:getComputedStyle(g).color,stroke:getComputedStyle(g).stroke,strokeWidth:getComputedStyle(g).strokeWidth,fill:getComputedStyle(g).fill,paths:[...g.children].map(n=>({tag:n.tagName,html:n.outerHTML,box:rect(n),stroke:getComputedStyle(n).stroke,fill:getComputedStyle(n).fill}))},pointer:ptr,pointerHits:ptr?[...document.elementsFromPoint(ptr.x,ptr.y)].map(ident):null,view:{inner:[innerWidth,innerHeight],outer:[outerWidth,outerHeight],dpr:devicePixelRatio,scroll:[scrollX,scrollY],visualViewport:visualViewport?[visualViewport.offsetLeft,visualViewport.offsetTop,visualViewport.width,visualViewport.height,visualViewport.scale]:null,fontStatus:document.fonts.status,ua:navigator.userAgent,platform:navigator.platform}};}""")
     q['ax']=target.aria_snapshot()
     return q
    def calibrated_initial(v):
     # New independent experiment explicitly preregisters neutral pointer and
     # two RAFs before the image. No B/candidate is read by this driver.
     pg.mouse.move(1,1);settle();m=measure(v,'initial')
     pre=fit_border_witness()
     ck('calibration-fit-neutral-pointer-and-idle-tool',pre['pointer']['trusted']and [pre['pointer']['x'],pre['pointer']['y']]==[1,1]and pre['pointer']['buttons']==0 and pre['pointer']['pointerType']=='mouse'and not any(pre['state'][k]for k in ('hover','active','focus','focusVisible','disabled')) and pre['state']['pressed']is None and pre['view']['dpr']==1 and pre['view']['inner']==[1281,900] and pre['view']['fontStatus']=='loaded')
     ck('calibration-fit-native-role-glyph-identity',pre['identity']['tag']=='BUTTON'and pre['identity']['name']=='図面全体を表示'and pre['identity']['klass']=='icon-tool'and pre['text'].strip()==''and bool(pre['toolbar'])and pre['box'][2:4]==[30,30])
     screen('validation-default')
     post=fit_border_witness();r['fitBorderCalibration']={'pre':pre,'post':post,'screenSHA256':r['screens']['validation-default']}
     ck('calibration-physical-state-before-after-image-exact',pre==post)
     return m

    def top():
     b=pg.locator('#right-tabpanel');b.evaluate('e=>e.scrollTop=0');settle();return b
    def validation():
     close_drawer();x=pg.locator('.right-panel');
     if not(x.count()and x.is_visible()):btn('編集パネルを開く').click();expect(x).to_be_visible()
     q=x.locator('#right-tab-check');expect(q).to_be_visible();q.click();v=x.locator('.validation');expect(v).to_be_visible();expect(v.locator('.issue-list')).not_to_have_attribute('aria-busy','true');top();return v
    def ready(v):
     expect(v.locator('.issue-list')).not_to_have_attribute('aria-busy','true');settle()
    def row(v,ident):
     return v.locator('.issue-list [data-validation-issue-id="'+ident+'"]')
    def measure(v,tag,semantic_expected=True):
     ready(v)
     m=v.evaluate("""e=>{const body=document.querySelector('#right-tabpanel'),rect=q=>{const b=q.getBoundingClientRect();return[b.x,b.y,b.width,b.height,b.right,b.bottom]},b=rect(body),list=e.querySelector('.issue-list'),scope=e.querySelector('[aria-label="検証範囲"]'),score=e.querySelector('.score-row'),basis=e.querySelector('[data-validation-basis]'),repair=e.querySelector('.golden-repair-card'),toggle=e.querySelector('.validation-rule-id-toggle'),legend=e.querySelector('[data-role=validation-locate-legend]'),opaqueBg=q=>{for(let x=q;x;x=x.parentElement){const c=getComputedStyle(x).backgroundColor;if(/^rgb\(/.test(c)||/^rgba\([^)]*, 1\)$/.test(c))return c;}return null;};return{legend:legend?{box:rect(legend),text:legend.textContent,font:getComputedStyle(legend).fontSize,lineHeight:getComputedStyle(legend).lineHeight,color:getComputedStyle(legend).color,background:opaqueBg(legend),publicGlyph:legend.querySelector('svg')?.getAttribute('width'),glyphHeight:legend.querySelector('svg')?.getAttribute('height'),hidden:legend.getAttribute('aria-hidden'),controls:legend.querySelectorAll('button,a,[role=button]').length,clip:legend.scrollWidth>legend.clientWidth}:null,list:rect(list),validation:rect(e),body:b,scroll:[body.scrollTop,body.clientHeight,body.scrollHeight,body.clientWidth,body.scrollWidth],scope:scope.innerText,scopeButtons:[...scope.querySelectorAll('.shape-actions button')].map(q=>[q.textContent,q.getAttribute('aria-pressed')]),score:score.innerText,basis:basis.innerText,repair:repair?.outerHTML??null,toggle:{name:toggle?.getAttribute('aria-label'),pressed:toggle?.getAttribute('aria-pressed'),box:rect(toggle)},rows:[...list.querySelectorAll('[data-validation-issue-id]')].map(q=>{const box=rect(q),msg=q.querySelector('.issue-copy > span:first-child'),meta=q.querySelector('.issue-meta'),rule=meta?.querySelector('.rule-tag'),chips=[...(meta?.children??[])],rangeRects=[];for(const n of [msg,...chips])if(n){const rg=document.createRange();rg.selectNodeContents(n);for(const z of rg.getClientRects())if(z.width>0&&z.height>0)rangeRects.push([z.x,z.y,z.right,z.bottom]);}const intervals=chips.map(x=>rect(x)).map(r=>[r[1],r[5]]).sort((x,y)=>x[0]-y[0]);const merged=[];for(const s of intervals){const last=merged.at(-1);if(last&&s[0]<last[1]-.5)last[1]=Math.max(last[1],s[1]);else merged.push(s.slice());}return{id:q.dataset.validationIssueId,action:q.dataset.validationAction,active:q.dataset.validationActive??null,ariaCurrent:q.getAttribute('aria-current'),ariaLabel:q.getAttribute('aria-label'),title:q.getAttribute('title'),tagName:q.tagName,rowPadding:[getComputedStyle(q).paddingTop,getComputedStyle(q).paddingBottom,getComputedStyle(q).paddingLeft,getComputedStyle(q).paddingRight],rowFont:getComputedStyle(q).fontSize,rowLineHeight:getComputedStyle(q).lineHeight,locationGlyph:q.querySelector('.issue-locate svg')?[q.querySelector('.issue-locate svg').getAttribute('width'),q.querySelector('.issue-locate svg').getAttribute('height')]:null,severity:q.querySelector('.issue-icon')?.getAttribute('class'),message:msg?.textContent??'',nonRuleMeta:chips.filter(z=>!z.classList.contains('rule-tag')).map(z=>[z.className,z.textContent]),ruleText:rule?.textContent??null,ruleFont:rule?parseFloat(getComputedStyle(rule).fontSize):null,messageFont:msg?parseFloat(getComputedStyle(msg).fontSize):null,chipFonts:chips.map(z=>[z.className,getComputedStyle(z).fontSize]),box,metaBox:meta?rect(meta):null,metadataRows:merged.length,rangeRects,clipped:rangeRects.some(r=>r[0]<box[0]-1||r[2]>box[4]+1||r[1]<box[1]-1||r[3]>box[5]+1),scrollW:q.scrollWidth,clientW:q.clientWidth,visible:box[1]>=Math.max(b[1],0)-.25&&box[5]<=Math.min(b[5],innerHeight)+.25};})};}""")
     m['complete']=sum(q['visible']for q in m['rows']);m['effectiveSectionHeight']=m['list'][5]-(m['legend']['box'][1] if m['legend'] else m['list'][1])
     # Read-only header witnesses. All actual DOM strings, original computed text,
     # AX trees and geometry retained: only the new header layout may differ.
     m['header']=v.evaluate("""e=>{const s=e.querySelector('[aria-label=検証範囲]'),status=e.querySelector('.score-summary'),score=e.querySelector('.score-row'),repair=e.querySelector('.golden-repair-card'),h=s.querySelector('h2'),tag=s.querySelector('.block-header > .rule-tag'),sc=status.querySelector('.rule-tag'),rect=q=>{const b=q.getBoundingClientRect();return[b.x,b.y,b.width,b.height,b.right,b.bottom]},font=q=>{const c=getComputedStyle(q);return[c.fontSize,c.lineHeight,c.color,c.fontWeight]},run=q=>{const range=document.createRange();range.selectNodeContents(q);return[...range.getClientRects()].map(z=>[z.x,z.y,z.right,z.bottom]).filter(z=>z[2]>z[0]&&z[3]>z[1])},scoreBox=rect(score),participants=[...status.querySelectorAll('p,small,.rule-tag,.dim')],sp=participants.flatMap(run);return{scopeBox:rect(s),scopeText:s.textContent,scopeLayout:getComputedStyle(s).display,heading:{text:h.textContent,clip:getComputedStyle(h).clipPath,font:font(h),box:rect(h)},scopeBadge:{text:tag.textContent,clip:getComputedStyle(tag).clipPath,font:font(tag),box:rect(tag)},buttons:[...s.querySelectorAll('button')].map(b=>({name:b.getAttribute('aria-label')||b.textContent,pressed:b.getAttribute('aria-pressed'),box:rect(b),font:font(b)})),scoreBox,scoreText:score.textContent,scoreStatusText:status.textContent,scoreScope:{text:sc.textContent,font:font(sc),display:getComputedStyle(sc).display,clip:getComputedStyle(sc).clipPath,range:run(sc)},scoreParticipants:participants.map(q=>({tag:q.tagName,className:q.className,text:q.textContent,font:font(q)})),scoreRing:score.querySelector('.score-ring').className,scoreNumberFont:font(score.querySelector('.score-ring strong')),scoreDenominatorFont:font(score.querySelector('.score-ring span')),allScoreTextRanges:sp,scoreTextClipped:sp.some(z=>z[0]<scoreBox[0]-1||z[2]>scoreBox[4]+1||z[1]<scoreBox[1]-1||z[3]>scoreBox[5]+1),repairBox:repair?rect(repair):null,repairSummaryBox:repair?rect(repair.querySelector('summary')):null};}""")
     m['header']['scopeAX']=v.locator('[aria-label="検証範囲"]').aria_snapshot();m['header']['scoreAX']=v.locator('.score-row').aria_snapshot()
     H=m['header'];r['metrics'][tag]=m;compact=isB and (width<=480 or width>=1281)
     ck(tag+'-header-controls3-native-labels',len(H['buttons'])==3 and [x['name']for x in H['buttons']]==['検証ルールIDを表示','現在階','全館']and all(x['box'][2]>=44 for x in H['buttons']))
     if not isB and width>=1281:
      # Separately preregistered genuine old desktop negative source.
      # Do not reinterpret the prior strict A0 HOLD as a PASS.
      ck(tag+'-legacy-desktop-known-negative-34px-scope-buttons',H['buttons'][0]['box'][3]==44 and [q['box'][3]for q in H['buttons'][1:]]==[34,34])
     else:ck(tag+'-header-controls3-hit44',all(x['box'][3]>=44 for x in H['buttons']))
     ck(tag+'-header-full-scope-score-live-and-no-text-clip',H['heading']['text']=='検証範囲'and H['scopeBadge']['text']==H['scoreScope']['text']and bool(H['scoreScope']['range'])and H['scoreScope']['clip']=='none'and not H['scoreTextClipped']and '自動検証スコア'in H['scoreStatusText']and '検証範囲'in H['scopeAX']and H['scopeBadge']['text']in H['scopeAX']and H['scoreScope']['text']in H['scoreAX'])
     if compact:
      ck(tag+'-mobile-single-row-visual-matches-DOM',H['scopeLayout']=='grid'and H['heading']['clip']=='inset(50%)'and H['scopeBadge']['clip']=='inset(50%)'and H['scoreScope']['display']=='inline'and len({x['box'][1]for x in H['buttons']})==1 and H['buttons'][0]['box'][4]<=H['buttons'][1]['box'][0] and H['buttons'][1]['box'][4]<=H['buttons'][2]['box'][0])
     else:ck(tag+'-legacy-header-no-visual-collapse',H['scopeLayout']=='flex'and H['heading']['clip']=='none'and H['scopeBadge']['clip']=='none')

     if any(q['action']=='locate-target'for q in m['rows']):
      L=m['legend']
      ck(tag+'-single-readable-visible-noninteractive-legend',bool(L and L['text']=='項目を選ぶと位置を表示'and L['font']=='12px'and L['publicGlyph']==L['glyphHeight']=='12'and L['hidden']is None and L['controls']==0 and not L['clip']and L['box'][2]>0 and L['box'][3]>0 and L['box'][5]<=m['list'][1]))
      ck(tag+'-legend-unique',v.locator('[data-role=validation-locate-legend]').count()==1)
      def lum(color):
       assert color and re.fullmatch(r'rgba?\(\d+, \d+, \d+(?:, 1)?\)',color),color
       c=[int(n)/255 for n in re.findall(r'\d+',color)[:3]]
       c=[n/12.92 if n<=.04045 else ((n+.055)/1.055)**2.4 for n in c]
       return sum(x*y for x,y in zip(c,(.2126,.7152,.0722)))
      ll=sorted([lum(L['color']),lum(L['background'])]);L['contrast']=(ll[1]+.05)/(ll[0]+.05)
      ck(tag+'-legend-contrast-at-least-4.5',L['contrast']>=4.5)
      if tag=='initial':ck(tag+'-legend-completely-visible-at-native-top',L['box'][1]>=m['body'][1]-.25 and L['box'][5]<=m['body'][5]+.25)

     else:ck(tag+'-no-unexpected-legend',m['legend']is None)

     ck(tag+'-unique-actual-issue-ids',len(m['rows'])==len({q['id']for q in m['rows']}))
     ck(tag+'-no-horizontal-overflow-or-text-clip',m['scroll'][4]<=m['scroll'][3]+1 and all(q['scrollW']<=q['clientW']+1 and not q['clipped']for q in m['rows']))
     ck(tag+'-basis-legal-caveat-retained','法規・消防・保健所等への適合は有資格者の確認を受けてください。' in m['basis'])
     for q in m['rows']:
      ident=q['id'];key=tag+'-'+ident
      locate=next((z[1]for z in q['nonRuleMeta']if z[0]=='issue-locate'),None)
      if q['action']=='none':
       ck(key+'-non-action-unchanged',q['tagName']=='DIV' and locate is None and q['title']is None and q['ariaLabel']is None)
       continue
      level=next((z[1]for z in q['nonRuleMeta']if z[0]=='issue-level-chip'),None)
      active=q['active']=='true'
      full=('位置を表示中'if active else'位置を表示')if q['action']=='locate-target'else level+('を表示中'if active else'を開く')
      compactGlyph=q['action']=='locate-target' and not active
      short='' if compactGlyph else full
      ck(key+'-distinct-full-aria-title-active-and-visual',q['tagName']=='BUTTON'and q['ariaLabel']==q['message']+'、'+full and q['title']==(full if compactGlyph else None)and locate==short and q['ariaCurrent']==('location'if active else None))
      ck(key+'-original-glyph-exact',q['locationGlyph']==['12','12'])
      ck(key+'-local-padding-block-exact',q['rowPadding'][:2]==(['6px','6px']if q['action']=='locate-target'else['8px','8px']))

      ck(key+'-whole-native-hit44',q['box'][2]>=44 and q['box'][3]>=44)
     return m
    def base_roster(m):
     return [{k:q[k]for k in ('id','action','tagName','severity','message','ariaLabel','ruleText')}|{'nonRuleMeta':[z for z in q['nonRuleMeta']if z[0]!='issue-locate']}for q in m['rows']]
    def original_roster():
     return [{k:q[k]for k in ('id','action','tagName','severity','message','ariaLabel','ruleText')}|{'nonRuleMeta':[z for z in q['nonRuleMeta']if z[0]!='issue-locate']}for q in oracle['oldRows']]
    def release_to_canvas():
     opened=pg.locator('.right-panel[role=dialog]').count()>0 and pg.locator('.right-panel[role=dialog]').is_visible()
     close_drawer()
     if opened:expect(btn('編集パネルを開く')).to_be_focused()
    def clear_focus(expected_level_issue=None,tag='editing-idle'):
     # App Escape clears only selection. This call follows level-only location
     # (no target overlay/selection) or the already-restored editing idle state.
     v=validation();active=v.locator('[data-validation-active=true]')
     expect(active).to_have_count(1 if expected_level_issue else 0)
     if expected_level_issue:
      expect(active).to_have_attribute('data-validation-issue-id',expected_level_issue)
      expect(active).to_have_attribute('data-validation-action','open-level')
     release_to_canvas();svg=pg.locator('svg.editor2d-svg')
     expect(svg.locator('[data-editor-entity][aria-pressed=true]')).to_have_count(0)
     expect(pg.locator('[data-role=validation-focus-overlay]')).to_have_count(0)
     svg.focus();expect(svg).to_be_focused();pg.keyboard.press('Escape')
     expect(svg.locator('[data-editor-entity][aria-pressed=true]')).to_have_count(0)
     expect(pg.locator('[data-role=validation-focus-overlay]')).to_have_count(0)
     v=validation();active=v.locator('[data-validation-active=true]')
     expect(active).to_have_count(1 if expected_level_issue else 0)
     if expected_level_issue:
      expect(active).to_have_attribute('data-validation-issue-id',expected_level_issue)
      expect(active).to_have_attribute('data-validation-action','open-level')
      expect(active).to_have_attribute('aria-current','location')
     ck(tag+'-escape-existing-level-only-state-preserved',True)
     # Explicit current level re-selection is the existing full clear action,
     # not a different floor or change to project geometry/history.
     x=right('表示');tabs=x.get_by_role('tablist',name='編集する階',exact=True)
     q=tabs.get_by_role('tab',selected=True);expect(q).to_have_count(1)
     label=q.get_attribute('aria-label');expected_name=oracle['longLevelName']if a.case=='long-level'else'1階'
     ck(tag+'-current-level-public-tab-exact',label==expected_name+' · FL 0.00m')
     q.click();expect(q).to_have_attribute('aria-selected','true');expect(q).to_have_attribute('aria-label',label)
     release_to_canvas()
     expect(svg.locator('[data-editor-entity][aria-pressed=true]')).to_have_count(0)
     expect(pg.locator('[data-role=validation-focus-overlay]')).to_have_count(0)
     v=validation();expect(v.locator('[data-validation-active=true]')).to_have_count(0)
     ck(tag+'-same-level-reselect-clears-active-overlay-selection',True)
     r.setdefault('clearFocusObservations',{})[tag]={'expectedLevelIssue':expected_level_issue,'escapeActive':expected_level_issue,'escapeSelectionCount':0,'escapeOverlayCount':0,'currentLevelLabel':label,'restoredActiveCount':0,'restoredSelectionCount':0,'restoredOverlayCount':0}
     return v
    def click_or_touch(q):
     q.scroll_into_view_if_needed();expect(q).to_be_visible()
     if width<=480:
      b=q.bounding_box();assert b;pg.touchscreen.tap(b['x']+b['width']/2,b['y']+b['height']/2)
     else:q.click()
    def locate(v,ident,target,key,tag):
     q=row(v,ident);expect(q).to_have_count(1);expect(q).to_have_attribute('data-validation-action','locate-target'if target else'open-level')
     if key=='touch':click_or_touch(q)
     else:q.focus();expect(q).to_be_focused();q.press(key)
     expect(q).to_have_attribute('aria-current','location');expect(v.locator('[data-validation-active=true]')).to_have_count(1)
     if key!='touch':ck(tag+'-keyboard-focus-preserved',q.evaluate('e=>document.activeElement===e'))
     expected_active='位置を表示中'if target else (oracle['longLevelName']if a.case=='long-level'else'1階')+'を表示中'
     expect(q.locator('.issue-locate')).to_have_text(expected_active)
     ck(tag+'-active-full-label-and-aria',q.get_attribute('aria-label').endswith('、'+expected_active)and q.get_attribute('title')is None)
     active_metric=measure(v,tag+'-active');screen(tag+'-active')
     overlay=pg.locator('[data-role=validation-focus-overlay]')
     if target:
      expect(overlay).to_have_count(1);expect(overlay).to_have_attribute('data-validation-focus-issue',ident);o=overlay.locator('[data-validation-focus-target]');expect(o).to_have_count(1);expect(o).to_have_attribute('data-validation-focus-target',target)
      shape=overlay.evaluate("""e=>[...e.querySelectorAll('[data-validation-focus-target]')].map(g=>({target:g.getAttribute('data-validation-focus-target'),geometry:[...g.querySelectorAll('rect,polygon,line,path,circle')].map(p=>[p.tagName,...['x','y','x1','x2','y1','y2','width','height','rx','ry','points','d','cx','cy','r','transform'].map(k=>p.getAttribute(k))])}))""")
      ck(tag+'-source-primary-overlay-geometry',bool(shape and shape[0]['geometry']))
     else:
      expect(overlay).to_have_count(0);expect(pg.locator('svg.editor2d-svg [data-editor-entity][aria-pressed=true]')).to_have_count(0);shape=[]
      ck(tag+'-level-only-no-source-overlay-or-selection',True)
     release_to_canvas();screen(tag+'-actual-focus');r.setdefault('locations',{})[tag]={'id':ident,'target':target,'geometry':shape,'activeLabel':expected_active}
     return validation()
    def rule(v,on,key):
     q=v.get_by_role('button',name='検証ルールIDを表示',exact=True);q.focus();q.press(key);expect(q).to_have_attribute('aria-pressed','true'if on else'false');expect(q).to_be_focused();top()
    def scope(v,name):
     q=v.get_by_role('group',name='検証範囲を選択').get_by_role('button',name=name,exact=True);expect(q).to_have_attribute('aria-pressed','false')
     # Observe the actual worker's pending->settled status, not a time guess.
     v.locator('.issue-list').evaluate("""e=>{const obs=[];const o=new MutationObserver(ms=>{for(const m of ms)obs.push(e.getAttribute('aria-busy'));});o.observe(e,{attributes:true,attributeFilter:['aria-busy']});window.__validationScopeProbe={obs,o};}""")
     q.click();expect(q).to_have_attribute('aria-pressed','true')
     pg.wait_for_function("""()=>{const a=window.__validationScopeProbe?.obs||[],i=a.indexOf('true');return i>=0&&a.slice(i+1).some(v=>v!== 'true')&&document.querySelector('.issue-list')?.getAttribute('aria-busy')!=='true';}""",timeout=30000)
     r.setdefault('scopePendingTransitions',[]).append(pg.evaluate('()=>{const p=window.__validationScopeProbe;p.o.disconnect();return p.obs}'))
     ready(v);top();pg.mouse.move(1,1);settle()  # identical idle pointer in each lane after real scope operation
    def repair_probe(v,read_only=False):
     d=v.locator('[data-role=validation-golden-repair-disclosure]');expect(d).to_have_count(1);q=d.locator('summary');expect(d).not_to_have_attribute('open','');q.focus();q.press('Space');expect(d).to_have_attribute('open','')
     ck('repair-original-warning-body-undo-'+str(read_only),'別案へ置換・現案を自動修正しない'in q.text_content() and '現在の図面内容は自動修正されません。'in d.text_content() and '適用後はUndo、または自動作成されるスナップショットから元へ戻せます。'in d.text_content()and d.locator('button.golden-repair-action').is_disabled()==read_only)
     q.focus();q.press('Enter');expect(d).not_to_have_attribute('open','');expect(q).to_be_focused();top()
    def mode(name):
     release_to_canvas();pg.locator('button[data-group-value="'+name+'"]').click()
     pg.wait_for_function("""m=>document.querySelector('button[data-group-value="'+m+'"]')?.getAttribute('aria-pressed')==='true'&&!document.querySelector('.app-main')?.inert&&!document.querySelector('.app-main')?.hasAttribute('data-interaction-transition-guard')""",arg=name,timeout=30000)
     return validation()
    try:
     pg.goto(origin+'/',wait_until='domcontentloaded');right('出力');pg.locator('input[type=file][accept*="json"]').set_input_files(str(input_path));btn('読み込んで置き換える').click();close_drawer();pg.locator('button[data-group-value="plan"]').click()
     before=normal('before');loaded=json.loads(before['json'].read_text());ck('exact-imported-source',canon(loaded)==canon(source));pose0=fit_pose('initial')
     v=validation();m=calibrated_initial(v)
     # Native order no CSS order inversion: rule -> current -> building,
     # then reverse by Shift+Tab, all without activation or project mutation.
     q=v.get_by_role('button',name='検証ルールIDを表示',exact=True);g=v.get_by_role('group',name='検証範囲を選択',exact=True);cur=g.get_by_role('button',name='現在階',exact=True);allFloors=g.get_by_role('button',name='全館',exact=True)
     q.focus();expect(q).to_be_focused();pg.keyboard.press('Tab');expect(cur).to_be_focused();pg.keyboard.press('Tab');expect(allFloors).to_be_focused();pg.keyboard.press('Shift+Tab');expect(cur).to_be_focused();pg.keyboard.press('Shift+Tab');expect(q).to_be_focused();ck('actual-tab-order-rule-current-all-and-back',True);top()

     ck('actual-current-scope-44-and-41-actions',len(m['rows'])==44 and sum(q['action']=='locate-target'for q in m['rows'])==40 and sum(q['action']=='open-level'for q in m['rows'])==1)
     if a.case=='mpr':
      ck('old-44-exact-source-order-message-severity-aria-metadata',base_roster(m)==original_roster())
      # Existing oracle raw rendered text applies to the legacy layout.
      # Candidate's intended inline/one-row formatting can change rendered
      # line breaks only; complete raw DOM strings + AX exact in cross.
      if not (isB and (width<=480 or width>=1281)):ck('old-current-scope-score-basis',m['scope']==oracle['scopeOld']and m['score']==oracle['scoreOld']and m['basis']==oracle['basisOld'])
      else:ck('old-basis-and-complete-score-source',m['basis']==oracle['basisOld']and 'エラー 7 ・ 警告 29 ・ 情報 8 ・ 移動可能 41'in m['header']['scoreStatusText'])

     repair_probe(v);repair=measure(v,'repair-restored');ck('repair-default-no-state-change',base_roster(repair)==base_roster(m)and repair['list']==m['list'])
     rule(v,True,'Space');expanded=measure(v,'rule-full');screen('rule-full');ck('all-41-rule-suffixes',sum(bool(q['ruleText']and ' / 'in q['ruleText'])for q in expanded['rows'])==41)
     rule(v,False,'Enter');restored=measure(v,'rule-restored');ck('rule-restore-exact-roster',base_roster(restored)==base_roster(m))
     scope(v,'全館');whole=measure(v,'building');screen('building');scope(v,'現在階');cur=measure(v,'current-restored');ck('scope-restore-exact',base_roster(cur)==base_roster(m)and cur['score']==m['score'])
     first=m['rows'][0]['id'];pair=oracle['pairId'];level=next(q['id']for q in m['rows']if q['action']=='open-level')
     if a.case=='mpr':ck('exact-first-pair-level-ids',first==oracle['oldRows'][0]['id']and level==oracle['openLevelId'])
     v=locate(v,first,oracle['firstTarget'],'Enter','first');v=locate(v,pair,oracle['pairTarget'],'Space','pair')
     v=locate(v,level,None,'touch','open-level');v=clear_focus(level,'editing-level')
     v=mode('viewing');ro=measure(v,'readonly');repair_probe(v,True);v=locate(v,first,oracle['firstTarget'],'Space','readonly-first')
     ck('readonly-first-identical-real-overlay',r['locations']['first']['geometry']==r['locations']['readonly-first']['geometry'])
     v=locate(v,level,None,'Enter','readonly-level');v=clear_focus(level,'readonly-level');mode('editing');clear_focus(None,'editing-idle')
     pose1=fit_pose('restored');r['fitPose']={'before':pose0,'restored':pose1};ck('actual-Fit-selection-restored',pose0==pose1)
     after=normal('after');ck('all-seven-ordinary-raw-restored',all(before[k].read_bytes()==after[k].read_bytes()for k in before));ck('no-WebGL',pg.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0)
    except Exception as e:r['errors']['fatal']=str(e);screen('HOLD');raise
    finally:ctx.close()
    (O/'progress.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(tag,'PASS',len(r['checks']),flush=True)
  finally:browser.close()
except Exception as e:report['fatal']=str(e)
finally:srv.shutdown();srv.server_close()
report['sourceExactAfter']=inventory()==sourceFiles and sha(D/'dist/index.html')==build
report['pass']=not report.get('fatal')and report['sourceExactAfter']and len(report['runs'])==len(a.widths)and all(all(r['checks'].values())and not r['errors']for r in report['runs'].values())
(O/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print('PASS'if report['pass']else'HOLD',sum(len(r['checks'])for r in report['runs'].values()),report.get('fatal'));sys.exit(0 if report['pass']else 1)
