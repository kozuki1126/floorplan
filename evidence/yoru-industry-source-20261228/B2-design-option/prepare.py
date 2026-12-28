#!/usr/bin/env python3
"""YORU B source-only authored kitchen-front authority, no CG hidden front wall override, no placement/operation."""
import pathlib,json,hashlib,sys
P=pathlib.Path;A=P('/tmp/yoru-private-ceiling.floorplan.json')
ASHA='be3b084033232eb9ff953c89eaea35964f5f0bb9707fea36b7c40e6a5a302660'
W={'id':'wall-fictional-ramen-yoru-kitchen-front-authored-v2','name':'厨房前面 壁（架空意匠参考・施工未確認）','levelId':'level_ground','start':{'x':0,'y':3.8},'end':{'x':8,'y':3.8},'thickness':.09,'height':2.8,'baseOffset':0,'materialId':'mat_wall_white','phase':'new','locked':False}
O=[{'id':'opening-fictional-ramen-yoru-kitchen-view-fixed-v2','name':'厨房固定見学窓（受渡・開閉なし）','kind':'window','hostWallId':W['id'],'offset':1.95,'width':3.3,'height':1.15,'sillHeight':.95,'handing':'left','operation':'fixed','locked':False},{'id':'opening-fictional-ramen-yoru-kitchen-passage-v2','name':'厨房仮定通路 W1400 H2065（使用未確認）','kind':'passage','hostWallId':W['id'],'offset':4.9,'width':1.4,'height':2.065,'sillHeight':0,'handing':'left','operation':'none','locked':False}]
ZID='zone-fictional-ramen-yoru-kitchen';AUTH={'wallId':W['id'],'openingIds':[o['id']for o in O]}
sha=lambda b:hashlib.sha256(b).hexdigest()
enc=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':')).encode()
def make():
 a=A.read_bytes();assert sha(a)==ASHA;d=json.loads(a)
 assert len(d['fixtures'])==24 and len(d['assets'])==12 and len(d['walls'])==1 and len(d['openings'])==3 and len(d['ceilings'])==1
 z=next(x for x in d['zones']if x['id']==ZID);assert (z['x'],z['y'],z['width'],z['depth'])==(0,0,8,3.8)and 'frontWallAuthorityV1'not in z
 assert d['project']['planningReference']['gaps'][1]['key']=='counter'and d['project']['planningReference']['gaps'][1]['rectMm']==[300,4800,3300,600]
 # Exact literal source edit only. Native identity and all other bytes preserved by reverse.
 oldz=enc(z);newz=enc(dict(z,frontWallAuthorityV1=AUTH));assert a.count(oldz)==1
 oldw=b'],"openings":[';neww=b','+enc(W)+oldw;assert a.count(oldw)==1
 oldo=b'],"ceilings":[';newo=b','+b','.join(enc(o)for o in O)+oldo;assert a.count(oldo)==1
 b=a.replace(oldz,newz).replace(oldw,neww).replace(oldo,newo);assert b.replace(newo,oldo).replace(neww,oldw).replace(newz,oldz)==a
 q=json.loads(b);assert len(q['walls'])==2 and len(q['openings'])==5 and q['fixtures']==d['fixtures']and q['fixtureTypes']==d['fixtureTypes']and q['assets']==d['assets']and q['project']==d['project']and q['ceilings']==d['ceilings']
 # Match existing explicit authoring contract source conditions (not actual app invocation).
 assert W['start']['y']==W['end']['y']==z['y']+z['depth'] and W['height']==d['project']['ceilingHeight']
 cursor=0
 for o in O:
  f,t=o['offset']-o['width']/2,o['offset']+o['width']/2
  assert 0<=f<t<=8 and f>=cursor and 0<=o['sillHeight']<o['sillHeight']+o['height']<=2.8;cursor=t
 # Nominal rectangles only: the passage is outside the preserved unplaced service counter reserve and current closed fixtures along a conceptual x4900 line between Y3800..5000.
 assert round(O[1]['offset']-O[1]['width']/2,9)==4.2 and round(O[1]['offset']+O[1]['width']/2,9)==5.6
 assert 4.2>3.6
 for f in d['fixtures']:
  assert not(f['x']<=4.9<=f['x']+f['width'] and f['y']<5 and f['y']+f['depth']>3.8)
 r={'terminal':'YORU_B_EXPLICIT_KITCHEN_FRONT_SOURCE_ONLY','sourceA':ASHA,'sourceB':sha(b),'sourceBBytes':len(b),'nativeProjectIdRetained':d['project']['id'],'sourceAuthorityZoneId':ZID,'wall':W,'openings':O,'originalBytesRestoredExact':True,'unchangedFixtures':24,'unchangedAssets':12,'unchangedUnplacedGaps':5,'onlySourceWallOpeningAuthorityChanges':True,'renderCandidateNotAdopted':True,'limitations':['Front authority only: current contract retains legacy back/left/right zone partitions; separate source issue, do not claim all hidden auto walls solved.','Fixed viewing window is not service/food pass-through and does not fulfill counter reservation. Staff passage is schematic, not route/safety/operation/installation certification.','No fixture, lighting, price, material changes outside existing authored wall material, no actual CAD/GLB/CG yet.']}
 return b,r
if __name__=='__main__':
 b,r=make()
 if len(sys.argv)==1:print(json.dumps({'candidate':b.decode(),'receipt':r},ensure_ascii=False))
 else:
  dest,rec=map(P,sys.argv[1:]);assert not dest.exists()and not rec.exists()
  with dest.open('xb')as f:f.write(b)
  with rec.open('x')as f:json.dump(r,f,ensure_ascii=False,indent=2);f.write('\n')
  print(r['terminal'])
