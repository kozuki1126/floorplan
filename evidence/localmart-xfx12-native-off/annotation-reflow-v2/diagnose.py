#!/usr/bin/env python3
import pathlib,ast,json,re,hashlib,collections
p=pathlib.Path('/tmp/localmart-xfx12-cad-v1');cmp=pathlib.Path('/tmp/localmart-xfx12-cad-compare.py');source=cmp.read_bytes();H=lambda b:hashlib.sha256(b).hexdigest()
def need(v,m):
 if not v:raise ValueError(m)
# Reuse original independent comparator parsers only, no execution of failed gates.
ctx={};exec(compile(ast.Module(body=[n for n in ast.parse(source.decode()).body if isinstance(n,ast.FunctionDef) and n.name in ('need','records','field','one')],type_ignores=[]),'existing-parser','exec'),ctx)
native=pathlib.Path('/tmp/localmart-xfx12-industry-1255.floorplan.json').read_bytes();need(H(native)=='29fd6955f3e94f915dd76383e03dd050028fd39de8c7d4cbf42217c5e850b4e7','exact B native')
doc=json.loads(native);base=doc['fixtures'][:21];new=doc['fixtures'][21:];need(len(base)==21 and len(new)==12,'exact source fixture roster')
rect=lambda f: (f['x']+f['width']/2-(f['depth'] if f['rotation']%180==90 else f['width'])/2,f['y']+f['depth']/2-(f['width'] if f['rotation']%180==90 else f['depth'])/2,f['x']+f['width']/2+(f['depth'] if f['rotation']%180==90 else f['width'])/2,f['y']+f['depth']/2+(f['width'] if f['rotation']%180==90 else f['depth'])/2)
# Arbitrary original fixture rotation none except 0/90/180/270 here.
need(all(f['rotation']%90==0 for f in doc['fixtures']),'orthogonal source fixture footprint')
ceils={f['id']:rect(f)for f in new};old={f['id']:rect(f)for f in base}
walls={w['id']:(min(w['start']['x'],w['end']['x'])-w['thickness']/2,min(w['start']['y'],w['end']['y'])-w['thickness']/2,max(w['start']['x'],w['end']['x'])+w['thickness']/2,max(w['start']['y'],w['end']['y'])+w['thickness']/2)for w in doc['walls']}
zones={i+1:(z['x'],z['y'],z['x']+z['width'],z['y']+z['depth'])for i,z in enumerate(doc['zones'])}
def overlap(a,b):return min(a[2],b[2])-max(a[0],b[0]),min(a[3],b[3])-max(a[1],b[1])
# Exact rational arithmetic represented on a 1 micrometre integer grid. All inputs
# are mm CAD coordinates and decimal .18/.21/.24m formula values; no tolerance gate.
def grid(a):return tuple(round(x*1_000_000)for x in a)
def collisions(a,blockers):
 a=grid(a);out=[]
 for k,b in blockers.items():
  b=grid(b);u,v=overlap(a,b)
  if u>0 and v>0:out.append({'id':k,'overlapMm':[u/1000,v/1000]})
 return out
def touches(a,blockers):
 a=grid(a);out=[]
 for k,b in blockers.items():
  u,v=overlap(a,grid(b))
  if (u==0 and v>0)or(v==0 and u>0):out.append({'id':k,'contactEdgeMm':[u/1000,v/1000]})
 return out
def cv(e,k):return ctx['one'](e,k)
def getarm(arm):
 h,es,f=ctx['records'](p/arm/'plan.dxf')
 metadata=[v for e in es for c,v in e if c==999 and v.startswith('ZONE_META_V1')]
 clean=[[q for q in e if not(q[0]==999 and q[1].startswith('ZONE_META_V1'))]for e in es]
 rm=set()
 if arm=='B':
  for i,e in enumerate(clean):
   id=ctx['field'](e,'FIXTURE_ID')
   if id in ceils:rm.update(range(i,i+4))
  need(len(rm)==48,'exact existing source light edges; original strict gate evaluated these separately')
 clean=[e for i,e in enumerate(clean)if i not in rm]
 groups={};idx=set()
 for i,e in enumerate(clean):
  if e[0]!=(0,'TEXT'):continue
  label=cv(e,1);m=re.match(r'^ZONE_([1-7])(?: |$)',label)
  if not m:continue
  k=int(m.group(1));rows=[e];ix=[i]
  if label==f'ZONE_{k}':
   need(clean[i+1][0]==(0,'TEXT'),'split zone label next text');rows.append(clean[i+1]);ix.append(i+1)
  need(k not in groups,'single label group each zone')
  groups[k]=rows;idx.update(ix)
 need(set(groups)==set(range(1,8)),'all seven in-plan labels; zone8 deferred schedule untouched')
 return h,clean,f,groups,idx,metadata
A=getarm('A0');B=getarm('B');need(A[0]==B[0]and A[2]==B[2],'DXF header/footer exact')
need(A[5]==B[5] and len(A[5])==16,'all 8 exact ID/name metadata comments retained')
# Only four on-plan text groups changed; compare every other entity after separating exact metadata comments.
changed={k for k in A[3]if A[3][k]!=B[3][k]};need(changed=={1,2,3,5},'observed exact four changed groups')
def strip(arm):
 h,es,f,groups,idx,meta=arm
 ids={i for i,e in enumerate(es)if e in [x for k in changed for x in groups[k]]}
 return [e for i,e in enumerate(es)if i not in ids]
need(strip(A)==strip(B),'all other DXF entities exact including physical geometry, other 4 zone labels and facade/title')
def env(rows):
 text=[cv(e,1)for e in rows];hs=[float(cv(e,40))for e in rows];need(len(set(hs))==1 and hs[0]in (.18,.21,.24),'source height set, minimum .18m')
 h=hs[0];xs=[float(cv(e,10))for e in rows];ys=[9.6-float(cv(e,20))for e in rows];need(len(set(xs))==1,'centered labels')
 # Recover exact source conservative declared rectangular text envelope from CAD baseline rounding.
 width=max(sum(h*(1.5 if c in 'WwMm@#'else .7 if c in ' ilI.,:;|'else 1.15)for c in row)for row in text)+.16
 depth=h*2+.16+(len(rows)-1)*h*1.9
 center=[xs[0],sum(ys)/len(ys)-h*.5];box=(center[0]-width/2,center[1]-depth/2,center[0]+width/2,center[1]+depth/2)
 for e in rows:
  need(cv(e,8)=='TEXT'and cv(e,50)=='0'and cv(e,72)=='1'and cv(e,73)=='0'and cv(e,10)==cv(e,11)and cv(e,20)==cv(e,21),'exact centered R12 label semantics')
 return text,h,center,box
details=[];ba={};all_a={**old,**walls};all_b={**old,**ceils,**walls}
for k in sorted(A[3]):
 aa,ah,ac,ab=env(A[3][k]);bb,bh,bc,bo=env(B[3][k]);need(' '.join(aa)==' '.join(bb),'zone visible text key/name/area same '+str(k))
 z=zones[k];inside=lambda a: a[0]>=z[0]-.001 and a[1]>=z[1]-.001 and a[2]<=z[2]+.001 and a[3]<=z[3]+.001
 # 1mm numerical reporting bound is DXF quantization and source envelope derivation; no automatic image/whole-drawing PASS.
 aold=collisions(ab,all_a);anew=collisions(ab,ceils);bnew=collisions(bo,ceils);bobs=collisions(bo,all_b)
 details.append({'zone':k,'changed':k in changed,'labelA':aa,'labelB':bb,'heightMmA':round(ah*1000),'heightMmB':round(bh*1000),'centerA':ac,'centerB':bc,'sourceRectangleA':ab,'sourceRectangleB':bo,'insideSourceZoneA':inside(ab),'insideSourceZoneB':inside(bo),'AOverlapOldBlockers':aold,'AOverlapNewLightProjections':anew,'BOverlapNewLightProjections':bnew,'BOverlapAllSourceBlockers':bobs,'BExactBoundaryTouches':touches(bo,all_b)})
 all_a['prior-zone-'+str(k)]=ab;all_b['prior-zone-'+str(k)]=bo
# Independently inspect SVG after the previous comparator stopped before that section.
import xml.etree.ElementTree as E
xa=E.parse(p/'A0/plan.svg').getroot();xb=E.parse(p/'B/plan.svg').getroot()
def frows(x):return {e.attrib['data-fixture-id']:e for e in x.iter()if 'data-fixture-id'in e.attrib}
fa,fb=frows(xa),frows(xb);need(len(fa)==21 and len(fb)==33 and set(fb)-set(fa)==set(ceils),'SVG original21 and new12 exact owner identities')
for k,a in fa.items():need({q:v for q,v in a.attrib.items()if q!='points'}=={q:v for q,v in fb[k].attrib.items()if q!='points'},'SVG original fixture metadata exact '+k)
marks=[e for e in xb.iter()if e.attrib.get('data-role')=='fixture-xfx-cover-reference'];need(len(marks)==12,'SVG actual 12 source cover marks')
print(json.dumps({'SVGSourceIdentity33And12CoverMarks':True,'terminal':'XFX12_DXF_ZONE_LABEL_REFLOW_DIAGNOSTIC_ONLY','originalStrictGate':'HOLD_RETAINED','sourceCandidateNativeSha':H(native),'comparatorOriginalSourceSha':H(source),'actualDrawings':{arm:H((p/arm/'plan.dxf').read_bytes())for arm in ['A0','B','A1']},'allOtherDXFEntitiesExactAfterExplicitChangedTextSeparation':True,'all16ZoneMetadataCommentsExact':True,'changedZoneTextGroups':sorted(changed),'allZoneLabelContentExact':True,'deferredZone8ScheduleExact':True,'zoneLabels':details,'scope':'Source model geometry semantic diagnostic only; cap-height and conservative rectangle calculations from actual R12 text coordinates, 1mm quantization reporting bound; no actual raster legibility or product admission.'},indent=2,ensure_ascii=False))
