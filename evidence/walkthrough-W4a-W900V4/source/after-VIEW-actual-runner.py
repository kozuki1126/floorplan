"""W4a V2 memory-only existing camera/key value editor public UI A0/B/A1; WebGL deliberately disabled; no rendered frame/video claim."""
import argparse,copy,functools,hashlib,http.server,json,re,socketserver,threading,traceback
from pathlib import Path
from urllib.parse import quote
from playwright.sync_api import sync_playwright,expect
from pypdf import PdfReader
ROOTSRC='d4b4a065390b1aae22ce3be5dfc3596a41d659b403037e2a44f75ce0898287a9'
BSRC='0b95533eb0f879491de1af2197a00f4ff76b8e3ae6973a82f11756554c2217fc'
BASE='f0b35a1c6a1c279a63ff6cc108d87bb9ac095576'
PATCH=[["src/components/WalkthroughShotInspector.tsx","","6bb5c383e8b4f3eff6796a7846aaa3b6b07235c74cd70356e0716abf4de501e0"],["src/components/WalkthroughSidecarPanel.css","4b79300d6ac0f3b68b0c28e087a77a986bec6982296c793645c6790768858288","49ba5aa8f959e4aff3627d308d480323310c121dfee829fea9aab3d704a3c4e6"],["src/components/WalkthroughSidecarPanel.test.tsx","72f38a4b96296770733c0b1321c45dea23982aa8d7547a54effbc7b63b7341f4","d125c142582ef5cef687c1b5eb857a5805fe0b9ccf5552842c6ce29c6c89779a"],["src/components/WalkthroughSidecarPanel.tsx","ed4fba897df25ca3fdbfafdd479559e790336b68ca0aef1af8993e9b265e91fd","89b4b17583751b66ed403d0650897b0790a0cd143c4be3d911cab289f5bebbe5"],["src/lib/useWalkthroughSidecarAppSession.test.ts","9612a3d79ad508c26cf2bbedf32fe693da17bdf00accecf642bbc30d0a9f9a67","e9ef313c461e304b557d9b509db4552455ff21d70ad43dba90403a7ceae7d612"],["src/lib/useWalkthroughSidecarAppSession.ts","cc5c641c609d9d6b1bbf5f3449d6b89ff82436b51511a3e59ed1b41f9cd4c2d2","15868e55609e4bc17d50d93fe671992d5411a49b07d8ca31bf0d73e8808a3c33"],["src/lib/walkthroughPlanEditV1.test.ts","","8a34dc2c083fed850527e94c0d24815c79867dcc2018c63a036d44542dfd44c8"],["src/lib/walkthroughPlanEditV1.ts","","d7a3cba0fdcc988b4107c747eae407fe35eb021ab291477cd78b6d71340e2fa2"],["src/lib/walkthroughShotInspectorV1.test.ts","","76d8d4bb10b883ffbe6e306f39b1128d1cc128c5c4a88657a9ecdfbf94e60c07"],["src/lib/walkthroughShotInspectorV1.ts","","9c66c62a798da0c3807d17066df79f9b758e0341d2afec6dbfdcb322b0f8b3fb"]]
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
 ai,bi=inv(a.a_root,'src'),inv(a.b_root,'src');assert (len(ai),dig(ai),len(bi),dig(bi))==(1181,ROOTSRC,1186,BSRC)
 assert {k:(ai.get(k)or '',bi.get(k))for k in set(ai)|set(bi)if ai.get(k)!=bi.get(k)}=={k:(old,new)for k,old,new in PATCH}
 assert dig(inv(a.a_root,'assets/public/scripts'))==DATA and inv(a.a_root,'assets/public/scripts')==inv(a.b_root,'assets/public/scripts')
 assert (a.a_dist,a.a_index,a.b_dist,a.b_index)==('b1be7ba5348c97021289e675b03a214e0d227ceb3a4576b0ed3765f0dd1d6b83','2ba1df6a30739c7fa07c01f91fd1eeb9eec421d02e42b16d0643fdc2a55054b0','1168b23aa84660a72121ba2f8eac36947a06ed86027dcddd8e319a8b7d3c75b9','d0d06a9d4433b56e50ce9320610468e0b0c1fdc915e47679ff3b72ccb6084542')
 assert dig(inv(a.a_root,'dist'))==a.a_dist and sha(a.a_root/'dist/index.html')==a.a_index
 assert dig(inv(a.b_root,'dist'))==a.b_dist and sha(a.b_root/'dist/index.html')==a.b_index
 recipe=json.loads(a.sidecar.read_bytes());assert recipe['source']['sha256']==CANON and recipe['source']['projectId']==json.loads(a.project.read_bytes())['project']['id']
 a.out.mkdir();r={'schema':'W4a-VIEWV2-v3-existing-shot-key-public-ui-only','base':BASE,'priorTscHOLD':'2bf75d08ecee35f400b60c03ea06b36ea83be57c','priorActualHOLD':'f5793b1877d737a727d135bbe1ebc244edebade0','terminal':'HOLD','width':a.width,'baseSource':ROOTSRC,'candidateSource':BSRC,'sourceProjectSHA':PROJECT,'sidecarSHA':SIDECAR,'sourceCanonicalSHA':CANON,'aDist':a.a_dist,'bDist':a.b_dist,'aIndex':a.a_index,'bIndex':a.b_index,'noRendererAdmission':True,'arms':{},'cross':[]}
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
  def save_sidecar(tag,expected):
   open_card()
   with pg.expect_download(timeout=30000)as ev:card.get_by_role('button',name='別JSON保存').click()
   path=d/(tag+'.sidecar.json');ev.value.save_as(str(path));z['downloads'][path.name]={'sha256':sha(path),'bytes':path.stat().st_size,'suggested':ev.value.suggested_filename}
   ck('saved independent sidecar exact semantic source '+tag,json.loads(path.read_bytes())==expected and ev.value.suggested_filename.startswith('walkthrough_')and ev.value.suggested_filename.endswith('.floorplan-walkthrough.json'))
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
  def row(shot_id):return card.locator('[data-shot-id='+json.dumps(shot_id)+']')
  def open_shot(shot_id):
   open_card();q=row(shot_id);details=q.locator(':scope > details')
   if details.get_attribute('open') is None:details.locator(':scope > summary').click()
   expect(details).to_have_attribute('open','')
   return q.locator('[data-role="walkthrough-shot-inspector"]')
  def inspector(shot_id,track='basics',key_time=None):
   ins=open_shot(shot_id);expect(ins).to_be_visible();ins.get_by_label('項目',exact=True).select_option(track)
   if key_time is not None:ins.get_by_label('キーフレーム（ショット内秒）',exact=True).select_option(str(key_time))
   expect(ins).to_have_attribute('data-track',track);return ins
  def controls(ins,tag):
   metrics=ins.locator('button,select,input,summary').evaluate_all("""els=>els.filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').map(e=>{const r=e.getBoundingClientRect();return {tag:e.tagName,label:e.getAttribute('aria-label')||e.innerText||e.closest('label')?.innerText||'',width:r.width,height:r.height}})""")
   z.setdefault('controlMetrics',{})[tag]=metrics;persist()
   ck('44px exact visible inspector controls '+tag,bool(metrics) and all(x['width']>=44 and x['height']>=44 for x in metrics) and pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
  def draft(ins):
   ins.get_by_role('button',name='編集',exact=True).press('Enter')
   expect(ins.get_by_role('button',name='適用',exact=True)).to_be_visible()
   ck('draft disables separate load/save/clear, navigation and unselected shot edit',all(card.get_by_role('button',name=n,exact=True).is_disabled() for n in ['計画を読込','別JSON保存','閉じる']) and ins.get_by_label('項目',exact=True).is_disabled() and card.locator('[data-shot-id] > details > summary[aria-disabled="true"]').count()==2)
  def cancel(ins):
   ins.get_by_role('button',name='取消',exact=True).press('Space');expect(ins.get_by_role('button',name='編集',exact=True)).to_be_visible()
   expect(card.get_by_role('button',name='別JSON保存',exact=True)).to_be_enabled()
  def apply(ins,source_state='current'):
   ins.get_by_role('button',name='適用',exact=True).press('Enter')
   expect(card.get_by_text('別計画へ適用済み。',exact=True)).to_be_visible(timeout=30000);state(source_state)
   expect(card.locator('[data-role="walkthrough-shot-inspector"]')).to_have_count(0)
  def invalid(ins,feedback):
   ins.get_by_role('button',name='適用',exact=True).click();expect(ins.get_by_role('alert')).to_have_text(feedback,timeout=30000)
   ck('invalid keeps staged editor and save disabled',ins.get_by_role('button',name='取消',exact=True).is_visible()and card.get_by_role('button',name='別JSON保存',exact=True).is_disabled())
   cancel(ins)
  def fill(ins,label,val):ins.get_by_label(label,exact=True).fill(str(val))
  try:
   pg.goto(url+'/',wait_until='domcontentloaded');load_project();group('plan');right('表示');absent('2D scope');group('split');right('表示');absent('split scope');group('three');set_template('作業');absent('Work scope')
   set_template('プレゼン');group('plan');before=bundle('before');base=json.loads(before['json'].read_bytes())
   ck('committed native source identity and template',base['viewSettings']['template']=='presentation'and base['project']['id']==recipe['source']['projectId'])
   flags=history_flags();group('three');open_card();state('empty');import_sidecar(a.sidecar);state('current')
   expected=copy.deepcopy(recipe);ck('native two-shot exact title/cut and no playback buttons',card.locator('[data-shot-id]').count()==2 and '13秒 · 24fps · 16:9 · 2ショット' in card.inner_text() and 'カット・閉扉参照'in card.inner_text() and card.get_by_role('button',name=re.compile('再生|描画|レンダリング')).count()==0)
   save_sidecar('initial',expected);screen('01-current-timeline')
   if name=='B':
    assert recipe['shots'][0]['id']=='exterior' and recipe['shots'][1]['id']=='interior' and recipe['shots'][0]['eyeHeightMm']==1620 and recipe['shots'][0]['lens']=={'focalLengthMm':26,'sensorWidthMm':36,'nearClipMm':50}
    ins=inspector('exterior');ck('exact basic values and selected shot only',ins.locator('output').all_text_contents()[:3]==['外観','1620','26'] and card.locator('[data-role="walkthrough-shot-inspector"]').count()==1)
    controls(ins,'basic-readout');screen('02-basic-readout')
    draft(ins);fill(ins,'目線 FL (mm)','1600.1');fill(ins,'焦点距離 (mm)','28');controls(ins,'basic-draft');screen('03-basic-staged-cancel');cancel(ins);save_sidecar('cancel-exact',expected)
    ins=inspector('exterior');draft(ins);fill(ins,'目線 FL (mm)','1600.01');invalid(ins,'値または小数桁を確認。');save_sidecar('invalid-precision-exact',expected)
    ins=inspector('exterior');draft(ins);fill(ins,'焦点距離 (mm)','101');invalid(ins,'値または小数桁を確認。');save_sidecar('invalid-range-exact',expected)
    ins=inspector('exterior');draft(ins);fill(ins,'目線 FL (mm)','1600.1');fill(ins,'焦点距離 (mm)','28');ins.get_by_text('レンズ詳細',exact=True).click()
    fill(ins,'センサー幅 (mm)','37.5');fill(ins,'近クリップ (mm)','51');controls(ins,'lens-detail-draft');apply(ins)
    expected['shots'][0]['eyeHeightMm']=1600.1;expected['shots'][0]['lens']={'focalLengthMm':28,'sensorWidthMm':37.5,'nearClipMm':51}
    save_sidecar('basic-applied',expected);ins=inspector('exterior');ck('applied exact values read back',ins.locator('output').all_text_contents()[:3]==['外観','1600.1','28']);screen('04-basic-applied')
    ins=inspector('exterior','position',0);ck('fixed local endpoint and exact original X/Y',ins.get_by_label('キーフレーム（ショット内秒）',exact=True).input_value()=='0' and ins.locator('output').all_text_contents()==['3950','18250'])
    draft(ins);fill(ins,'X (mm)','3950.1');controls(ins,'position-draft');apply(ins);expected['shots'][0]['position']['keys'][0]['xMm']=3950.1;save_sidecar('position-applied',expected)
    ins=inspector('exterior','target',0);ck('target exact native track and FL',ins.locator('output').all_text_contents()==['4500','11500','1450']);draft(ins);fill(ins,'注視 FL (mm)','1450.1');apply(ins);expected['shots'][0]['aim']['track']['keys'][0]['flMm']=1450.1;save_sidecar('target-applied',expected)
    ins=inspector('interior','yaw',2.64);ck('native unwrapped angle track, local timestamp fixed',ins.locator('output').all_text_contents()==['-18'] and ins.get_by_label('キーフレーム（ショット内秒）',exact=True).input_value()=='2.64')
    draft(ins);fill(ins,'角度 (°)','-17.9');controls(ins,'yaw-draft');screen('05-yaw-staged');apply(ins);expected['shots'][1]['aim']['yaw']['keys'][1]['degrees']=-17.9;save_sidecar('yaw-applied',expected)
    ins=inspector('interior','pitch',4.4);ck('native independent pitch local key',ins.locator('output').all_text_contents()==['-5']);draft(ins);fill(ins,'角度 (°)','-4.9');apply(ins);expected['shots'][1]['aim']['pitch']['keys'][1]['degrees']=-4.9;save_sidecar('pitch-applied',expected)
    ins=inspector('interior');draft(ins);level=next(l for l in base['levels']if l['id']==expected['shots'][1]['levelId']);assert level['height']==2.8;fill(ins,'目線 FL (mm)','2800');invalid(ins,'原本との照合に失敗。変更なし。');save_sidecar('source-invalid-exact',expected)
    ins=inspector('interior');draft(ins);fill(ins,'目線 FL (mm)','1500.1');group('plan');right('表示');absent('draft scope exit hides sidecar');group('three');open_card();state('current');expect(card.locator('[data-role="walkthrough-shot-inspector"]')).to_have_count(0);save_sidecar('scope-discard-exact',expected)
   else:
    q=open_shot('exterior');ck('legacy A0/A1 has no keyframe editor or Apply',q.count()==0 and card.get_by_role('button',name='適用',exact=True).count()==0);screen('02-legacy-shot-readout');save_sidecar('baseline-unchanged',expected)
   ck('all independent sidecar actions keep native Undo/Redo flags',history_flags()==flags)
   group('plan');edit_x(base);group('three');open_card();state('stale');save_sidecar('stale-before',expected)
   if name=='B':
    ins=inspector('interior');draft(ins);fill(ins,'タイトル','内観・編集案');apply(ins,'stale');expected['shots'][1]['title']='内観・編集案';save_sidecar('stale-applied',expected);screen('06-stale-applied')
   close();btn('元に戻す').click();open_card();state('current');save_sidecar('undo-source-current',expected)
   q=right('表示');lock=q.get_by_role('checkbox',name='ロック',exact=True);expect(lock).not_to_be_checked();lock.check();open_card();state('stale');save_sidecar('locked-before',expected)
   close();group('viewing');open_card();state('stale');ck('native editing protection active',pg.locator('button[data-group-value="viewing"]').get_attribute('aria-pressed')=='true' and right('表示').get_by_role('checkbox',name='ロック',exact=True).is_disabled())
   open_card()
   if name=='B':
    ins=inspector('exterior');draft(ins);fill(ins,'タイトル','外観・閲覧調整');apply(ins,'stale');expected['shots'][0]['title']='外観・閲覧調整';save_sidecar('viewer-locked-applied',expected)
   else:save_sidecar('viewer-locked-unchanged',expected)
   close();group('editing');btn('元に戻す').click();open_card();state('current');save_sidecar('final-source-current',expected)
   group('plan');after=bundle('after')
   ck('ordinary seven raw exact (including PNG)',all(sha(before[k])==sha(after[k])for k in NORMAL if k!='pdf'))
   ck('A3 PDF exact except predeclared trailer ID',pdfcanonical(before['pdf'])==pdfcanonical(after['pdf']))
   group('three');open_card();state('current');load_project(cancel=True);open_card();state('current');save_sidecar('cancel-native-replacement-retains',expected)
   if name=='B':
    ins=inspector('exterior');draft(ins);fill(ins,'タイトル','破棄するドラフト');right('出力');absent('other tab discards draft before native replacement')
   load_project();group('three');set_template('プレゼン');open_card();state('empty');ck('same-ID native replacement clears plan and draft',card.locator('[data-role="walkthrough-sidecar-record"]').count()==0 and card.locator('[data-role="walkthrough-shot-inspector"]').count()==0)
   import_sidecar(a.sidecar);state('current');save_sidecar('reimport-original',recipe);card.get_by_role('button',name='閉じる',exact=True).click();state('empty')
   ck('explicit clear no record or draft',card.locator('[data-role="walkthrough-sidecar-record"]').count()==0 and card.locator('[data-role="walkthrough-shot-inspector"]').count()==0)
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
  cross('source/data/dist inventory unchanged',inv(a.a_root,'src')==ai and inv(a.b_root,'src')==bi and dig(inv(a.a_root,'assets/public/scripts'))==DATA and inv(a.a_root,'assets/public/scripts')==inv(a.b_root,'assets/public/scripts') and dig(inv(a.a_root,'dist'))==a.a_dist and dig(inv(a.b_root,'dist'))==a.b_dist)
  r['terminal']='W4A_EXISTING_SHOT_KEY_EDIT_SCOPED_PASS_UI_ONLY';persist()
 except Exception:persist();raise
if __name__=='__main__':main()
