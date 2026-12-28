"""KZ 1233 actual public 2D acceptance. Separate fresh widths, no app/store instrumentation."""
import argparse,base64,functools,hashlib,http.server,json,os,re,socketserver,sys,threading,traceback
from pathlib import Path
from urllib.parse import quote
from playwright.sync_api import sync_playwright,expect
SOURCE='e3c37cad922905c6b702534ae9aa75913926fe485d7d41009c7b974b08cba356'
INDEX='a3cdd7669109604d2f504c963cb0ba34228697d66e70cd047bd5fdebdd91160e'
PROJECT='c386f9cf7ae453360be704bf6ed663dd489e4d9380c2030c9fa6ed41715988c0'
SHELF='2bf1bac7f24815ab4c803f972a12662655f6c372b8433f4dc501354ba691f774'
CHROME='10bb21e0ba1d773b58058a8e208e959bbc8790cc7b446458265c054b65c98d43'
A='fx-mart-gondola1-1'; B='fx-mart-gondola2-1'; WRONG='fx-mart-chilled1'
NORMAL={'json':'JSON プロジェクト保存','svg':'SVG図面','dxf':'DXF','fixtures.csv':'什器表CSV','zones.csv':'面積表CSV','specifications.csv':'仕様根拠CSV'}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def inventory(root):
 h=hashlib.sha256(); rows=[]
 for d,dirs,files in os.walk(root/'src',followlinks=True):
  for n in files:
   p=Path(d)/n;r=p.read_bytes();rows.append((p.relative_to(root).as_posix(),len(r),hashlib.sha256(r).hexdigest()))
 assert len(rows)==len(set(x[0] for x in rows))
 for p,n,s in sorted(rows):h.update(f'{p}\0{n}\0{s}\n'.encode())
 return len(rows),h.hexdigest()
def dist(root):return {p.relative_to(root/'dist').as_posix():sha(p) for p in (root/'dist').rglob('*') if p.is_file()}
def persist(p,r):p.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
def main():
 ap=argparse.ArgumentParser()
 for n in ['root','chromium','project','shelf','runtime-proof','out']:ap.add_argument('--'+n,type=Path,required=True)
 ap.add_argument('--width',type=int,choices=[320,390,1440],required=True);a=ap.parse_args()
 assert a.out.resolve().is_relative_to(Path('/tmp')) and not a.out.exists()
 a.out.mkdir();r={'terminal':'HOLD','width':a.width,'scope':'actual public software Chromium 2D only; no physical mount/installation or native device certification','checks':[],'screens':{},'raw':{},'errors':[],'requests':[]}
 def save():persist(a.out/'report.json',r)
 def ck(n,v,detail=None):
  r['checks'].append({'name':n,'pass':bool(v),'detail':detail});save();assert v,n
 def screen(pg,n):
  pg.evaluate('async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}')
  p=a.out/(n+'.png');pg.screenshot(path=str(p),timeout=15000);r['screens'][n]={'sha256':sha(p),'bytes':p.stat().st_size};save()
 br=ctx=server=pg=None
 try:
  ck('pinned source inventory',inventory(a.root)==(1233,SOURCE));actual=dist(a.root);rp=json.loads(a.runtime_proof.read_bytes())
  ck('pinned all eight built files',rp['terminal']=='PASS_KZ_UI_REPIN_RUNTIME_ALL8_BYTE_EXACT' and len(actual)==8 and actual=={x['path']:x['candidateSha256'] for x in rp['files']} and actual['index.html']==INDEX)
  ck('pinned Chromium/native/local shelf bytes',sha(a.chromium)==CHROME and sha(a.project)==PROJECT and sha(a.shelf)==SHELF and a.shelf.stat().st_size==7792)
  nd=json.loads(a.project.read_bytes());fs={x['id']:x for x in nd['fixtures']};ck('source fixture roster/pose',len(fs)==21 and all(fs[n]['model']=='61-535-29-1' and fs[n]['rotation']==90 and fs[n]['width']==1.226 and fs[n]['depth']==.876 and fs[n]['height']==1.2 for n in [A,B]) and [fs[A]['x'],fs[A]['y'],fs[B]['x'],fs[B]['y']]==[3.025,3.175,6.175,3.175])
  r['source']={'inventory':SOURCE,'index':INDEX,'project':PROJECT,'shelf':SHELF,'chrome':CHROME,'runtimeProofSha':sha(a.runtime_proof)};save()
  server=socketserver.TCPServer(('127.0.0.1',0),functools.partial(H,directory=str(a.root/'dist')));threading.Thread(target=server.serve_forever,daemon=True).start();origin='http://127.0.0.1:'+str(server.server_address[1])
  with sync_playwright() as pw:
   try:
    br=pw.chromium.launch(executable_path=str(a.chromium),args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
    mobile=a.width<800;ctx=br.new_context(viewport={'width':a.width,'height':900 if not mobile else 844 if a.width==390 else 800},device_scale_factor=1,has_touch=mobile,accept_downloads=True)
    def route(rt):
     url=rt.request.url;r['requests'].append({'method':rt.request.method,'local':url.startswith((origin+'/','blob:','data:')),'url':url[:200] if not url.startswith('data:') else 'data:'})
     if rt.request.method=='GET' and url.startswith((origin+'/','blob:','data:')):rt.continue_()
     else:rt.abort()
    ctx.route('**/*',route);pg=ctx.new_page();pg.set_default_timeout(15000);pg.clock.set_fixed_time('2026-12-28T06:00:00.000Z');pg.on('pageerror',lambda e:r['errors'].append(str(e)))
    cdp=ctx.new_cdp_session(pg)
    def btn(n):return pg.get_by_role('button',name=n,exact=True)
    def close():
     for cls,label in [('.sidebar','条件パネルを閉じる'),('.right-panel','編集パネルを閉じる')]:
      q=pg.locator(cls+'[role="dialog"]')
      if q.count()and q.is_visible():q.get_by_role('button',name=label,exact=True).click();expect(q).to_be_hidden();pg.locator('.panel-scrim').wait_for(state='hidden')
    def right(tab):
     q=pg.locator('.right-panel')
     if not q.is_visible():close();btn('編集パネルを開く').click();expect(q).to_be_visible()
     t=q.get_by_role('tab',name=tab,exact=True)
     if t.get_attribute('aria-selected')!='true':t.click()
     return q
    def bundle(tag):
     rows={}
     for ext,label in NORMAL.items():
      b=right('出力').locator('[data-role="standard-plan-exports"]').get_by_role('button',name=re.compile('^'+re.escape(label)))
      with pg.expect_download(timeout=65000) as ev:b.click()
      p=a.out/(tag+'.'+ext);ev.value.save_as(str(p));rows[ext]=sha(p);close()
     r['raw'][tag]=rows;save();return rows
    def select(fid):
     close();btn('図面全体を表示').click();pg.wait_for_timeout(500)
     f=pg.locator('[id='+json.dumps('floorplan-editor-fixture-'+quote(fid,safe="-_.!~*'()"))+']')
     pt=f.evaluate("""e=>{const r=e.getBoundingClientRect();for(const [u,v]of [[.5,.5],[.25,.25],[.75,.25],[.25,.75],[.75,.75]]){const x=r.x+r.width*u,y=r.y+r.height*v,h=document.elementFromPoint(x,y);if(h&&(h===e||e.contains(h)))return [x,y]}return null}""")
     ck('actual visible selectable '+fid,pt is not None,pt)
     if mobile:pg.touchscreen.tap(*pt)
     else:pg.mouse.click(*pt)
     expect(f).to_have_attribute('aria-pressed','true');right('編集')
    def target(q,n):
     q.scroll_into_view_if_needed();box=q.bounding_box();ck(n+' >=44px and viewport fit',bool(box)and box['height']>=44 and box['x']>=-0.5 and box['x']+box['width']<=a.width+.5,box)
    def no_overflow():
     g=pg.evaluate("""()=>{let q=document.querySelector('.right-panel .tab-body'),d=document.documentElement;return {w:innerWidth,doc:d.scrollWidth,panel:q?.clientWidth,scroll:q?.scrollWidth}}""");ck('no horizontal overflow',g['doc']<=a.width and g['scroll']<=g['panel'],g)
    def opened():
     t=pg.locator('[data-role=kz-optional-shelf-reference-session]');expect(t).to_have_attribute('open','');return t
    def assert_unset(t):expect(t.locator('[data-role=kz-optional-shelf-reference-result]')).to_have_count(0)
    pg.goto(origin+'/',wait_until='domcontentloaded');right('出力');pg.locator('input[type=file][accept*="json"]').set_input_files(str(a.project));btn('読み込んで置き換える').click();close()
    group=pg.locator('button[data-group-value=plan]')
    if group.get_attribute('aria-pressed')!='true':group.click()
    before=bundle('before');base=json.loads((a.out/'before.json').read_bytes())
    ck('native imported fixture identity and exact source count',base['project']['id']==nd['project']['id'] and len(base['fixtures'])==21 and {x['id'] for x in base['fixtures']}==set(fs))
    history_before=[btn(n).is_enabled()for n in ['元に戻す','やり直す']]
    select(WRONG);expect(pg.locator('[data-role=kz-optional-shelf-reference-session]')).to_have_count(0)
    select(A)
    detail=pg.locator('[data-role=kz-optional-shelf-reference-session]');summary=detail.locator(':scope > summary');expect(summary).to_have_text('KZ 追加棚（取付未確認）');expect(detail).not_to_have_attribute('open','')
    screen(pg,'01-selected-before-scroll');target(summary,'disclosure summary');screen(pg,'02-closed-reference')
    summary.press('Space');t=opened();expect(t.get_by_text('取付HOLD・荷重／施工／高さ未確認。配置・数量・予算に反映しません。')).to_be_visible()
    other=t.get_by_label('対向ゴンドラ');target(other,'host select');expect(other).to_have_value('')
    ck('exact five other hosts and no self',set(other.locator('option').evaluate_all('(es)=>es.map(e=>e.value)'))=={'','fx-mart-gondola1-2','fx-mart-gondola1-3','fx-mart-gondola2-1','fx-mart-gondola2-2','fx-mart-gondola2-3'})
    other.select_option(B)
    fields={'A 選択中・前':'2','A 選択中・後':'0','B 対向・前':'0','B 対向・後':'2','測定 Y位置 (mm)':'3613','目標通路幅 (mm)':'1550'}
    for label,value in fields.items():
     f=t.get_by_label(label,exact=True);target(f,label);expect(f).to_have_value('');f.fill(value)
    verify=t.get_by_role('button',name='参考寸法を照合');file=t.locator('input[type=file]');target(file,'shelf file');target(verify,'verify button')
    expect(verify).to_be_disabled();assert_unset(t);expect(t.get_by_text('指定原本 7,792 B が必要（自動取得なし）。')).to_be_visible()
    file.set_input_files({'name':'wrong-size.glb','mimeType':'model/gltf-binary','buffer':b'not GLB'})
    expect(verify).to_be_disabled();expect(t.get_by_text('指定原本とはサイズが異なります。')).to_be_visible();assert_unset(t)
    file.set_input_files({'name':'wrong-hash.glb','mimeType':'model/gltf-binary','buffer':b'\0'*7792});expect(verify).to_be_enabled()
    verify.press('Enter');expect(t.get_by_role('status')).to_have_text('資料GLB原本不一致');assert_unset(t);screen(pg,'03-wrong-hash-rejected')
    file.set_input_files(str(a.shelf));expect(verify).to_be_enabled()
    if mobile:verify.tap()
    else:verify.click()
    result=t.locator('[data-role=kz-optional-shelf-reference-result]');expect(result).to_be_visible(timeout=15000)
    expect(t.get_by_role('status')).to_have_text('資料算術のみ・取付HOLD')
    for text in ['4','2,260 mm','+710 mm']:expect(result.get_by_text(text,exact=True).first).to_be_visible()
    ck('both nominal width metrics match 2260',result.get_by_text('2,260 mm',exact=True).count()==2)
    r['resultText']=result.inner_text();r['resultAX']=cdp.send('Accessibility.getFullAXTree')
    result.scroll_into_view_if_needed();no_overflow();screen(pg,'04-exact-evidence-planning-HOLD')
    dr=result.locator('details');inner=dr.locator('summary');target(inner,'source detail summary');inner.press('Enter');expect(dr).to_have_attribute('open','');expect(dr.get_by_text('棚板 4／ブラケット 8。資料税抜 11,520 円（概算未加算）。')).to_be_visible();screen(pg,'05-source-price-not-budget')
    inner.press('Escape');expect(dr).not_to_have_attribute('open','');expect(inner).to_be_focused();expect(t).to_have_attribute('open','')
    t.get_by_label('目標通路幅 (mm)',exact=True).fill('1600');assert_unset(t);expect(verify).to_be_enabled()
    verify.press('Enter');expect(result.get_by_text('+660 mm',exact=True)).to_be_visible()
    summary.press('Escape');expect(detail).not_to_have_attribute('open','');expect(summary).to_be_focused();expect(pg.locator('.right-panel')).to_be_visible()
    summary.press('Enter');t=opened();expect(t.get_by_label('対向ゴンドラ')).to_have_value('');assert_unset(t)
    summary.press('Enter');expect(detail).not_to_have_attribute('open','')
    select(WRONG);expect(pg.locator('[data-role=kz-optional-shelf-reference-session]')).to_have_count(0)
    select(A);expect(pg.locator('[data-role=kz-optional-shelf-reference-session]')).not_to_have_attribute('open','')
    close();history_after=[btn(n).is_enabled()for n in ['元に戻す','やり直す']]
    ck('history availability unchanged',history_before==history_after,{'before':history_before,'after':history_after})
    after=bundle('after');ck('ordinary six raw exact no project/cost/stock mutation',before==after)
    ck('all six exact bytes',all((a.out/('before.'+k)).read_bytes()==(a.out/('after.'+k)).read_bytes()for k in NORMAL))
    ck('no remote/network mutation',all(x['method']=='GET'and x['local'] for x in r['requests']))
    ck('no browser exceptions',not r['errors']);ck('source/dist unmodified',inventory(a.root)==(1233,SOURCE)and dist(a.root)==actual)
    r['terminal']='KZ_OPTIONAL_SHELF_PUBLIC_2D_PLANNING_REFERENCE_SCOPED_PASS';save()
   except Exception:
    if pg is not None:
     try:screen(pg,'HOLD-actual-screen')
     except Exception:pass
    raise
   finally:
    if ctx:ctx.close()
    if br:br.close()
 except Exception as e:r['failure']=str(e);r['traceback']=traceback.format_exc();save()
 finally:
  if server:server.shutdown();server.server_close()
  save()
 print(json.dumps({'terminal':r['terminal'],'checks':len(r['checks']),'failure':r.get('failure'),'out':str(a.out)},ensure_ascii=False));sys.exit(0 if r['terminal'].endswith('_PASS') else 2)
if __name__=='__main__':main()
