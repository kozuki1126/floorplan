"""W3 memory-only sidecar public workflow, exact A0/B/A1, no rendered frame/video claim."""
import argparse,copy,functools,hashlib,http.server,json,re,socketserver,threading,traceback
from pathlib import Path
from urllib.parse import quote
from playwright.sync_api import sync_playwright,expect
from pypdf import PdfReader
ROOTSRC='5dddb026ec330dde4c3b7b758d4fe950dc8f33bbef748186ea04c9a293c0ff81'
BSRC='dcb2aead3215f63d6fcc3ab697f4677154a56362d73b0f46c681256476e3e8b7'
DATA='7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168'
PROJECT='e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7'
SIDECAR='5da23bda04620c8c09cd69def4f32be74ea65f95ecd66843d2ae18fa657f98a5'
CANON='540e8848632bf3cd45e7df611b5dc7defd509e32ffb358ffab8bafac4586f098'
CHROME='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
FID='fixture-fictional-cafe-morning-light-fridge'
NORMAL={'json':'JSON プロジェクト保存','svg':'SVG図面','dxf':'DXF','fixtures.csv':'什器表CSV','zones.csv':'面積表CSV','specifications.csv':'仕様根拠CSV','png':'PNG画像','pdf':'A3設計図PDF'}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def inv(r,groups):return {str(p.relative_to(r)):sha(p) for g in groups.split('/') for p in(r/g).rglob('*') if p.is_file()}
def dig(m):return hashlib.sha256(json.dumps(m,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def write(p,v):p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
def norm(d):return {k:v for k,v in d.items()if k!='updatedAt'}
# Strict byte identity except predeclared PDF trailer ID only, as existing A3 raw evidence convention.
def pdfcanonical(p):
 b=p.read_bytes();matches=list(re.finditer(rb'/ID\s*\[\s*<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*\]',b))
 assert len(matches)==1 and len(matches[0][1])==len(matches[0][2])==32,'PDF ID structure'
 return hashlib.sha256(b[:matches[0].start()]+re.sub(rb'<[0-9a-fA-F]{32}>',b'<00000000000000000000000000000000>',matches[0][0])+b[matches[0].end():]).hexdigest()
def main():
 p=argparse.ArgumentParser()
 for k in ['a-root','b-root','chromium','project','sidecar','out']:p.add_argument('--'+k,type=Path,required=True)
 for k in ['a-dist','a-index','b-dist','b-index']:p.add_argument('--'+k,required=True)
 p.add_argument('--width',type=int,choices=[1440,390,320],required=True);a=p.parse_args()
 assert a.out.resolve().is_relative_to(Path('/tmp')) and not a.out.exists()
 assert sha(a.project)==PROJECT and sha(a.sidecar)==SIDECAR and sha(a.chromium)==CHROME
 ai,bi=inv(a.a_root,'src'),inv(a.b_root,'src');assert (len(ai),dig(ai),len(bi),dig(bi))==(1164,ROOTSRC,1173,BSRC)
 assert dig(inv(a.a_root,'assets/public/scripts'))==DATA and inv(a.a_root,'assets/public/scripts')==inv(a.b_root,'assets/public/scripts')
 assert dig(inv(a.a_root,'dist'))==a.a_dist and sha(a.a_root/'dist/index.html')==a.a_index
 assert dig(inv(a.b_root,'dist'))==a.b_dist and sha(a.b_root/'dist/index.html')==a.b_index
 recipe=json.loads(a.sidecar.read_bytes());assert recipe['source']['sha256']==CANON and recipe['source']['projectId']==json.loads(a.project.read_bytes())['project']['id']
 a.out.mkdir();r={'terminal':'HOLD','width':a.width,'baseSource':ROOTSRC,'candidateSource':BSRC,'sourceProjectSHA':PROJECT,'sidecarSHA':SIDECAR,'sourceCanonicalSHA':CANON,'aDist':a.a_dist,'bDist':a.b_dist,'aIndex':a.a_index,'bIndex':a.b_index,'noRendererAdmission':True,'arms':{},'cross':[]}
 def persist():write(a.out/'report.json',r)
 def cross(n,v):r['cross'].append({'name':n,'pass':bool(v)});persist();assert v,n
 class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*_):pass
 def arm(pw,name,root):
  d=a.out/name;d.mkdir();z={'terminal':'HOLD','checks':[],'downloads':{},'screens':{},'errors':[]};r['arms'][name]=z;persist()
  def ck(n,v):z['checks'].append({'name':n,'pass':bool(v)});persist();assert v,n
  def screen(n):
   path=d/(n+'.png');pg.screenshot(path=str(path),timeout=20000);z['screens'][n]={'sha256':sha(path),'bytes':path.stat().st_size};persist()
  srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(H,directory=str(root/'dist')));threading.Thread(target=srv.serve_forever,daemon=True).start();url='http://127.0.0.1:'+str(srv.server_address[1])
  # UI-only scope, WebGL deliberately unavailable in all arms. Existing renderer error/fallback is not E2E video proof.
  br=pw.chromium.launch(executable_path=str(a.chromium),args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage']);mobile=a.width<800
  ctx=br.new_context(viewport={'width':a.width,'height':900 if not mobile else 844 if a.width==390 else 800},device_scale_factor=1,has_touch=mobile,accept_downloads=True)
  ctx.route('**/*',lambda rt:rt.continue_() if rt.request.url.startswith((url+'/','blob:','data:'))else rt.abort())
  pg=ctx.new_page();pg.set_default_timeout(18000);pg.clock.set_fixed_time('2026-12-26T04:35:00.000Z');pg.on('pageerror',lambda e:z['errors'].append(str(e)))
  def btn(n):return pg.get_by_role('button',name=n,exact=True)
  def close():
   for cls,label in [('.sidebar','条件パネルを閉じる'),('.right-panel','編集パネルを閉じる')]:
    q=pg.locator(cls+'[role="dialog"]')
    if q.count()and q.is_visible():q.get_by_role('button',name=label,exact=True).click();expect(q).to_be_hidden();pg.locator('.panel-scrim').wait_for(state='hidden')
  def right(tab):
   q=pg.locator('.right-panel')
   if not q.is_visible():close();btn('編集パネルを開く').click();expect(q).to_be_visible()
   q.get_by_role('tab',name=tab,exact=True).click();return q
  def group(v):close();q=pg.locator('button[data-group-value="'+v+'"]');q.click();expect(q).to_have_attribute('aria-pressed','true')
  def load_project(path=a.project,cancel=False):
   q=right('出力');q.locator('input[type=file][accept*="json"]').set_input_files(str(path))
   if cancel:
    pg.get_by_role('dialog').filter(has_text='JSONでドキュメント全体を置き換えますか？').get_by_role('button',name='キャンセル',exact=True).click()
   else:btn('読み込んで置き換える').click()
   close()
  def dl(k,prefix):
   q=right('出力').locator('[data-role="standard-plan-exports"]').get_by_role('button',name=re.compile('^'+re.escape(NORMAL[k])))
   if k=='pdf' and not q.count():q=pg.get_by_role('button',name=re.compile('^'+re.escape(NORMAL[k])))
   with pg.expect_download(timeout=65000) as ev:q.click()
   path=d/(prefix+'.'+k);ev.value.save_as(str(path));z['downloads'][path.name]={'sha256':sha(path),'bytes':path.stat().st_size,'suggested':ev.value.suggested_filename}
   if k=='pdf':z['downloads'][path.name]['canonicalSHA']=pdfcanonical(path);z['downloads'][path.name]['pages']=len(PdfReader(path).pages)
   close();persist();return path
  def bundle(prefix):return {k:dl(k,prefix)for k in NORMAL}
  def set_template(n):q=right('表示');q.get_by_role('button',name=n,exact=True).click();expect(q.get_by_role('button',name=n,exact=True)).to_have_attribute('aria-pressed','true')
  card=pg.locator('[data-role="walkthrough-sidecar-panel"]')
  def absent(n):expect(card).to_have_count(0);ck(n,card.count()==0)
  def open_card():
   right('表示');expect(card).to_be_visible();q=card.locator(':scope > details > summary')
   if card.locator(':scope > details').get_attribute('open')is None:q.click()
   expect(card.locator(':scope > details')).to_have_attribute('open','');return q
  def state(s):
   expect(card).to_have_attribute('data-source-state',s,timeout=30000);ck('sidecar state '+s,card.get_attribute('data-source-state')==s and card.get_attribute('data-renderer-admission')=='false')
  def import_sidecar(path):
   open_card()
   with pg.expect_file_chooser() as ev:card.get_by_role('button',name='計画を読込').click()
   ev.value.set_files(str(path))
  def save_sidecar(tag):
   open_card()
   with pg.expect_download(timeout=30000)as ev:card.get_by_role('button',name='別JSON保存').click()
   path=d/(tag+'.sidecar.json');ev.value.save_as(str(path));z['downloads'][path.name]={'sha256':sha(path),'bytes':path.stat().st_size,'suggested':ev.value.suggested_filename}
   ck('saved independent sidecar exact semantic source '+tag,json.loads(path.read_bytes())==recipe and ev.value.suggested_filename.startswith('walkthrough_')and ev.value.suggested_filename.endswith('.floorplan-walkthrough.json'))
  def current():
   open_card();state('current')
  def history_flags():
   close();return [(n,btn(n).is_enabled())for n in ['元に戻す','やり直す']]
  def edit_x(base):
   group('plan');close();btn('図面全体を表示').click()
   fixture=pg.locator('[id='+json.dumps('floorplan-editor-fixture-'+quote(FID,safe="-_.!~*'()"))+']');fixture.click();expect(fixture).to_have_attribute('aria-pressed','true')
   q=right('編集');fs=q.locator('fieldset[aria-label="基本配置"]');fs.get_by_role('radio',name='mm（ミリメートル）').check();fs.get_by_role('radio',name='回転前左上（既定）').check()
   x=fs.locator('label.field').filter(has=pg.get_by_text('X',exact=True)).locator('input');orig=next(f for f in base['fixtures']if f['id']==FID);value=(round(orig['x']*10000)+100)/10000
   x.fill(str(value*1000));x.press('Enter');close();raw=dl('json','edited');target=copy.deepcopy(base);next(f for f in target['fixtures']if f['id']==FID)['x']=value
   ck('actual geometry edited only selected X +10mm',norm(json.loads(raw.read_bytes()))==norm(target))
  try:
   pg.goto(url+'/',wait_until='domcontentloaded');load_project();group('plan');right('表示');absent('2D gate');group('split');right('表示');absent('split gate');group('three');set_template('作業');absent('Work gate')
   set_template('プレゼン');group('plan');before=bundle('before');base=json.loads(before['json'].read_bytes());ck('committed presentation and actual project identity',base['viewSettings']['template']=='presentation'and base['project']['id']==recipe['source']['projectId'])
   flags=history_flags();group('three');right('表示')
   if name=='B':
    expect(card).to_be_visible();ck('native details initially collapsed',card.locator(':scope > details').get_attribute('open')is None);summary=open_card();state('empty');ck('44px summary',summary.bounding_box()['height']>=44)
    import_sidecar(a.sidecar);state('current')
    ck('source match no renderer, two ordered shots',card.locator('[data-shot-id]').count()==2 and card.locator('[data-shot-id]').nth(0).get_attribute('data-shot-id')==recipe['shots'][0]['id'] and card.locator('[data-shot-id]').nth(1).get_attribute('data-shot-id')==recipe['shots'][1]['id'] and '13秒 · 24fps · 16:9 · 2ショット' in card.inner_text() and '0–5秒' in card.inner_text() and '5–13秒' in card.inner_text() and 'カット・閉扉参照'in card.inner_text()and card.get_by_role('button',name=re.compile('再生|描画|レンダリング')).count()==0)
    # Record each constituent before the unchanged strict compound gate.
    z['controlMetrics']={n:{'bbox':card.get_by_role('button',name=n,exact=True).bounding_box(),'computed':card.get_by_role('button',name=n,exact=True).evaluate("e=>({minHeight:getComputedStyle(e).minHeight,minWidth:getComputedStyle(e).minWidth,boxSizing:getComputedStyle(e).boxSizing})")}for n in ['計画を読込','別JSON保存','閉じる']}
    z['documentWidth']=pg.evaluate("()=>({scrollWidth:document.documentElement.scrollWidth,innerWidth})");persist()
    ck('44px controls and no horizontal overflow',all(card.get_by_role('button',name=n,exact=True).bounding_box()['height']>=44 for n in ['計画を読込','別JSON保存','閉じる'])and pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    screen('01-current-timeline');save_sidecar('current')
    for label,raw,feedback in [('invalid',b'{','UTF-8のJSONを確認。'),('utf8',b'\xff','UTF-8のJSONを確認。'),('ordinary',a.project.read_bytes(),'動画計画の形式・数値を確認。'),('oversize',b' '* (512*1024+1),'512 KiB以内の計画JSONを選択。'),('foreign',json.dumps({**recipe,'title':'FOREIGN_PRIVATE_TITLE','source':{**recipe['source'],'projectId':'foreign-project'}}).encode(),'別プロジェクトの計画です。')]:
     bad=d/(label+'.input.json');bad.write_bytes(raw);import_sidecar(bad);expect(card.get_by_text(feedback,exact=True)).to_be_visible();state('current');ck('invalid/foreign preserves prior plan '+label,'FOREIGN_PRIVATE_TITLE' not in card.inner_text())
    ck('sidecar load/save/rejections leave Undo/Redo unchanged',history_flags()==flags)
    right('出力');absent('other tab gate');current();close()
    if mobile:absent('native mobile drawer close gate')
    current();group('plan');right('表示');absent('plan hides accepted title');group('three');current()
    screen('02-return-current')
   else:absent('baseline has no sidecar')
   edit_x(base);group('three');right('表示')
   if name=='B':
    open_card();state('stale');screen('03-stale-source');save_sidecar('stale')
   else:absent('baseline after actual edit')
   close();btn('元に戻す').click()
   if name=='B':current();screen('04-undo-current')
   # Lock is conservative source metadata and therefore intentionally stale.
   q=right('表示');lock=q.get_by_role('checkbox',name='ロック',exact=True);expect(lock).not_to_be_checked();lock.check()
   if name=='B':open_card();state('stale');save_sidecar('locked')
   close();group('viewing');right('表示')
   if name=='B':open_card();state('stale');save_sidecar('viewer-locked')
   close();group('editing');btn('元に戻す').click()
   if name=='B':current()
   group('plan');after=bundle('after')
   ck('ordinary seven raw exact (including PNG)',all(sha(before[k])==sha(after[k])for k in NORMAL if k!='pdf'))
   ck('A3 PDF exact except predeclared trailer ID',pdfcanonical(before['pdf'])==pdfcanonical(after['pdf']))
   if name=='B':
    group('three');current();load_project(cancel=True);current();ck('cancel replacement retains same owner',card.get_attribute('data-source-state')=='current')
    load_project();group('three');set_template('プレゼン');open_card();state('empty');ck('accepted same-ID replacement clears title',card.locator('[data-role="walkthrough-sidecar-record"]').count()==0);screen('05-same-id-clear')
    import_sidecar(a.sidecar);state('current');card.get_by_role('button',name='閉じる',exact=True).click();state('empty');ck('explicit sidecar clear no record',card.locator('[data-role="walkthrough-sidecar-record"]').count()==0)
   else:load_project();group('three');set_template('プレゼン');absent('baseline same ID replacement')
   # Capture actual renderer errors separately, identical baseline comparison below; no renderer-admission assertion.
   z['terminal']='PASS';persist()
  except Exception as e:
   z['failure']=str(e);z['traceback']=traceback.format_exc()
   try:screen('HOLD')
   except Exception:pass
   persist();raise
  finally:ctx.close();br.close();srv.shutdown()
 try:
  with sync_playwright()as pw:
   arm(pw,'A0',a.a_root);arm(pw,'B',a.b_root);arm(pw,'A1',a.a_root)
  aa,bb,cc=[r['arms'][k] for k in ['A0','B','A1']]
  for suffix in ['before','after']:
   for k in NORMAL:
    key=suffix+'.'+k;field='canonicalSHA' if k=='pdf'else'sha256';cross('all arms exact ordinary '+key,aa['downloads'][key][field]==bb['downloads'][key][field]==cc['downloads'][key][field])
  cross('pageerror exact across arms',aa['errors']==bb['errors']==cc['errors'])
  r['terminal']='PASS_UI_ONLY';persist()
 except Exception:persist();raise
if __name__=='__main__':main()
