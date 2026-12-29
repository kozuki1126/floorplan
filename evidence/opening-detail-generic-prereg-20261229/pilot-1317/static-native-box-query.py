"""Independent read-only native geometry preflight for two source samples.
Conservative box bounds from nominal wall interval/host and default symbol envelope.
Not an execution of the candidate TS geometry solver nor a raster admission.
"""
from pathlib import Path
import json,hashlib,math,sys
root=Path(sys.argv[1])
def box(p,pad=0):return [min(x[0] for x in p)-pad,min(x[1] for x in p)-pad,max(x[0] for x in p)+pad,max(x[1] for x in p)+pad]
def dist(a,b):return math.hypot(max(a[0]-b[2],b[0]-a[2],0),max(a[1]-b[3],b[1]-a[3],0))
def add(a,b,k):return (a[0]+b[0]*k,a[1]+b[1]*k)
def inside(a,b):return a[0]>=b[0] and a[1]>=b[1] and a[2]<=b[2] and a[3]<=b[3]
PLAN=[78,180,790,760];out=[]
for name in ('atelier-facility','mugi-xfx-off'):
 p=root/(name+'.floorplan.json');b=p.read_bytes();d=json.loads(b);openings=d['openings']
 allpts=[(q['x'],q['y']) for w in d['walls'] for q in (w['start'],w['end'])]
 xmin,ymin,xmax,ymax=box(allpts);scaleD=next(n for n in (50,100) if (xmax-xmin)*1000/n*1400/420<=632 and (ymax-ymin)*1000/n*1400/420<=500);scale=1000/scaleD*1400/420;origin=(434-(xmin+xmax)/2*scale,470-(ymin+ymax)/2*scale)
 proj=lambda p:(origin[0]+p[0]*scale,origin[1]+p[1]*scale)
 walls={};blocks=[];rows=[];counts=dict(door=0,window=0,passage=0)
 for w in d['walls']:
  s=(w['start']['x'],w['start']['y']);z=(w['end']['x'],w['end']['y']);D=(z[0]-s[0],z[1]-s[1]);L=math.hypot(*D);t=(D[0]/L,D[1]/L);n=(-t[1],t[0]);walls[w['id']]=(w,s,L,t,n)
  ar=sorted((o['offset']-o['width']/2,o['offset']+o['width']/2,o)for o in openings if o['hostWallId']==w['id'])
  prev=0
  for a,c,o in ar+[(L,L,None)]:
   assert a>=prev and c<=L+1e-9
   if a>prev:
    pts=[proj(add(add(s,t,u),n,v*w['thickness']/2))for u in (prev,a)for v in (-1,1)];blocks.append((w['id'],box(pts,.5)))
   if o:
    # Exact nominal jamb positions and conservative default frame envelope:
    # 24 mm face width, 12 mm projection; sliding/window central envelope from
    # 25mm track offset +18mm half-body, window track within wall.
    for u in (a,c):
     points=[proj(add(add(add(s,t,u),t,v*.012),n,z*(w['thickness']/2+.012)))for v in (-1,1)for z in (-1,1)]
     blocks.append((o['id'],box(points,.45)))
    if o['kind']!='passage':
     half=.043 if o['kind']=='door' else min(.025,w['thickness']/2)
     pts=[proj(add(add(s,t,u),n,v*half))for u in (a,c)for v in (-1,1)]
     blocks.append((o['id'],box(pts,.5)))
   prev=c
 for o in openings:
  w,s,L,t,n=walls[o['hostWallId']];anchor=proj(add(s,t,o['offset']));counts[o['kind']]+=1;mark={'door':'D','window':'W','passage':'P'}[o['kind']]+str(counts[o['kind']]).zfill(2)
  choices=[]
  for idx,(offset,sign) in enumerate((x,y)for x in [36,48,60,72,84,96]for y in [1,-1]):
   direction=(n[0]*sign,n[1]*sign);c=add(anchor,direction,offset);card=[c[0]-24,c[1]-12.5,c[0]+24,c[1]+12.5];half=24 if abs(direction[0])>.999 else 12.5;end=add(c,direction,-half);lead=box([anchor,end],.625);after=box([add(anchor,direction,6),end],.625)
   if not inside(card,PLAN):continue
   others=min(dist(lead,b) for k,b in blocks if k!=o['id']);own=min(dist(after,b)for k,b in blocks if k==o['id']);clear=min(dist(card,b)for k,b in blocks)
   if others>=4 and own>=2 and clear>=4:choices.append(dict(mark=mark,index=idx,anchor=anchor,end=end,card=card,lead=lead,length=math.dist(anchor,end),otherClearance=others,targetAfter6Clearance=own,cardClearance=clear))
  choices.sort(key=lambda q:(q['length'],q['index']));rows.append(choices)
 def fit(a,b):return min(dist(a['card'],b['card']),dist(a['lead'],b['card']),dist(a['card'],b['lead']),dist(a['lead'],b['lead']))>=4
 def solve(i,chosen):
  if i==len(rows):return chosen
  for x in rows[i]:
   if all(fit(x,p)for p in chosen):
    r=solve(i+1,chosen+[x])
    if r is not None:return r
  return None
 result=solve(0,[])
 out.append(dict(file=p.name,sha256=hashlib.sha256(b).hexdigest(),scaleDenominator=scaleD,origin=origin,sourceWalls=len(d['walls']),sourceRows=len(openings),symbolEnvelopeStaticOnly=True,choicesPerRow=[len(x)for x in rows],conservativeStaticFeasible=result is not None,placements=result))
print(json.dumps({'terminal':'STATIC_ONLY_INDEPENDENT_CONSERVATIVE_BOX_QUERY','cases':out,'tsExecuted':False,'rasterExecuted':False,'noPhysicalAdmission':True},indent=2))
