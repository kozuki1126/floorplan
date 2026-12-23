import json,sys
from pathlib import Path
d=json.load(open(sys.argv[1]));hr=json.load(open(sys.argv[2]));ssb=json.load(open(sys.argv[3]))
d['project'].update(id='qa-kitchen-equipment-1420',name='厨房実寸・軽量表示 検証室',frontage=8.5,depth=5.5,ceilingHeight=2.8,expectedCustomers=0,staffCount=3,notes='Synthetic working-kitchen visual QA only; installation, ventilation, service, passage and code not certified.')
d['project']['footprint']['base']['regions'][0]['outer']['points']=[{'x':0,'y':0},{'x':8.5,'y':0},{'x':8.5,'y':5.5},{'x':0,'y':5.5}]
d['levels']=d['levels'][:1];d['levels'][0]['height']=3
d['verticalConnections']=[];d['openings']=[];d['obstacles']=[];d['ceilings']=[];d['underlays']=[]
d['zones']=[dict(d['zones'][0],id='qa-kitchen-1420',x=.2,y=.2,width=8.1,depth=5.1,name='厨房設備検証レイアウト')]
wall=d['walls'][0];d['walls']=[dict(wall,id='qa-wall-north',name='W-Q1',start={'x':0,'y':0},end={'x':8.5,'y':0},height=2.8),dict(wall,id='qa-wall-west',name='W-Q2',start={'x':0,'y':0},end={'x':0,'y':5.5},height=2.8)]
fr=next(x for x in hr['fixtures'] if x.get('assetPresetId')=='hoshizaki-hr75bt3')
rack=next(x for x in d['fixtures'] if x.get('assetPresetId')=='tanico-tre-pr-150')
wt=next(x for x in d['fixtures'] if x.get('assetPresetId')=='tanico-tre-wt180nb')
st=next(x for x in d['fixtures'] if x.get('assetPresetId')=='maruzen-m822e')
sink=next(x for x in d['fixtures'] if x['kind']=='sink')
display=next(x for x in ssb['fixtures'] if x.get('assetPresetId')=='hoshizaki-ssb48dt')
for f,x,y in [(fr,.45,.45),(rack,1.55,.45),(wt,3.4,.45),(st,4.0,.59),(sink,5.55,.45),(display,7.2,.45)]:
 f.update(x=x,y=y,rotation=180)
d['fixtures']=[fr,rack,wt,st,sink,display];ids={x.get('fixtureTypeId') for x in d['fixtures']}
d['fixtureTypes']=[x for doc in [d,hr,ssb] for x in doc['fixtureTypes'] if x['id'] in ids];used={x.get('assetModelId') for x in d['fixtureTypes']};d['assets']=[x for doc in [d,hr,ssb] for x in doc['assets'] if x['id'] in used]
# Deduplicate stove/metadata by key and preserve near canonical references.
d['fixtureTypes']=list({x['id']:x for x in d['fixtureTypes']}.values());d['assets']=list({x['id']:x for x in d['assets']}.values())
d['viewSettings']['layers'].update(annotations=False,walls=False,openings=False,spaces=True)
Path(sys.argv[4]).write_text(json.dumps(d,ensure_ascii=False,indent=2))
