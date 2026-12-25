"""RCS footer-only public actual A0/B/A1. Existing level tab pointer defect is outside scope; use native keyboard, never force clicks. No WebGL."""
import argparse,copy,hashlib,json,re,threading,http.server,socketserver,functools,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
a=argparse.ArgumentParser();a.add_argument('dist',type=Path);a.add_argument('--source-root',type=Path,required=True);a.add_argument('--expected-build',required=True);a.add_argument('--lane',choices=['A0','B','A1'],required=True);a.add_argument('--baseline-receipt',type=Path);a.add_argument('--out',type=Path,required=True);a.add_argument('--widths',nargs='+',choices=[1440,1281,390,320],type=int,default=[1440,1281,390,320]);args=a.parse_args()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
baseline_build='79ddfd62f5b0d0c910010e9a3c5a08e9b36fb31d848ee1f50addf6414b600378'
assert sha(args.dist/'index.html')==args.expected_build
if args.lane!='B':assert args.expected_build==baseline_build
pins={"src/App.tsx":["72e6953e6968b2144e30cfc8f258abd42d0962a23752ec53f0f14480e927c8e7","30328431457b41c87b92999c3bfa96ead3d121f93660a42d1a7e3031e1666b0d"],"src/styles.css":["347652927226b94887039af6341d9e712dad402e88e96fa73fd7b121c17f8ea2","6e670b4ad19deafff755938221904e0bf38dc258cc38b6d34aaf203cb9a9d3f4"]}
assert all(sha(args.source_root/f)==v[1 if args.lane=='B' else 0] for f,v in pins.items())
source=Path('/workspace/scratch/ccdb7c42ce26/level-attributes-stage-proof/A0/synthetic-multi-level.json');assert sha(source)=='6a5a7ce881c4d5676a66b906470b9cfc1d820bb74470cea7c592f286975cfb9e'
def canon(p):j=json.loads(p.read_text());j.pop('updatedAt',None);return j
original=canon(source);levels=original['levels'];assert len(levels)==2 and levels[1]['name'].startswith('長い階名・LongLevelNameWithoutSpaces')
out=args.out.resolve();out.mkdir(parents=True,exist_ok=False)
report={'scope':'footer level-name containment only; baseline diagnostic not prior level tab PASS','clock':'2026-12-25T13:35:00.000Z','lane':args.lane,'build':args.expected_build,'inputSha':sha(source),'widths':args.widths,'runs':{}}
base=json.loads(args.baseline_receipt.read_text())if args.baseline_receipt else None
if args.lane!='A0':assert base and base['build']==baseline_build and base['lane']=='A0' and base['diagnosticComplete'] and all(base[k]==report[k] for k in ('clock','inputSha','widths'))
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(args.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
inspect_js="""e=>{
 const rect=q=>{const r=q.getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height}};
 const visible=q=>q&&q.getClientRects().length&&getComputedStyle(q).display!=='none'&&getComputedStyle(q).visibility!=='hidden';
 const box=q=>({rect:rect(q),text:q.textContent,clientWidth:q.clientWidth,scrollWidth:q.scrollWidth,clientHeight:q.clientHeight,scrollHeight:q.scrollHeight,overflow:getComputedStyle(q).overflow,textOverflow:getComputedStyle(q).textOverflow});
 const area=e.querySelector('.status-area'),variant=[...area.children].find(visible),score=e.querySelector('.score');
 const name=variant.querySelector('.status-level-name'),values=variant.querySelector('.status-area-values');
 const visibleChildren=[...e.children].filter(visible).map(q=>({className:q.className,...box(q)}));
 const aria=e.querySelector('.score .sr-only'),scope=e.querySelector('.score [aria-hidden=true]');
 return {footer:box(e),docWidth:document.documentElement.scrollWidth,viewportWidth:innerWidth,variantClass:variant.className,area:box(variant),name:name?{...box(name),title:name.title}:null,values:values?box(values):null,score:{...box(score),title:score.title,scopeVisual:scope?.textContent??null,scopeAccessible:aria?.textContent??null},children:visibleChildren};
}"""
with sync_playwright()as pw:
 browser=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
 try:
  for w in args.widths:
   h={1440:900,1281:900,390:844,320:720}[w];mobile=w<=480;sub=out/str(w);sub.mkdir();r={'checks':{},'layoutChecks':{},'errors':[],'metrics':{},'semantic':{},'exports':{}};report['runs'][str(w)]=r
   ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=mobile,has_touch=mobile,accept_downloads=True,reduced_motion='reduce');page=ctx.new_page();page.clock.set_fixed_time(report['clock']);page.set_default_timeout(25000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
   footer=page.locator('footer.status-bar');score=footer.locator('.score');tabs=page.get_by_role('tablist',name='編集する階',exact=True)
   def ck(k,v):r['checks'][k]=bool(v);assert v,k
   def layout(k,v):r['layoutChecks'][k]=bool(v) # collect all actual widths, never weaken gate
   def btn(n):return page.get_by_role('button',name=n,exact=True)
   def right(tab):
    q=page.get_by_role('dialog',name='プロジェクト条件とゾーン',exact=True)
    if q.count()and q.is_visible():q.get_by_role('button',name='条件パネルを閉じる',exact=True).click()
    q=btn('編集パネルを開く')
    if q.count()and q.is_visible():q.click()
    page.get_by_role('tab',name=tab,exact=True).click()
   def close_right():
    if mobile:
     q=page.locator('.right-panel[role="dialog"]')
     if q.count()and q.is_visible():q.get_by_role('button',name='編集パネルを閉じる',exact=True).click()
     q.wait_for(state='hidden');page.locator('.panel-scrim').wait_for(state='hidden')
   def save(label,filename):
    right('出力')
    with page.expect_download(timeout=60000)as dl:page.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
    f=sub/filename;dl.value.save_as(str(f));r['exports'][filename]={'sha':sha(f),'bytes':f.stat().st_size};return f
   def normal(tag):return {ext:save(label,tag+'.'+ext)for label,ext in [('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv'),('面積表CSV','zones.csv')]}
   def level(index):
    right('表示');t=tabs.get_by_role('tab');sel=t.evaluate_all("(es)=>es.findIndex(e=>e.getAttribute('aria-selected')==='true')");t.nth(sel).focus();t.nth(sel).press('Home'if index==0 else 'End');expect(t.nth(index)).to_have_attribute('aria-selected','true');ck('selected-level-'+str(index)+'-'+str(len(r['metrics'])),t.nth(index).evaluate("e=>document.activeElement===e&&e.tabIndex===0"));close_right()
   def scope(kind):
    right('指標');b=btn('現在階'if kind=='active'else '全館');b.click();expect(b).to_have_attribute('aria-pressed','true');close_right();page.wait_for_timeout(300)
   def measure(tag,index,scope_kind,lock=False,view=False):
    close_right();expect(footer).not_to_have_attribute('inert','');expect(score).not_to_contain_text('検証更新中…');page.wait_for_timeout(300)
    m=footer.evaluate(inspect_js);r['metrics'][tag]=m
    name=levels[index]['name'];q=m['area']['text'];s=m['score']['text'];title=m['score']['title']
    ck(tag+'-area-name-full-dom',q.startswith(name+' · '))
    am=q[len(name):];score_match=re.search(r'計画検証スコア (\d+)',s);ck(tag+'-score-value',score_match is not None)
    ck(tag+'-description',title=='計画の検証スコアです。施工・個別機器の取付適合を保証するものではありません。')
    expected_scope='現在階: '+name if scope_kind=='active'else '全館'
    if args.lane=='B':
     ck(tag+'-name-title-full',m['name']['title']==name==m['name']['text'])
     ck(tag+'-values-only',m['values']['text']==am)
     ck(tag+'-scope-exact', (m['score']['scopeVisual']=='現在階' and m['score']['scopeAccessible']==expected_scope) if scope_kind=='active' else (m['score']['scopeVisual']is None and s.endswith('全館')))
    else:ck(tag+'-scope-exact',s.endswith(name if scope_kind=='active'else '全館'))
    states=[x['text']for x in m['children']if 'workspace-state'in x['className']]
    ck(tag+'-lock-state',any('階ロック'in x for x in states)==lock);ck(tag+'-view-state',any('閲覧'in x for x in states)==view)
    semantic={'area':am,'score':int(score_match.group(1)),'scope':expected_scope,'title':title,'scoreClass':next(x['className']for x in m['children']if 'score'in x['className'].split()),'states':states,'counts':next((x['text']for x in m['children']if x['className']=='status-counts'),None)}
    r['semantic'][tag]=semantic
    if base:ck(tag+'-cross-semantic',semantic==base['runs'][str(w)]['semantic'][tag])
    box=m['footer']['rect']
    layout(tag+'-fixed-height',box['height']==(32 if mobile else 30));layout(tag+'-no-body-overflow',m['docWidth']<=m['viewportWidth'])
    layout(tag+'-no-footer-overflow',m['footer']['scrollWidth']<=m['footer']['clientWidth'] and m['footer']['scrollHeight']<=m['footer']['clientHeight'])
    layout(tag+'-children-contained',all(x['rect']['left']>=box['left'] and x['rect']['right']<=box['right'] and x['rect']['top']>=box['top'] and x['rect']['bottom']<=box['bottom'] for x in m['children']))
    if args.lane=='B':
     n=m['name'];v=m['values'];layout(tag+'-name-single-line-ellipsis',n['overflow']=='hidden' and n['textOverflow']=='ellipsis' and n['clientWidth']>=11 and n['rect']['right']<=v['rect']['left'])
     layout(tag+'-name-only-truncated',n['scrollWidth']>n['clientWidth'] if index==1 else n['scrollWidth']<=n['clientWidth'])
     layout(tag+'-values-visible',v['scrollWidth']<=v['clientWidth'] and v['clientHeight']>=11 and v['rect']['right']<=box['right'] and v['rect']['top']>=box['top'] and v['rect']['bottom']<=box['bottom'])
     layout(tag+'-score-states-unclipped',all(x['scrollWidth']<=x['clientWidth'] and x['scrollHeight']<=x['clientHeight'] and x['textOverflow']!='ellipsis' for x in m['children']if 'score' in x['className'].split() or 'workspace-state'in x['className']))
    page.screenshot(path=str(sub/(tag+'.png')));footer.screenshot(path=str(sub/(tag+'-footer.png')))
   try:
    page.goto('http://127.0.0.1:'+str(srv.server_address[1]));close_right();page.locator('button[data-group-value=plan]').click();right('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(source));btn('読み込んで置き換える').click()
    ck('load-exact',canon(save('JSON プロジェクト保存','loaded.json'))==original);level(0);scope('active');before=normal('before');measure('short-active',0,'active')
    level(1);measure('long-active',1,'active');scope('building');measure('long-building',1,'building');scope('active')
    right('表示');check=page.locator('#active-level-panel').get_by_role('checkbox');check.check();close_right();locked=copy.deepcopy(original);locked['levels'][1]['locked']=True;ck('only-lock-edit',canon(save('JSON プロジェクト保存','locked.json'))==locked);measure('long-locked',1,'active',lock=True)
    page.locator('button[data-group-value=viewing]').click();expect(page.locator('button[data-group-value=viewing]')).to_have_attribute('aria-pressed','true');measure('long-locked-viewing',1,'active',lock=True,view=True)
    page.locator('button[data-group-value=editing]').click();expect(page.locator('button[data-group-value=editing]')).to_have_attribute('aria-pressed','true');btn('元に戻す').click();ck('undo-lock-exact',canon(save('JSON プロジェクト保存','undo.json'))==original)
    measure('long-after-undo',1,'active');level(0);measure('short-restored',0,'active');after=normal('after')
    for ext in before:ck('raw-output-exact-'+ext,before[ext].read_bytes()==after[ext].read_bytes())
    if base:
     for n,entry in r['exports'].items():ck('cross-'+n,entry==base['runs'][str(w)]['exports'][n])
    ck('no-webgl',page.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0);ck('no-page-errors',not r['errors'])
   except Exception as e:r['errors'].append(str(e));r['traceback']=traceback.format_exc();page.screenshot(path=str(sub/'HOLD.png'))
   finally:ctx.close();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 finally:browser.close();srv.shutdown();srv.server_close()
report['diagnosticComplete']=len(report['runs'])==len(args.widths) and all(not r['errors']and all(r['checks'].values())for r in report['runs'].values())
report['pass']=args.lane=='B' and report['diagnosticComplete']and all(all(r['layoutChecks'].values())for r in report['runs'].values())
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(json.dumps({'diagnosticComplete':report['diagnosticComplete'],'pass':report['pass'],'layoutFailures':{w:[k for k,v in r['layoutChecks'].items()if not v]for w,r in report['runs'].items()},'errors':{w:r['errors']for w,r in report['runs'].items()}},ensure_ascii=False));raise SystemExit(0 if (report['pass'] if args.lane=='B'else report['diagnosticComplete'])else 2)
