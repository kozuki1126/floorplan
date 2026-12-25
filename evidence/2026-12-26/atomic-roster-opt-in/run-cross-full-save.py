"""Ordinary public full sample capture (2D, no diagnostic or 3D).
Run one sample per fresh browser context, explicit build pin.
"""
import argparse,hashlib,json,threading,http.server,socketserver,functools,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('--dist',type=Path,required=True);p.add_argument('--expected-build',required=True);p.add_argument('--source-root',type=Path,required=True);p.add_argument('--source-mode',choices=['adopted','optin'],required=True);p.add_argument('--pins',type=Path,required=True);p.add_argument('--case',choices=['cafe-opaque5','convenience-open-chilled5'],required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(a.dist/'index.html')==a.expected_build
assert sha(a.pins)=='fe817b84eedcb2e7020b328428bbf95396ae832511adc32e245cbc3df44efafd'
pins=json.loads(a.pins.read_text());case=pins['cases'][a.case]
source=a.source_root;raw=json.loads((source/case['sourceManifest']).read_text());s=next(x for x in raw['scenes'] if x['id']==case['sourceSampleId']) if 'scenes' in raw else raw
expected_source=dict(pins['sourceFiles'])
if a.source_mode=='optin':expected_source['src/components/ThreePreview.tsx']='81b3791b381af666628d93bd28d730c4777b3a2d06ede7b25686630b2403a0b6'
def source_exact():
 return all(sha(source/k)==v for k,v in expected_source.items()) and all(sha(source/'src/assets/builtin'/m[lod]['file'])==m[lod]['sha256'] and (source/'src/assets/builtin'/m[lod]['file']).stat().st_size==m[lod]['bytes'] for m in case['assets'].values() for lod in ('near','far'))
assert source_exact()
def normalized(x):
 if isinstance(x,list):return [normalized(v) for v in x]
 if isinstance(x,dict):return {k:normalized(v) for k,v in x.items()}
 if isinstance(x,float) and x.is_integer():return int(x)
 return x
def fnv(x):
 t=json.dumps(normalized(x),sort_keys=True,ensure_ascii=False,separators=(',',':')).encode('utf-16-le');h=2166136261
 for i in range(0,len(t),2):h=((h^(t[i]+256*t[i+1]))*16777619)&0xffffffff
 return f'manifest-v1-fnv32-{h:08x}-{len(t)//2}'
out=a.output;out.mkdir(parents=True,exist_ok=False)
r={'scope':'ordinary full 2D sample save only; source for separate QA subset','case':a.case,'sample':s['id'],'expectedBuild':a.expected_build,'sourceMode':a.source_mode,'sourcePins':expected_source,'pinManifestSha':sha(a.pins),'errors':[],'consoleErrors':[]}
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist)));threading.Thread(target=srv.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
  c=b.new_context(viewport={'width':1440,'height':900},accept_downloads=True);page=c.new_page();page.set_default_timeout(25000)
  page.on('pageerror',lambda e:r['errors'].append(str(e)));page.on('console',lambda m:r['consoleErrors'].append(m.text) if m.type=='error' else None)
  def button(name):return page.get_by_role('button',name=name,exact=True)
  def tab(name):page.get_by_role('tab',name=name,exact=True).click()
  def save(name):
   tab('出力')
   with page.expect_download(timeout=30000) as dl:page.get_by_role('button',name='JSON プロジェクト保存',exact=False).click()
   f=out/name;dl.value.save_as(str(f));return f,json.loads(f.read_text())
  try:
   url='http://127.0.0.1:'+str(srv.server_address[1])+'/';page.goto(url);assert page.url==url
   tab('出力');menu=page.get_by_role('combobox',name='業態別設計サンプル');assert menu.locator('option').count()==25 and menu.locator('option[value="'+s['id']+'"]').count()==1
   menu.select_option(s['id']);button('選択中の業態サンプルを読み込む').click();button('読み込んで置き換える').click()
   tab('編集');page.locator('button[data-group-value="plan"]').click();button('図面全体を表示').click()
   assert page.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0
   f=out/'actual-full-plan.png';page.screenshot(path=str(f));r['screenSha256']=sha(f)
   f,d=save('loaded.json');pr=d['project'];assert pr['id']=='business-sample-'+s['id'] and [pr['frontage'],pr['depth']]==[v/1000 for v in case['footprintMm']] and pr['ceilingHeight']==case['ceilingHeightMm']/1000
   assert len(d['levels'])==1 and d['levels'][0]['id']=='level_ground' and len(d['fixtures'])==case['sourceSampleCount']
   fs={x['id']:x for x in d['fixtures']};assert len(fs)==len(s['fixtures'])
   for x in s['fixtures']:
    v=fs['fixture-'+s['id']+'-'+x['key']];assert v['assetPresetId']==x['presetId'] and v['levelId']=='level_ground' and v['phase']=='new'
    assert [v[k] for k in ('width','depth','height','x','y','rotation')]==[*(n/1000 for n in x['nominalMm']),x['xMm']/1000,x['yMm']/1000,x['rotationDeg']]
   o=pr['planningReference']['origin'];assert o['sampleId']==s['id'] and o['sourceVersion']==fnv(s) and o['sourceKind']=='builtin-business-sample'
   assert len(pr['planningReference']['gaps'])==case['originalGapCount'] and len(d['zones'])==case['originalZoneCount'] and len(s['routes'])==case['originalRouteCount']
   for x,y in zip(pr['planningReference']['gaps'],s['gaps']):
    assert x['state']=='unplaced-reference' and x['key']==y['key'] and x['label']==y['label'] and x['priority']==y['priority'] and x['backlogIds']==y.get('backlogIds',[]) and x.get('rectMm')==y.get('requiredRectMm') and x.get('sizeBasis')==y.get('sizeBasis') and x['reason']==y['reason']
   zones={x['id']:x for x in d['zones']}
   for z in s['zones']:
    v=zones['zone-'+s['id']+'-'+z['key']];assert v['kind']==z['kind'] and v['levelId']=='level_ground' and [v[k] for k in ('x','y','width','depth')]==[a/1000 for a in z['rectMm']]
   assert pr['planningReference'].get('planningMemos',[])==s.get('planningMemos',[])
   q,_=save('after.json');r['documentByteInvariant']=q.read_bytes()==f.read_bytes();assert r['documentByteInvariant']
   r['fullSha256']=sha(f);r['manifestOriginVersion']=fnv(s);r['fixtureCount']=len(fs);r['sourceInvariant']=source_exact();assert r['sourceInvariant']
   r['captureCompleted']=True
  except Exception as e:
   r['errors'].append(str(e));r['exception']=traceback.format_exc()
   try:page.screenshot(path=str(out/'HOLD.png'))
   except Exception:pass
  finally:b.close()
finally:srv.shutdown();srv.server_close()
ok=bool(r.get('captureCompleted') and not r['errors'] and not r['consoleErrors']);r['outcome']='FULL_SOURCE_SAMPLE_SAVE_PASS' if ok else 'FULL_SOURCE_SAMPLE_SAVE_HOLD'
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(r['outcome'],r.get('fullSha256'),r['errors'],flush=True)
raise SystemExit(0 if ok else 1)
