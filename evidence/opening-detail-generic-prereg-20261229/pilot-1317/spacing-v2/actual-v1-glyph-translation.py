"""Read-only V2 predeclared translation of actual V1 Inkscape glyph coordinates."""
from pathlib import Path
import hashlib,json,math
R=Path('/tmp/generic-opening-detail-1317-raster-actual')
H=lambda b:hashlib.sha256(b).hexdigest()
assert H((R/'independent-compare.json').read_bytes())=='88cb0466d0d31aca0afeb0d4fd0e21a8e3d354a40d040ae1e020a6d2bb43cbd6'
assert json.loads((R/'independent-compare.json').read_bytes())['terminal']=='GENERIC_OPENING_REFERENCE_LOCAL_RASTER_GLYPH_HOLD'
F=420*96/25.4/1400
def intersect(a,b):return max(0,min(a[2],b[2])-max(a[0],b[0]))*max(0,min(a[3],b[3])-max(a[1],b[1]))
out=[]
for case,marks,pitch,height,step,sha in [('atelier',['D01','P01','W01','W02'],140,124,18,'aef9648e566bd95796856a5fbb6e0a6708c0faf74d03612f7132a8255862b74a'),('mugi',['D01','W01','W02','D02','W03','P01'],104,100,16,'8962d19d25b6be61029dac96330e5b3596cfa71a334303b28535f335209f1586')]:
 raw=(R/(case+'-glyph.stdout')).read_bytes();assert H(raw)==sha
 old={}
 for line in raw.decode().splitlines():
  a=line.split(',')
  if len(a)==5 and a[0].startswith('qa-row-'):
   x,y,w,h=[float(s)/F for s in a[1:]];old[a[0]]=[x,y,x+w,y+h]
 assert len(old)==len(marks)*6
 new={};margins=[];badgeOld=[];badgeNew=[];gaps=[]
 for k,a in old.items():
  mark=k.split('-')[2];j=int(k.split('-')[3]);i=marks.index(mark);y=145+i*96;ny=145+i*pitch
  if j>=2:badgeOld.append([k,intersect(a,[880,y+6,924,y+30])])
  delta=i*(pitch-96)+(46+(j-2)*step-(23+(j-1)*15)if j>=2 else 0)
  b=[a[0],a[1]+delta,a[2],a[3]+delta];new[k]=b;margins.extend([b[0]-868,b[1]-ny,1316-b[2],ny+height-b[3]])
  if j>=2:badgeNew.append([k,intersect(b,[880,ny+6,924,ny+30])]);gaps.append([k,b[1]-(ny+30)])
 def overlaps(q):return [[a,b,intersect(x,y),max(0,min(x[3],y[3])-max(x[1],y[1]))]for a,x in q.items()for b,y in q.items()if a<b and intersect(x,y)>0]
 before=overlaps(old);after=overlaps(new);assert len(before)==1 and not after
 assert min(margins)>=1.5 and min(x[1]for x in gaps)>=1.5 and all(x[1]==0 for x in badgeNew)
 assert 145+(len(marks)-1)*pitch+height<=776
 out.append(dict(case=case,oldActualGlyphOverlap=before,oldBadgeRectIntersection=[x for x in badgeOld if x[1]>0],predictedGlyphOverlap=after,predictedBadgeRectIntersection=[x for x in badgeNew if x[1]>0],predictedMinRowMargin=min(margins),predictedMinBodyBadgeVerticalGap=min(v for _,v in gaps),layout=dict(rowTop=145,pitch=pitch,height=height,firstBodyBaseline=46,bodyStep=step),oldGlyphBoxes=old,predictedNewGlyphBoxes=new))
print(json.dumps(dict(terminal='V1_ACTUAL_GLYPH_TRANSLATION_STATIC_PREDICTION_PASS_ONLY',cases=out,actualV2Raster=False,actualV2Glyph=False,noFontChange=True,noThresholdRelaxation=True),indent=2))
