"""Catalog identity display actual 2D A/B. Exact same app/input; positive literal
model-in-name and negative real catalog prefix siblings. No WebGL or product mutations.
Only temporary test placement; Undo/Redo and exact no-op normal exports."""
import argparse,hashlib,json,re,threading,http.server,socketserver,functools,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright
a=argparse.ArgumentParser();a.add_argument('dist',type=Path);a.add_argument('--expected-build',required=True);a.add_argument('--lane',choices=['A0','B'],required=True);a.add_argument('--baseline-receipt',type=Path);a.add_argument('--out',type=Path,required=True);a.add_argument('--widths',nargs='+',type=int,choices=[1440,390,320],default=[1440,390,320]);args=a.parse_args()
out=args.out.resolve();out.mkdir(parents=True,exist_ok=False)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(args.dist/'index.html')==args.expected_build==('ae3ff628ea42417d98800b625092abd2ad5ff77eea3cb312189936d88367065b' if args.lane=='A0' else 'c44c66785f5285cd7995c0237898a8480b1f09700aa1abe4e9baf802dc726e44')
source=Path('/tmp/nkb120-drawing-candidate/actual-2d-p3i-v3/loaded.json');assert sha(source)=='e5e58e0f5fb2c102c5056fc69f12846f1d1f44035853aa361e84e67166042ca7';doc=json.loads(source.read_text());assert doc['project']['id']=='business-sample-bakery-nkb120-display-trial' and len(doc['fixtures'])==11 and len(doc['zones'])==4
queries={
 'MIH-02C':{'maruzen-mih02c-raised135-static':True},
 'TRE-WT-150NB':{'tanico-tre-wt150nb':True},
 'BS2-096':{'maruzen-bs2096-bg950':True},
 'FRBC121E':{'fujimak-frbc121e':False,'fujimak-frbc121eb-closed':True},
 'BSM1-126R':{'maruzen-bsm1-126r':False,'maruzen-bsm1-126rn':False,'maruzen-bsm1-126r-bg950':True},
 'QT-300':{'toshibatec-qt300':False,'toshibatec-qt300-15-white-max419':True},
 'マルゼン':{'maruzen-mih02c-raised135-static':True,'maruzen-bsm1-126r':False},
}
preset='maruzen-mbrc620'
report={'scope':'Actual Chromium 2D catalog only; no GPU/native device/Windows/IME/installation certification. Exact existing product labels/IDs/warnings, no new UI actions.','lane':args.lane,'build':args.expected_build,'widths':args.widths,'sourceSha':sha(source),'clock':'2026-12-25T13:35:00.000Z','queries':queries,'runs':{},'pass':False}
base=json.loads(args.baseline_receipt.read_text())if args.baseline_receipt else None
if args.lane=='B':assert base and base['pass'] and all(base[k]==report[k]for k in ('widths','sourceSha','clock','queries'))
def canon(p):d=json.loads(p.read_text());d.pop('updatedAt',None);return d
def normalize_added(old,new):
 oldids={f['id']:f for f in old['fixtures']};newids={f['id']:f for f in new['fixtures']}
 delta=set(newids)-set(oldids);assert len(delta)==1 and all(newids[k]==v for k,v in oldids.items())
 f=newids[next(iter(delta))];assert f['assetPresetId']==preset and f['placementMode']=='floor' and f['fixtureTypeId']=='type_'+f['id']
 mp={f['id']:'QA_NEW_FIXTURE',f['fixtureTypeId']:'QA_NEW_TYPE'}
 def norm(x):
  if isinstance(x,str):return mp.get(x,x)
  if isinstance(x,list):return [norm(v)for v in x]
  if isinstance(x,dict):return {k:norm(v)for k,v in x.items()}
  return x
 return norm(new)
def exact_duplicate(label,model):
 if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9 ._/#-]+[A-Za-z0-9]',model)or not re.search(r'[0-9]',model):return False
 sep=r'[\s()（）\[\]【】、，,:：・]'
 return bool(re.search(r'(?:^|'+sep+r')'+re.escape(model)+r'(?:$|'+sep+r')',label))
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(args.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright()as pw:
 b=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
 try:
  for w in args.widths:
   h={1440:900,390:844,320:720}[w];sub=out/str(w);sub.mkdir();r={'checks':{},'queries':{},'errors':[],'exports':{},'metrics':{}};report['runs'][str(w)]=r
   ctx=b.new_context(viewport={'width':w,'height':h},accept_downloads=True);page=ctx.new_page();page.clock.set_fixed_time(report['clock']);page.set_default_timeout(20000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
   body=page.locator('#right-tabpanel');library=page.locator('.asset-library-block');svg=page.locator('.editor2d-svg');search=page.get_by_role('searchbox',name='実寸プリセットを検索',exact=True);results=page.locator('#asset-preset-results')
   def ck(k,v,d=None):
    r['checks'][k]=bool(v)
    if d is not None:r['metrics'][k]=d
    assert v,(k,d)
   def btn(s):return page.get_by_role('button',name=s,exact=True)
   def right(tab):
    q=page.get_by_role('dialog',name='プロジェクト条件とゾーン',exact=True)
    if q.count()and q.is_visible():q.get_by_role('button',name='条件パネルを閉じる',exact=True).click()
    q=btn('編集パネルを開く')
    if q.count()and q.is_visible():q.click()
    page.get_by_role('tab',name=tab,exact=True).click()
   def close_right():
    if w<1280:
     drawer=page.locator('.right-panel[role="dialog"]')
     if drawer.count()and drawer.is_visible():drawer.get_by_role('button',name='編集パネルを閉じる',exact=True).click()
     drawer.wait_for(state='hidden');page.locator('.panel-scrim').wait_for(state='hidden')
   def save(label,name):
    right('出力')
    with page.expect_download(timeout=45000)as e:page.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
    p=sub/name;e.value.save_as(str(p));r['exports'][name]={'sha':sha(p),'bytes':p.stat().st_size};return p
   def normal(prefix):return {ext:save(label,prefix+'.'+ext)for label,ext in [('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv')]}
   def open_search(mode='編集'):
    right(mode);library.locator(':scope > details > summary').first.focus();page.keyboard.press('/');search.wait_for(state='visible');ck('slash-focus-'+str(len(r['checks'])),search.evaluate('e=>document.activeElement===e'))
   def query(q):search.fill(q);results.locator('[data-asset-preset]').first.wait_for(state='visible')
   def snap(name,loc=None):
    if loc:loc.scroll_into_view_if_needed()
    page.wait_for_timeout(120);page.screenshot(path=str(sub/(name+'.png')))
   def history(key):close_right();svg.focus();page.keyboard.press(key);page.wait_for_timeout(120)
   def measure():
    return results.evaluate("""r=>{
     const box=e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height,right:b.right,bottom:b.bottom}};
     const all=[...r.querySelectorAll('[data-asset-preset]')].map(e=>{
      const n=e.querySelector('.asset-preset-name'),m=e.querySelector('.asset-preset-model'),s=e.querySelector('.asset-preset-size'),v=e.querySelector('.asset-availability');
      return {id:e.dataset.assetPreset,availability:e.dataset.assetAvailability,label:n.innerText,metadata:m.innerText,identityTitle:m.title,compact:m.dataset.catalogModelInName==='true',dimensions:s.innerText,status:v.innerText,statusTitle:v.title,aria:e.getAttribute('aria-label'),title:e.title,disabled:e.disabled,tabIndex:e.tabIndex,rect:box(e),nameRect:box(n),makerRect:box(m),sizeRect:box(s),statusRect:box(v),modelHtml:m.outerHTML,overflow:e.scrollWidth>e.clientWidth+1||n.scrollWidth>n.clientWidth+1||m.scrollWidth>m.clientWidth+1||s.scrollWidth>s.clientWidth+1};
     });
     return {rows:all,count:document.querySelector('#asset-result-count').innerText,scope:document.querySelector('#asset-catalog-scope').innerText,rect:box(r),scrollWidth:r.scrollWidth,clientWidth:r.clientWidth};
    }""")
   try:
    page.goto('http://127.0.0.1:'+str(srv.server_address[1]));right('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(source));btn('読み込んで置き換える').click();right('編集');close_right();page.locator('button[data-group-value="plan"]').click();btn('図面全体を表示').click()
    before=normal('before');d0=canon(before['json']);ck('source-exact',d0=={k:v for k,v in doc.items()if k!='updatedAt'})
    open_search()
    for j,(q,known)in enumerate(queries.items()):
     query(q);m=measure();r['queries'][q]=m;rows={x['id']:x for x in m['rows']}
     ck(q+'-known-results',set(known)<=set(rows),list(rows));ck(q+'-no-row-overflow',m['scrollWidth']<=m['clientWidth']+1 and all(not x['overflow'] and x['rect']['width']<=m['clientWidth']+1 for x in m['rows']))
     if w<1280:ck(q+'-touch44',all(x['rect']['height']>=43.5 for x in m['rows']))
     for id,x in rows.items():
      maker,model=x['identityTitle'].split(' / ',1) if ' / ' in x['identityTitle']else('',x['identityTitle'])
      # Some manufacturers contain literal ' / '; for A/B exact full title split
      # use last separator (the actual manufacturer/model pair uses that).
      maker,model=x['identityTitle'].rsplit(' / ',1)
      eligible=maker.strip()!='' and exact_duplicate(x['label'],model)
      if id in known:ck(q+':'+id+':expected-code',eligible==known[id])
      if args.lane=='A0':ck(q+':'+id+':old-metadata',x['metadata']==x['identityTitle']and not x['compact'])
      else:
       ck(q+':'+id+':expected-visible-identity',x['compact']==eligible and x['metadata']==(maker if eligible else x['identityTitle']))
       if eligible:ck(q+':'+id+':visible-model-retained',model in x['label'])
      ck(q+':'+id+':identity-accessible',model in x['aria'] and maker in x['aria'] and bool(x['dimensions']) and bool(x['status']) and bool(x['statusTitle']))
     if base:
      old=base['runs'][str(w)]['queries'][q];ck(q+'-same-result-order',[x['id']for x in m['rows']]==[x['id']for x in old['rows']]);ck(q+'-same-count-scope',m['count']==old['count']and m['scope']==old['scope'])
      semantic=lambda x:{k:x[k]for k in ('id','availability','label','identityTitle','dimensions','status','statusTitle','aria','title','disabled')}
      for x,y in zip(m['rows'],old['rows']):
       ck(q+':'+x['id']+':semantic-exact',semantic(x)==semantic(y))
       if not x['compact']:ck(q+':'+x['id']+':negative-markup-height-exact',x['modelHtml']==y['modelHtml']and x['rect']['height']==y['rect']['height'])
       else:ck(q+':'+x['id']+':compact-no-height-increase',x['rect']['height']<=y['rect']['height']+.5)
      if q=='MIH-02C'and w in (1440,390):
       oldrow=next(v for v in old['rows']if v['id']=='maruzen-mih02c-raised135-static');newrow=rows['maruzen-mih02c-raised135-static'];reduction=oldrow['rect']['height']-newrow['rect']['height'];ck('MIH-one-line-reduction',reduction>=12,reduction)
     # Actual screenshot of representative visible positive/negative row in each query.
     focus=results.locator('[data-asset-preset="'+next(iter(known))+'"]');snap(f'{j:02}-query',focus)
     # Native roving search result keyboard: ArrowDown picks first actual result.
     search.focus();page.keyboard.press('ArrowDown');first=m['rows'][0]['id'];ck(q+'-arrow-focus-first',page.evaluate("document.activeElement?.dataset.assetPreset")==first)
     page.keyboard.press('End');ck(q+'-end-focus-last',page.evaluate("document.activeElement?.dataset.assetPreset")==m['rows'][-1]['id'])
     page.keyboard.press('Home');ck(q+'-home-focus-first',page.evaluate("document.activeElement?.dataset.assetPreset")==first)
    noop=normal('noop')
    for ext in before:ck('no-op-normal-byte:'+ext,before[ext].read_bytes()==noop[ext].read_bytes())
    open_search();query('MBRC-620');search.focus();page.keyboard.press('ArrowDown');ck('actual-preset-focus',page.evaluate("document.activeElement?.dataset.assetPreset")==preset);page.keyboard.press('Enter');page.wait_for_timeout(140);snap('09-placement')
    placed=save('JSON プロジェクト保存','placed.json');d1=canon(placed);r['placement']=normalize_added(d0,d1);ck('one-placement',len(d1['fixtures'])==12)
    history('Control+z');undo=save('JSON プロジェクト保存','undo.json');ck('undo-exact',canon(undo)==d0)
    history('Control+y');redo=save('JSON プロジェクト保存','redo.json');ck('redo-exact',canon(redo)==d1)
    history('Control+z');restored=normal('restored')
    for ext in before:ck('restored-normal-byte:'+ext,before[ext].read_bytes()==restored[ext].read_bytes())
    close_right();svg.focus();page.keyboard.press('Escape');page.locator('button[data-group-value="viewing"]').click()
    open_search('情報');query('MIH-02C');ck('viewing-add-disabled',results.locator('[data-asset-preset="maruzen-mih02c-raised135-static"]').is_disabled());snap('10-viewing')
    close_right();page.locator('button[data-group-value="editing"]').click();rest=save('JSON プロジェクト保存','viewing-restored.json');ck('viewing-no-write',canon(rest)==d0)
    if base:
     br=base['runs'][str(w)];ck('cross-placement-generated-IDs-only',r['placement']==br['placement'])
     for name,v in r['exports'].items():
      if name not in ('placed.json','redo.json'):ck('baseline-byte:'+name,v==br['exports'][name])
    ck('no-page-errors',not r['errors'])
   except Exception as e:r['errors'].append(str(e));r['traceback']=traceback.format_exc();snap('HOLD')
   finally:ctx.close();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 finally:b.close();srv.shutdown();srv.server_close()
report['pass']=len(report['runs'])==len(args.widths)and all(not r['errors']and all(r['checks'].values())for r in report['runs'].values())
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(json.dumps({'pass':report['pass'],'checks':sum(len(r['checks'])for r in report['runs'].values()),'errors':{k:r['errors']for k,r in report['runs'].items()if r['errors']}},ensure_ascii=False));raise SystemExit(0 if report['pass']else 1)
