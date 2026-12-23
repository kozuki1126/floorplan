import json,sys,copy
from pathlib import Path
path=Path(sys.argv[1]);d=json.loads(path.read_text())
d['project'].update(id='qa-compact-kitchen-1350',name='厨房実寸・軽量表示 検証室',frontage=6,depth=5,ceilingHeight=2.7,expectedCustomers=0,staffCount=2,notes='Synthetic QA only. Not a construction or installation plan.')
points=d['project']['footprint']['base']['regions'][0]['outer']['points']
points[:]=[dict(x=0,y=0),dict(x=6,y=0),dict(x=6,y=5),dict(x=0,y=5)]
d['levels']=d['levels'][:1];d['levels'][0].update(height=3)
d['verticalConnections']=[];d['openings']=[];d['obstacles']=[];d['ceilings']=[];d['underlays']=[]
d['zones']=[dict(d['zones'][0],id='qa-kitchen',x=.2,y=.2,width=5.6,depth=4.6,name='厨房検証室')]
wall=d['walls'][0]
d['walls']=[dict(wall,id='qa-back',name='W-Q1',start={'x':0,'y':0},end={'x':6,'y':0},height=2.7),dict(wall,id='qa-left',name='W-Q2',start={'x':0,'y':0},end={'x':0,'y':5},height=2.7)]
f=d['fixtures'];fr=next(x for x in f if x.get('assetPresetId')=='hoshizaki-hr75bt3');w=next(x for x in f if x.get('assetPresetId')=='tanico-tre-wt180');s=next(x for x in f if x.get('assetPresetId')=='maruzen-m822e');sink=next(x for x in f if x['id']=='ground_sink')
fr.update(x=.35,y=.4,rotation=180)
w.update(x=1.35,y=.4,rotation=180)
s.update(x=1.95,y=.51,rotation=180)
sink.update(x=3.45,y=.4,rotation=180)
d['fixtures']=[fr,w,s,sink];ids={x.get('fixtureTypeId') for x in d['fixtures']};d['fixtureTypes']=[x for x in d['fixtureTypes'] if x['id'] in ids]
d['viewSettings']['layers']['annotations']=False
d['viewSettings']['layers']['walls']=False
d['viewSettings']['layers']['openings']=False
# Source follows the previous real app-exported JSON. Measurements deliberately relocate fixtures but preserve exact source dimensions and identities.
Path(sys.argv[2]).write_text(json.dumps(d,ensure_ascii=False,indent=2))
