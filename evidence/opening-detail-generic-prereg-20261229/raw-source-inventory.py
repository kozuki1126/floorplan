"""Read-only raw native geometry inventory; not parser/renderer admission."""
from pathlib import Path
from collections import Counter
import hashlib,json,math,sys
P=Path(sys.argv[1])
rows=[]
for f in sorted(P.glob('*.floorplan.json')):
 b=f.read_bytes();d=json.loads(b);walls={w['id']:w for w in d['walls']};entries=[];counts=Counter();byhost={}
 assert len(walls)==len(d['walls']) and len({o['id'] for o in d['openings']})==len(d['openings'])
 for o in d['openings']:
  w=walls[o['hostWallId']];a=w['start'];z=w['end'];L=math.hypot(z['x']-a['x'],z['y']-a['y']);width=o['width'];offset=o['offset'];start=offset-width/2;end=offset+width/2;counts[o['kind']]+=1
  mark={'door':'D','window':'W','passage':'P'}[o['kind']]+str(counts[o['kind']]).zfill(2)
  finite=all(math.isfinite(v) for v in (L,width,offset,o['height'],o['sillHeight'],w['thickness']))
  info=dict(id=o['id'],name=o['name'],markProposedFromNativeOrder=mark,kind=o['kind'],hostId=w['id'],hostLevel=w['levelId'],wallName=w['name'],hostStart=a,hostEnd=z,wallLengthMm=L*1000,widthMm=width*1000,heightMm=o['height']*1000,offsetMm=offset*1000,sillMm=o['sillHeight']*1000,leftMarginMm=start*1000,rightMarginMm=(L-end)*1000,sourceOperation=o.get('operation'),sourceLeafCount=o.get('leafCount'),sourceOpensToward=o.get('opensToward'),sourceHanding=o.get('handing'),rawWithinHost=finite and width>0 and o['height']>0 and o['sillHeight']>=0 and start>=0 and end<=L)
  entries.append(info);byhost.setdefault(w['id'],[]).append((start,end,o['id']))
 conflicts=[]
 for h,x in byhost.items():
  x.sort()
  for prev,cur in zip(x,x[1:]):
   if cur[0]<prev[1]:conflicts.append([h,prev[2],cur[2],(prev[1]-cur[0])*1000])
 rows.append(dict(file=f.name,bytes=len(b),sha256=hashlib.sha256(b).hexdigest(),projectId=d['project']['id'],walls=len(walls),fixtures=len(d['fixtures']),zones=len(d['zones']),openings=len(entries),ceilings=len(d['ceilings']),levels=len(d['levels']),verticalConnections=len(d['verticalConnections']),underlays=len(d.get('underlays',[])),rawAllWithinHost=all(e['rawWithinHost'] for e in entries),rawIntervalsOverlap=conflicts,missingExplicitOpensToward=sum(e['sourceOpensToward'] is None for e in entries),entries=entries))
print(json.dumps({'scope':'raw source static inventory only, no native parser or SVG renderer, mark proposal must match actual observed renderer row map, no derived openings counted','rows':rows},ensure_ascii=False,indent=2))
