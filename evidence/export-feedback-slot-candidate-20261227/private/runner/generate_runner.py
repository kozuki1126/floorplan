from pathlib import Path
D=Path(__file__).resolve().parent;W=D.parent
s=(W/'equipment-export-feedback-aonly-1816-static/actual.py').read_text()
def sub(a,b):
 global s
 assert s.count(a)==1, a
 s=s.replace(a,b)
sub('A-only current build public success-message obstruction observation. No candidate, no DOM/CSS edits, no injected status or programmatic scrolling. Run widths independently and preserve all terminal receipts.','A0/B/A1 public feedback-slot actual. Real success/neutral/error/long filename; no controlled recovery injection or ordinary A3 claim. Widths and arms separately.')
sub("a=P.parse_args()\nR=W/'floorplan-recovered-repo';pin=json.loads((D/'pins.json').read_text());", "P.add_argument('--arm',choices=['A0','B','A1'],required=True);P.add_argument('--pins',type=Path,required=True);a=P.parse_args()\nallPins=json.loads(a.pins.read_text());pin=allPins['base'];stage=allPins['stages']['B'if a.arm=='B'else'A'];R=Path(stage['path']);")
sub("len(s)==pin['sourceCount'] and DIG(s)==pin['sourceDigest'] and DIG(inv(['assets','public','scripts']))==pin['dataDigest'] and DIG(inv(['dist']))==pin['distDigest'] and H(R/'dist/index.html')==pin['build']", "len(s)==stage['sourceCount'] and DIG(s)==stage['sourceDigest'] and DIG(inv(['assets','public','scripts']))==stage['dataDigest'] and DIG(inv(['dist']))==stage['distDigest'] and H(R/'dist/index.html')==stage['build']")
sub("r={'scope':pin['scope'],'outcome':'HOLD','width':a.width,'pins':pin,", "r={'scope':allPins['scope'],'outcome':'HOLD','width':a.width,'arm':a.arm,'pins':allPins,'pinsSHA256':H(a.pins),")
sub('statusClass:msg?.className??null,bodyScrollTop',"statusClass:msg?.className??null,hostRect:rect(panel.querySelector('[data-role=export-feedback-host]')),hostOwnsStatus:!!msg&&!!msg.closest('[data-role=export-feedback-host]'),statusBodyIntersectionArea:s?Math.max(0,Math.min(s.right,v.right)-Math.max(s.left,v.left))*Math.max(0,Math.min(s.bottom,v.bottom)-Math.max(s.top,v.top)):0,bodyScrollTop")
sub("  targets=['equipment-summary','json-action'];base={k:observe('no-message',k)for k in targets}", '''  NORMAL={'json':'JSON プロジェクト保存','svg':'SVG図面','dxf':'DXF','fixtures.csv':'什器表CSV','zones.csv':'面積表CSV','specifications.csv':'仕様根拠CSV'}
  def normal(pre):
   q=panel().locator('[data-role="standard-plan-exports"]');out={}
   for ext,label in NORMAL.items():
    b=q.get_by_role('button',name=re.compile('^'+re.escape(label)));expect(b).to_have_count(1);expect(b).to_be_enabled()
    with pg.expect_download(timeout=60000)as dl:b.click()
    f=O/(pre+'.'+ext);dl.value.save_as(str(f));r['artifacts'][f.name]=H(f);out[ext]=f;persist()
   return out
  normals0=normal('normal-before');tab('表示');output();expect(status()).to_have_count(0)
  host=panel().locator('[data-role="export-feedback-host"]')
  c('host-only-candidate-and-empty-zero',host.count()==0 if a.arm!='B'else host.count()==1 and host.evaluate('e=>e.getBoundingClientRect().height===0&&!e.hasChildNodes()'))
  targets=['equipment-summary','json-action'];base={k:observe('no-message',k)for k in targets}''')
sub("  for k,m in base.items():c('no-message-'+k+'-hit-clear',m['statusCount']==0 and len(m['hitPoints'])>=9 and all(x['target']and not x['status']for x in m['hitPoints']))",'''  for k,m in base.items():c('no-message-'+k+'-hit-clear',m['statusCount']==0 and len(m['hitPoints'])>=9 and all(x['target']and not x['status']for x in m['hitPoints']))
  prior=Path(W/f'equipment-export-feedback-aonly-{a.width}/receipt.json');oldAudit=json.loads((W/'equipment-export-feedback-aonly-all3-independent-1828.json').read_text());assert H(prior)==oldAudit[str(a.width)]['receiptSHA'] and H(W/'equipment-export-feedback-aonly-all3-independent-1828.json')==allPins['aOnlyPriorAuditSHA256'];pr=json.loads(prior.read_text())
  for k,m in base.items():
   oldm=pr['observations']['no-message-'+k]['geometry'];c('no-message-body-and-target-geometry-exact-prior-'+k,m['body']==oldm['body']and m['target']==oldm['target'])''')
sub('  # Use the normal button from a safe native scroll location for second export.', '''  if a.arm=='B':
   for k,m in active.items():
    c('success-no-overlap-hit-clear-'+k,m['hostOwnsStatus'] and m['statusBodyIntersectionArea']==0 and m['intersectionArea']==0 and not m['blocked'] and all(x['target']for x in m['hitPoints']) and m['body']['height']>=44)
    c('success-host-height-is-reserved-'+k,m['hostRect'] is not None and abs(base[k]['body']['height']-m['body']['height']-m['hostRect']['height'])<=1)
   align('equipment-summary');summary=target('equipment-summary');summary.click();expect(panel().locator('[data-role="equipment-drawing-overview"]')).to_have_attribute('open','');summary.press('Space');expect(panel().locator('[data-role="equipment-drawing-overview"]')).not_to_have_attribute('open','');c('success-summary-native-open-close-focus',summary.evaluate('e=>e===e.ownerDocument.activeElement'))
  else:
   for k,m in active.items():c('A-status-obstruction-retained-'+k,m['intersectionArea']>=1 and m['blocked'])
  # Use the normal button from a safe native scroll location for second export.''')
start=s.index("  after=json_download('after');")
end=s.index('\nexcept Exception as e:',start)
s=s[:start]+'''  after=json_download('after');c('json-raw-before-after-exact',first.read_bytes()==after.read_bytes())
  # Existing public import paths produce real neutral and error, no injected response.
  def actual_message(case,text,role):
   m=observe(case,'equipment-summary');c(case+'-actual-role-text-one',m['statusCount']==1 and m['statusRole']==role and m['ariaAtomic']=='true'and m['statusText']==text)
   if a.arm=='B':c(case+'-reserved-no-overlap-hit-clear',m['hostOwnsStatus']and m['statusBodyIntersectionArea']==0 and m['intersectionArea']==0 and not m['blocked']and all(x['target']for x in m['hitPoints']) and m['body']['height']>=44)
  output();menu=panel().get_by_role('combobox',name='業態別設計サンプル');menu.select_option('bakery');btn('選択中の業態サンプルを読み込む',panel()).click();pg.get_by_role('dialog').filter(has_text='JSONでドキュメント全体を置き換えますか？').get_by_role('button',name='キャンセル',exact=True).click();expect(status()).to_have_text('読み込みをキャンセルしました');actual_message('neutral','読み込みをキャンセルしました','status')
  inp=panel().locator('input[type=file][accept*="json"]');expect(inp).to_have_count(1);inp.set_input_files({'name':'invalid-synthetic.json','mimeType':'application/json','buffer':b'not-json'});expect(status()).to_have_text('読み込みに失敗: 対応していない形式です');actual_message('error','読み込みに失敗: 対応していない形式です','alert')
  # Legitimate long filename, exact already-authored synthetic document, no new data.
  longname='設計検証資料_'+('長い資料名確認'*8)+'.json';inp.set_input_files({'name':longname,'mimeType':'application/json','buffer':first.read_bytes()});btn('読み込んで置き換える').click();expect(status()).to_have_text('「'+longname+'」を読み込みました');actual_message('long-success','「'+longname+'」を読み込みました','status')
  tab('表示');output();expect(status()).to_have_count(0);c('tab-close-host-empty-no-stale-message',host.count()==0 if a.arm!='B'else host.count()==1 and host.evaluate('e=>e.getBoundingClientRect().height===0&&!e.hasChildNodes()'))
  lifecycle=json_download('lifecycle');c('lifecycle-source-exact',lifecycle.read_bytes()==first.read_bytes())
  if a.width==1440:btn('編集パネルを閉じる').click()
  else:close_mobile()
  expect(panel()).not_to_be_visible();expect(pg.locator('.export-message')).to_have_count(0);btn('編集パネルを開く').click();expect(panel()).to_be_visible();output();expect(status()).to_have_count(0);c('drawer-close-no-stale-host',host.count()==0 if a.arm!='B'else host.count()==1 and host.evaluate('e=>e.getBoundingClientRect().height===0&&!e.hasChildNodes()'))
  normals1=normal('normal-after');c('ordinary-six-raw-before-after',all(normals0[k].read_bytes()==normals1[k].read_bytes()for k in NORMAL))
  c('only-15-normal-downloads-no-pack-no-page-errors',len(r['downloads'])==15 and not r['packRequests']and not r['errors']);c('no-live-3d',pg.locator('canvas[aria-label*="3D"]').count()==0)
  r['outcome']='PASS_FEEDBACK_SLOT_NAMED_CURRENT_MESSAGES_ONLY' '''+s[end:]
(D/'actual.py').write_text(s)
