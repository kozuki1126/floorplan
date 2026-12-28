"""SAR-V660K exact official nominal W1790 D650 H1650; drawing canopy D670. Empty/OFF static reference, approximate secondary engineering detail."""
import math,collections
def ext(p,z0,z1):
 n=len(p);v=[(x,y,z)for z in (z0,z1)for x,y in p];f=[]
 for i in range(n):
  j=(i+1)%n;f.extend(((i,j,j+n),(i,j+n,i+n)))
 for i in range(1,n-1):f.extend(((0,i+1,i),(n,n+i,n+i+1)))
 return v,f
def box(x0,x1,y0,y1,z0,z1):return ext([(x0,y0),(x1,y0),(x1,y1),(x0,y1)],z0,z1)
def disc_x(cx,cy,cz,r,w,n):
 # wheel axle X. CCW polygon in Y/Z; rotate ext coordinates right-handed.
 v,f=ext([(cy+r*math.cos(2*math.pi*i/n),cz+r*math.sin(2*math.pi*i/n))for i in range(n)],cx-w/2,cx+w/2)
 return [(z,x,y)for x,y,z in v],f
def groups(lod):
 out=[]
 def b(role,name,*p):out.append((role,name,box(*p)))
 C='white_cabinet_approx';S='white_shelf_approx';G='grey_trim_support_approx';D='dark_vent_and_display_approx';A='side_transparency_proxy'
 # Nominal lower-body y -325..325; drawing canopy extends 20mm toward front, so modeled reference bounds D670.
 b(C,'lower_body',-895,895,-310,325,35,411)
 b(C,'upper_back_plenum',-895,895,140,325,425,1485)
 b(C,'canopy',-895,895,-345,325,1485,1650)
 # Thin front casing infill panels and grille surrounds, exact body depth not side panel thickness.
 for label,z0,z1 in [('toe',35,42),('middle',145,180),('upper_fascia',310,415)]:
  b(C,label,-895,895,-325,-310,z0,z1)
 b(G,'deck_front_trim',-895,895,-325,-310,415,425)
 for label,z0,z1 in [('lower',42,145),('upper',180,310)]:
  for side,x0,x1 in [('L',-895,-580),('R',580,895)]:
   if label=='upper' and side=='R' and lod!='far':
    for k,xx,xx1,zz,zz1 in [('left',580,744,z0,z1),('right',807,895,z0,z1),('below',744,807,z0,198),('above',744,807,214,z1)]:b(C,'controller_frame_'+k,xx,xx1,-325,-310,zz,zz1)
   else:b(C,label+'_side_'+side,x0,x1,-325,-310,z0,z1)
  b(D,label+'_recess_approx',-580,580,-316,-310,z0,z1)
  # Two actual dark vent regions, authored slot grid proportions; hidden ducts not reconstructed.
  if lod!='far':
   rows=6 if lod=='near' else 4;cols=24 if lod=='near' else 12
   pitch=(z1-z0)/rows
   for i in range(rows+1):
    zz=z0+i*pitch;lo=max(z0,zz-2);hi=min(z1,zz+2)
    b(C,label+'_hbar_'+str(i),-580,580,-325,-316,lo,hi)
   for j in range(1,cols):
    x=-580+j*1160/cols
    for i in range(rows):
     lo=z0+i*pitch+2;hi=z0+(i+1)*pitch-2
     b(C,label+'_vbar_'+str(j)+'_'+str(i),x-2,x+2,-325,-316,lo,hi)
 # Small OFF dark digital panel on upper/lower source front as qualitative shape, no invented brand or readout.
 if lod!='far':b(D,'off_controller_approx',744,807,-325,-310,198,214)
 # Side panels: white thin perimeter/transparent-looking central panel from product photo; optical class and thickness unknown.
 for sign in (-1,1):
  x0,x1=(878,895) if sign==1 else (-895,-878);xa,xb=(884,890) if sign==1 else (-890,-884);p=str(sign)
  b(G,'side_front_frame_'+p,x0,x1,-325,-315,425,1485)
  b(G,'side_bottom_frame_'+p,x0,x1,-315,140,425,440)
  if lod!='far':b(G,'side_top_frame_'+p,x0,x1,-315,140,1475,1485)
  b(A,'side_panel_proxy_'+p,xa,xb,-315,140,440,1475)
 # 1756 inner width = side frame x ±878; model shelf width 868 × each, D300 incl 7mm rail.
 b(G,'center_back_upright',-6,6,126,140,425,1485)
 if lod!='far':b(G,'left_back_upright',-878,-876,126,140,440,1475)
 if lod!='far':b(G,'right_back_upright',876,878,126,140,440,1475)
 # Actual drawing deck1745×380; top FL425 is source dimension, shelf pitches drawn 180/195/195/180 above lower shelf.
 b(S,'lower_deck',-872.5,872.5,-240,140,411,425)
 for k,z in enumerate((580,760,955,1150,1330),1):
  for side,x0,x1 in [('left',-876,-8),('right',8,876)]:
   b(S,f'shelf_{k}_{side}',x0,x1,-160 if lod=='far' else -153,140,z-8,z)
   if lod!='far':b(G,f'price_rail_{k}_{side}',x0,x1,-160,-153,z-8,z+3)
 # Authored compact wheel geometry, source four castors with lateral centers1653, two front adjuster centers1706.
 # Actual wheel diameters, axle, support/load/extension unmeasured. Footprint never a support certification.
 for x in (-826.5,826.5):
  for y in (-190,205):
   if lod=='far':b(G,f'caster_{x}_{y}',x-12,x+12,y-22,y+22,0,35)
   else:out.append((G,f'caster_{x}_{y}',disc_x(x,y,17.5,17.5,24,16 if lod=='near' else 8)))
 for x in (-853,853):b(G,f'adjuster_{x}',x-11,x+11,-293,-271,0,35)
 return out
def combine(lod):
 out={}
 for role,name,(v,f) in groups(lod):
  if role not in out:out[role]=([],[])
  a,b=out[role];i=len(a);a.extend(v);b.extend(tuple(k+i for k in q)for q in f)
 return out
def check(lod):
 result=[];allv=[];boxes=[]
 for role,name,(v,f)in groups(lod):
  e=collections.Counter();ed=collections.Counter();vol=[];minA=1e9;ref=tuple(sum(p[i]for p in v)/len(v)for i in range(3))
  for a,b,c in f:
   for i,j in ((a,b),(b,c),(c,a)):e[tuple(sorted((i,j)))]+=1;ed[(i,j)]+=1
   p,q,r=[tuple(v[j][k]-ref[k]for k in range(3))for j in (a,b,c)];u=[q[k]-p[k]for k in range(3)];w=[r[k]-p[k]for k in range(3)];cr=(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]);minA=min(minA,math.hypot(*cr)/2)
   vol.append(sum(p[i]*(q[(i+1)%3]*r[(i+2)%3]-q[(i+2)%3]*r[(i+1)%3])for i in range(3))/6)
  assert all(n==2 for n in e.values()) and all(ed[(i,j)]==ed[(j,i)]==1 for i,j in e) and minA>0 and math.fsum(vol)>0,(name,math.fsum(vol),minA)
  lo=[min(p[k]for p in v)for k in range(3)];hi=[max(p[k]for p in v)for k in range(3)]
  for other,a,b in boxes:assert not all(min(x,y)-max(u,w)>1e-8 for u,x,w,y in zip(lo,hi,a,b)),(name,other)
  boxes.append((name,lo,hi))
  allv+=v;result.append(dict(role=role,name=name,triangles=len(f),boundsMM=[lo,hi],minimumAreaMM2=minA,signedVolumeMM3=math.fsum(vol)))
 lo=[min(p[k]for p in allv)for k in range(3)];hi=[max(p[k]for p in allv)for k in range(3)]
 assert [hi[k]-lo[k]for k in range(3)]==[1790,670,1650]
 body=[p for r,n,(v,f)in groups(lod)if n!='canopy'for p in v]
 assert [max(p[k]for p in body)-min(p[k]for p in body)for k in range(2)]==[1790,650]
 names={q['name']:q for q in result};shelves=[]
 for k,z in enumerate((580,760,955,1150,1330),1):
  for side in ('left','right'):
   p=names[f'shelf_{k}_{side}']['boundsMM'];rr=names.get(f'price_rail_{k}_{side}');bounds=[p[0].copy(),p[1].copy()]
   if rr:
    bounds=[[min(a,b)for a,b in zip(p[0],rr['boundsMM'][0])],[max(a,b)for a,b in zip(p[1],rr['boundsMM'][1])]]
   assert [bounds[1][i]-bounds[0][i]for i in (0,1)]==[868,300] and p[1][2]==z
   shelves.append(dict(name=f'shelf_{k}_{side}',boundsMM=bounds,planeFLmm=z))
 deck=names['lower_deck']['boundsMM'];assert [deck[1][i]-deck[0][i]for i in (0,1)]==[1745,380] and deck[1][2]==425
 assert sum(n.startswith('caster_')for n in names)==4 and sum(n.startswith('adjuster_')for n in names)==2
 c=combine(lod);triangles=sum(len(f)for v,f in c.values());assert triangles<={'near':12000,'mid':3000,'far':500}[lod] and len(c)==5,(lod,triangles)
 return dict(lod=lod,triangles=triangles,draws=5,closedComponents=len(result),boundsMM=[lo,hi],bodyWDmm=[1790,650],groups=result,shelfReference=shelves,deckMM=deck,scope='SAR-V660K source nominal D650, canopy D670 modeled, shelves/rails/vent/support/side proxies; no function/installation/placement')
def key(p):return tuple(round(x,5)for x in p)
def tri(p):
 a,b,c=map(key,p);return min((a,b,c),(b,c,a),(c,a,b))
def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def first(T,o,d):
 hits=[]
 for role,a,b,c in T:
  e1=sub(b,a);e2=sub(c,a);h=cross(d,e2);det=dot(e1,h)
  if abs(det)<1e-9:continue
  inv=1/det;s=sub(o,a);u=dot(s,h)*inv;q=cross(s,e1);v=dot(d,q)*inv;t=dot(e2,q)*inv
  if u>=-1e-8 and v>=-1e-8 and u+v<=1+1e-8 and t>=0:hits.append((t,role))
 return min(hits)if hits else None
def check_rays(lod):
 checks=[('canopy_front',(0,-370,1550),(0,1,0),'white_cabinet_approx',25),
 ('nominal_panel_front',(0,-400,400),(0,1,0),'white_cabinet_approx',75),
 ('deck',(0,-220,470),(0,0,-1),'white_shelf_approx',45),
 ('left_side',(-950,0,900),(1,0,0),'side_transparency_proxy',60),
 ('right_side',(950,0,900),(-1,0,0),'side_transparency_proxy',60),
 ('rear',(0,400,900),(0,-1,0),'white_cabinet_approx',75)]
 for k,z in enumerate((580,760,955,1150,1330),1):
  for side,x in [('L',-450),('R',450)]:
   checks.append((f'shelf_{k}_{side}',(x,-400,z-4),(0,1,0),'white_shelf_approx'if lod=='far' else 'grey_trim_support_approx',240))
   checks.append((f'open_above_{k}_{side}',(x,-400,z+50),(0,1,0),'white_cabinet_approx',540))
 for label,z0,z1 in [('lower',42,145),('upper',180,310)]:
  cols=24 if lod=='near'else 12 if lod=='mid'else 1;rows=6 if lod=='near'else 4 if lod=='mid'else 1
  checks.append((label+'_vent',( -580+1160/cols/2,-400,z0+(z1-z0)/rows/2),(0,1,0),'dark_vent_and_display_approx',84))
 if lod!='far':checks.append(('off_controller',(770,-400,206),(0,1,0),'dark_vent_and_display_approx',75))
 for x in (-826.5,826.5):
  for y in (-190,205):checks.append((f'caster_{x}_{y}',(x,y,-10),(0,0,1),'grey_trim_support_approx',10))
 for x in (-853,853):checks.append((f'foot_{x}',(x,-282,-10),(0,0,1),'grey_trim_support_approx',10))
 clear=[((0,-400,15),(0,1,0)),((0,-400,1660),(0,1,0)),((900,-400,900),(0,1,0))]
 return checks,clear

import json
out=[]
for lod in ('near','mid','far'):
 T=[(role,*[v[i]for i in f]) for role,name,(v,faces)in groups(lod)for f in faces]
 checks,clear=check_rays(lod);rays=[]
 for name,o,direction,role,dist in checks:
  z=first(T,o,direction);assert z and z[1]==role and abs(z[0]-dist)<.0001,(lod,name,z,dist)
  rays.append(dict(name=name,firstRole=z[1],distanceMM=z[0]))
 for o,d in clear:assert first(T,o,d) is None
 q=check(lod);components=q.pop('groups');q['minAreaMM2']=min(c['minimumAreaMM2']for c in components);q['minClosedVolumeMM3']=min(c['signedVolumeMM3']for c in components);q['roleTriangles']={r:sum(c['triangles']for c in components if c['role']==r)for r in sorted(set(c['role']for c in components))};q['rays']=rays;q['outsideRaysClear']=len(clear);out.append(q)
print(json.dumps(dict(terminal='PASS_STATIC_SAR_V660K_NOMINAL_OFF_SOURCE_ONLY',results=out),indent=2))
