import json,copy
from pathlib import Path
p=Path(__file__).parent;d=json.loads(Path('/tmp/floorplan-20261223/1435/kitchen-five.json').read_text());src=json.loads(Path('/tmp/floorplan-20261223/1405/catalog-retry/authored.json').read_text())
pr=d['project'];pr.update(id='qa-cafe-1450',name='カフェ厨房・客席 UI検証プラン',storeType='cafe',frontage=10,depth=7.5,ceilingHeight=2.8,expectedCustomers=16,staffCount=3,notes='Synthetic equipment and design-mode QA; not construction, accessibility, ventilation or route compliance.')
pr['footprint']['base']['regions'][0]['outer']['points']=[{'x':0,'y':0},{'x':10,'y':0},{'x':10,'y':7.5},{'x':0,'y':7.5}]
z=d['zones'][0];d['zones']=[dict(z,id='qa-kitchen',kind='kitchen',name='厨房',x=.25,y=.25,width=6.55,depth=3.1,color='#c76f5c'),dict(z,id='qa-service',kind='service',name='提供・会計',x=7.0,y=.25,width=2.75,depth=3.1,color='#7fb7a8'),dict(z,id='qa-dining',kind='dining',name='客席',x=.25,y=3.55,width=7.4,depth=3.7,color='#e7a977'),dict(z,id='qa-entrance',kind='entrance',name='入口',x=7.85,y=5.4,width=1.9,depth=1.85,color='#7fb7a8')]
positions={'hoshizaki-hr75bt3':(.50,.55,180),'tanico-tre-pr-150':(1.55,.55,180),'tanico-tre-wt180nb':(3.35,.55,180),'maruzen-m822e':(3.95,.69,180),'maruzen-bsm1-126rn':(5.45,.55,180),'hoshizaki-ssb48dt':(8.6,1.35,180)}
for f in d['fixtures']:
 f['x'],f['y'],f['rotation']=positions[f['assetPresetId']]
template=next(f for f in src['fixtures'] if f['kind']=='table4')
for i,(x,y) in enumerate([(1.0,4.2),(4.0,4.2),(1.0,6.0),(4.0,6.0)]):
 d['fixtures'].append(dict(template,id=f'qa-table{i}',levelId=d['levels'][0]['id'],x=x,y=y,rotation=0))
d['fixtures'].append({'id':'qa-service-table','name':'提供カウンター（汎用）','kind':'counter','levelId':d['levels'][0]['id'],'x':7.0,'y':2.45,'width':1.5,'depth':.6,'height':.95,'rotation':0,'color':'#967c61','phase':'new','locked':False})
d['walls']=[];d['openings']=[];d['viewSettings']['layers'].update(walls=False,openings=False,annotations=False,spaces=True)
(p/'scene.json').write_text(json.dumps(d,ensure_ascii=False,indent=2))
