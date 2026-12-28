"""Read-only independent source geometry/annotation audit. No rendering."""
from pathlib import Path as P
import hashlib,json,math,re,xml.etree.ElementTree as E
H=lambda b:hashlib.sha256(b).hexdigest()
p=P('/tmp/ceiling-hatch-reference-1315-source-actual/cases/mugi/B.svg');raw=p.read_bytes();assert H(raw)=='aea0715f6ea57252b94a53905cd45ad4d016b4d927834abbdb6cb6befdb8b190'
s=raw.decode();r=E.fromstring(raw)
f=P('/tmp/ceiling-hatch-reference-1315-source-actual/cases/fos6/B.svg');assert H(f.read_bytes())=='19267004e0771bfd1cdc08217093f39cb3f31fe605264e84f05fffab2f715b86'
def box(e):
 t=e.tag.split('}')[-1];a=e.attrib;v=lambda k:float(a[k])
 if t=='rect':return(v('x'),v('y'),v('x')+v('width'),v('y')+v('height'))
 if t=='line':return(min(v('x1'),v('x2')),min(v('y1'),v('y2')),max(v('x1'),v('x2')),max(v('y1'),v('y2')))
 if t=='polygon':
  xy=[tuple(map(float,z.split(',')))for z in a['points'].split()];return(min(x for x,y in xy),min(y for x,y in xy),max(x for x,y in xy),max(y for x,y in xy))
 if t=='circle':return(v('cx')-v('r'),v('cy')-v('r'),v('cx')+v('r'),v('cy')+v('r'))
 if t=='ellipse':return(v('cx')-v('rx'),v('cy')-v('ry'),v('cx')+v('rx'),v('cy')+v('ry'))
 if t=='path' and re.fullmatch(r'[ML0-9. \-]+',a.get('d','')):
  xy=list(map(float,re.findall(r'-?\d+(?:\.\d+)?',a['d'])));return(min(xy[::2]),min(xy[1::2]),max(xy[::2]),max(xy[1::2]))
 return None
def expand(b,d):return(b[0]-d,b[1]-d,b[2]+d,b[3]+d)
def gap(a,b):return math.hypot(max(a[0]-b[2],b[0]-a[2],0),max(a[1]-b[3],b[1]-a[3],0))
def overlap(a,b):return max(0,min(a[2],b[2])-max(a[0],b[0]))*max(0,min(a[3],b[3])-max(a[1],b[1]))
def rotate(b,trans):
 if not trans:return b
 mo=re.fullmatch(r'rotate\(([-.\d]+) ([-.\d]+) ([-.\d]+)\)',trans);assert mo,trans;ang,cx,cy=map(float,mo.groups());v=math.radians(ang)
 rt=lambda x,y:(cx+(x-cx)*math.cos(v)-(y-cy)*math.sin(v),cy+(x-cx)*math.sin(v)+(y-cy)*math.cos(v))
 pts=[rt(x,y)for x in(b[0],b[2])for y in(b[1],b[3])];return(min(x for x,y in pts),min(y for x,y in pts),max(x for x,y in pts),max(y for x,y in pts))
def find(key,value):
 a=r.findall(f'.//*[@{key}="{value}"]');assert len(a)==1,(key,value,len(a));return a[0]
def textw(s,fs):
 def width(c):
  if c in ' \t':return .34
  if c=='\u3000':return 1
  if re.fullmatch('[A-Z0-9]',c):return .64
  if re.fullmatch('[a-z]',c):return .56
  if c in ".,:;!?'\u0022`|/\\()[]{}+-=":return .38
  if ord(c)<127:return .68
  return 1
 return sum(width(c)*fs for c in s)
def text_bounds(e,extra=2):
 x=float(e.get('x'));y=float(e.get('y'));fs=float(e.get('font-size','14'));w=textw(e.text or '',fs);anchor=e.get('text-anchor','start');left=x-w/2 if anchor=='middle'else x-w if anchor=='end'else x
 return(left-extra,y-fs-extra,left+w+extra,y+fs/2+extra)
ob=[];ignored=[]
# Every graphical piece of source physical groups; conservative AABB with stroke.
for id in ('fixtures','walls','openings','obstacles','facade-design-plan'):
 g=find('id',id)
 def walk(e,trans=None,sw=1.2,role=None):
  trans=e.get('transform',trans);sw=float(e.get('stroke-width',sw));role=e.get('data-fixture-id')or e.get('data-opening-mark')or e.get('data-wall-id')or e.get('data-role')or role
  b=box(e);t=e.tag.split('}')[-1]
  if t=='text':b=text_bounds(e);ob.append((id,role or t,rotate(b,trans)))
  elif b and e.get('stroke')!='none':ob.append((id,role or t,expand(rotate(b,trans),sw/2)))
  elif t not in ('g','title','metadata','line','polygon','path','rect','circle','ellipse'):ignored.append((id,t))
  for z in e:walk(z,trans,sw,role)
 walk(g)
# All other zone card outlines (actual rect not rounded metadata), existing
# zone and opening leader knockout sweep, six opening tag body rectangles.
for e in r:
 if e.get('data-zone-label')and e.get('data-zone-label')!='6':
  q=e.find('{http://www.w3.org/2000/svg}rect');assert q is not None;ob.append(('zone-label',e.get('data-zone-label'),expand(box(q),float(q.get('stroke-width','1.2'))/2)))
 if e.get('data-role')=='zone-leader'and e.get('data-zone-leader')!='6':ob.append(('zone-leader',e.get('data-zone-leader'),expand(box(e),3)))
for e in find('id','opening-tag-leaders'):
 if e.get('data-role')=='opening-tag-leader':ob.append(('opening-leader',e.get('data-opening-tag-leader'),expand(box(e),2.5)))
for e in find('id','opening-tags'):
 a=e.attrib;x,y,w,h=[float(a['data-tag-screen-'+k])for k in ('x','y','width','height')];ob.append(('opening-tag',a['data-opening-tag'],expand((x,y,x+w,y+h),.5)))
for e in find('id','ceiling-annotations'):
 a=e.attrib;x,y,w,h=[float(a['data-callout-screen-'+k])for k in ('x','y','width','height')];ob.append(('ceiling-callout',a['data-ceiling-annotation'],expand((x,y,x+w,y+h),.6)))
for e in find('data-role','overall-dimensions'):
 b=box(e)
 if b:ob.append(('overall-dimension',e.get('data-role'),expand(b,.6)))
for role in ('frontage-dimension','street-label'):
 e=find('data-role',role);ob.append(('printed-rail',role,text_bounds(e)))
# Depth dimension is source rotated -90 far from target x~445..584.
e=find('data-role','depth-dimension');ob.append(('printed-rail','depth-dimension',rotate(text_bounds(e),e.get('transform'))))
# Explicit source planning polygon in-card separation, distinct from physical route.
zones={e.get('data-print-zone-kind'):box(e)for e in r if e.tag.endswith('polygon')and e.get('data-print-zone-kind')}
assert set(zones)=={'kitchen','display','sales','checkout','queue','entrance','service'}
source_anchor=(445.66666666666663,605.3333333333334)
assert zones['entrance'][0]<source_anchor[0]<zones['entrance'][2]and zones['entrance'][1]<source_anchor[1]<zones['entrance'][3]
oldzone=find('data-zone-label','6');oldleader=find('data-zone-leader','6');assert oldzone.get('data-facade-rail-repair')=='unresolved'and oldleader.get('data-route-clear')=='false'
oldbox=box(oldzone.find('{http://www.w3.org/2000/svg}rect'))
facade1=text_bounds(find('data-role','facade-design-label'));facade2=text_bounds(next(e for e in find('id','facade-design-plan')if e.tag.endswith('text')and e.get('data-role')=='facade-material-signage-schedule'))
assert overlap(oldbox,facade1)>0 and overlap(oldbox,facade2)>0
pocket=(509+.8+2,589+.8+2,586.5-2,615.9-2);width=72;height=20
candidates=[]
for y in range(math.ceil(pocket[1]),math.floor(pocket[3]-height)+1):
 for x in range(math.ceil(pocket[0]),math.floor(pocket[2]-width)+1):
  if not y+4<=source_anchor[1]<=y+height-4:continue
  card=(x,y,x+width,y+height);line=(source_anchor[0],source_anchor[1],x,source_anchor[1])
  dcard=min(gap(card,b)for _,_,b in ob);dline=min(gap(line,b)for _,_,b in ob)
  zgap=min(gap(card,expand(b,.8))for b in zones.values())
  print('candidate',card,dcard,dline,zgap,sorted((gap(card,b),id,role,b)for id,role,b in ob)[:4],sorted((gap(line,b),id,role,b)for id,role,b in ob)[:4]);
  if dcard>=2 and dline>=8 and zgap>=2:candidates.append((x-source_anchor[0],abs(y+height/2-source_anchor[1]),y,x,dcard,dline,zgap))
assert candidates
length,_,y,x,cgap,lgap,zgap=sorted(candidates)[0];assert (x,y)==(512,593)
card=(x,y,x+width,y+height);line=(source_anchor[0],source_anchor[1],x,source_anchor[1])
assert textw('6 出入口',14)==55.72 or abs(textw('6 出入口',14)-55.72)<1e-9
# Old card/leader are the only replaced visible objects; no opening tags changed.
leaders=[]
for e in find('id','opening-tag-leaders'):
 if e.get('data-role')=='opening-tag-leader':
  z=list(map(float,re.findall(r'-?\d+(?:\.\d+)?',e.get('d'))));leaders.append({'mark':e.get('data-opening-tag-leader'),'lengthSvg':math.hypot(z[2]-z[0],z[3]-z[1])})
out={'terminal':'MUGI_ENTRANCE_RAIL_STATIC_GEOMETRY_REFERENCE_ONLY','sourceSHA':H(raw),'sourceFOS6ControlSHA':H(f.read_bytes()),'physicalAnnotationBlockers':len(ob),'unhandledGraphicalTypes':ignored,'oldCardBounds':oldbox,'oldFacadeOverlapSvgSquare':[overlap(oldbox,facade1),overlap(oldbox,facade2)],'candidateCount':len(candidates),'selectedCard':card,'sourceAnchor':source_anchor,'routeLength':length,'cardConservativeClearance':cgap,'routeConservativeClearance':lgap,'cardPlanningZoneClearance':zgap,'routeNearest':sorted((gap(line,b),id,role,b)for id,role,b in ob)[:6],'cardNearest':sorted((gap(card,b),id,role,b)for id,role,b in ob)[:6],'leaderCrossesPlanningZoneBoundariesOnly':[482.33333333333337,509],'sourceOpeningLeadersUnchanged':leaders,'oldSourceNoSafetyGuarantee':True,'actualRaster':False}
assert not ignored
print(json.dumps(out,ensure_ascii=False,indent=2))
