#!/usr/bin/env python3
"""Independent read-only exact actual raw/CAD gate. First genuine HOLD is terminal."""
import csv,io,json,pathlib,sys,copy,hashlib,xml.etree.ElementTree as ET
from raw_reader import Raw,canon,sha,fail,walls,actual_box,opening_nodes
from line_roster import roster
P=pathlib.Path
OLD='464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0'
NEW='241bb112e42ccf440687757b1dafd6045be5e379084f38249e341ad8c1df4465'
HIST='044d20fdfb298eff643519a5ca1d686860ffb363ae8ab87cb95dd3c8bd93e5ba'
MODEL='319c2fe0d1ebf6a4c6948d4c68686574d453a00af76851fa527bd85914b2919e'
STATIC=P('/tmp/atelier-facility-xfx6-source-v1/actual-v2.json')
fail(sha(STATIC.read_bytes())=='ba126d5f3aaa3128a5a2759e5c449912d9c8a64f5599d5707e339c481d5f7693','static source pin')
props=json.loads(STATIC.read_bytes());ids={x['fixtureId']:x for x in props['geometryRows']}
expected={'Milky polycarbonate inactive diffuser':212,'Neutral gray end seam and mounting detail':12,'White powder-coated steel housing':1168}
arm=sys.argv[1];suffix=sys.argv[2];base=P('/tmp/atelier-xfx6-native-'+suffix)
def path(a,kind):return P(str(base)+'-'+a.lower()+'-'+kind)
def load(a,k):
 p=path(a,k);j=json.loads((p/'receipt.json').read_bytes())
 fail(j['arm']==a and j['nativeSha']==(NEW if a=='B' else OLD),'receipt source/arm')
 fail(j['terminal']==('PASS_ATELIER_XFX6_NATIVE_RAW_ARM_ONLY' if k=='raw' else 'PASS_ATELIER_XFX6_CAD_ARM_ONLY'),'terminal '+a+' '+k)
 if k=='cad':
  for name,h in j['files'].items():fail(sha((p/name).read_bytes())==h,'CAD receipt file '+name)
 else:fail(sha((p/'offline-diagnostic.glb').read_bytes())==j['output']['fileSha'],'GLB receipt file')
 return p,j
def fixture_roots(g):
 rows={}
 for i,n in enumerate(g.nodes):
  if n.get('name','').startswith('Imported_'):
   key=n['extras']['selectableId'];fail(key not in rows,'duplicate actual fixture id');rows[key]=i
 return rows
def descendants(g,i):
 yield i
 for c in g.nodes[i].get('children',[]):yield from descendants(g,c)
LINE_ROSTER_SHA="37771d8e8616188e7479dd45411a05caf2a55fcafa9f6ec06fa58447527ca70c"
REFERENCE_LINES=P(__file__).with_name("line-roster.json")
fail(sha(REFERENCE_LINES.read_bytes())==LINE_ROSTER_SHA,"line roster exact source pin")
line_record=json.loads(REFERENCE_LINES.read_bytes())

def tri(g,i,*,architecture_checked=False):
 n=g.nodes[i]; rows={}
 if 'mesh' in n:
  for p in g.j['meshes'][n['mesh']]['primitives']:
   if architecture_checked and p.get('mode')==1:continue # exact whole-scene mode roster must already have passed
   fail(p.get('mode',4)==4,'triangles only')
   count=g.j['accessors'][p['indices'] if 'indices' in p else p['attributes']['POSITION']]['count'];fail(count%3==0,'triangle arity')
   m=g.j['materials'][p['material']];role=m.get('name','')
   rows[role]=rows.get(role,0)+count//3
 for c in n.get('children',[]):
  for role,v in tri(g,c,architecture_checked=architecture_checked).items():rows[role]=rows.get(role,0)+v
 return rows
def raw(a):
 p,r=load(a,'raw');g=Raw(p/'offline-diagnostic.glb');roots=fixture_roots(g);fail(len(roots)==(19 if a=='B' else 13),'fixture count')
 fail(roster(g)==line_record['mode1Rows'],'exact 16 predeclared wall outline primitives by child-slot, owner and resolved bytes')
 fail(sum(tri(g,0,architecture_checked=True).values())==(55976 if a=='B' else 47624),'strict source raw triangle total')
 box=walls(g);opening_nodes(g)
 cs=[i for i,n in enumerate(g.nodes) if n.get('extras',{}).get('selectableType')=='ceiling' and 'mesh'in n]
 fail(len(cs)==1 and actual_box(g,cs[0])==[0,2740,0,8400,2800,10800],'exact ceiling')
 fail(set(ids).intersection(roots)==(set(ids) if a=='B' else set()),'exact added IDs')
 for k in set(ids)&set(roots):
  i=roots[k];u=g.nodes[i]['extras'];fail(u['importedAssetVerifiedSha256']==MODEL and u['importedAssetRenderedTriangleCount']==1392 and u['importedAssetUniformScaleMicrounits']==1000000,'XFX exact registered owner')
  fail(tri(g,i)==expected,'XFX exact three source role triangles')
  for ci in descendants(g,i):
   n=g.nodes[ci]
   if 'mesh' not in n:continue
   for prim in g.j['meshes'][n['mesh']]['primitives']:
    m=g.j['materials'][prim['material']];fail(m.get('emissiveFactor',[0,0,0])==[0,0,0] and 'emissiveTexture'not in m and 'KHR_materials_emissive_strength' not in m.get('extensions',{}),'XFX OFF no native emission')
  vertices=[]
  for ci in descendants(g,i):
   n=g.nodes[ci]
   if 'mesh' not in n:continue
   mat=g.world(ci)
   for prim in g.j['meshes'][n['mesh']]['primitives']:
    for q in g.local_positions(prim['attributes']['POSITION']):vertices.append([sum(mat[row*4+k]*q[k] for k in range(3))+mat[row*4+3] for row in range(3)])
  lo=[min(v[k] for v in vertices) for k in range(3)];hi=[max(v[k] for v in vertices) for k in range(3)]
  actual=[lo[0]+4.2,lo[1]-4.2,lo[2]+5.4,hi[0]+4.2,hi[1]-4.2,hi[2]+5.4];f=ids[k]['fullFootprintMm'];expect=[f[0],2690,f[1],f[2],2740,f[3]]
  fail(all(abs(v*1000-e)<=.01 for v,e in zip(actual,expect)),'XFX source measured placement '+k)
 return g,r,roots
def cad(a):
 p,r=load(a,'cad');rows=list(csv.DictReader(io.StringIO((p/'fixtures.csv').read_text(encoding='utf-8-sig'))));by={v['什器ID']:v for v in rows}
 fail(len(rows)==len(by)==(19 if a=='B' else 13),'CAD fixture CSV identity')
 for k in set(ids)&set(by):
  row=by[k];fail([row[x] for x in ('幅(mm)','奥行(mm)','高さ(mm)','FL下端参考(mm)')]==['1250','230','50','2690'],'CAD dimensions/FL '+k)
 xml=ET.parse(p/'plan.svg');found={}
 for e in xml.iter():
  k=e.attrib.get('data-fixture-id')
  if k in ids and e.attrib.get('data-projection-purpose')=='ceiling-light':
   fail(k not in found,'duplicate SVG source light projection')
   found[k]=e.attrib;fail([e.attrib.get(x) for x in ('data-registered-width-mm','data-registered-depth-mm','data-ceiling-host-status','data-reference-fl-base-mm')]==['1250','230','valid','2690'],'SVG source light dimensions/FL')
 fail(set(found)==(set(ids) if a=='B' else set()),'SVG source light role set')
 dx=(p/'plan.dxf').read_text()
 for k in found:fail(any('FIXTURE_MOUNT ID '+k+' LAYER ' in l and 'FL_BASE_MM 2690 GEOMETRY_ONLY' in l for l in dx.splitlines()),'DXF source mount record '+k)
 return p,r,by
try:
 a,ar,ai=raw('A0');ac,acr,aci=cad('A0')
 fail(sha(a.data)==HIST,'A0 historical facility raw exact bytes')
 if arm=='a0':
  print(json.dumps({'terminal':'PASS_ATELIER_XFX6_V2_A0_HISTORICAL_RAW_CAD_ONLY','rawSHA':sha(a.data),'exactLineRosterSHA':LINE_ROSTER_SHA,'historicalLinePrimitives':16,'historicalLineSegments':192,'cad':acr['files']},indent=2));sys.exit(0)
 b,br,bi=raw('B');bc,bcr,bci=cad('B')
 fail(set(bi)-set(ai)==set(ids),'only six added raw owners')
 for k,i in ai.items():fail(a.node(i)==b.node(bi[k]),'existing raw fixture subtree '+k)
 # Architecture group is full recursive semantic graph, resolves binary accessor and texture payload, not root metadata.
 aa=[a.node(i) for i in a.nodes[0]['children'] if i not in ai.values()];ba=[b.node(i) for i in b.nodes[0]['children'] if i not in bi.values()]
 fail(aa==ba,'all architecture and non-fixture children exact')
 ra,rb=copy.deepcopy(a.nodes[0]),copy.deepcopy(b.nodes[0]);ra.pop('children');rb.pop('children');fail(ra['extras']['importedFixtureCount']==13 and rb['extras']['importedFixtureCount']==19,'root counts exact');rb['extras']['importedFixtureCount']=13;fail(ra==rb,'root source metadata exact except six count')
 fail(set(bci)-set(aci)==set(ids) and all(aci[k]==bci[k] for k in aci),'old CAD CSV rows exact')
 fail((ac/'zones.csv').read_bytes()==(bc/'zones.csv').read_bytes(),'zones CAD unchanged')
 ab=acr['budget'];bb=bcr['budget'];fail(bb['newFixtureRecordCount']==ab['newFixtureRecordCount']+6 and bb['unconfirmedPriceCount']==ab['unconfirmedPriceCount']+6,'six unconfirmed price references')
 comp=copy.deepcopy(bb);comp['newFixtureRecordCount']-=6;comp['unconfirmedPriceCount']-=6;fail(comp==ab,'all priced lines/subtotal/other budget counts exact')
 if arm=='b':
  fail(ar['sourceInventory']==br['sourceInventory']==acr['sourceInventory']==bcr['sourceInventory'],'all A0/B current source arms same exact')
  print(json.dumps({'terminal':'PASS_ATELIER_XFX6_V2_B_PRE_A1_ONLY','rawSHA':[sha(a.data),sha(b.data)],'newFixtureIds':sorted(ids),'lineRosterSHA':LINE_ROSTER_SHA,'newUnconfirmedPrices':6,'rendererAdmission':False},indent=2));sys.exit(0)
 c,cr,ci=raw('A1');cc,ccr,cci=cad('A1')
 fail(a.data==c.data,'A0/A1 raw bytes exact');fail(acr['files']==ccr['files'],'A0/A1 CAD all seven bytes exact');fail(ar['sourceInventory']==br['sourceInventory']==cr['sourceInventory']==acr['sourceInventory']==bcr['sourceInventory']==ccr['sourceInventory'],'all current source arms same exact')
 print(json.dumps({'terminal':'PASS_ATELIER_XFX6_V2_PRIVATE_OFF_NATIVE_RAW_CAD_ONLY','rawSHA':[sha(x.data) for x in (a,b,c)],'sourceInventory':ar['sourceInventory'],'fixtureCount':[13,19,13],'architectureExact':True,'exactWallLinePrimitives':16,'exactWallLineSegments':192,'lineRosterSHA':LINE_ROSTER_SHA,'newFixtureIds':sorted(ids),'offRoles':expected,'newUnconfirmedPrices':6,'pricedSubtotalUnchanged':True,'rendererAdmission':False,'installationAdmission':False},indent=2))
except Exception as e:
 print(json.dumps({'terminal':'HOLD_ATELIER_XFX6_V2_PRIVATE_OFF_NATIVE_RAW_CAD','error':str(e)},indent=2));raise
