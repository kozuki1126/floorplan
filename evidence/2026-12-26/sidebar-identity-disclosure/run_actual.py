"""Project identity disclosure actual A/B via public browser UI only. Desktop emulation,
no real mobile/IME/Windows/GPU attestation. All mutations temporary QA plans."""
import argparse,hashlib,json,re,threading,http.server,socketserver,functools,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
a=argparse.ArgumentParser();a.add_argument('dist',type=Path);a.add_argument('--expected-build',required=True);a.add_argument('--lane',choices=['A0','B'],required=True);a.add_argument('--baseline-receipt',type=Path);a.add_argument('--blank',type=Path,required=True);a.add_argument('--blank-sha',required=True);a.add_argument('--out',type=Path,required=True);a.add_argument('--widths',nargs='+',type=int,choices=[1440,390,320],default=[1440,390,320]);args=a.parse_args()
out=args.out.resolve();out.mkdir(parents=True,exist_ok=False)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(args.dist/'index.html')==args.expected_build
if args.lane=='A0':assert args.expected_build=='323898d26bb7277b8a1e22ade572de9737627d74c8491faf0aa98d01350f85c7'
nkb=Path('/tmp/nkb120-drawing-candidate/actual-2d-p3i-v3/loaded.json')
tenant=Path('/workspace/scratch/ccdb7c42ce26/corner-tenant-lease-reference-ui-proof/actual-desktop-A0/inline/1440/before.json')
locked=Path('/workspace/scratch/ccdb7c42ce26/ui-left-next-actual-v2/baseline/synthetic-locked.json')
assert sha(nkb)=='e5e58e0f5fb2c102c5056fc69f12846f1d1f44035853aa361e84e67166042ca7'
assert sha(tenant)=='1220390eb642dbaeb66876e985f1a7a44c4242695547c76ff882f3d2cd10781b'
assert sha(locked)=='f15c2e0b1672e5e6860e41d2ac4ae95a1971d732d6259e2c27b315bd9a1df983'
assert sha(args.blank)==args.blank_sha
def canon(p):d=json.loads(p.read_text());d.pop('updatedAt',None);return d
doc=canon(nkb);assert len(doc['zones'])==4 and len(doc['fixtures'])==11
blank=canon(args.blank);assert blank['project']['id']=='qa-identity-default-empty' and blank['project']['name']=='新規飲食店プラン' and all(not blank[k]for k in ['zones','fixtures','walls','openings','ceilings','obstacles','verticalConnections','fixtureTypes','assets','underlays'])
td=canon(tenant);assert not td['zones'] and td['project']['tenantContext'] and td['fixtures']
# Explicit disposable long-label test variation, no original file modifications.
long_doc=json.loads(nkb.read_text());long_doc['project']['id']='qa-identity-long-label';long_doc['project']['name']='長い区画名称・'+('LongProjectNameWithoutSpaces'*5)
long_input=out/'synthetic-long-name.json';long_input.write_text(json.dumps(long_doc,ensure_ascii=False,sort_keys=True))
report={'scope':'public 2D identity UI; source-produced default blank and disposable long name QA only','lane':args.lane,'build':args.expected_build,'widths':args.widths,'inputSha':{k:sha(v)for k,v in [('nkb',nkb),('tenant',tenant),('locked',locked),('blank',args.blank),('long',long_input)]},'clock':'2026-12-25T13:35:00.000Z','runs':{},'pass':False}
base=json.loads(args.baseline_receipt.read_text())if args.baseline_receipt else None
if args.lane=='B':assert base and base['pass'] and all(base[k]==report[k]for k in ('widths','inputSha','clock'))
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(args.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright()as pw:
 b=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
 try:
  for w in args.widths:
   h={1440:900,390:844,320:720}[w];sub=out/str(w);sub.mkdir();r={'checks':{},'errors':[],'metrics':{},'exports':{},'states':{}};report['runs'][str(w)]=r
   ctx=b.new_context(viewport={'width':w,'height':h},accept_downloads=True,reduced_motion='reduce');page=ctx.new_page();page.clock.set_fixed_time(report['clock']);page.set_default_timeout(25000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
   sidebar=page.locator('.sidebar');identity=sidebar.locator('[data-role="project-identity-disclosure"]');summary=identity.locator('summary');name=sidebar.locator('[data-project-field="name"]');industry=sidebar.locator('label.field').filter(has=page.get_by_text('業態',exact=True)).locator('select');svg=page.locator('.editor2d-svg')
   def ck(k,v,d=None):
    r['checks'][k]=bool(v)
    if d is not None:r['metrics'][k]=d
    assert v,(k,d)
   def btn(s):return page.get_by_role('button',name=s,exact=True)
   def close_left(force=False):
    if w<1280:
     d=page.get_by_role('dialog',name='プロジェクト条件とゾーン',exact=True)
     if d.count()and d.is_visible():d.get_by_role('button',name='条件パネルを閉じる',exact=True).click();d.wait_for(state='hidden');page.locator('.panel-scrim').wait_for(state='hidden')
    elif force and sidebar.is_visible():btn('条件パネルを閉じる').click();sidebar.wait_for(state='hidden')
   def close_right():
    if w<1280:
     d=page.locator('.right-panel[role="dialog"]')
     if d.count()and d.is_visible():d.get_by_role('button',name='編集パネルを閉じる',exact=True).click();d.wait_for(state='hidden');page.locator('.panel-scrim').wait_for(state='hidden')
   def left():
    close_right()
    if not sidebar.is_visible():btn('条件パネルを開く').click()
    sidebar.wait_for(state='visible')
   def right(tab):
    close_left();q=btn('編集パネルを開く')
    if q.count()and q.is_visible():q.click()
    page.get_by_role('tab',name=tab,exact=True).click()
   def save(label,filename):
    right('出力')
    with page.expect_download(timeout=60000)as dl:page.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
    p=sub/filename;dl.value.save_as(str(p));r['exports'][filename]={'sha':sha(p),'bytes':p.stat().st_size};return p
   def read(tag):
    data=canon(save('JSON プロジェクト保存',tag+'.json'));r['states'][tag]=data;return data
   def pack(tag):
    return {ext:save(label,tag+'.'+ext)for label,ext in [('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv'),('面積表CSV','zones.csv')]}
   def cap(tag):page.wait_for_timeout(110);page.screenshot(path=str(sub/(tag+'.png')))
   def load(p,tag):
    right('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(p));btn('読み込んで置き換える').click()
    expected=canon(p);actual=read(tag);ck(tag+'-import-exact',actual==expected);left();ck(tag+'-zone-count',sidebar.locator('.zone-item').count()==len(actual['zones']));return actual
   def opened():return identity.get_attribute('open')is not None
   def ensure(open_state):
    left()
    if args.lane=='B' and opened()!=open_state:
     summary.click();expect(identity).to_have_attribute('open','')if open_state else expect(identity).not_to_have_attribute('open','')
    if args.lane=='B':assert opened()==open_state
   def current_identity(data,tag):
    p=data['project'];ck(tag+'-single-editors',name.count()==1 and industry.count()==1)
    ck(tag+'-name-value',name.input_value()==p['name']);ck(tag+'-industry-value',industry.input_value()==p['storeType'])
    if args.lane=='B':
     option=industry.locator('option:checked').text_content();full='プラン名・業態：'+(p['name'] or '名称未設定')+' ／ '+option
     ck(tag+'-full-summary',summary.get_attribute('aria-label')==full and summary.get_attribute('title')==full)
     ck(tag+'-full-name-dom',identity.locator('[data-role="project-identity-name"]').text_content()==(p['name']or'名称未設定'))
     ck(tag+'-visible-correct',name.is_visible()==opened() and industry.is_visible()==opened())
    else:ck(tag+'-old-editors-visible',name.is_visible()and industry.is_visible())
   def measure():
    return sidebar.evaluate("""s=>{s.scrollTop=0;const card=s.querySelector('fieldset.panel-block'),list=s.querySelector('.zone-list');list.scrollTop=0;
     const b=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,bottom:r.bottom,right:r.right}};
     const sb=b(s),lb=b(list),rows=[...list.querySelectorAll('.zone-item')].map(b);
     return {card:b(card),sidebar:sb,list:lb,visibleRows:rows.filter(r=>r.y>=Math.max(sb.y,lb.y,0)-1&&r.bottom<=Math.min(sb.bottom,lb.bottom,innerHeight)+1).length,rows,scrollWidth:s.scrollWidth,clientWidth:s.clientWidth,scrollHeight:s.scrollHeight,clientHeight:s.clientHeight};
    }""")
   def undo(key):
    close_left();close_right();btn(key).click();page.wait_for_timeout(120)
   try:
    page.goto('http://127.0.0.1:'+str(srv.server_address[1]));close_left();close_right();page.locator('button[data-group-value=plan]').click()
    original=load(nkb,'loaded');before=pack('before');left()
    current_identity(original,'initial');m=measure();r['initialMetrics']=m
    ck('left-bounds',m['scrollWidth']<=m['clientWidth']+1 and m['sidebar']['right']<=w+1)
    cap('01-initial')
    if args.lane=='B':
     ck('existing-default-closed',not opened());box=summary.bounding_box();ck('summary44',box['height']>=43.5 and box['width']>=43.5,box)
     ck('one-full-visible-name',identity.locator('[data-role="project-identity-name"]').is_visible())
     old=base['runs'][str(w)]['initialMetrics'];delta=old['card']['h']-m['card']['h'];ck('card-height-reduction',delta>=45,delta);ck('zone-list-moves-up',old['list']['y']-m['list']['y']>=40)
     if w==1440:ck('zones-visible-no-regression',m['visibleRows']>=old['visibleRows'])
     summary.focus();summary.press('Enter');expect(identity).to_have_attribute('open','');page.keyboard.press('Tab');ck('tab-name',name.evaluate('e=>document.activeElement===e'));page.keyboard.press('Tab');ck('tab-industry',industry.evaluate('e=>document.activeElement===e'));page.keyboard.press('Shift+Tab');ck('shift-tab-name',name.evaluate('e=>document.activeElement===e'));page.keyboard.press('Shift+Tab');ck('shift-tab-summary',summary.evaluate('e=>document.activeElement===e'))
     cap('02-open');summary.press('Space');expect(identity).not_to_have_attribute('open','');ck('space-focus-summary',summary.evaluate('e=>document.activeElement===e'))
     close_left(force=True);left();ck('closed-survives-remount',not opened());ensure(True);close_left(force=True);left();ck('open-survives-remount',opened())
     ensure(False)
    # Same real zone selection and normal export parity despite disclosure.
    sidebar.locator('.zone-item').first.click();ck('zone-select',sidebar.locator('.zone-item').first.get_attribute('aria-current')=='true')
    after=pack('ui-noop')
    for ext in before:ck('disclosure-noop-export-'+ext,before[ext].read_bytes()==after[ext].read_bytes())
    ensure(True);new_name='QA 基本情報変更 '+original['project']['name'];name.fill(new_name);name.press('Tab');page.wait_for_timeout(180)
    named=read('name-edited');expected=json.loads(json.dumps(original));expected['project']['name']=new_name;ck('name-only-change',named==expected)
    undo('元に戻す');ck('name-undo-exact',read('name-undo')==original);undo('やり直す');ck('name-redo-exact',read('name-redo')==named)
    left();current_identity(named,'name-after-redo')
    if args.lane=='B':ck('same-id-open-after-edit-history',opened())
    industry.select_option('cafe');page.wait_for_timeout(180);typed=read('industry-edited');expected['project']['storeType']='cafe';ck('industry-only-change',typed==expected)
    undo('元に戻す');ck('industry-undo-exact',read('industry-undo')==named);undo('やり直す');ck('industry-redo-exact',read('industry-redo')==typed)
    left();current_identity(typed,'type-after-redo');cap('03-edited')
    undo('元に戻す');undo('元に戻す');restored=pack('restored')
    for ext in before:ck('history-restored-export-'+ext,before[ext].read_bytes()==restored[ext].read_bytes())
    # Known source-produced default blank: actual import, not fabricated user record.
    empty=load(args.blank,'blank-loaded');current_identity(empty,'blank')
    if args.lane=='B':ck('default-empty-opens',opened());ensure(False);close_left(force=True);left();ck('blank-manual-close-persist',not opened())
    sidebar.locator('button[title="ゾーンを追加"]').click();expect(sidebar.locator('.zone-item')).to_have_count(1)
    if args.lane=='B':ck('same-id-zone-add-keeps-closed',not opened())
    generated=read('blank-zone-added');ck('one-zone-added',len(generated['zones'])==1 and not generated['fixtures'] and bool(generated['zones'][0]['id']));r['states']['blank-zone-added']['zones'][0]['id']='QA_NEW_ZONE'
    undo('元に戻す');ck('blank-zone-undo',read('blank-zone-undo')==empty);left()
    if args.lane=='B':ck('same-id-zone-undo-keeps-closed',not opened());ensure(True)
    cap('04-blank')
    # Different existing project without zones but genuine prior tenant metadata and fixture.
    ten=load(tenant,'tenant-loaded');current_identity(ten,'tenant')
    if args.lane=='B':ck('tenant-no-zone-still-closed',not opened())
    right('表示');btn('施設内テナント参照を表示').click();panel=page.locator('[data-role="tenant-context-panel"]');expect(panel.locator('.tenant-context-status')).to_contain_text('参考・未認証');ck('tenant-warning-maintained','法令の適合判定ではありません' in panel.inner_text());cap('05-tenant-warning');ck('tenant-no-write',read('tenant-after')==ten)
    long=load(long_input,'long-loaded');current_identity(long,'long')
    if args.lane=='B':
     ck('long-project-reset-closed',not opened());long_box=identity.locator('[data-role="project-identity-name"]').evaluate("""e=>({width:e.clientWidth,scrollWidth:e.scrollWidth,height:e.clientHeight,scrollHeight:e.scrollHeight,display:getComputedStyle(e).display,whiteSpace:getComputedStyle(e).whiteSpace})""");ck('long-name-no-clipping',long_box['width']>=1 and long_box['scrollWidth']<=long_box['width']+1 and long_box['scrollHeight']<=long_box['height']+1 and long_box['display']!='none',long_box)
    cap('06-long-name')
    lock=load(locked,'locked-loaded');current_identity(lock,'locked')
    ck('level-lock-warning',sidebar.get_by_role('status').filter(has_text='この階はロック中です').is_visible())
    ensure(True);ck('lock-inputs-disabled',name.is_disabled() and industry.is_disabled());cap('07-locked');ck('locked-no-write',read('locked-after')==lock)
    again=load(nkb,'nkb-return');current_identity(again,'returned')
    if args.lane=='B':ck('different-id-return-resets-closed',not opened())
    close_left();close_right();page.locator('button[data-group-value=viewing]').click();left()
    ck('viewing-warning',sidebar.get_by_role('status').filter(has_text='閲覧モード中です').is_visible());ensure(True);ck('viewing-inputs-disabled',name.is_disabled() and industry.is_disabled());cap('08-viewing')
    close_left();close_right();page.locator('button[data-group-value=editing]').click();ck('viewing-no-write',read('viewing-after')==again)
    if base:
     br=base['runs'][str(w)];ck('all-cross-states-exact',br['states']==r['states'])
     for tag in ['before','ui-noop','restored']:
      for ext in before:ck('cross-normal-byte-'+tag+'.'+ext,r['exports'][tag+'.'+ext]==br['exports'][tag+'.'+ext])
    ck('no-WebGL',page.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0);ck('no-page-errors',not r['errors'])
   except Exception as e:r['errors'].append(str(e));r['traceback']=traceback.format_exc();cap('HOLD')
   finally:ctx.close();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 finally:b.close();srv.shutdown();srv.server_close()
report['pass']=len(report['runs'])==len(args.widths)and all(not r['errors']and all(r['checks'].values())for r in report['runs'].values())
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(json.dumps({'pass':report['pass'],'checks':sum(len(r['checks'])for r in report['runs'].values()),'errors':{k:r['errors']for k,r in report['runs'].items()if r['errors']}},ensure_ascii=False));raise SystemExit(0 if report['pass']else 1)
