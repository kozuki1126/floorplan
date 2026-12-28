#!/usr/bin/env python3
"""Private read-only native architecture authority diagnostic.
Pinned source code and original native bytes, exact axis-aligned single-level scope.
Not a renderer, native parser, room-connectivity test, legal or construction proof.
"""
import argparse, hashlib, json
from decimal import Decimal as D
from pathlib import Path
PINS={
 'src/components/ThreePreview.tsx':'e8f8ab567fec2ba893812d7b3c0294bbffebad400bc83c100b3d0978bd88e878',
 'src/lib/zoneFrontWallAuthorityV1.ts':'a63f2a5a1e02ec3ef222d7c0b3ce5ee587c8097c88f7cb20e61f686edbad0c96',
 'src/lib/roomConnectivity.ts':'756d05edbb5e941d2b429a8bba209c64692076c0272f5f097bb0dae5c58bb9a4',
 'src/lib/geometry.ts':'2b0874297ad6ae5859498393ee31dfb15fd45afb3d1862bc37dc3468e8123653',
 'src/lib/validate.ts':'2e387ce514da8cb947a840275cb7b91b29a7b6198db640fa8a5478901c91bfc7',
 'src/lib/exteriorShellOwnership.ts':'807ffd8f1b824920f8f8c41ad8a717b40549241e0de0dd933db1c3756b62261f',
 'src/lib/planningReservationReference.ts':'f9d6ad60b4da83904f82c0eb8a035417d71c9f92b3c8ac039e5f2d74323791ad',
 'src/data/templates.ts':'875a8d81cfe8df5646c1e2594f1d7afab1d9a9c4ef5b79b08182771b2f645a0b'
}
SAMPLES={
 'YORU':('evidence/fictional-store-audit-20261227/ramen.floorplan.json','c40c6c344e23c54cff0207fbbe0b6d6fed4999a246d0d909848c86a699f62ad8'),
 'MUGI':('evidence/fictional-bakery-foodretail-20261227/bakery.project.json','4817aac8ebdeb3add9cfdbe627c9c5989e481426449cdad2589774adf5c223b6'),
 'HIBIKI':('evidence/fictional-bakery-foodretail-20261227/food-retail.project.json','1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd'),
 'ATELIER':('evidence/fictional-retail-tenant-convenience-20261227/atelier-v2.floorplan.json','c7090c33818523224691d958ac35ee2972c59787b3f989f8af724aca05d6eb17')
}
ENCLOSED={'kitchen','circulation','fitting','storage','staff','office','restroom','receiving'}
def sha(b):return hashlib.sha256(b).hexdigest()
def pairs(items):
 d={}
 for k,v in items:
  if k in d:raise ValueError('duplicate key '+k)
  d[k]=v
 return d
def num(v):
 if isinstance(v,bool) or not isinstance(v,(int,D)):raise ValueError('unsupported coordinate')
 x=D(v)
 if not x.is_finite():raise ValueError('nonfinite')
 return x
def mm(v):return format(num(v)*1000,'f')
def coords(p):return (num(p['x']),num(p['y']))
def bounds(z):
 x,y,w,d=map(num,(z['x'],z['y'],z['width'],z['depth']))
 if w<=0 or d<=0 or 'polygon' in z:raise ValueError('nonrectangular/invalid zone')
 return x,y,x+w,y+d
def merged_length(intervals):
 n=D(0);end=None
 for a,b in sorted(intervals):
  if end is None or a>end:n+=b-a;end=b
  elif b>end:n+=b-end;end=b
 return n
def opening_reference(o,start,end,edge_a,edge_b):
 length=abs(end-start)
 offset,width,h,sill=map(num,(o['offset'],o['width'],o['height'],o['sillHeight']))
 a,b=offset-width/2,offset+width/2
 if length<=0 or a<0 or b>length or width<=0 or h<=0 or sill<0:return None
 sign=D(1) if end>start else D(-1)
 lo,hi=sorted((start+sign*a,start+sign*b))
 if min(hi,edge_b)<=max(lo,edge_a):return None
 # Nominal passable geometry only. Do not infer actual effective width/leaf/operation.
 candidate=o['kind'] in ('door','passage') and sill<=D('.05') and width>=D('.6') and h>=D('1.8') and (o['kind']!='door' or o.get('operation') not in ('fixed','none'))
 return {'id':o['id'],'kind':o['kind'],'nominalSpanMm':[mm(lo),mm(hi)],'sillMm':mm(sill),'heightMm':mm(h),'candidatePassableDimensionsOnly':candidate}
def audit(raw):
 d=json.loads(raw,parse_float=D,object_pairs_hook=pairs)
 if d.get('app')!='floorplan' or d.get('version')!=4 or len(d['levels'])!=1:raise ValueError('unsupported native scope')
 for k in ('zones','walls','openings','fixtures','levels'):
  if len({x['id'] for x in d[k]})!=len(d[k]):raise ValueError('duplicate '+k)
 l=d['levels'][0];level=l['id'];p=d['project'];height=num(l['height']);W=num(p['frontage']);H=num(p['depth'])
 if min(W,H,height)<=0:raise ValueError('extent')
 fp=p['footprint'];regions=fp['base']['regions']
 if fp['schemaVersion']!=4 or fp['coordinateUnit']!='m' or fp['levelOverrides'] or len(regions)!=1 or regions[0]['holes']:raise ValueError('unsupported footprint')
 pts=[coords(x) for x in regions[0]['outer']['points']]
 if len(pts)!=4 or set(pts)!={(D(0),D(0)),(W,D(0)),(W,H),(D(0),H)}:raise ValueError('nonrect shell')
 if any(x['levelId']!=level for x in d['zones']+d['walls']+d['fixtures']):raise ValueError('mixed level')
 walls=[w for w in d['walls'] if w.get('phase')!='demolish'];bywall={w['id']:w for w in walls}
 if any(o['hostWallId'] not in bywall for o in d['openings']):raise ValueError('unknown opening host')
 generated_ids=[w['id'] for w in walls if w['id'].startswith('za-wall-')]
 rows=[]
 for z in d['zones']:
  if z['kind'] not in ENCLOSED:continue
  x0,y0,x1,y1=bounds(z)
  edges=[]
  for role,axis,c,a,b,shell in [('back','x',y0,x0,x1,y0==0),('front','x',y1,x0,x1,y1==H),('left','y',x0,y0,y1,x0==0),('right','y',x1,y0,y1,x1==W)]:
   hits=[];openings=[];cover=[]
   for w in walls:
    s,t=coords(w['start']),coords(w['end']);i=0 if axis=='x' else 1;j=1-i
    # Exact centerline contact only. Nearby/oblique/full-height validity are separate.
    if s[j]!=c or t[j]!=c:continue
    lo,hi=max(min(s[i],t[i]),a),min(max(s[i],t[i]),b)
    if hi<=lo:continue
    cover.append((lo,hi));hits.append({'wallId':w['id'],'spanMm':[mm(lo),mm(hi)],'heightMm':mm(w['height']),'baseOffsetMm':mm(w['baseOffset']),'origin':'generated-native-id-prefix' if w['id'].startswith('za-wall-') else 'native-wall-record'})
    for o in d['openings']:
     if o['hostWallId']==w['id']:
      q=opening_reference(o,s[i],t[i],a,b)
      if q:openings.append(q)
   edges.append({'edge':role,'axis':axis,'constantMm':mm(c),'spanMm':[mm(a),mm(b)],'nativeWallCoverageCenterlineMm':mm(merged_length(cover)),'shellFootprintBoundary':shell,'nativeWallRecords':hits,'nativeOpeningReferences':openings})
  linked=z.get('frontWallAuthorityV1')
  if linked is not None or generated_ids:prediction={'state':'requires-existing-TS-authority-check','reason':'explicit-front-or-generated-native-present'}
  elif not d['viewSettings']['layers']['walls'] or not d['viewSettings']['layers']['spaces']:prediction={'state':'layer-controlled-not-predicted'}
  else:
   width=x1-x0;segment=max(D('.3'),width*D('.32'));portal=max(D('.55'),width-segment*2);head=min(D('2.12'),height-D('.12'));trim=min(D('.055'),max(D('.035'),portal*D('.045')))
   prediction={'state':'legacy-zone-generated-partition-predicted-ordinary-not-observed','tMm':'90','frontLeftRightEachMm':mm(segment),'portalNominalSpanMm':[mm((x0+x1-portal)/2),mm((x0+x1+portal)/2)],'portalNominalWidthMm':mm(portal),'portalHeadNominalHeightMm':mm(head),'trimNominalMm':mm(trim),'doorAssemblyPredicted':z['kind'] in ('fitting','storage','staff','office','restroom'),'notNativeOpening':True,'note':'source formula only, not clear passage width or observed raw GLB'}
  rows.append({'zoneId':z['id'],'kind':z['kind'],'boundsMm':[mm(x0),mm(y0),mm(x1),mm(y1)],'frontAuthorityDeclared':linked is not None,'edges':edges,'ordinaryPreviewPrediction':prediction})
 return {'projectId':p['id'],'levelId':level,'heightMm':mm(height),'nativeWallCount':len(d['walls']),'nativeOpeningCount':len(d['openings']),'nativeCeilingCount':len(d['ceilings']),'nativeFixtureCount':len(d['fixtures']),'generatedNativeIdCount':len(generated_ids),'tenantContextDeclared':'tenantContext'in p,'enclosedRows':rows,'scope':'exact native edge centerlines; no room chain, clear width, installation or actual 3D admission'}
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--root',type=Path,required=True);ap.add_argument('--sample',choices=list(SAMPLES)+['all'],default='all');ap.add_argument('--input',type=Path);ap.add_argument('--sha256');a=ap.parse_args()
 for p,h in PINS.items():
  if sha((a.root/p).read_bytes())!=h:raise SystemExit('HOLD implementation source drift: '+p)
 cases={k:v for k,v in SAMPLES.items() if a.sample in ('all',k)}
 if a.input or a.sha256:
  if not(a.input and a.sha256):raise SystemExit('HOLD input and expected hash required')
  cases={'external':(str(a.input.resolve()),a.sha256)}
 out={}
 for name,(p,h) in cases.items():
  b=(a.root/p).read_bytes()
  if sha(b)!=h:raise SystemExit('HOLD native SHA mismatch '+name)
  out[name]={'nativeSHA256':h,'source':p,'result':audit(b)}
 print(json.dumps({'terminal':'PRIVATE_READ_ONLY_SOURCE_AUTHORITY_DIAGNOSTIC','sourcePins':PINS,'samples':out,'actualRenderer':False,'actualRoomConnectivity':False,'ordinarySourceChanged':False},ensure_ascii=False,indent=2))
if __name__=='__main__':main()
