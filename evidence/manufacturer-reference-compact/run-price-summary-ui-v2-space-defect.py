"""Public 2D manufacturer reference summary A/B, independently frozen data and local visual hierarchy."""
import argparse,hashlib,json,re,threading,http.server,socketserver,functools,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
p=argparse.ArgumentParser();p.add_argument('dist',type=Path);p.add_argument('--source-root',type=Path,required=True);p.add_argument('--expected-build',required=True);p.add_argument('--source-manifest',type=Path,required=True);p.add_argument('--fixture-pins',type=Path,required=True);p.add_argument('--lane',choices=['A0','B'],required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--widths',nargs='+',choices=[1440,1281,390,320],type=int,default=[1440,1281,390,320]);p.add_argument('--cases',nargs='+',choices=['unknown-zero','known-zero','nonzero','multi-level'],default=['unknown-zero','known-zero','nonzero','multi-level']);a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
assert sha(a.dist/'index.html')==a.expected_build and a.dist.resolve()==(a.source_root/'dist').resolve()
manifest=json.loads(a.source_manifest.read_text())
fixed={'src/components/MetricsPanel.tsx':('bf5ef786c5c821659fb4350315f8562adb9c4103f330cb376e76f2453ffdd00b','6b7a70ff822b53962cc01dd04b8e7a22d209d3e9f6d2ff049b57e978b10a2ec3'),'src/components/ManufacturerReferenceBudgetSummary.css':(None,'a08b09ec0506dd3cfea1684a46624a8fbb88ad4abbe210f605e292313253c22b'),'src/components/ManufacturerReferenceBudgetSummary.test.tsx':(None,'a999a5a2404b001194cb66b4e1e46ab0cf506cb33d45173d44bab834cadf19d3'),'src/components/ManufacturerReferenceBudgetSummary.tsx':(None,'381edea974d9aaf8c2022c72354192a1b3e2c75e8267cbe5202603e3980dd957')}
assert {x['path']:(x['preSha256'],x['postSha256'])for x in manifest['paths']}==fixed
if a.lane=='A0':assert a.expected_build==manifest['baseDistSha256']
for f,(pre,post)in fixed.items():
 wanted=post if a.lane=='B'else pre
 path=a.source_root/f
 assert (sha(path)if path.exists()else None)==wanted
W=Path('/workspace/scratch/ccdb7c42ce26')
pins=json.loads(a.fixture_pins.read_text())['sources']
# The four repository-independent source pins cannot be adjusted by a manifest.
fixture_sha={'unknown-zero':'ed9b459d5503893a2f56e8cd7794c83ba0507bc612bc5748c24561cdf378a30f','known-zero':'70f9c2aad4bb54dfb5b64cb143df36355c340cf250d20fca8bbe512896fcee0e','nonzero':'003da4509406b75bdf4cbfc8af1a341217752253d9bb689935f26c8fbcc613d3','multi-level':'00204b4aaaeec8716b25a79a36459336658f01f8a17bef2bd241ced71d16425d'}
expected={'unknown-zero':([63,0,63,0,0,0],None),'known-zero':([65,2,63,0,0,0],1834000),'nonzero':([64,0,63,1,0,1],None)}
for k,h in fixture_sha.items():assert pins[k]['sha256']==h and sha(W/pins[k]['path'])==h
for k,(counts,total)in expected.items():assert pins[k]['expectedCounts']==counts and pins[k]['expectedSubtotal']==total
def canon(f):d=json.loads(f.read_text());d.pop('updatedAt',None);return d
out=a.out.resolve();out.mkdir(parents=True,exist_ok=False)
report={'scope':'separate baseline Space keyboard defect audit and candidate correction plus local summary; prior A0 strict HOLD retained; no whole viewport, 3D, GPU or engineering certification','lane':a.lane,'build':a.expected_build,'baseBuild':manifest['baseDistSha256'],'clock':'2026-12-25T13:35:00.000Z','inputSha':fixture_sha,'widths':a.widths,'cases':a.cases,'runs':{}}
note='税抜の公表参考単価。税・送料・組立／施工・値引・在庫・見積未確認。現行価格保証なし。登録範囲概算との合算不可。'
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright()as pw:
 browser=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
 try:
  for w in a.widths:
   h={1440:900,1281:900,390:844,320:720}[w];mobile=w<=480;report['runs'][str(w)]={}
   for case in a.cases:
    sub=out/str(w)/case;sub.mkdir(parents=True);r={'checks':{},'errors':[],'metrics':{},'exports':{}};report['runs'][str(w)][case]=r
    ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=mobile,has_touch=mobile,accept_downloads=True,reduced_motion='reduce');page=ctx.new_page();page.clock.set_fixed_time(report['clock']);page.set_default_timeout(25000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
    body=page.locator('#right-tabpanel');panel=body.locator('.metrics');card=panel.locator('[data-role=manufacturer-reference-budget]');subtotal=card.locator('[data-role=manufacturer-reference-subtotal]');detail=card.locator('details');summary=detail.locator('summary')
    def ck(k,v,d=None):
     r['checks'][k]=bool(v)
     assert v,(k,d)
    def btn(s):return page.get_by_role('button',name=s,exact=True)
    def right(tab):
     q=page.get_by_role('dialog',name='プロジェクト条件とゾーン',exact=True)
     if q.count()and q.is_visible():q.get_by_role('button',name='条件パネルを閉じる',exact=True).click()
     q=btn('編集パネルを開く')
     if q.count()and q.is_visible():q.click()
     page.get_by_role('tab',name=tab,exact=True).click()
    def close_right():
     if mobile:
      q=page.locator('.right-panel[role="dialog"]')
      if q.count()and q.is_visible():q.get_by_role('button',name='編集パネルを閉じる',exact=True).click();q.wait_for(state='hidden')
    def scroll_to(target):
     # Actual trusted wheel events to bring the chosen local control into view.
     for _ in range(10):
      m=target.evaluate("""e=>{const p=document.querySelector('#right-tabpanel'),r=e.getBoundingClientRect(),b=p.getBoundingClientRect();return {top:r.top,bottom:r.bottom,pTop:b.top,pBottom:b.bottom,pX:b.x,pW:b.width,pH:b.height,scroll:p.scrollTop,max:p.scrollHeight-p.clientHeight,scrollLeft:p.scrollLeft}}""")
      if m['top']>=m['pTop'] and m['bottom']<=m['pBottom']:break
      delta=m['top']-m['pTop']-8 if m['top']<m['pTop'] else m['bottom']-m['pBottom']+8
      desired=max(0,min(m['max'],m['scroll']+delta));delta=round(desired-m['scroll'])
      if not delta:break
      page.mouse.move(m['pX']+m['pW']/2,m['pTop']+min(100,m['pH']/2));page.mouse.wheel(0,delta);page.wait_for_timeout(180)
     last=target.evaluate("""e=>{const p=document.querySelector('#right-tabpanel'),r=e.getBoundingClientRect(),b=p.getBoundingClientRect();return {top:r.top,bottom:r.bottom,pTop:b.top,pBottom:b.bottom,scrollLeft:p.scrollLeft}}""")
     ck('scroll-'+str(len(r['checks'])),last['top']>=last['pTop']-.5 and last['bottom']<=last['pBottom']+.5 and abs(last['scrollLeft'])<=1,last)
    def tap(q):
     scroll_to(q);b=q.bounding_box();assert b
     if mobile:page.touchscreen.tap(b['x']+b['width']/2,b['y']+b['height']/2)
     else:page.mouse.click(b['x']+b['width']/2,b['y']+b['height']/2)
    def save(label,filename):
     right('出力')
     with page.expect_download(timeout=60000)as dl:page.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
     f=sub/filename;dl.value.save_as(str(f));r['exports'][filename]={'sha256':sha(f),'bytes':f.stat().st_size};return f
    def normal(tag):return {ext:save(label,tag+'.'+ext)for label,ext in [('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv'),('面積表CSV','zones.csv'),('仕様根拠CSV','spec.csv')]}
    def cap(tag):page.screenshot(path=str(sub/(tag+'.png')),caret='initial')
    def pose():
     return page.evaluate("""()=>{const s=document.querySelector('svg.editor2d-svg'),g=s?.querySelector(':scope > g[transform]'),m=g?.getScreenCTM();return {transform:g?.getAttribute('transform'),ctm:m?[m.a,m.b,m.c,m.d,m.e,m.f]:null}}""")
    def stable_pose():
     page.wait_for_timeout(250);x=pose();page.wait_for_timeout(250);y=pose();ck('pose-stable-'+str(len(r['checks'])),x==y and y['ctm']is not None);return y
    def parse_counts():
     text=card.text_content()
     pats=[r'新設配置\s*(\d+)件',r'価格資料一致\s*(\d+)台',r'メーカー価格未確認\s*(\d+)件',r'参照条件外\s*(\d+)件',r'重複ID除外\s*(\d+)件',r'既設・撤去除外\s*(\d+)件']
     return [int(re.search(p,text).group(1))for p in pats]
    def capture_data():
     return card.evaluate("""m=>{const p=m.closest('.metrics'),b=document.querySelector('#right-tabpanel'),s=m.querySelector('[data-role=manufacturer-reference-subtotal]'),r=m.getBoundingClientRect(),sr=s.getBoundingClientRect(),table=m.querySelector('table'),summary=m.querySelector('summary'),note=m.querySelector('p.hint'),cs=m.querySelector('.manufacturer-reference-counts'),ex=m.querySelector('[data-role=manufacturer-reference-exclusions]'),zero=ex?.querySelector('span[aria-hidden=true]'),pars=[...m.querySelectorAll(':scope > p')];const visibleCounts=cs?Array.from(cs.querySelectorAll('span')).map(x=>x.textContent).join('')+(zero?zero.textContent:ex.textContent):pars.slice(0,2).map(x=>x.textContent).join('');return {subtotal:s.textContent,note:note.textContent,noteVisible:!!note.getClientRects().length,tableHtml:table?.outerHTML||null,summaryAccessible:summary?(summary.getAttribute('aria-label')||summary.textContent.trim()):null,summaryRect:summary?{width:summary.getBoundingClientRect().width,height:summary.getBoundingClientRect().height}:null,zeroVisible:zero?.textContent||null,zeroFull:ex?.querySelector('.sr-only')?.textContent||null,rawExclusions:ex?.textContent||pars[1]?.textContent,visibleCountChars:Array.from(visibleCounts).length,relativeSubtotalTop:sr.top-r.top,cardHeight:r.height,panelScrollWidth:b.scrollWidth,panelClientWidth:b.clientWidth,other:{stats:[...p.querySelectorAll('.stat-tile')].map(e=>e.textContent),estimate:p.querySelector('[data-role=fixture-estimate-disclosure]')?.outerHTML||null,meta:p.querySelector('.meta-row')?.textContent,area:p.querySelector('.area-legend')?.textContent,equipment:[...p.querySelectorAll('.analysis-summary')].filter(e=>e!==m).map(e=>e.textContent),costNote:[...p.querySelectorAll('p.hint')].filter(e=>e.textContent.includes('撤去費')).map(e=>e.textContent)}}}""")
    def scope_run(scope_label,kind,original):
     q=panel.get_by_role('group',name='指標の集計範囲を選択').get_by_role('button',name=scope_label,exact=True);q.click();expect(q).to_have_attribute('aria-pressed','true')
     expected_new=expected[case][0][0]if case in expected else len([f for f in original['fixtures']if f.get('phase','new')=='new' and (kind=='building' or f['levelId']==original['levels'][0]['id'])])
     page.wait_for_function("""n=>{const m=document.querySelector('[data-role=manufacturer-reference-budget]');return m&&m.textContent.replace(/\\s+/g,'').includes('新設配置'+n+'件')}""",arg=expected_new)
     page.wait_for_timeout(300)
     data=capture_data();counts=parse_counts();data['counts']=counts
     ck(kind+'-count-settled',counts[0]==expected_new)
     if case in expected:
      counts_wanted,price=expected[case];ck(kind+'-exact-six-counts',counts==counts_wanted,counts)
      label='—（資料一致単価なし）'if price is None else f'{price:,}円';ck(kind+'-exact-subtotal',data['subtotal']==label,data['subtotal'])
     ck(kind+'-full-caveat',data['note']==note and data['noteVisible'])
     ck(kind+'-no-horizontal-overflow',data['panelScrollWidth']<=data['panelClientWidth']+1)
     if a.lane=='B':
      if counts[3:]==[0,0,0]:ck(kind+'-zero-visible',data['zeroVisible']=='除外なし（参照条件外・重複ID・既設／撤去）'and data['zeroFull']=='参照条件外 0件 / 重複ID除外 0件 / 既設・撤去除外 0件')
      else:ck(kind+'-nonzero-all-visible',data['zeroVisible']is None and data['zeroFull']is None and data['rawExclusions']==f'参照条件外 {counts[3]}件 / 重複ID除外 {counts[4]}件 / 既設・撤去除外 {counts[5]}件')
     scroll_to(card.locator(':scope > strong').first);cap(kind+'-default')
     if detail.count():
      ck(kind+'-detail-native-default-closed',detail.get_attribute('open')is None and data['summaryAccessible']=='SKU別の参考価格・出典')
      if a.lane=='B':ck(kind+'-summary44',data['summaryRect']['height']>=44 and data['summaryRect']['width']>=44)
      scroll_to(summary);pre=stable_pose();summary.focus();summary.press('Enter');expect(detail).to_have_attribute('open','');expect(detail.locator('table')).to_be_visible()
      ck(kind+'-open-price-table-exact',detail.locator('table').evaluate('e=>e.outerHTML')==data['tableHtml'])
      scroll_to(detail.locator('table tbody tr').first);cap(kind+'-detail-open')
      # Separate baseline defect reproduction, not retroactive success of the
      # prior strict A0. Observe real focused summary and final event default
      # prevention, which distinguishes the existing window Space-pan handler.
      scroll_to(summary);summary.focus();ck(kind+'-space-focused',summary.evaluate('e=>document.activeElement===e'))
      page.evaluate("""()=>{window.qaPriceSpace=null;const f=e=>{if(e.code!=='Space')return;window.removeEventListener('keydown',f,true);const target=e.target?.tagName;const trusted=e.isTrusted;setTimeout(()=>{window.qaPriceSpace={trusted,target,code:e.code,defaultPrevented:e.defaultPrevented}},0)};window.addEventListener('keydown',f,true)}""")
      page.keyboard.press('Space');page.wait_for_function('window.qaPriceSpace!==null');space=page.evaluate('window.qaPriceSpace');page.wait_for_timeout(150)
      space['detailsOpen']=detail.get_attribute('open')is not None;data['spaceKeyboardObservation']=space
      ck(kind+'-trusted-space-summary-target',space['trusted']and space['target']=='SUMMARY'and space['code']=='Space')
      if a.lane=='A0':
       ck(kind+'-baseline-space-defect-observed',space['defaultPrevented']and space['detailsOpen'])
       # Recovery only for this baseline reference transaction. No keyboard
       # success claim for A0; candidate Space must close without recovery.
       summary.focus();summary.press('Enter');expect(detail).not_to_have_attribute('open','')
      else:
       ck(kind+'-candidate-space-not-intercepted',not space['defaultPrevented']and not space['detailsOpen'])
       expect(detail).not_to_have_attribute('open','')
       summary.focus();summary.press('Enter');expect(detail).to_have_attribute('open','')
       summary.press('Enter');expect(detail).not_to_have_attribute('open','')
       ck(kind+'-candidate-Enter-open-close',True)
      tap(summary);expect(detail).to_have_attribute('open','');tap(summary);expect(detail).not_to_have_attribute('open','')
      ck(kind+'-detail-camera-exact',stable_pose()==pre)
     scroll_to(card.locator('p.hint'));cap(kind+'-caveat')
     r['metrics'][kind]=data
    try:
     original=canon(W/pins[case]['path'])
     page.goto('http://127.0.0.1:'+str(srv.server_address[1]));close_right();page.locator('button[data-group-value=plan]').click()
     right('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(W/pins[case]['path']));btn('読み込んで置き換える').click();right('指標');card.wait_for(state='visible');cap('natural')
     before=normal('before');ck('load-json-exact',canon(before['json'])==original)
     right('指標');scope_run('現在階','active',original);scope_run('全館','building',original)
     panel.get_by_role('group',name='指標の集計範囲を選択').get_by_role('button',name='現在階',exact=True).click()
     after=normal('after');ck('normal-json-exact',canon(after['json'])==original)
     for ext in before:ck('normal-output-exact-'+ext,before[ext].read_bytes()==after[ext].read_bytes())
     ck('no-webgl',page.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0);ck('no-errors',not r['errors'])
    except Exception as e:r['errors'].append(str(e));r['traceback']=traceback.format_exc();cap('HOLD')
    finally:ctx.close();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 finally:browser.close();srv.shutdown();srv.server_close()
complete=len(report['runs'])==len(a.widths) and all(len(cs)==len(a.cases) and all(not r['errors']and all(r['checks'].values())for r in cs.values())for cs in report['runs'].values())
observed=any('spaceKeyboardObservation'in m for cs in report['runs'].values()for r in cs.values()for m in r['metrics'].values())
report['outcome']=('STRICT_LOCAL_PRICE_UI_PASS'if a.lane=='B' else ('BASELINE_REFERENCE_WITH_SPACE_DEFECT'if observed else 'BASELINE_REFERENCE_OBSERVED'))if complete else'HOLD'
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(report['outcome'],{w:{k:v['errors']for k,v in cs.items()}for w,cs in report['runs'].items()});raise SystemExit(0 if report['outcome']!='HOLD'else 2)
