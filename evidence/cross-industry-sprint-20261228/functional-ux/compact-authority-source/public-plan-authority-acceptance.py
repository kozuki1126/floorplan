"""Pre-registered plan-only public UI A0/B/A1, no browser fallback/automatic retry.
A0 and A1 baseline; B candidate. Cases are independent. No GLB/PDF/3D claim."""
import argparse,functools,hashlib,http.server,json,re,socketserver,threading,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
ROOT_A=(1255,'b0904a5b69109d01a3525b5c4aa229108e4811c6426731639482b33d4f189fdd')
ROOT_B=(1259,'a6dda16a0a28b95a3320d7b7f3dfb8ae8d4505e7c18acad2210f8b5a6c6b8683')
DATA=(296,'e9d47e185538f913806861bbbdd446c47aa4cb9c4ec076cdaeebc28e2847a535')
ADIST=(8,'178ce29f24d0baa4b825714c214ee3ea29d21d21c08b215354f9b1ce50e6fef0')
AINDEX='3bb77d02492a727305b4173bfd42085ace94fbfa4c7ae503af0654bc9569bd3e'
CHROME='10bb21e0ba1d773b58058a8e208e959bbc8790cc7b446458265c054b65c98d43'
ORIGINAL='c40c6c344e23c54cff0207fbbe0b6d6fed4999a246d0d909848c86a699f62ad8'
INPUTS={'original':ORIGINAL,'b1':'c8e4ed06dac2d9359ba38334a6ed7566be57b48a7025e56abf874b447a6d6bd7','absent':'eb2f4216540f0ea83e8fd0d532eb5be69bf55651ee2387243d7c1bcbf4ea59f3'}
NORMAL={'json':'JSON プロジェクト保存','svg':'SVG図面','dxf':'DXF','fixtures.csv':'什器表CSV','zones.csv':'面積表CSV','specifications.csv':'仕様根拠CSV'}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def inv(root,groups):
 m={str(p.relative_to(root)):sha(p)for g in groups.split('/')for p in(root/g).rglob('*')if p.is_file()}
 return len(m),hashlib.sha256(json.dumps(m,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def norm(d):return {k:v for k,v in d.items()if k!='updatedAt'}
def main():
 p=argparse.ArgumentParser()
 for k in ['root','project','chromium','out']:p.add_argument('--'+k,type=Path,required=True)
 p.add_argument('--arm',choices=['A0','B','A1'],required=True);p.add_argument('--case',choices=sorted(INPUTS),required=True);p.add_argument('--width',type=int,choices=[1440,390,320],required=True)
 p.add_argument('--b-dist');p.add_argument('--b-index');p.add_argument('--b-dist-count',type=int);p.add_argument('--a0',type=Path)
 a=p.parse_args();is_b=a.arm=='B'
 assert a.out.resolve().is_relative_to(Path('/tmp')) and not a.out.exists()
 assert sha(a.chromium)==CHROME and sha(a.project)==(ORIGINAL if a.case=='absent'else INPUTS[a.case])
 if is_b:assert a.b_dist_count and re.fullmatch('[a-f0-9]{64}',a.b_dist or '') and re.fullmatch('[a-f0-9]{64}',a.b_index or '')
 exp={'source':ROOT_B if is_b else ROOT_A,'data':DATA,'dist':(a.b_dist_count,a.b_dist)if is_b else ADIST,'index':a.b_index if is_b else AINDEX}
 def pins():return {'source':inv(a.root,'src'),'data':inv(a.root,'assets/public'),'dist':inv(a.root,'dist'),'index':sha(a.root/'dist/index.html')}
 assert pins()==exp
 if a.arm!='A0':
  assert a.a0 and a.a0.is_dir()
  prior=json.loads((a.a0/'report.json').read_bytes())
  assert prior['terminal']=='PASS_PLAN_UI_ORDINARY_SIX' and prior['arm']=='A0' and prior['case']==a.case and prior['width']==a.width and prior['inputSHA']==INPUTS[a.case]
  assert prior['pins']==json.loads(json.dumps({'source':ROOT_A,'data':DATA,'dist':ADIST,'index':AINDEX})) and all(v['pass']for v in prior['checks'])
  for k in NORMAL:assert sha(a.a0/('before.'+k))==prior['downloads']['before.'+k]['sha256']
 a.out.mkdir();r={'terminal':'HOLD','arm':a.arm,'case':a.case,'width':a.width,'pins':exp,'inputSHA':INPUTS[a.case],'sourceFileSHA':sha(a.project),'checks':[],'screens':{},'downloads':{},'errors':[],'geometry':[],'scope':'actual plan mode; ordinary six public outputs only; no GLB/PDF/3D, compliance or fulfilment'}
 def persist():(a.out/'report.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
 def ck(n,v):r['checks'].append({'name':n,'pass':bool(v)});persist();assert v,n
 persist();project=a.project
 if a.case=='absent':
  src=json.loads(a.project.read_bytes());source=json.loads(a.project.read_bytes());del source['project']['planningReference']
  project=a.out/'absent-ledger-derived.floorplan.json';project.write_bytes((json.dumps(source,ensure_ascii=False,indent=2)+'\n').encode())
  restored=json.loads(project.read_bytes());restored['project']['planningReference']=src['project']['planningReference']
  ck('absent derivative exact hash and only ledger deletion',sha(project)==INPUTS['absent'] and restored==src)
 source=json.loads(project.read_bytes());ck('native exact case identity',source['version']==4 and source['project']['id']=='business-sample-fictional-ramen-yoru' and len(source['fixtures'])==24 and len(source['walls'])==(2 if a.case=='b1'else 1) and len(source['openings'])==(4 if a.case=='b1'else 3) and len(source['ceilings'])==0)
 class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*_):pass
 srv=None
 try:
  srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(H,directory=str(a.root/'dist')));threading.Thread(target=srv.serve_forever,daemon=True).start();url='http://127.0.0.1:'+str(srv.server_address[1])
  with sync_playwright()as pw:
   args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-webgl']
   br=pw.chromium.launch(executable_path=str(a.chromium),headless=True,args=args)
   ctx=br.new_context(viewport={'width':a.width,'height':900 if a.width==1440 else 844 if a.width==390 else 800},device_scale_factor=1,has_touch=a.width<800,accept_downloads=True)
   ctx.route('**/*',lambda rt:rt.continue_()if rt.request.url.startswith((url+'/','blob:','data:'))else rt.abort())
   pg=ctx.new_page();pg.set_default_timeout(18000);pg.clock.set_fixed_time('2026-12-26T04:35:00.000Z');pg.on('pageerror',lambda e:r['errors'].append(str(e)))
   r['engine']={'name':'Chromium','version':br.version,'launchArgs':args}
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
    path=a.out/(n+'.png');pg.screenshot(path=str(path),timeout=12000);r['screens'][n]={'sha256':sha(path),'bytes':path.stat().st_size};persist()
   def six(prefix):
    paths={}
    for k,label in NORMAL.items():
     q=right('export').locator('[data-role="standard-plan-exports"]');target=q.get_by_role('button',name=re.compile('^'+re.escape(label)));expect(target).to_have_count(1)
     with pg.expect_download(timeout=65000)as ev:target.click()
     path=a.out/(prefix+'.'+k);ev.value.save_as(str(path));assert path.stat().st_size>0
     r['downloads'][path.name]={'sha256':sha(path),'bytes':path.stat().st_size,'suggested':ev.value.suggested_filename};persist();close();paths[k]=path
    return paths
   def autosave():return pg.evaluate("""()=>({autosave:localStorage.getItem('floorplan.autosave.v4'),snapshots:localStorage.getItem('floorplan.snapshots.v4')})""")
   def geom(label,el):
    el.scroll_into_view_if_needed()
    out=el.evaluate("""e=>{const p=e.closest('.right-panel'),d=e.closest('details'),s=d.querySelector(':scope > summary'),sr=s.getBoundingClientRect(),pr=p.getBoundingClientRect(),dr=d.getBoundingClientRect();return {height:sr.height,width:sr.width,summaryLeft:sr.left,summaryRight:sr.right,panelLeft:pr.left,panelRight:pr.right,detailsLeft:dr.left,detailsRight:dr.right,summaryScroll:s.scrollWidth,summaryClient:s.clientWidth,detailsScroll:d.scrollWidth,detailsClient:d.clientWidth,panelScroll:p.scrollWidth,panelClient:p.clientWidth,docScroll:document.documentElement.scrollWidth,viewport:innerWidth}}""")
    r['geometry'].append({'state':label,**out});persist()
    ck(label+' summary target >=44 CSS px and bounded width',out['height']>=44 and out['width']>=44)
    ck(label+' no horizontal overflow document, panel, disclosure, summary',out['docScroll']<=out['viewport'] and out['panelScroll']<=out['panelClient'] and out['detailsScroll']<=out['detailsClient'] and out['summaryScroll']<=out['summaryClient'] and out['summaryLeft']>=out['panelLeft'] and out['summaryRight']<=out['panelRight'] and out['detailsLeft']>=out['panelLeft'] and out['detailsRight']<=out['panelRight'])
   try:
    pg.goto(url+'/',wait_until='domcontentloaded');pg.evaluate('document.fonts.ready')
    q=right('export');q.locator('input[type=file][accept*="json"]').set_input_files(str(project));btn('読み込んで置き換える').click();close()
    pg.locator('button[data-group-value="plan"]').click();btn('図面全体を表示').click();screen('01-import-fit')
    before=six('before');saved=json.loads(before['json'].read_bytes());ck('native import all fields exact excluding updatedAt',norm(saved)==norm(source))
    pg.wait_for_function("""expected=>{try{const x=JSON.parse(localStorage.getItem('floorplan.autosave.v4'));return x?.project?.id===expected.id&&x.walls.length===expected.walls&&x.openings.length===expected.openings&&Object.prototype.hasOwnProperty.call(x.project,'planningReference')===expected.ledger}catch{return false}}""",arg={'id':source['project']['id'],'walls':len(source['walls']),'openings':len(source['openings']),'ledger':a.case!='absent'})
    storage=autosave();ck('persisted native exact before read-only controls',norm(json.loads(storage['autosave']))==norm(saved))
    (a.out/'storage-before.json').write_text(json.dumps(storage,ensure_ascii=False,sort_keys=True)+'\n')
    q=right('check');disc=q.locator('[data-role="design-authority-disclosure"]')
    if is_b:expect(disc).to_have_count(1,timeout=18000)
    ck('disclosure expected A/B/A presence',disc.count()==(1 if is_b else 0))
    if is_b:
     summary=disc.locator(':scope > summary');detail=disc.locator('.design-authority-details')
     expect(summary).to_be_visible();ck('closed default and detail hidden',disc.get_attribute('open')is None and not detail.is_visible())
     expect(summary).to_have_attribute('aria-label',re.compile('現在階.*正本壁.*開口.*天井.*描画・施工未確認'))
     expected=['壁2','開口4']if a.case=='b1'else['壁1','開口3']
     expected+=['天井0','CG参考候補 1区画','描画・施工未確認',{'original':'元未配置 5・P0 3','b1':'元未配置 5・要照合・P0 3','absent':'要件台帳なし'}[a.case]]
     ck('summary exact source counts and explicit uncertainty',all(v in summary.inner_text()for v in expected) and '麺ゆで機'not in summary.inner_text())
     geom('closed',summary);screen('02-closed')
     summary.focus();ck('real summary keyboard focus',summary.evaluate('e=>document.activeElement===e'))
     pg.keyboard.press('Enter');expect(disc).to_have_attribute('open','');expect(detail).to_be_visible();ck('Enter native disclosure opens',detail.is_visible())
     wanted={'original':'CG参考候補／開口の正本連携なし','b1':'正面・明示正本／他辺はCG参考候補','absent':'未配置0件を意味しません'}[a.case]
     ck('expanded source truth',wanted in detail.inner_text() and '実描画・通路・安全の確認ではありません' in detail.inner_text())
     if a.case!='absent':ck('existing gap reference only expanded',all(v in detail.inner_text()for v in ['麺ゆで機','提供カウンター','BL-022','充足・機器動作は未判定']))
     else:ck('absent ledger no fabricated gap rows',disc.get_by_role('region',name='元の未配置予約').count()==0 and '元未配置 0'not in disc.inner_text())
     if a.case=='b1':ck('explicit native opening identity', 'opening-fictional-ramen-yoru-b1-kitchen-passage' in detail.inner_text())
     geom('expanded',summary);screen('03-expanded-enter')
     summary.focus();pg.keyboard.press('Space');expect(disc).not_to_have_attribute('open','');ck('Space closes with focus retained',not detail.is_visible() and summary.evaluate('e=>document.activeElement===e'))
     pg.keyboard.press('Tab');ck('Tab advances real focus rather than trapped summary',pg.evaluate('document.hasFocus()&&document.activeElement!==document.body&&document.activeElement!==document.documentElement')and not summary.evaluate('e=>document.activeElement===e'))
     summary.focus();pg.keyboard.press('Space');expect(disc).to_have_attribute('open','');ck('Space opens',detail.is_visible());summary.focus();pg.keyboard.press('Enter');expect(disc).not_to_have_attribute('open','')
     if a.width<800:
      summary.tap();expect(disc).to_have_attribute('open','');geom('touch-expanded',summary);screen('04-expanded-touch');summary.tap();expect(disc).not_to_have_attribute('open','')
     else:summary.click();expect(disc).to_have_attribute('open','');summary.click();expect(disc).not_to_have_attribute('open','')
     ck('restored closed no content visible',not detail.is_visible())
    else:ck('baseline validation panel visible',q.locator('#right-tabpanel').is_visible());screen('02-baseline-check')
    close();after=six('after') if is_b else before
    for k in NORMAL:
     ck('ordinary within arm exact '+k,before[k].read_bytes()==after[k].read_bytes())
     if a.arm!='A0':ck('ordinary against independently pinned fresh A0 exact '+k,after[k].read_bytes()==(a.a0/('before.'+k)).read_bytes())
    pg.wait_for_timeout(1000);post=autosave();(a.out/'storage-after.json').write_text(json.dumps(post,ensure_ascii=False,sort_keys=True)+'\n')
    ck('autosave and snapshots byte exact',post==storage)
    ck('no browser errors',not r['errors']);ck('source/data/runtime and native input unmodified',pins()==exp and sha(project)==INPUTS[a.case])
    r['terminal']='PASS_PLAN_UI_ORDINARY_SIX'
   except Exception as e:
    r['failure']=str(e);r['traceback']=traceback.format_exc()
    try:screen('HOLD-actual-screen')
    except Exception as capture:r['captureHold']=str(capture)
   finally:persist();ctx.close();br.close()
 except Exception as e:r['failure']=str(e);r['traceback']=traceback.format_exc();persist()
 finally:
  if srv:srv.shutdown();srv.server_close()
 print(json.dumps({'terminal':r['terminal'],'checks':len(r['checks']),'out':str(a.out)},ensure_ascii=False));raise SystemExit(0 if r['terminal']=='PASS_PLAN_UI_ORDINARY_SIX'else 1)
if __name__=='__main__':main()
