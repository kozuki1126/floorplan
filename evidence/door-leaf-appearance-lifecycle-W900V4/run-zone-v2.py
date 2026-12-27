"""Separate actual host-transfer and generated-zone conflict/Undo source-only gate."""
import argparse,copy,functools,hashlib,http.server,json,re,socketserver,threading,traceback
from pathlib import Path
from urllib.parse import quote
from playwright.sync_api import sync_playwright,expect
SRC='f82a9f7f4e9d4bd582bd0f8964f4494fc6cee164f443abaead31616ff0b97a37'
DIST='a2af3ec945110f4d5a269c2d314c272dc4648fa31342c77e175512eaf424a712';INDEX='2e98ae6998f7b5f21f21568ed5973e2e6bce449afc013fc12a7740dc75d00e95'
DATA='7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168';CHROME='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
PINS={'host':'e7fd0bab8503ba22e4e4e5c8c14dc8779f8c7942fe860142cbf1eee9c120b0e7','zone':'c1107a96c8bf99e12aadcdf69979a525c5167c70f8397a30a3b1c4794e38b143','stable':'cf09f195422e17f86654be60d1a1501b31538afd926529f2c24c9affdc0bac2c','moved':'f0d49af9295cbe4350c605cf06df69d504a83b0c3958ebde6e8d6beebc5e4761'}
OID='opening-fictional-cafe-morning-light-entry';ALT='wall-fictional-cafe-alternate-host-reference';GEN='za-opening-00nfomr';NEWGEN='za-opening-0dccg4o'
APPEAR={'schemaVersion':1,'kind':'glazed-frame','basis':'authored-design-reference'}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def inv(r,groups):return {str(p.relative_to(r)):sha(p)for g in groups.split('/')for p in(r/g).rglob('*')if p.is_file()}
def dig(m):return hashlib.sha256(json.dumps(m,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def read(p):return json.loads(p.read_bytes())
def dump(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
def norm(d):return {k:v for k,v in d.items()if k!='updatedAt'}
def entityid(t,i):return 'floorplan-editor-'+t+'-'+quote(i,safe="-_.!~*'()")
def main():
 p=argparse.ArgumentParser()
 for k in ['root','chromium','host','zone','stable','moved','out']:p.add_argument('--'+k,type=Path,required=True)
 p.add_argument('--case',choices=['host','zone'],required=True);p.add_argument('--width',type=int,choices=[1440,390,320],required=True);a=p.parse_args()
 assert a.out.resolve().is_relative_to(Path('/tmp'))and not a.out.exists()
 assert all(sha(getattr(a,k))==v for k,v in PINS.items())and sha(a.chromium)==CHROME
 src=inv(a.root,'src');assert (len(src),dig(src))==(1182,SRC)
 assert dig(inv(a.root,'assets/public/scripts'))==DATA and dig(inv(a.root,'dist'))==DIST and sha(a.root/'dist/index.html')==INDEX
 a.out.mkdir();r={'terminal':'HOLD','case':a.case,'width':a.width,'source':SRC,'build':DIST,'inputPins':PINS,'checks':[],'downloads':{},'screens':{},'errors':[]}
 def log():dump(a.out/'report.json',r)
 def ck(n,v):r['checks'].append({'name':n,'pass':bool(v)});log();assert v,n
 def screen(n):
  path=a.out/(n+'.png');pg.screenshot(path=str(path),timeout=20000);r['screens'][n]={'sha256':sha(path),'bytes':path.stat().st_size};log()
 class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*_):pass
 srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(H,directory=str(a.root/'dist')));threading.Thread(target=srv.serve_forever,daemon=True).start();url='http://127.0.0.1:'+str(srv.server_address[1]);mobile=a.width<800
 try:
  with sync_playwright()as pw:
   br=pw.chromium.launch(executable_path=str(a.chromium),args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
   ctx=br.new_context(viewport={'width':a.width,'height':900 if not mobile else 844 if a.width==390 else 800},device_scale_factor=1,has_touch=mobile,accept_downloads=True)
   ctx.route('**/*',lambda rt:rt.continue_()if rt.request.url.startswith((url+'/','blob:','data:'))else rt.abort())
   pg=ctx.new_page();pg.set_default_timeout(18000);pg.clock.set_fixed_time('2026-12-26T04:35:00.000Z');pg.on('pageerror',lambda e:r['errors'].append(str(e)))
   def btn(n):return pg.get_by_role('button',name=n,exact=True)
   def close():
    for cls,label in [('.sidebar','条件パネルを閉じる'),('.right-panel','編集パネルを閉じる')]:
     q=pg.locator(cls+'[role="dialog"]')
     if q.count()and q.is_visible():q.get_by_role('button',name=label,exact=True).click();expect(q).to_be_hidden();pg.locator('.panel-scrim').wait_for(state='hidden')
   def right(tab):
    q=pg.locator('.right-panel')
    if not q.is_visible():close();btn('編集パネルを開く').click();expect(q).to_be_visible()
    q.get_by_role('tab',name=tab,exact=True).click();return q
   def left():
    q=pg.locator('.sidebar')
    if not q.is_visible():close();btn('条件パネルを開く').click();expect(q).to_be_visible()
    return q
   def imp(path):
    right('出力').locator('input[type=file][accept*="json"]').set_input_files(str(path));btn('読み込んで置き換える').click();close();q=pg.locator('button[data-group-value=plan]');q.click();expect(q).to_have_attribute('aria-pressed','true')
   def save(tag):
    q=right('出力').locator('[data-role="standard-plan-exports"]').get_by_role('button',name=re.compile('^JSON プロジェクト保存'))
    with pg.expect_download(timeout=30000)as ev:q.click()
    path=a.out/(tag+'.json');ev.value.save_as(str(path));r['downloads'][path.name]={'sha256':sha(path),'bytes':path.stat().st_size};close();log();return read(path)
   def exact(tag,expected):
    d=save(tag);ck('whole native exact '+tag,norm(d)==norm(expected));return d
   def undo(tag,expected):close();btn('元に戻す').click();exact(tag,expected)
   def redo(tag,expected):close();btn('やり直す').click();exact(tag,expected)
   def pick_opening(id):
    close();btn('図面全体を表示').click();q=pg.locator('[id='+json.dumps(entityid('opening',id))+']');expect(q).to_be_visible()
    hit=q.evaluate("""e=>{const ls=e.querySelectorAll(':scope > line[pointer-events="stroke"]');if(ls.length!==1)return {ok:false,lineCount:ls.length};const l=ls[0],m=l.getScreenCTM(),p=new DOMPoint((l.x1.baseVal.value+l.x2.baseVal.value)/2,(l.y1.baseVal.value+l.y2.baseVal.value)/2).matrixTransform(m),x=Math.round(p.x),y=Math.round(p.y);const probes=[[0,0],[-1,0],[1,0],[0,-1],[0,1]].map(([dx,dy])=>document.elementFromPoint(x+dx,y+dy)===l);return {point:[x,y],probes,ok:probes.every(Boolean)}}""")
    r.setdefault('hits',[]).append(hit);ck('exact native opening gap center hit '+id,hit.get('ok')is True)
    if mobile:pg.touchscreen.tap(*hit['point'])
    else:pg.mouse.click(*hit['point'])
    expect(q).to_have_attribute('aria-pressed','true');return right('編集').locator('fieldset.selected-properties')
   def zone_x(value):
    q=left().locator('button.zone-item[data-zone-id=storage]');q.click();expect(q).to_have_attribute('aria-current','true');fs=right('編集').locator('fieldset.selected-properties')
    x=fs.locator('label.field').filter(has=pg.get_by_text('X',exact=True)).locator('input');x.fill(value);x.press('Enter')
   try:
    pg.goto(url+'/',wait_until='domcontentloaded')
    if a.case=='host':
     imp(a.host);base=save('base');ck('actual alternate-host explicit source input exact',norm(base)==norm(read(a.host)))
     expected=copy.deepcopy(base);door=next(x for x in expected['openings']if x['id']==OID);assert door['leafAppearance']==APPEAR;door['hostWallId']=ALT
     fs=pick_opening(OID);sel=fs.locator('label.field').filter(has=pg.get_by_text('ホスト壁',exact=True)).locator('select');ck('actual two real active host options',sel.locator('option').count()==2 and sel.locator('option[value="'+ALT+'"]').count()==1)
     sel.select_option(ALT);expect(sel).to_have_value(ALT);screen('01-host-transferred');close();exact('host-transferred',expected);undo('undo-host',base);redo('redo-host',expected);undo('restore-host',base)
    else:
     imp(a.zone);base=save('base');ck('actual generated explicit source fixture exact',norm(base)==norm(read(a.zone)))
     ck('generated opening explicit exact',next(x for x in base['openings']if x['id']==GEN)['leafAppearance']==APPEAR)
     # Stable generated wall metadata retention through real project height field.
     q=left().locator('[data-role="project-building-summary"]')
     if q.get_attribute('open')is None:q.locator(':scope > summary').click()
     height=q.locator('input[data-project-field=ceilingHeight]');expect(height).to_have_value('2.8');height.fill('3.2');expect(height).to_have_value('3.2');close()
     stable=read(a.stable);exact('stable-generated',stable);screen('01-stable-appearance');undo('undo-stable',base)
     # Changed generated topology exact source conflict confirmation, cancel then repeat/confirm.
     zone_x('1.001');dialog=pg.get_by_role('dialog').filter(has_text='個別編集を置き換えますか？');expect(dialog).to_be_visible()
     ck('generated appearance conflict explicit existing confirmation', '1件' in dialog.inner_text());screen('02-conflict-cancel');dialog.get_by_role('button',name='キャンセル',exact=True).click();expect(dialog).to_be_hidden();close();exact('cancel-conflict',base)
     zone_x('1.001');expect(dialog).to_be_visible();screen('03-conflict-confirm');dialog.get_by_role('button',name='置き換える',exact=True).click();expect(dialog).to_be_hidden();close()
     moved=read(a.moved);actual=exact('confirmed-generated',moved)
     ck('confirmed regenerated door new ID old authored reference absent',all(x['id']!=GEN and 'leafAppearance'not in x for x in actual['openings'])and any(x['id']==NEWGEN for x in actual['openings']))
     undo('undo-generated',base);redo('redo-generated',moved);undo('restore-generated',base)
     # Genuine public deselect: actual empty SVG background, never entity or handle.
     zone=pg.locator('[id='+json.dumps(entityid('zone','storage'))+']')
     expect(zone).to_have_attribute('aria-pressed','true')
     ck('restored selection has resize handles',pg.locator('[data-resize-handle]').count()>0)
     svg=pg.locator('svg.editor2d-svg')
     hit=svg.evaluate("""e=>{const b=e.getBoundingClientRect(),x=Math.round(b.left+10),y=Math.round(b.top+10),h=document.elementFromPoint(x,y);return {point:[x,y],tag:h?.tagName,exactSVG:h===e,entity:!!h?.closest('[data-editor-entity],[data-resize-handle]')}}""")
     r['backgroundHit']=hit;ck('actual empty SVG background no entity or handle',hit['exactSVG'] and not hit['entity'])
     if mobile:pg.touchscreen.tap(*hit['point'])
     else:pg.mouse.click(*hit['point'])
     expect(zone).to_have_attribute('aria-pressed','false');expect(pg.locator('[data-resize-handle]')).to_have_count(0)
     ck('public background pointer deselect cleared zone and resize handles',zone.get_attribute('aria-pressed')=='false' and pg.locator('[data-resize-handle]').count()==0)
     pick_opening(GEN);screen('04-undo-original-opening');close();exact('selection-no-write',base)
    ck('no page errors',not r['errors']);r['terminal']='PASS_SOURCE_ONLY';log()
   except Exception as e:
    r['failure']=str(e);r['traceback']=traceback.format_exc()
    try:screen('HOLD')
    except Exception:pass
    log();raise
   finally:ctx.close();br.close()
 finally:srv.shutdown()
if __name__=='__main__':main()
