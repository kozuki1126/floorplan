"""Actual left project summaries only — no total-canvas pixel claim."""
import argparse,hashlib,json,re,functools,http.server,socketserver,threading,sys
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
P=argparse.ArgumentParser();P.add_argument('--lane',choices=['A0','B','A1'],required=True);P.add_argument('--pin',type=Path,required=True);P.add_argument('--stage',type=Path,required=True);P.add_argument('--build',required=True);P.add_argument('--width',type=int,choices=[320,390,480,481,768,1280,1281,1440],required=True);P.add_argument('--case',choices=['all','bakery-nkb120-display-trial','mini-super-mpr3-receiving-trial'],default='all');P.add_argument('--out',type=Path,required=True);P.add_argument('--chrome',default='/workspace/scratch/ccdb7c42ce26/restore-browser/chromium/chromium');P.add_argument('--long-control',action='store_true');a=P.parse_args()
D=a.stage.resolve();O=a.out.resolve();dist=D/'dist';sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();pin=json.loads(a.pin.read_text());b=a.lane=='B';assert D==Path(pin['candidate'if b else'base']) and a.build==pin['candidateBuild'if b else'baseBuild']==sha(dist/'index.html')
def pinned():return {str(p.relative_to(D)):sha(p)for k in ('src','assets','scripts')for p in (D/k).rglob('*')if p.is_file()}==pin['candidateFiles'if b else'baselineFiles']
assert pinned()and len(pin['changes'])==5
compact=a.width<=480 or a.width>=1281
chrome=Path(a.chrome);assert sha(chrome)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
cases={'bakery-nkb120-display-trial':(11,4,8,'manifest-v1-fnv32-08f85599-6026'),'mini-super-mpr3-receiving-trial':(61,8,9,'manifest-v1-fnv32-dc4acaab-17037')}
selection=list(cases)if a.case=='all'else[a.case];h={320:720,390:844,480:844,481:844,768:1024,1280:900,1281:900,1440:900}[a.width]
assert not O.exists();O.mkdir(parents=True)
r={'lane':a.lane,'build':a.build,'width':a.width,'height':h,'cases':selection,'scope':'combined Export v2 + responsive v2 direct old heading and literal JSX scope; enabled <=480 or >=1281, intermediate baseline visual exact; source/AX/Space/Undo and six exports; prior all-width HOLD retained','compactEnabled':compact,'sourcePinSHA256':sha(a.pin),'runnerSHA256':sha(Path(__file__)),'clock':'2026-12-26T04:35:00.000Z','longControl':a.long_control,'checks':{},'metrics':{},'downloads':{},'screens':{},'errors':{}}
def ck(k,v):r['checks'][k]=bool(v);assert v,k
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(dist)));threading.Thread(target=srv.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{srv.server_address[1]}'
exports={'json':('JSON','プロジェクト保存・再読込用'),'svg':('SVG図面','A3・標準尺度・mm寸法'),'dxf':('DXF','R12・1単位=1m／取込時にm指定・自動倍率非保証'),'fixtures.csv':('什器表CSV','階ID・階名付き什器一覧'),'zones.csv':('面積表CSV','階ID・階名付きゾーン一覧'),'specifications.csv':('仕様根拠CSV','現在階・登録寸法差／価格出典（参考）')}
def canon(doc):return {k:v for k,v in doc.items()if k!='updatedAt'}
def caproot(d):return d['project']
try:
 with sync_playwright()as pw:
  browser=pw.chromium.launch(executable_path=str(chrome),headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage']);assert browser.version=='158.0.8127.0';r['browserVersion']=browser.version
  try:
   for sid in selection:
    ctx=browser.new_context(viewport={'width':a.width,'height':h},device_scale_factor=1,has_touch=a.width<=1280,accept_downloads=True,reduced_motion='reduce')
    ctx.route('**/*',lambda q:q.continue_()if q.request.url.startswith(origin+'/')or q.request.url.startswith(('blob:','data:'))else q.abort())
    pg=ctx.new_page();pg.clock.set_fixed_time(r['clock']);pg.set_default_timeout(25000);pg.on('pageerror',lambda e:r['errors'].update({sid+':pageerror':str(e)}))
    cdp=ctx.new_cdp_session(pg)
    def c(k,v):ck(sid+':'+k,v)
    def btn(label,scope=None):return (pg if scope is None else scope).get_by_role('button',name=label,exact=True)
    def close_drawer():
     for cls,label in (('.sidebar','条件パネルを閉じる'),('.right-panel','編集パネルを閉じる')):
      x=pg.locator(cls+'[role="dialog"]')
      if x.count()and x.is_visible():btn(label,x).click();x.wait_for(state='hidden');pg.locator('.panel-scrim').wait_for(state='hidden')
    def left():
     x=pg.locator('.sidebar')
     if x.count()and x.is_visible():return x
     close_drawer();btn('条件パネルを開く').click();expect(x).to_be_visible();return x
    def right():
     close_drawer();x=pg.locator('.right-panel')
     if x.count()and x.is_visible():return x
     btn('編集パネルを開く').click();expect(x).to_be_visible();return x
    def tab(t):
     x=right();x.get_by_role('tab',name=t,exact=True).click();return x
    def dl(kind,name):
     x=tab('出力').locator('[data-role="standard-plan-exports"]');title,note=exports[kind];loc=x.get_by_role('button',name=re.compile('^'+re.escape(title)+r'\s*'+re.escape(note)+'$'));expect(loc).to_have_count(1)
     with pg.expect_download(timeout=60000)as ev:loc.click()
     f=O/f'{sid}-{name}';ev.value.save_as(str(f));r['downloads'][f.name]={'sha256':sha(f),'bytes':f.stat().st_size};return f
    def normal(prefix):return {k:dl(k,prefix+'.'+k)for k in exports}
    def export_smoke():
     x=tab('出力');std=x.locator('[data-role="standard-plan-exports"]');items=std.locator(':scope > [data-role="standard-export-compact-item"]')
     c('export-standard-count',items.count()==13)
     roles=['JSON','SVG図面','PNG画像','3DビューPNG','DXF','A3設計図PDF','PDFレポート','面積表CSV','什器表CSV','仕様根拠CSV','全館什器台帳PDF','GLB 3Dモデル','ZIP一括']
     rows=items.evaluate_all('''es=>es.map(e=>({format:e.querySelector('[data-role="standard-export-format"]').textContent,metadata:e.querySelector('[data-role="standard-export-metadata"]').textContent,title:e.querySelector('[data-role="standard-export-metadata"]').getAttribute('title'),axNote:e.querySelector('.sr-only')?.textContent??null,width:e.offsetWidth,height:e.offsetHeight,overflow:e.scrollWidth>e.clientWidth+1}))''')
     c('export-standard-exact-roster',sorted(z['format']for z in rows)==sorted(roles))
     c('export-standard-touch-width-no-overflow',all(z['height']>=44 and z['width']>=44 and not z['overflow'] for z in rows))
     c('export-units-warning-visible','自動倍率非保証' in next(z['metadata']for z in rows if z['format']=='DXF') and '規格適合未認証' in next(z['metadata']for z in rows if z['format']=='A3設計図PDF'))
     proto=x.locator('[data-role="prototype-plan-exports"]');q=proto.locator(':scope > summary');c('export-prototype-default-collapsed',proto.get_attribute('open') is None and proto.get_by_role('button').count()==0)
     c('export-prototype-warning-visible','非正本・規格／施工未認証' in q.inner_text() and q.bounding_box()['height']>=44)
     q.focus();q.press('Space');expect(proto).to_have_attribute('open','');buttons=proto.get_by_role('button');c('export-prototype-six-open',buttons.count()==6)
     labels=[z.inner_text()for z in buttons.all()];q.focus();q.press('Space');expect(proto).not_to_have_attribute('open','');c('export-prototype-native-space-closed',proto.get_by_role('button').count()==0)
     r.setdefault('exportSmoke',{})[sid]={'standard':rows,'prototypeLabels':labels,'prototypeWarning':q.inner_text(),'prototypeNativeClosed':True}
     cap('export-compact-control',q)
    def cap(name,anchor=None):
     if anchor is not None:expect(anchor).to_be_visible();anchor.scroll_into_view_if_needed();bb=anchor.bounding_box();c('capture-visible-'+name,bb['y']<h and bb['y']+bb['height']>0 and bb['x']<a.width and bb['x']+bb['width']>0)
     state=lambda:pg.evaluate('''()=>[innerWidth,innerHeight,document.querySelector('.sidebar')?.scrollTop,document.querySelector('.zone-list')?.scrollTop,document.activeElement?.outerHTML?.slice(0,1000),document.querySelector('.sidebar')?.getAttribute('role')]''')
     pre=state();f=O/f'{sid}-{name}.png';pg.screenshot(path=str(f),full_page=False);c('capture-no-state-change-'+name,state()==pre);r['screens'][f.name]=sha(f)
    def cards(side):
     out={}
     for d in side.locator(':scope > fieldset > details.panel-disclosure').all():
      q=d.locator(':scope > summary');role=d.get_attribute('data-role');head=q.locator(':scope > span').first.inner_text().strip()
      key={'project-building-summary':'building','facade-design-panel':'facade','project-operations-summary':'operations'}.get(role)
      if not key and head=='建物・図面設定':key='building'
      if not key and head=='運用・予算・メモ':key='operations'
      if key:assert key not in out;out[key]=d
     c('exact-three-targets',set(out)=={'building','facade','operations'})
     return out
    def close_summary(key,d,q,tag):
     q.focus();q.press('Space')
     if b or key=='facade':
      expect(d).not_to_have_attribute('open','');c(tag+'-native-Space-close',True)
     else:
      # Previously observed inherited global canvas Space preventDefault. This
      # is a separate baseline diagnostic; preserve observed result and use
      # genuine Enter as baseline visual/source control, never B substitute.
      pg.wait_for_timeout(100)
      open_after_space=d.get_attribute('open') is not None
      r.setdefault('baselineSpaceDiagnostic',{}).setdefault(sid,{})[tag]={'key':key,'status':'HOLD_BASELINE_SPACE_INTERCEPTED' if open_after_space else 'BASELINE_SPACE_TOGGLE_OBSERVED','usedEnterClose':open_after_space}
      if open_after_space:q.press('Enter')
      expect(d).not_to_have_attribute('open','');c(tag+'-baseline-native-close-control',True)
    def measure(side,cs,tag):
     out={}
     for key,d in cs.items():
      q=d.locator(':scope > summary');expect(q).to_be_visible();assert d.get_attribute('open')is None
      ax=q.aria_snapshot()
      # Native summary role is DisclosureTriangle; playwright aria_snapshot
      # yields visible text for it. Preserve actual AX name via CDP instead.
      pos=q.evaluate('e=>[...e.parentElement.parentElement.children].filter(x=>x.tagName==="DETAILS").indexOf(e.parentElement)+1')
      root=cdp.send('DOM.getDocument')['root']['nodeId'];node=cdp.send('DOM.querySelector',{'nodeId':root,'selector':f'.sidebar > fieldset > details:nth-of-type({pos}) > summary'})['nodeId']
      tree=cdp.send('Accessibility.getPartialAXTree',{'nodeId':node,'fetchRelatives':False});native=tree['nodes'][0];axname=native['name']['value'];axrole=native['role']['value'];axexpanded=next(x['value']['value']for x in native['properties']if x['name']=='expanded')
      r.setdefault('nativeAXObserved',{}).setdefault(sid,{})[tag+'-'+key]={'role':axrole,'name':axname,'expanded':axexpanded,'description':native.get('description',{}).get('value'),'visibleTextSnapshot':ax}
      c(tag+'-'+key+'-AX-full',axrole=='DisclosureTriangle' and axexpanded is False and {'building':'建物・図面設定','facade':'外観・ファサード','operations':'運用・予算・メモ'}[key]in axname)
      qrow=q.evaluate('''e=>{const val=e.querySelector('.disclosure-summary-value'),head=e.querySelector('span:first-child');const short=e.querySelector(':scope > .project-summary-short'),long=e.querySelector(':scope > .project-summary-long');const shown=short&&getComputedStyle(short).display!=='none'?short:long??head;const rect=x=>{const p=x.getBoundingClientRect();return [p.x,p.y,p.width,p.height]};let ra=document.createRange();ra.selectNodeContents(val);const vr=[...ra.getClientRects()].map(x=>[x.x,x.y,x.width,x.height]);return {summary:rect(e),detail:rect(e.parentElement),head:rect(shown),value:rect(val),text:val.textContent,visibleHead:shown.textContent,font:parseFloat(getComputedStyle(val).fontSize),whiteSpace:getComputedStyle(val).whiteSpace,overflow:getComputedStyle(val).overflow,textOverflow:getComputedStyle(val).textOverflow,valueClient:val.clientWidth,valueScroll:val.scrollWidth,valueRects:vr,label:e.getAttribute('aria-label'),title:val.getAttribute('title')};}''')
      qrow['AX']=ax;qrow['AXTop']=axname;qrow['AXRole']=axrole;qrow['AXExpanded']=axexpanded;out[key]=qrow
      if b:
       c(tag+'-'+key+'-minimum44',qrow['summary'][3]>=44 and qrow['summary'][2]>=44)
       if compact:
        c(tag+'-'+key+'-short-label',qrow['visibleHead']=={'building':'建物・図面','facade':'ファサード','operations':'運用・予算'}[key])
        c(tag+'-'+key+'-wrap-no-overflow',qrow['whiteSpace']=='normal'and qrow['overflow']=='visible'and qrow['textOverflow']=='clip'and qrow['valueScroll']<=qrow['valueClient']+1)
        x,y,w,hh=qrow['summary'];hx,hy,hw,hh2=qrow['head'];vx,vy,vw,vh=qrow['value']
        c(tag+'-'+key+'-no-overlap',hx+hw<=vx+1 and all(y-1<=rr[1] and rr[1]+rr[3]<=y+hh+1 and x-1<=rr[0] and rr[0]+rr[2]<=x+w+1 for rr in qrow['valueRects']))
       else:
        c(tag+'-'+key+'-original-long-label',qrow['visibleHead']=={'building':'建物・図面設定','facade':'外観・ファサード','operations':'運用・予算・メモ'}[key])
        c(tag+'-'+key+'-old-font-and-two-row',qrow['font']==9.5 and qrow['head'][1]+qrow['head'][3]<=qrow['value'][1]+1)
     z=side.evaluate('''e=>{const s=e.getBoundingClientRect(),z=e.querySelector('.zone-list'),r=z.getBoundingClientRect();const rr=[...z.querySelectorAll('[data-zone-id]')].map(x=>{const b=x.getBoundingClientRect();return {id:x.dataset.zoneId,visible:b.top>=Math.max(s.top,r.top,0)-1&&b.bottom<=Math.min(s.bottom,r.bottom,innerHeight)+1}});return {sidebar:[e.clientHeight,e.scrollHeight,e.scrollTop,e.clientWidth,e.scrollWidth],zonePanel:[z.parentElement.clientHeight,z.parentElement.scrollHeight],list:[z.clientHeight,z.scrollHeight,z.scrollTop,z.clientWidth,z.scrollWidth],zoneRows:rr,completeRows:rr.filter(x=>x.visible).length,otherRoles:[...e.querySelectorAll('[data-role="project-identity-disclosure"],[data-role="project-generation-disclosure"]')].map(x=>x.outerHTML),legend:e.querySelector('.legend')?.outerHTML};}''')
     c(tag+'-no-horizontal-overflow',z['sidebar'][4]<=z['sidebar'][3]+1)
     return {'cards':out,'totalHeight':sum(x['detail'][3]for x in out.values()),'zone':z}
    try:
     pg.goto(origin+'/',wait_until='domcontentloaded')
     x=tab('出力');menu=x.get_by_role('combobox',name='業態別設計サンプル');c('menu27',menu.locator('option').count()==27);menu.select_option(sid);btn('選択中の業態サンプルを読み込む',x).click();btn('読み込んで置き換える').click();close_drawer();pg.locator('button[data-group-value="plan"]').click()
     export_smoke();before=normal('before');doc=json.loads(before['json'].read_text());n,z,g,ver=cases[sid];c('exact-source-case',doc['project']['id']=='business-sample-'+sid and len(doc['fixtures'])==n and len(doc['zones'])==z and len(doc['project']['planningReference']['gaps'])==g and doc['project']['planningReference']['origin']['sourceVersion']==ver)
     side=left();cs=cards(side);scope=measure(side,cs,'initial');r['metrics'][sid]={'initial':scope};cap('all-closed',cs['building'].locator(':scope > summary'))
     expected={'building':'frontage','operations':'expectedCustomers'}
     for key,d in cs.items():
      q=d.locator(':scope > summary')
      if a.width>1280:q.focus();q.press('Enter')
      else:q.tap()
      expect(d).to_have_attribute('open','')
      if key in expected:expect(d.locator('[data-project-field="'+expected[key]+'"]')).to_be_visible()
      else:expect(d.get_by_text('意匠スタイル',exact=True)).to_be_visible()
      cap(key+'-opened',q);close_summary(key,d,q,key+'-opened')
     scope2=measure(side,cs,'restored');c('disclosure-restored-content-AX',all(scope['cards'][k]['AXTop']==scope2['cards'][k]['AXTop']and scope['cards'][k]['text']==scope2['cards'][k]['text']for k in cs))
     close_drawer();pg.locator('button[data-group-value="viewing"]').click();side=left();cs=cards(side);v=cs['operations'];q=v.locator(':scope > summary');q.focus();q.press('Enter');expect(v).to_have_attribute('open','');expect(v.locator('[data-project-field="expectedCustomers"]')).to_be_disabled();c('readonly-original-warning',side.get_by_text('閲覧モード中です。設計データを保護し、閲覧と選択のみ行えます。',exact=True).is_visible());cap('readonly-operations',q);close_summary('operations',v,q,'readonly-operations')
     close_drawer();pg.locator('button[data-group-value="editing"]').click()
     after=normal('after');c('ordinary-six-disclosure-only-bytes',all(before[k].read_bytes()==after[k].read_bytes()for k in before))
     # Real edit/Undo, separate explicit clock and exact document comparison.
     side=left();cs=cards(side);v=cs['operations'];v.locator(':scope > summary').focus();v.locator(':scope > summary').press('Enter');inp=v.locator('[data-project-field="expectedCustomers"]');expect(inp).to_be_enabled()
     old=doc['project']['expectedCustomers'];target=100000 if a.long_control else old+10;pg.clock.set_fixed_time('2026-12-26T04:35:01.000Z');inp.fill(str(target));inp.blur();close_summary('operations',v,v.locator(':scope > summary'),'edited-operations')
     if a.long_control:
      long=measure(side,cs,'long-operations');c('max-operations-value-exact',f'来店 {target}人/日' in long['cards']['operations']['text']);r['metrics'][sid]['longOperations']=long;cap('long-operations',v.locator(':scope > summary'))
     changed=json.loads(dl('json','changed.json').read_text());w=canon(doc);w=json.loads(json.dumps(w));w['project']['expectedCustomers']=target;c('only-expectedCustomers-edit',canon(changed)==w and changed['updatedAt']!=doc['updatedAt'])
     close_drawer();pg.clock.set_fixed_time('2026-12-26T04:35:02.000Z')
     # Existing public responsive history: Header DOM has aria-keyshortcuts
     # Control+Z, but at 768 the .history-controls and desktop menu are hidden.
     # App global handler accepts Ctrl+Z from focused editor SVG. Do not force
     # hidden click or change action state; same route policy A/B/A1.
     undo=pg.locator('.app-header .history-controls button[aria-label="元に戻す"]');expect(undo).to_have_count(1)
     c('undo-history-available-before',undo.is_enabled() and undo.get_attribute('aria-keyshortcuts')=='Control+Z')
     pointer=undo.is_visible()
     r.setdefault('undoRoute',{})[sid]={'pointerVisible':pointer,'route':'visible-header-button' if pointer else 'focused-2D-editor-Control+Z','headerControlEnabledBefore':undo.is_enabled(),'headerAriaShortcut':undo.get_attribute('aria-keyshortcuts')}
     if pointer:undo.click()
     else:
      svg=pg.locator('.editor2d-svg');expect(svg).to_be_visible();svg.focus();c('undo-editor-public-focus',svg.evaluate('e=>document.activeElement===e'));svg.press('Control+z')
     rest=json.loads(dl('json','restored.json').read_text());c('undo-exact-document-except-timestamp',canon(rest)==canon(doc))
     r['undoRoute'][sid]['restoredExact']=True
     side=left();cs=cards(side);fin=measure(side,cs,'final');c('undo-preview-restored',all(fin['cards'][k]['text']==scope['cards'][k]['text']and fin['cards'][k]['AXTop']==scope['cards'][k]['AXTop']for k in cs));cap('undo-closed',cs['operations'].locator(':scope > summary'))
     if side.get_attribute('role')=='dialog':
      pg.keyboard.press('Escape');expect(side).not_to_be_visible();expect(btn('条件パネルを開く')).to_be_focused();c('mobile-escape-opener',True)
     c('no-WebGL',pg.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0)
    except Exception as e:
     r['errors'][sid]=str(e)
     try:pg.screenshot(path=str(O/f'{sid}-HOLD.png'),full_page=False)
     except Exception:pass
     raise
    finally:ctx.close()
  finally:browser.close()
except Exception as e:r['errors']['fatal']=str(e)
finally:srv.shutdown();srv.server_close()
r['sourcePinPreserved']=pinned() and sha(dist/'index.html')==a.build;r['pass']=not r['errors'] and r['sourcePinPreserved'] and bool(r['checks']) and all(r['checks'].values())
(O/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print('PASS'if r['pass']else'HOLD',len(r['checks']));sys.exit(0 if r['pass']else 1)
