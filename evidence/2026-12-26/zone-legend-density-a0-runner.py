"""Read-only latest A0: exact source MPR 8 kinds and NKB 4-kind control; no candidate."""
import argparse,hashlib,json,re,threading,http.server,socketserver,functools,sys
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
p=argparse.ArgumentParser();p.add_argument('--stage',type=Path,required=True);p.add_argument('--pin',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--widths',nargs='+',type=int,choices=[1440,1281,768,390,320],default=[1440,1281,390,320]);a=p.parse_args()
D=a.stage.resolve();W=D.parent;O=a.out.resolve();assert not O.exists();O.mkdir();sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
pin=json.loads(a.pin.read_text());assert pin['base']==str(D)and pin['baseBuild']==sha(D/'dist/index.html')
def inventory():return {str(f.relative_to(D)):sha(f)for k in ('src','assets','scripts')for f in (D/k).rglob('*')if f.is_file()}
assert inventory()==pin['baselineFiles']
cases={'mini-super-mpr3-receiving-trial':(61,8,9,'manifest-v1-fnv32-dc4acaab-17037',8),'bakery-nkb120-display-trial':(11,4,8,'manifest-v1-fnv32-08f85599-6026',4)}
report={'scope':'Current A0 only; desktop zone-list bbox/fully visible actual, mobile single scroll owner reach, exact 4-kind negative. No candidate, no source change.','build':pin['baseBuild'],'pinSHA256':sha(a.pin),'runnerSHA256':sha(Path(__file__)),'clock':'2026-12-26T04:35:00.000Z','widths':a.widths,'runs':{},'pass':False}
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(D/'dist')));threading.Thread(target=srv.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{srv.server_address[1]}'
exports={'json':('JSON','プロジェクト保存・再読込用'),'svg':('SVG図面','A3・標準尺度・mm寸法'),'dxf':('DXF','R12・1単位=1m／取込時にm指定・自動倍率非保証'),'fixtures.csv':('什器表CSV','階ID・階名付き什器一覧'),'zones.csv':('面積表CSV','階ID・階名付きゾーン一覧'),'specifications.csv':('仕様根拠CSV','現在階・登録寸法差／価格出典（参考）'),'pdf':('A3設計図PDF','標準尺度・100%印刷用（規格適合未認証）')}
chrome=W/'restore-browser/chromium/chromium';assert sha(chrome)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
try:
 with sync_playwright()as pw:
  browser=pw.chromium.launch(executable_path=str(chrome),headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage']);assert browser.version=='158.0.8127.0'
  try:
   cohort=[(width,'mini-super-mpr3-receiving-trial')for width in a.widths]+[(width,'bakery-nkb120-display-trial')for width in a.widths if width in (1440,320)]
   for width,sid in cohort:
    h={1440:900,1281:900,768:1024,390:844,320:720}[width];tag=f'{sid}-{width}';sub=O/tag;sub.mkdir();r={'checks':{},'errors':{},'downloads':{},'metrics':{},'screens':{}};report['runs'][tag]=r
    ctx=browser.new_context(viewport={'width':width,'height':h},device_scale_factor=1,has_touch=width<=1280,accept_downloads=True,reduced_motion='reduce')
    ctx.route('**/*',lambda q:q.continue_()if q.request.url.startswith(origin+'/')or q.request.url.startswith(('blob:','data:'))else q.abort())
    pg=ctx.new_page();pg.clock.set_fixed_time(report['clock']);pg.set_default_timeout(25000);pg.on('pageerror',lambda e:r['errors'].update({'pageerror':str(e)}))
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
    def screen(name):
     f=sub/(name+'.png');pg.screenshot(path=str(f));r['screens'][name]=sha(f)
    def measure(side,name):
     pg.evaluate('async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}')
     z=side.evaluate("""e=>{const rect=x=>{const q=x.getBoundingClientRect();return[q.x,q.y,q.width,q.height,q.right,q.bottom]},list=e.querySelector('.zone-list'),panel=list.parentElement,legend=e.querySelector('.legend'),card=legend.closest('section'),S=rect(e),L=rect(list),clipTop=Math.max(S[1],L[1],0,e.querySelector('.drawer-dialog-header')?.getBoundingClientRect().bottom||0),clipBottom=Math.min(S[5],L[5],innerHeight);const rr=[...list.querySelectorAll('[data-zone-id]')].map(x=>{const b=rect(x);return{id:x.dataset.zoneId,box:b,visible:b[1]>=clipTop-1&&b[5]<=clipBottom+1,ariaCurrent:x.getAttribute('aria-current'),text:x.textContent,required:x.querySelector('.badge-required')?.textContent||null,swatch:x.querySelector('.swatch').style.background,html:x.outerHTML}});return{sidebar:{box:S,scroll:[e.clientHeight,e.scrollHeight,e.scrollTop,e.clientWidth,e.scrollWidth]},zonePanel:rect(panel),list:{box:L,scroll:[list.clientHeight,list.scrollHeight,list.scrollTop,list.clientWidth,list.scrollWidth],overflow:getComputedStyle(list).overflowY},zoneRows:rr,completeRows:rr.filter(x=>x.visible).length,legend:{card:rect(card),box:rect(legend),html:legend.outerHTML,labels:[...legend.querySelectorAll('.legend-item')].map(x=>({text:x.textContent,color:x.querySelector('.swatch').style.background,box:rect(x),font:getComputedStyle(x).fontSize})),heading:card.querySelector('h2')?.textContent},add:{box:rect(panel.querySelector('.block-header button')),title:panel.querySelector('.block-header button').title,disabled:panel.querySelector('.block-header button').disabled},otherRoles:[...e.querySelectorAll('[data-role="project-identity-disclosure"],[data-role="project-generation-disclosure"]')].map(x=>x.outerHTML),clip:[clipTop,clipBottom]};}""")
     z['legendAX']=side.locator('.legend').aria_snapshot();z['zoneAX']=side.locator('.zone-list').aria_snapshot();r['metrics'][name]=z;screen(name)
     ck(name+'-no-horizontal-overflow',z['sidebar']['scroll'][4]<=z['sidebar']['scroll'][3]+1 and z['list']['scroll'][4]<=z['list']['scroll'][3]+1)
     return z
    try:
     pg.goto(origin+'/',wait_until='domcontentloaded');x=right('出力');menu=x.get_by_role('combobox',name='業態別設計サンプル');ck('menu27-exact',menu.locator('option').count()==27);menu.select_option(sid);btn('選択中の業態サンプルを読み込む',x).click();btn('読み込んで置き換える').click();close_drawer();pg.locator('button[data-group-value="plan"]').click()
     before=normal('before');doc=json.loads(before['json'].read_text());n,z,g,ver,kinds=cases[sid];ck('exact-source-sample',doc['project']['id']=='business-sample-'+sid and len(doc['fixtures'])==n and len(doc['zones'])==z and len(doc['project']['planningReference']['gaps'])==g and doc['project']['planningReference']['origin']['sourceVersion']==ver and len(set(q['kind']for q in doc['zones']))==kinds)
     side=left();side.evaluate('e=>{e.scrollTop=0;e.querySelector(".zone-list").scrollTop=0}');m=measure(side,'initial');ck('exact-source-zone-roster-and-legend-count',[q['id']for q in m['zoneRows']]==[q['id']for q in doc['zones']] and len(m['legend']['labels'])==kinds and m['legend']['heading']=='用途の凡例')
     ck('initial-native-selection-empty',all(q['ariaCurrent'] is None for q in m['zoneRows']))
     if width<=1280:ck('mobile-single-scroll-owner',m['list']['overflow']=='visible' and m['list']['scroll'][0]==m['list']['scroll'][1])
     else:ck('desktop-bounded-list',m['list']['overflow']=='auto')
     # Independent measured distance to last full row and bottom legend, retaining
     # exact current anchor. These are UI scroll actions only.
     row=side.locator('[data-zone-id]').last;last_id=row.get_attribute('data-zone-id');row.scroll_into_view_if_needed();tail=measure(side,'last-zone-reached')
     ck('last-zone-reachable',tail['zoneRows'][-1]['visible']);r['metrics']['lastReachDelta']={'sidebar':tail['sidebar']['scroll'][2]-m['sidebar']['scroll'][2],'list':tail['list']['scroll'][2]-m['list']['scroll'][2]}
     row.click();expect(row).to_have_attribute('aria-current','true');ck('exact-native-last-zone-selected',side.locator('[data-zone-id][aria-current=true]').count()==1 and side.locator('[data-zone-id][aria-current=true]').get_attribute('data-zone-id')==last_id)
     ck('actual-selected-overlay',pg.locator('svg.editor2d-svg [data-editor-entity=zone][aria-pressed=true]').count()==1 and pg.locator('svg.editor2d-svg [data-editor-entity=zone][aria-pressed=true]').get_attribute('id')=='floorplan-editor-zone-'+last_id);screen('last-zone-selected')
     # Restore original selection using public Escape with canvas focus; on
     # mobile first close modal (Escape owns drawer while modal active).
     close_drawer();pg.locator('svg.editor2d-svg').focus();pg.keyboard.press('Escape');ck('actual-selection-restored',pg.locator('svg.editor2d-svg [data-editor-entity=zone][aria-pressed=true]').count()==0)
     side=left();side.evaluate('e=>{e.scrollTop=0;e.querySelector(".zone-list").scrollTop=0}');re=measure(side,'restored');ck('zone-roster-restored',[q['id']for q in re['zoneRows']]==[q['id']for q in m['zoneRows']] and all(q['ariaCurrent']is None for q in re['zoneRows']))
     side.locator('.legend').scroll_into_view_if_needed();end=measure(side,'legend-reached');r['metrics']['legendReachDelta']={'sidebar':end['sidebar']['scroll'][2]-m['sidebar']['scroll'][2],'list':end['list']['scroll'][2]-m['list']['scroll'][2]}
     close_drawer();pg.locator('button[data-group-value="viewing"]').click();ro=left();ro.evaluate('e=>{e.scrollTop=0;e.querySelector(".zone-list").scrollTop=0}');rm=measure(ro,'readonly');ck('readonly-roster-and-canonical-legend-exact',[q['id']for q in rm['zoneRows']]==[q['id']for q in m['zoneRows']] and [(q['text'],q['color'])for q in rm['legend']['labels']]==[(q['text'],q['color'])for q in m['legend']['labels']] and rm['add']['disabled'])
     close_drawer();pg.locator('button[data-group-value="editing"]').click()
     after=normal('after');ck('seven-ordinary-raw-exact',all(before[k].read_bytes()==after[k].read_bytes()for k in before))
    except Exception as e:r['errors']['fatal']=str(e);screen('HOLD');raise
    finally:ctx.close()
    (O/'progress.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(tag,'PASS',len(r['checks']),'legend',m['legend']['card'][3],'list',m['list']['scroll'][:2],'complete',m['completeRows'],flush=True)
  finally:browser.close()
except Exception as e:report['fatal']=str(e)
finally:srv.shutdown();srv.server_close()
report['sourceExactAfter']=inventory()==pin['baselineFiles'] and sha(D/'dist/index.html')==pin['baseBuild'];report['pass']=not report.get('fatal') and report['sourceExactAfter'] and all(all(r['checks'].values()) and not r['errors']for r in report['runs'].values()) and len(report['runs'])==len(a.widths)+sum(w in (1440,320)for w in a.widths)
(O/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print('PASS'if report['pass']else'HOLD',sum(len(r['checks'])for r in report['runs'].values()));sys.exit(0 if report['pass']else 1)
