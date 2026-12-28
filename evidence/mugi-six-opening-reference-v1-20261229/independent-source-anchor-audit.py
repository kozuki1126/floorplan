"""Independent read-only source gap/label route audit for all six MUGI openings."""
from pathlib import Path as P
import xml.etree.ElementTree as E,hashlib,math,json
p=P('/tmp/mugi-compact-zone-reference-1315-source-actual/cases/mugi/B.svg');b=p.read_bytes();assert hashlib.sha256(b).hexdigest()=='c70807d89e3b3dfbcf543d3942457c2611a9f65382d5a0cd546587ae052a6a50'
r=E.fromstring(b);native=P('/tmp/mugi-current1255-cad-w5-1303-native/parsed.json').read_bytes();assert hashlib.sha256(native).hexdigest()=='86671fdaf5554d081d5b67d19bb2076a744294341c46115627da7ff663749850';doc=json.loads(native)
walls={w['id']:w for w in doc['walls']};openings={o['id']:o for o in doc['openings']}
def box(e):
 a=e.attrib;t=e.tag.split('}')[-1];v=lambda k:float(a[k])
 if t=='line':return(min(v('x1'),v('x2')),min(v('y1'),v('y2')),max(v('x1'),v('x2')),max(v('y1'),v('y2')))
 if t=='polygon':
  pts=[tuple(map(float,z.split(',')))for z in a['points'].split()];return(min(x for x,y in pts),min(y for x,y in pts),max(x for x,y in pts),max(y for x,y in pts))
 if t=='text'and a.get('data-role')=='passage-label':x,y,w,h=[float(a['data-label-'+k])for k in ('x','y','width','height')];return(x,y,x+w,y+h)
 return None
def expand(b,d):return(b[0]-d,b[1]-d,b[2]+d,b[3]+d)
def bbox(c,w,h):return(c[0]-w/2,c[1]-h/2,c[0]+w/2,c[1]+h/2)
def span(a,b):return(min(a[0],b[0]),min(a[1],b[1]),max(a[0],b[0]),max(a[1],b[1]))
def gap(a,b):return math.hypot(max(a[0]-b[2],b[0]-a[2],0),max(a[1]-b[3],b[1]-a[3],0))
def f(k,v):
 a=r.findall(f'.//*[@{k}="{v}"]');assert len(a)==1;return a[0]
ob=[];unknown=[]
for e in f('id','walls').iter():
 q=box(e)
 if q and e.get('stroke')!='none':ob.append(('wall',e.get('data-role'),expand(q,float(e.get('stroke-width','1.2'))/2)))
 elif e.tag.split('}')[-1]not in ('g','title','line','polygon'):unknown.append(e.tag)
for opening in f('id','openings'):
 mark=opening.get('data-opening-mark')
 for e in opening:
  q=box(e)
  if q and e.get('stroke')!='none':ob.append((mark,e.get('data-role'),expand(q,float(e.get('stroke-width','1.2'))/2)))
  elif e.tag.split('}')[-1]not in ('g','title','line','polygon'):unknown.append(e.tag)
assert not unknown
rows=[];patterns={'D01':(0,-1),'W01':(0,-1),'W02':(0,-1),'D02':(1,0),'W03':(0,-1),'P01':(0,1)}
for opening in f('id','openings'):
 mark=opening.get('data-opening-mark');o=openings[opening.get('data-opening-id')];w=walls[o['hostWallId']];g=opening.find('.//*[@data-role="opening-gap"]');a=(float(g.get('x1')),float(g.get('y1')));z=(float(g.get('x2')),float(g.get('y2')))
 # Exact geometric native wall start, tangent and opening offset→source screen transform.
 sx,sy=284,190.66666666666663;scale=100/3;dx=w['end']['x']-w['start']['x'];dy=w['end']['y']-w['start']['y'];length=math.hypot(dx,dy);u=(dx/length,dy/length)
 def pt(offset):return(sx+(w['start']['x']+u[0]*offset)*scale,sy+(w['start']['y']+u[1]*offset)*scale)
 aa,zz=pt(o['offset']-o['width']/2),pt(o['offset']+o['width']/2);assert max(math.dist(a,aa),math.dist(z,zz))<1e-9
 center=((a[0]+z[0])/2,(a[1]+z[1])/2);d=patterns[mark];c=(center[0]+d[0]*36,center[1]+d[1]*36);card=bbox(c,48,25);half=24 if d[0] else 12.5;end=(c[0]-d[0]*half,c[1]-d[1]*half);lead=span(center,end);after=span((center[0]+d[0]*6,center[1]+d[1]*6),end)
 # Minimum conservative AABB clearance in units SVG including existing stroke, before new leader stroke.
 other=min(gap(lead,q) for owner,_,q in ob if owner!=mark);target=min(gap(after,q)for owner,_,q in ob if owner==mark);cardgap=min(gap(card,q)for _,_,q in ob)
 assert other>=4 and target>=2 and cardgap>=4,(mark,other,target,cardgap)
 assert 284+4<=card[0]and card[2]<=604-4 and 190.66666666666663+4<=card[1]and card[3]<=617.3333333333334-4
 rows.append({'mark':mark,'openingId':o['id'],'hostWallId':w['id'],'gap':[a,z],'anchor':center,'direction':d,'card':card,'end':end,'leaderLengthSvg':math.dist(center,end),'otherGeometryClearance':other,'targetAfter6SvgClearance':target,'cardPhysicalClearance':cardgap,'nativeWidthHeightOffsetSillMM':[round(o[k]*1000,3)for k in ('width','height','offset','sillHeight')]})
for i,a in enumerate(rows):
 for z in rows[i+1:]:
  ab=tuple(a['card']);zb=tuple(z['card']);al=span(a['anchor'],a['end']);zl=span(z['anchor'],z['end'])
  assert min(gap(ab,zb),gap(al,zb),gap(zl,ab),gap(al,zl))>=4,(a['mark'],z['mark'])
print(json.dumps({'terminal':'MUGI_SIX_OPENING_DETAIL_STATIC_ANCHOR_AND_GEOMETRY_PASS_ONLY','sourceSHA256':hashlib.sha256(b).hexdigest(),'physicalBlockers':len(ob),'rows':rows,'leaderTotal':sum(x['leaderLengthSvg']for x in rows),'pairwiseAllCardAndLeaderClearanceAtLeast4Svg':True,'nativeSourceGeometryUnchanged':True,'noActualRenderer':True},indent=2,ensure_ascii=False))
