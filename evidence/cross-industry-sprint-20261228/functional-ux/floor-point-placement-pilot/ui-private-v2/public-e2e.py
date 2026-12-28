"""Actual public floor-point UI pilot A0/B/A1. Normal Playwright Chromium,
no browser permission bypass, retries, app hook injection, or hidden renderer.
Only actual same-origin UI, plan SVG and public native/six downloads.
Caller runs serially, stops first HOLD, preserves all originals."""
import argparse,functools,hashlib,http.server,json,re,socketserver,threading,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
SOURCE=(1271,'5d1c415c754247b6aae0c0fbecabd90b09c1816696526cbbf7e0d95ea1ea0c8f')
ASSETS=(289,'fd023bbedf03b35838c2cb157f1afb958f53f4a5b2b55bc79ffffab86657ab5d')
PUBLIC=(7,'9dd498328f5ea0157149cd8b4a7de7255a5fd092ebca9bea891ddbca86dd35fe')
SCRIPT=(54,'40be8febb5dc0b7506741bbb06f79494b0bcf7561a5dc141c0512af1d11b1791')
CONFIG='8124c29d72112a015d1d02c6db8221bfba841a877058f9667f978155b0bfc9a5'
RUNTIME_PROOF='3f79b6b0a6c0272889f9b96ca5b02edcfa9bc95f15504a5bc1f7f1584183e077'
CHROME='10bb21e0ba1d773b58058a8e208e959bbc8790cc7b446458265c054b65c98d43'
CASE={
 'hibiki':{'sha':'1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd','id':'fictional-mini-super-hibiki-20261227','fixtures':28,'assets':14,'preset':'tanico-tre-wt150nb','search':'TRE-WT-150NB','x':'5000.1','y':'13500.2','corner':[4.2501,13.2002],'dims':[1.5,.6,.85],'assetId':'builtin-tanico-tre-wt150nb-0.1.0-near-3e21cdca239a'},
 'yoru':{'sha':'c40c6c344e23c54cff0207fbbe0b6d6fed4999a246d0d909848c86a699f62ad8','id':'business-sample-fictional-ramen-yoru','fixtures':24,'assets':12,'preset':'hoshizaki-hr120bt-handle683','search':'HR-120BT','x':'1100.0','y':'3291.5','fixtureId':'fixture-fictional-ramen-yoru-fridge','dims':[1.2,.683,1.91]}
}
NORMAL={'json':'JSON プロジェクト保存','svg':'SVG図面','dxf':'DXF','fixtures.csv':'什器表CSV','zones.csv':'面積表CSV','specifications.csv':'仕様根拠CSV'}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def pin(root,group):
 rows={p.relative_to(root).as_posix():(p.stat().st_size,sha(p))for p in(root/group).rglob('*')if p.is_file()}
 return len(rows),hashlib.sha256(''.join(f'{p}\0{n}\0{h}\n'for p,(n,h)in sorted(rows.items())).encode()).hexdigest()
def dist(root):return {p.relative_to(root).as_posix():[p.stat().st_size,sha(p)]for p in root.rglob('*')if p.is_file()}
def norm(d):return {k:v for k,v in d.items()if k!='updatedAt'}
def report_ref(p):return json.loads((p/'report.json').read_bytes())
def main():
 p=argparse.ArgumentParser()
 for k in ['root','project','chromium','runtime-proof','out']:p.add_argument('--'+k,type=Path,required=True)
 p.add_argument('--arm',choices=['A0','B','A1'],required=True);p.add_argument('--case',choices=CASE,required=True);p.add_argument('--width',type=int,choices=[1440,390,320],required=True)
 p.add_argument('--a0',type=Path);p.add_argument('--b',type=Path);a=p.parse_args();is_b=a.arm=='B';spec=CASE[a.case]
 assert a.out.resolve().is_relative_to(Path('/tmp')) and not a.out.exists()
 a.out.mkdir();r={'terminal':'HOLD','arm':a.arm,'case':a.case,'width':a.width,'checks':[],'screens':{},'downloads':{},'errors':[],'geometry':[],'scope':'private pilot browser plan only, six public exports, no GPU/CG/physical certification'}
 def persist():(a.out/'report.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
 def ck(n,v):r['checks'].append({'name':n,'pass':bool(v)});persist();assert v,n
 persist();srv=None
 try:
  ck('exact Chromium, native source and runtime proof SHA',sha(a.chromium)==CHROME and sha(a.project)==spec['sha'] and sha(a.runtime_proof)==RUNTIME_PROOF)
  proof=json.loads(a.runtime_proof.read_bytes());ck('exact prior default8 proof',proof['defaultByteExact'] is True and proof['adopted']==proof['off'] and len(proof['off'])==8 and len(proof['enabled'])==8)
  dg='dist-enabled'if is_b else 'dist-off'
  def pins():return {'source':pin(a.root,'src'),'assets':pin(a.root,'assets'),'public':pin(a.root,'public'),'scripts':pin(a.root,'scripts'),'config':sha(a.root/'vite.config.ts'),'dist':dist(a.root/dg)}
  exp={'source':SOURCE,'assets':ASSETS,'public':PUBLIC,'scripts':SCRIPT,'config':CONFIG,'dist':proof['enabled'if is_b else 'off']}
  r['pins']=exp;ck('exact candidate source and selected runtime',pins()==exp)
  source=json.loads(a.project.read_bytes());r['inputSHA']=spec['sha']
  ck('native input identity and source counts',source['version']==4 and source['project']['id']==spec['id'] and len(source['fixtures'])==spec['fixtures'] and len(source['assets'])==spec['assets'])
  if a.arm!='A0':
   ck('A0 receipt supplied',a.a0 is not None and a.a0.is_dir())
   ar=report_ref(a.a0);ck('prior A0 exact scope and first terminal PASS',ar['terminal']=='PASS_FLOOR_POINT_PLAN_PUBLIC_SIX' and ar['arm']=='A0' and ar['case']==a.case and ar['width']==a.width and ar['inputSHA']==spec['sha'] and ar['pins']==json.loads(json.dumps({**exp,'dist':proof['off']})) and all(x['pass']for x in ar['checks']))
   for k in NORMAL:ck('A0 raw file lineage '+k,sha(a.a0/('before.'+k))==ar['downloads']['before.'+k]['sha256'])
  if a.arm=='A1':
   ck('B receipt supplied',a.b is not None and a.b.is_dir())
   b=report_ref(a.b);ck('prior B exact terminal scope',b['terminal']=='PASS_FLOOR_POINT_PLAN_PUBLIC_SIX' and b['arm']=='B' and b['case']==a.case and b['width']==a.width and b['inputSHA']==spec['sha'] and b['pins']==json.loads(json.dumps({**exp,'dist':proof['enabled']})) and all(x['pass']for x in b['checks']))
  class H(http.server.SimpleHTTPRequestHandler):
   def log_message(self,*_):pass
  srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(H,directory=str(a.root/dg)))
  threading.Thread(target=srv.serve_forever,daemon=True).start();url='http://127.0.0.1:'+str(srv.server_address[1])
  with sync_playwright()as pw:
   # Prior project Playwright exact Chromium executable. Only plan-renderer flags
   # (no explicit sandbox disable, unverified alternate executable or custom browser transport).
   launch_args=['--disable-gpu','--disable-webgl']
   br=pw.chromium.launch(executable_path=str(a.chromium),headless=True,args=launch_args)
   ctx=br.new_context(viewport={'width':a.width,'height':900 if a.width==1440 else 844 if a.width==390 else 800},device_scale_factor=1,has_touch=a.width<800,accept_downloads=True)
   ctx.route('**/*',lambda rt:rt.continue_()if rt.request.url.startswith((url+'/','blob:','data:'))else rt.abort())
   pg=ctx.new_page();pg.set_default_timeout(18000);pg.clock.set_fixed_time('2026-12-26T04:35:00.000Z');pg.on('pageerror',lambda e:r['errors'].append(str(e)))
   r['engine']={'name':'Chromium','version':br.version,'launchArgs':launch_args};persist()
   def btn(n):return pg.get_by_role('button',name=n,exact=True)
   def close():
    for cls,label in [('.sidebar','条件パネルを閉じる'),('.right-panel','編集パネルを閉じる')]:
     q=pg.locator(cls+'[role="dialog"]')
     if q.count()and q.is_visible():q.get_by_role('button',name=label,exact=True).click();expect(q).to_be_hidden();pg.locator('.panel-scrim').wait_for(state='hidden')
   def right(tab):
    q=pg.locator('.right-panel')
    if not q.is_visible():close();btn('編集パネルを開く').click();expect(q).to_be_visible()
    t=q.locator('#right-tab-'+tab);expect(t).to_have_count(1)
    if t.get_attribute('aria-selected')!='true':t.click()
    expect(t).to_have_attribute('aria-selected','true');return q
   def screen(n):
    path=a.out/(n+'.png');pg.screenshot(path=str(path),timeout=12000)
    r['screens'][n]={'sha256':sha(path),'bytes':path.stat().st_size};persist()
   def download(prefix,k):
    q=right('export').locator('[data-role="standard-plan-exports"]')
    t=q.get_by_role('button',name=re.compile('^'+re.escape(NORMAL[k])));expect(t).to_have_count(1)
    with pg.expect_download(timeout=65000)as ev:t.click()
    f=a.out/(prefix+'.'+k);ev.value.save_as(str(f));assert f.stat().st_size>0
    r['downloads'][f.name]={'sha256':sha(f),'bytes':f.stat().st_size,'suggested':ev.value.suggested_filename};persist();close();return f
   def six(prefix):return {k:download(prefix,k) for k in NORMAL}
   def autosave():return pg.evaluate("""()=>({autosave:localStorage.getItem('floorplan.autosave.v4'),snapshots:localStorage.getItem('floorplan.snapshots.v4')})""")
   def storage_to(name):
    obj=autosave();(a.out/(name+'.json')).write_text(json.dumps(obj,ensure_ascii=False,sort_keys=True)+'\n');return obj
   def wait_count(count):
    pg.wait_for_function("""e=>{try{const q=JSON.parse(localStorage.getItem('floorplan.autosave.v4'));return q?.project?.id===e.id&&q.fixtures.length===e.count}catch{return false}}""",arg={'id':spec['id'],'count':count})
   def fixture_ids():return pg.locator('.editor2d-svg [data-editor-entity="fixture"]').evaluate_all("els=>els.map(e=>e.id).sort()")
   def import_source():
    q=right('export');q.locator('input[type=file][accept*="json"]').set_input_files(str(a.project));btn('読み込んで置き換える').click();close()
    p=pg.locator('button[data-group-value="plan"]')
    if p.get_attribute('aria-pressed')!='true':p.click()
    btn('図面全体を表示').click();wait_count(spec['fixtures'])
   def catalog():
    q=right('edit');disc=q.locator('details.asset-catalog');expect(disc).to_have_count(1)
    if disc.get_attribute('open')is None:disc.locator(':scope > summary').click()
    return disc
   def start(variant='keyboard'):
    disc=catalog();toggle=disc.get_by_role('button',name=re.compile('^図面で配置（試行）$|^図面指定 · 3モデル$'))
    expect(toggle).to_have_count(1);expect(toggle).to_be_enabled()
    if toggle.get_attribute('aria-pressed')!='true':
     toggle.focus();pg.keyboard.press('Enter')
    expect(toggle).to_have_attribute('aria-pressed','true')
    search=disc.locator('input[data-catalog-search]');search.fill(spec['search'])
    row=disc.locator('[data-asset-preset="'+spec['preset']+'"]');expect(row).to_have_count(1)
    ck('pilot exact catalog row has placement metadata and uncertainty',re.search(r'配置 [0-9]+',row.inner_text())is not None and '図面位置候補'in row.get_attribute('aria-label'))
    if variant=='keyboard':
     search.focus();pg.keyboard.press('ArrowDown');ck('keyboard focus exact admitted result',row.evaluate('e=>document.activeElement===e'));pg.keyboard.press('Enter')
    elif a.width<800:row.tap()
    else:row.click()
    c=pg.locator('[data-floor-point-controls]');expect(c).to_be_visible()
    ck('zero committed ghost before explicit point',pg.locator('[data-floor-point-ghost]').count()==0 and c.get_by_role('button',name='配置確定',exact=True).is_disabled())
    return c
   def geom(c):
    o=c.evaluate("""e=>{let br=e.getBoundingClientRect();return {doc:document.documentElement.scrollWidth,viewport:innerWidth,left:br.left,right:br.right,controls:[...e.querySelectorAll('button,input')].map(n=>{let r=n.getBoundingClientRect();return {name:n.getAttribute('aria-label')||n.textContent,height:r.height,width:r.width,left:r.left,right:r.right}})}}""");r['geometry'].append(o);persist()
    ck('all point controls >=44px and no horizontal overflow',o['doc']<=o['viewport'] and o['left']>=-0.5 and o['right']<=o['viewport']+.5 and all(v['height']>=44 and v['width']>=44 and v['left']>=o['left']-.5 and v['right']<=o['right']+.5 for v in o['controls']))
   def unchanged(n):
    pg.wait_for_timeout(900)
    ck(n+' storage bytes exact',autosave()==storage)
    ck(n+' fixture DOM ids and undo/redo exact',fixture_ids()==ids and btn('元に戻す').is_disabled()==undo0 and btn('やり直す').is_disabled()==redo0)
   def numeric(c,x,y):
    c.get_by_role('textbox',name='配置中心 X ミリメートル').fill(x)
    c.get_by_role('textbox',name='配置中心 Y ミリメートル').fill(y)
    c.get_by_role('button',name='座標確認',exact=True).click()
   def pointer_at(x,y):
    svg=pg.locator('.editor2d-svg')
    pos=svg.evaluate("""(e,p)=>{const g=[...e.children].find(n=>n.localName==='g'&&n.getAttribute('transform')?.startsWith('translate('));if(!g)return null;const xy=new DOMPoint(p[0],p[1]).matrixTransform(g.getScreenCTM());const n=document.elementFromPoint(xy.x,xy.y);return {x:xy.x,y:xy.y,inside:!!n&&e.contains(n)}}""",[x,y])
    ck('actual canvas projected pointer target reachable, no synthetic fallback',pos is not None and pos['inside'])
    if a.width<800:pg.touchscreen.tap(pos['x'],pos['y'])
    else:pg.mouse.move(pos['x'],pos['y']);pg.mouse.click(pos['x'],pos['y'])
   try:
    pg.goto(url+'/',wait_until='domcontentloaded');pg.evaluate('document.fonts.ready');import_source()
    screen('01-import-fit')
    before=six('before');saved=json.loads(before['json'].read_bytes())
    ck('native import exact except updatedAt',norm(saved)==norm(source))
    storage=storage_to('storage-before');ck('autosave exact source normalized',norm(json.loads(storage['autosave']))==norm(saved))
    ids=fixture_ids();undo0=btn('元に戻す').is_disabled();redo0=btn('やり直す').is_disabled()
    ck('all native plan fixture IDs visible',len(ids)==spec['fixtures'])
    if a.arm!='A0':
     for k in NORMAL:ck('ordinary pre-operation independent A0 exact '+k,before[k].read_bytes()==(a.a0/('before.'+k)).read_bytes())
    disc=catalog()
    pilot=disc.get_by_role('button',name=re.compile('^図面で配置（試行）$|^図面指定 · 3モデル$'))
    ck('A/B/A actual UI presence',pilot.count()==(1 if is_b else 0))
    if is_b:
     c=start();geom(c);screen('02-point-start')
     if a.case=='yoru':
      pointer_at(1.1,3.2915)
      expect(pg.locator('[data-floor-point-ghost="blocked"]')).to_be_visible()
      ck('actual pointer selects blocked refrigerator point without nearest fallback',c.get_by_role('button',name='配置確定',exact=True).is_disabled() and '什器重複'in c.inner_text())
      screen('03-blocked-pointer');unchanged('blocked pointer')
     else:
      numeric(c,'0.0','0.0');expect(pg.locator('[data-floor-point-ghost="blocked"]')).to_be_visible()
      ck('outside chosen point blocked no fallback',c.get_by_role('button',name='配置確定',exact=True).is_disabled() and '外形外'in c.inner_text())
      unchanged('outside numeric')
      numeric(c,spec['x'],spec['y']);expect(pg.locator('[data-floor-point-ghost="valid"]')).to_be_visible()
      ck('valid exact center and explicit confirm still before commit',c.get_by_role('button',name='配置確定',exact=True).is_enabled())
      screen('03-valid-ghost');unchanged('valid numeric ghost')
     # Invalid numeric draft may not confirm previous selected point.
     c.get_by_role('textbox',name='配置中心 X ミリメートル').fill('3.21')
     ck('invalid 0.1mm text disables both preview and stale confirmation',c.get_by_role('button',name='座標確認',exact=True).is_disabled() and c.get_by_role('button',name='配置確定',exact=True).is_disabled())
     pg.keyboard.press('Escape');expect(c).to_have_count(0);expect(pg.locator('[data-floor-point-ghost]')).to_have_count(0);unchanged('Escape cancel')
     # Stale view mode invalidates an existing valid/blocked preview by ordinary public toolbar.
     c=start('pointer');numeric(c,spec['x'],spec['y']);expect(pg.locator('[data-floor-point-ghost]')).to_have_count(1)
     pg.locator('button[data-group-value="viewing"]').click();expect(c).to_have_count(0);expect(pg.locator('[data-floor-point-ghost]')).to_have_count(0)
     pg.locator('button[data-group-value="editing"]').click();unchanged('mode stale and restored')
     c=start('pointer');numeric(c,spec['x'],spec['y'])
     if a.case=='yoru':
      expect(pg.locator('[data-floor-point-ghost="blocked"]')).to_be_visible();ck('exact numeric fridge blocked',c.get_by_role('button',name='配置確定',exact=True).is_disabled())
      c.get_by_role('button',name='取消',exact=True).click();expect(c).to_have_count(0);unchanged('explicit cancel negative')
     else:
      expect(pg.locator('[data-floor-point-ghost="valid"]')).to_be_visible();unchanged('pre-confirm valid exact')
      confirm=c.get_by_role('button',name='配置確定',exact=True);expect(confirm).to_be_enabled();confirm.focus();ck('real confirm keyboard focus',confirm.evaluate('e=>document.activeElement===e'))
      if a.width<800:confirm.tap()
      else:pg.keyboard.press('Enter')
      expect(c).to_have_count(0);wait_count(spec['fixtures']+1)
      after=download('committed','json');actual=json.loads(after.read_bytes());r['committedNative']=sha(after)
      oldids={f['id']for f in saved['fixtures']};new=[f for f in actual['fixtures']if f['id']not in oldids]
      ck('exactly one newly committed fixture',len(new)==1 and len(actual['fixtures'])==spec['fixtures']+1);f=new[0]
      ck('real stock exact W/D/H/position/rotation/source identity',f['assetPresetId']==spec['preset'] and f['levelId']=='level_ground' and [f['x'],f['y']]==spec['corner'] and [f['width'],f['depth'],f['height']]==spec['dims'] and f['rotation']==0 and f['placementMode']=='floor' and f['phase']=='new')
      t=[t for t in actual['fixtureTypes']if t['id']==f['fixtureTypeId']]
      ck('exact registered asset linkage no new duplicate stock asset',len(t)==1 and t[0]['assetModelId']==spec['assetId'] and actual['assets']==saved['assets'])
      restored=norm(actual);restored['fixtures']=[q for q in actual['fixtures']if q['id']!=f['id']];restored['fixtureTypes']=[q for q in actual['fixtureTypes']if q['id']!=t[0]['id']]
      ck('all non-target native including planning/price source exact',restored==norm(saved))
      r['newFixtureId']=f['id'];storage_to('storage-committed');close();screen('04-confirmed')
      ck('one new actual plan record no duplicate fixture',len(fixture_ids())==len(ids)+1 and len(set(fixture_ids())-set(ids))==1)
      # Start another draft on the just-committed exact body, then ordinary Undo.
      # This invalidates the live history owner; no second fixture can be committed.
      c=start('pointer');numeric(c,spec['x'],spec['y']);expect(pg.locator('[data-floor-point-ghost="blocked"]')).to_be_visible()
      btn('元に戻す').click();expect(c).to_have_count(0);expect(pg.locator('[data-floor-point-ghost]')).to_have_count(0);wait_count(spec['fixtures']);undo=download('undo','json');ck('one Undo restores exact canonical original',norm(json.loads(undo.read_bytes()))==norm(saved))
      btn('やり直す').click();wait_count(spec['fixtures']+1);redo=download('redo','json');ck('one Redo restores exact committed native',norm(json.loads(redo.read_bytes()))==norm(actual))
      close();pg.reload(wait_until='domcontentloaded');wait_count(spec['fixtures']+1)
      reloaded=download('reloaded','json');ck('autosave reload exact committed native and registered identity',norm(json.loads(reloaded.read_bytes()))==norm(actual))
      import_source()
     close();after=six('after')
     for k in NORMAL:ck('B restored ordinary within-arm and independent A0 exact '+k,after[k].read_bytes()==before[k].read_bytes()==(a.a0/('before.'+k)).read_bytes())
     finalstorage=storage_to('storage-after');ck('restored canonical native and snapshots exact',norm(json.loads(finalstorage['autosave']))==norm(saved) and finalstorage['snapshots']==storage['snapshots'])
     screen('05-restored')
    else:screen('02-baseline-catalog')
    ck('no page errors',not r['errors']);ck('source/input/runtime immutable',pins()==exp and sha(a.project)==spec['sha'])
    r['terminal']='PASS_FLOOR_POINT_PLAN_PUBLIC_SIX'
   except Exception as e:
    r['failure']=str(e);r['traceback']=traceback.format_exc()
    try:screen('HOLD-actual-screen')
    except Exception as capture:r['captureHold']=str(capture)
   finally:persist();ctx.close();br.close()
 except Exception as e:r['failure']=str(e);r['traceback']=traceback.format_exc();persist()
 finally:
  if srv:srv.shutdown();srv.server_close()
 print(json.dumps({'terminal':r['terminal'],'checks':len(r['checks']),'out':str(a.out)},ensure_ascii=False))
 raise SystemExit(0 if r['terminal']=='PASS_FLOOR_POINT_PLAN_PUBLIC_SIX'else 1)
if __name__=='__main__':main()
