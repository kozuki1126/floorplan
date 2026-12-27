"""Post-observation explicitly separate scale/annotation-aware actual CAD scope.
Never rewrites original strict first HOLD; exact A0/B files and source pinned.
"""
import pathlib,sys,hashlib,json,math,xml.etree.ElementTree as ET,ezdxf,csv,re,itertools
A,B,C,D,O=map(pathlib.Path,sys.argv[1:]);H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert H(C)=='d0ab4139c1405b169b755c4457bf2d7c17ce1be62725198e59efc61f34a0ede9' and H(D)=='1d57f37ae36c3cf6a0f8a26932e0cef24deb93e8782f796ce6f1c6e45050f858'
c=json.loads(C.read_text());d=json.loads(D.read_text());new={f['id']:f for f in d['fixtures'][17:]};assert len(new)==12
def rawrows(q,k):
 with (q/('before.'+k)).open(encoding='utf-8-sig',newline='')as f:return list(csv.DictReader(f))
for k in ['fixtures.csv','specifications.csv']:
 a=rawrows(A,k);b=rawrows(B,k);assert len(a)==17 and len(b)==29 and [x for x in b if x['什器ID']not in new]==a
 n=[x for x in b if x['什器ID']in new];assert {x['什器ID']for x in n}==set(new)
 if k=='fixtures.csv':assert all(x['FL下端参考(mm)']=='2890' and x['型番']=='XFX450DEN LE9'for x in n)
 else:assert all(x['登録製品ID']=='panasonic-xfx450denle9' and x['寸法比較']=='match'for x in n)
assert H(A/'before.zones.csv')==H(B/'before.zones.csv')
a=ET.parse(A/'before.svg').getroot();b=ET.parse(B/'before.svg').getroot();assert a.attrib==b.attrib and b.attrib['data-scale-denominator']=='100'
def fx(rt):return {o.attrib['data-fixture-id']:o.attrib for o in rt.iter()if 'data-fixture-id'in o.attrib and o.tag.endswith('polygon')}
a0,b0=fx(a),fx(b);assert len(a0)==17 and len(b0)==29 and {k:v for k,v in b0.items()if k not in new}==a0
for k,f in new.items():
 z=b0[k];assert z['data-projection-purpose']=='ceiling-light' and z['data-ceiling-host-status']=='valid' and z['data-reference-fl-base-mm']=='2890' and z['stroke-dasharray']=='5 3'
 assert [float(z[q])for q in ('data-registered-width-mm','data-registered-depth-mm','data-plan-x-min-mm','data-plan-y-min-mm','data-plan-x-width-mm','data-plan-y-width-mm')]==[1250,230,round(f['x']*1000),round(f['y']*1000),1250,230]
for attr in ['data-opening-id','data-ceiling-id','data-ceiling-schedule-row']:assert [ET.tostring(x)for x in a.iter()if attr in x.attrib]==[ET.tostring(x)for x in b.iter()if attr in x.attrib]
scale=float(b.attrib['data-scale-svg-units-per-meter']);assert scale==33.333333 and .23*scale<14
assert not any(x.attrib.get('data-role')=='fixture-xfx-cover-reference'for rt in (a,b)for x in rt.iter())
x=list(ezdxf.readfile(A/'before.dxf').modelspace());y=list(ezdxf.readfile(B/'before.dxf').modelspace());layer='FIXTURE_CEILING_PROJECTION';lights=[e for e in y if e.dxf.layer==layer];rest=[e for e in y if e.dxf.layer!=layer];assert len(lights)==48 and len(rest)==len(x)==240
def norm(e):return e.dxftype(),{k:v for k,v in e.dxf.all_existing_dxf_attribs().items()if k not in ('handle','owner')},[(t.code,t.value)for t in e.get_xdata('FLOORPLAN')]if e.has_xdata('FLOORPLAN')else []
changes=[]
expected={220:('ZONE_3',(3.5,1.883,0.),(3.5,1.441,0.)),221:('_ customer 19.2m2',(3.5,1.427,0.),(3.5,.985,0.)),223:('ZONE_6',(4.85,.81,0.),(4.85,.27,0.))}
for i,(p,q)in enumerate(zip(x,rest)):
 n,m=norm(p),norm(q)
 if n==m:continue
 assert i in expected and n[0]==m[0]=='TEXT' and n[2]==m[2]==[];k=n[1].copy();l=m[1].copy();old=k.pop('insert');newpos=l.pop('insert');assert k.pop('align_point')==old and l.pop('align_point')==newpos and k==l
 assert (k['text'],tuple(old),tuple(newpos))==expected[i];changes.append(i)
assert changes==list(expected)
seen={}
for i,e in enumerate(lights):
 if not e.has_xdata('FLOORPLAN'):continue
 ts=[t.value for t in e.get_xdata('FLOORPLAN')if t.code==1000];parts=[re.fullmatch(r'FIXTURE_ID UTF8HEX (\d+)/(\d+) (.*)',v)for v in ts if v.startswith('FIXTURE_ID UTF8HEX ')]
 if not parts:continue
 assert all(parts) and len(parts)==int(parts[0].group(2));k=bytes.fromhex(''.join(z.group(3)for z in parts)).decode();assert k in new and k not in seen
 assert {'PROJECTION_PURPOSE=CEILING_LIGHT','CEILING_HOST_STATUS=VALID','FL_BASE_MM=2890'}.issubset(ts)
 f=new[k];es=lights[i:i+4];assert len(es)==4;pts={tuple(round(v,6)for v in t.dxf.get(z))for t in es for z in ('start','end')};exp={(round(xx,6),round(12.8-yy,6),0)for xx in (f['x'],f['x']+f['width'])for yy in (f['y'],f['y']+f['depth'])};assert pts==exp;seen[k]=sorted(pts)
assert set(seen)==set(new)
# Reproduce source zone-label conservative envelope, then independently validate every
# actual on-plan label geometry in both A and B against all source fixtures/walls and prior labels.
w=lambda text,h:sum(h*(1.5 if v in 'WwMm@#'else .7 if v in ' ilI.,:;|'else 1.15)for v in text)
def labelrect(es):
 h=es[0].dxf.height;assert all(e.dxf.height==h and e.dxf.halign==1 for e in es);rows=[e.dxf.text for e in es];width=max(w(z,h)for z in rows)+.16;dep=h*2+.16+(len(es)-1)*h*1.9
 base=es[0].dxf.insert;cx=base.x;cy=12.8-base.y+(len(es)-1)*h*1.9/2-h*.5
 for i,e in enumerate(es):assert abs(12.8-e.dxf.insert.y-(cy+(i-(len(es)-1)/2)*h*1.9+h*.5))<.001
 return [cx-width/2,cy-dep/2,cx+width/2,cy+dep/2]
def overlap(a,b):return min(a[2],b[2])-max(a[0],b[0])>1e-9 and min(a[3],b[3])-max(a[1],b[1])>1e-9 # no positive overlap beyond floating epsilon
def blockers(doc):
 v={f['id']:[f['x'],f['y'],f['x']+f['width'],f['y']+f['depth']]for f in doc['fixtures']};assert all(f['rotation']in (0,180)for f in doc['fixtures']) and not doc['obstacles']
 for f in doc['walls']:
  a,b=f['start'],f['end'];t=f['thickness']/2;v[f['id']]=[min(a['x'],b['x'])-t,min(a['y'],b['y'])-t,max(a['x'],b['x'])+t,max(a['y'],b['y'])+t]
 return v
groups={0:[218],1:[219],2:[220,221],3:[222],5:[223],6:[224]}
def labelproof(ents,doc):
 obs=blockers(doc);labels={}
 for i,indices in groups.items():
  r=labelrect([ents[k]for k in indices]);z=doc['zones'][i];assert z['x']-1e-9<=r[0]and z['y']-1e-9<=r[1]and z['x']+z['width']+1e-9>=r[2]and z['y']+z['depth']+1e-9>=r[3]
  assert not any(overlap(r,p)for p in obs.values()),(i,'source label intersects blocker',[k for k,p in obs.items()if overlap(r,p)])
  labels[f'ZONE_{i+1}']=r;obs[f'zone-label-{i+1}']=r
 return labels
old=labelproof(x,c);fresh=labelproof(rest,d);assert overlap(old['ZONE_3'],rects:=blockers(d)[next(k for k in new if k.endswith('04-01'))]) and overlap(fresh['ZONE_3'],old['ZONE_6']) and not overlap(fresh['ZONE_3'],fresh['ZONE_6'])
saved=json.loads((B/'before.json').read_bytes());assert saved['fixtures'][17:]==d['fixtures'][17:] and saved['fixtureTypes'][17:]==d['fixtureTypes'][17:] and saved['assets'][14:]==d['assets'][14:]
del saved['fixtures'][17:];del saved['fixtureTypes'][17:];del saved['assets'][14:];assert saved==json.loads((A/'before.json').read_bytes())
O.write_text(json.dumps({'terminal':'MUGI_XFX12_SCALE_AWARE_ANNOTATION_ONLY_ACTUAL_CAD_PASS_SCOPED','originalStrictTerminal':'HOLD','actualScaleDenominator':100,'fineMarksExpectedAtThisScale':0,'fineMarksActual':0,'smallSymbolSourceThreshold':14,'actualScaledDepth':.23*scale,'newDXFProjectionLineCount':48,'nonProjectionStrictExactEntityCount':237,'allowedTextPositionsOnly':changes,'oldLabelEnvelopeM':old,'newLabelEnvelopeM':fresh,'everyActualOnPlanLabelInsideZoneAndNoSourceBlockerOrPreviousLabelOverlapAtDxfMillimeterPrecision':True,'oldSourceCadAndCsvRowsUnchanged':True,'savedSourceReversesExact':True,'detailScalePublicChoice':'NOT_AVAILABLE_IN_CURRENT_PUBLIC_EXPORT_CONTROL','scope':'separate post-observation CAD scope only; original strict HOLD not erased, no construction or photometric certification'},indent=2,ensure_ascii=False)+'\n')
print('MUGI_XFX12_SCALE_AWARE_ANNOTATION_ONLY_ACTUAL_CAD_PASS_SCOPED')
