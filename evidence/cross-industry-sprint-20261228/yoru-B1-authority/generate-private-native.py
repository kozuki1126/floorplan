#!/usr/bin/env python3
"""YORU B1 PRIVATE native source transaction. Emits candidate or read-only receipt.
No model/data registration, UI, renderer or storage mutation. A0 inverse byte exact.
"""
import argparse, copy, hashlib, json
from pathlib import Path
from decimal import Decimal as D
SOURCE_SHA='c40c6c344e23c54cff0207fbbe0b6d6fed4999a246d0d909848c86a699f62ad8'
ZONE='zone-fictional-ramen-yoru-kitchen'
WALL='wall-fictional-ramen-yoru-b1-kitchen-front'
OPEN='opening-fictional-ramen-yoru-b1-kitchen-passage'
LINK={'wallId':WALL,'openingIds':[OPEN]}
W={'id':WALL,'name':'B1 厨房正面・架空明示壁（取付施工未確認）','levelId':'level_ground','start':{'x':0,'y':3.8},'end':{'x':8,'y':3.8},'thickness':.09,'height':2.8,'baseOffset':0,'phase':'new','locked':False}
O={'id':OPEN,'name':'B1 厨房通路・公称参考（実有効幅・施工未確認）','kind':'passage','hostWallId':WALL,'offset':4,'width':2.88,'height':2.12,'sillHeight':0,'handing':'left','operation':'none','locked':False}
def sha(b):return hashlib.sha256(b).hexdigest()
def dump(v):return json.dumps(v,ensure_ascii=False,separators=(',',':')).encode()
def exact_replace(b,a,c):
 assert b.count(a)==1,('ambiguous splice',a[:70])
 return b.replace(a,c,1)
def build(raw):
 assert sha(raw)==SOURCE_SHA
 d=json.loads(raw);assert d['app']=='floorplan' and d['version']==4
 assert d['project']['id']=='business-sample-fictional-ramen-yoru'
 assert len(d['fixtures'])==24 and len(d['assets'])==12 and len(d['walls'])==1 and len(d['openings'])==3
 assert d['levels']==[{'id':'level_ground','name':'1階','elevation':0,'height':2.8,'locked':False}]
 assert len(d['project']['planningReference']['gaps'])==5 and sum(x['priority']=='P0' for x in d['project']['planningReference']['gaps'])==3
 assert not any(x['id'] in (WALL,OPEN) for group in ('walls','openings') for x in d[group])
 z=[z for z in d['zones'] if z['id']==ZONE];assert len(z)==1
 z=z[0];assert (z['kind'],z['levelId'],z['x'],z['y'],z['width'],z['depth'])==('kitchen','level_ground',0,0,8,3.8)
 assert 'frontWallAuthorityV1' not in z and 'polygon' not in z
 # Three exact raw tokens only, whitespace/number spellings in every other byte retained.
 changes=[(dump(z),dump({**z,'frontWallAuthorityV1':LINK})),(b'"walls":'+dump(d['walls']),b'"walls":'+dump(d['walls']+[W])),(b'"openings":'+dump(d['openings']),b'"openings":'+dump(d['openings']+[O]))]
 b=raw
 for old,new in changes:b=exact_replace(b,old,new)
 r=b
 for old,new in reversed(changes):r=exact_replace(r,new,old)
 assert r==raw
 bdoc=json.loads(b);restore=copy.deepcopy(bdoc)
 rz=next(z for z in restore['zones'] if z['id']==ZONE);assert rz.pop('frontWallAuthorityV1')==LINK
 assert restore['walls'].pop()==W and restore['openings'].pop()==O and restore==d
 # Fixed body/cardinal geometry vs full wall band, independent of passage cutout.
 # This is stricter than treating the opening as empty, but not actual operations.
 lo=D('3.755');hi=D('3.845');body=[]
 for f in d['fixtures']:
  x,y,w,h=map(lambda v:D(str(v)),(f['x'],f['y'],f['width'],f['depth']))
  assert f['rotation'] in (0,180) and w>0 and h>0
  ix=max(D(0),min(D(8),x+w)-max(D(0),x));iy=max(D(0),min(hi,y+h)-max(lo,y));assert ix*iy==0,('wall band intersection',f['id'])
  if x+w>=0 and x<=8:
   gap=max(D(0),lo-(y+h),y-hi)
   body.append({'id':f['id'],'rotation':f['rotation'],'closedRectangleMm':[str(t*1000) for t in (x,y,x+w,y+h)],'wallBandAxisGapMm':str(gap*1000),'closedBodyIntersectionM2':str(ix*iy)})
 body.sort(key=lambda row:D(row['wallBandAxisGapMm']))
 assert D(body[0]['wallBandAxisGapMm'])==105
 # Independent opening station arithmetic, no source renderer or room-graph execution.
 a=D(str(O['offset']))-D(str(O['width']))/2;c=D(str(O['offset']))+D(str(O['width']))/2
 assert (a,c)==(D('2.56'),D('5.44'))
 receipt={'terminal':'YORU_B1_PRIVATE_NATIVE_SOURCE_EXACT_INVERSE_STATIC_ONLY','original':{'sha256':sha(raw),'bytes':len(raw)},'candidate':{'sha256':sha(b),'bytes':len(b)},'inverseByteExact':True,'nonTargetParsedExact':True,'sourceDeltaOnly':['zones[0].frontWallAuthorityV1','walls append1','openings append1'],'fixtureCount':24,'assetCount':12,'wallCount':[1,2],'openingCount':[3,4],'gapsUnchanged':5,'p0GapsUnchanged':3,'planningKeyUnchangedExpectedStale':True,'wall':W,'opening':O,'link':LINK,'nominal':{'wallLengthMm':8000,'wallThicknessMm':90,'hostYmm':3800,'wallBandYmm':[3755,3845],'openingSpanMm':[2560,5440],'openingWidthMm':2880,'openingHeightMm':2120,'sillMm':0,'wallHeightMm':2800,'headRemainingHeightMm':680,'serviceZoneOverlapWidthMm':1140,'unzonedSpanWidthMm':1740,'effectiveClearWidth':'unknown'},'closedFixtureWallBandReference':body,'originalFixtureTypesAssetsPricesAndMetadataUnchanged':True,'authorChoice':'fictional B1 geometry-envelope comparison only; no existing or approved facility/operation','actualNativeParser':False,'actualRoomConnectivity':False,'actualCad':False,'actualRawGlb':False,'actualBrowser':False,'actualConstruction':False}
 return b,receipt
def main():
 a=argparse.ArgumentParser();a.add_argument('--source',type=Path,required=True);a.add_argument('--emit',choices=['native','receipt'],required=True);q=a.parse_args();b,r=build(q.source.read_bytes())
 if q.emit=='native':
  import sys;sys.stdout.buffer.write(b)
 else:print(json.dumps(r,ensure_ascii=False,indent=2))
if __name__=='__main__':main()
