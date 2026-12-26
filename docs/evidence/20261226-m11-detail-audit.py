"""Independent M11 entrance detail SVG audit; root may optionally rasterize actual generated
SVG with Inkscape. No browser or app/UI qualification; not printer calibration or JIS approval."""
import argparse,copy,hashlib,json,math,subprocess,xml.etree.ElementTree as ET
from pathlib import Path
from PIL import Image
p=argparse.ArgumentParser();p.add_argument('--source-dir',type=Path,required=True);p.add_argument('--evidence',type=Path,required=True);p.add_argument('--render',action='store_true');a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
proof=a.evidence/'source-proof.json';r=json.loads(proof.read_text());assert r['pass'] is True
pins={'m11-A-t120':'beb714961632db71e4df04f8519f0727226c91bf67e6e6ba36b1b2ea9e030174','m11-B-t300':'3dfd7cc2e8d92839b4df95b5cfe8a51e72c8b6146edf5cefd1aa31c2846931c6','m11-C-old-glass':'4424f81000d34f5c1153eac0d54eb88edf5381b42f47be5024705e70a5738d5e','m11-D-sign-overlap':'5ba0c9b83b922cb4b3fee23066dd1cc38829be20b021f7bd2a4a52aa396ef83c','m11-E-offset-centerline':'af1126431d047ca92a00aa78b3c00d68bf16dd10d62facb1ff779e607d603350','m11-F-opening-mismatch':'1ee9c7adf5d4e67348de7ca54d74fe4bb69d0f98cc6ace9ff296eae9b3004aaf'}
assert set(r['records'])==set(pins)
src={}
for k,h in pins.items():
 f=a.source_dir/(k+'.json');assert sha(f)==h==r['records'][k]['sourceSha'];src[k]=json.loads(f.read_text())
keys=list(pins);A=src[keys[0]];B=copy.deepcopy(src[keys[1]])
assert B['walls'][1]['thickness']==.3 and A['walls'][1]['thickness']==.12
B['walls'][1]['thickness']=.12;assert A==B,'source A/B differs beyond wall thickness'
for k in keys[2:]:
 z=r['records'][k];assert z['state']=='HOLD_NO_OUTPUT' and z['reason'] and not (a.evidence/(k+'.svg')).exists()
def exact(a,b,tol=1e-7):assert len(a)==len(b) and all(abs(float(x)-float(y))<=tol for x,y in zip(a,b)),(a,b)
def one(root,role):
 rows=[e for e in root.iter()if e.get('data-role')==role];assert len(rows)==1,(role,len(rows));return rows[0]
def allrole(root,role):return [e for e in root.iter()if e.get('data-role')==role]
def vals(el,keys):return [float(el.get(k))for k in keys]
xywh=('x','y','width','height');xyxy=('x1','y1','x2','y2')
receipt={'scope':'independent actual source-generated SVG audit, no public UI or native GPU/installation/print certification','sourceProofSha':sha(proof),'negative':{k:r['records'][k]['reason']for k in keys[2:]},'cases':{},'pass':False}
for k in keys[:2]:
 d=src[k];z=r['records'][k];assert z['state']=='generated'
 svg=a.evidence/z['svg'];assert sha(svg)==z['svgSha'];root=ET.parse(svg).getroot()
 assert root.get('data-profile')=='tenant-registered-entrance-wall-detail-a3-reference-v1' and root.get('data-scale-denominator')=='20' and root.get('viewBox')=='0 0 420 297' and root.get('width')=='420mm' and root.get('height')=='297mm'
 assert root.get('data-scope')=='registered-design-reference-not-installation'
 ctx=d['project']['tenantContext'];edge=next(e for e in ctx['edges']if e['id']==root.get('data-edge-id'));assert edge['id']=='e2'
 vv={v['id']:v for v in ctx['vertices']};p0=vv[edge['startVertexId']];p1=vv[edge['endVertexId']];dx=p1['x']-p0['x'];dy=p1['y']-p0['y'];L=math.hypot(dx,dy);u=(dx/L,dy/L)
 station=lambda p:((p['x']-p0['x'])*u[0]+(p['y']-p0['y'])*u[1])*1000
 wall=next(e for e in d['walls']if e['id']==root.get('data-wall-id'));op=next(e for e in d['openings']if e['id']==root.get('data-opening-id'));assert op['hostWallId']==wall['id']
 sA,sB=map(station,[wall['start'],wall['end']]);s0,s1=sorted([sA,sB]);center=sA+math.copysign(op['offset']*1000,sB-sA);ow=op['width']*1000;oh=op['height']*1000;t=wall['thickness']*1000;h=wall['height']*1000;left,right=center-ow/2,center+ow/2;n0,n1=-t/2,t/2
 level=next(l for l in d['levels']if l['id']==wall['levelId']);fl0=level['elevation']*1000
 layout=next(l for l in d['project']['tenantFrontageLayouts']if l['id']==root.get('data-layout-id'));entry=next(e for e in layout['elements']if e['id']=='entry')
 exact([entry['rect'][q]for q in ('startStationMm','endStationMm','bottomFlMm','topFlMm')],[left,right,0,oh])
 exact(vals(root,('data-wall-station-start-mm','data-wall-station-end-mm','data-opening-station-start-mm','data-opening-station-end-mm','data-opening-width-mm','data-opening-height-mm','data-wall-height-mm','data-level-datum-mm','data-plan-cut-fl-mm','data-section-station-mm','data-wall-thickness-mm','data-normal-min-mm','data-normal-max-mm')),[s0,s1,left,right,ow,oh,h,fl0,oh/2,center,t,n0,n1])
 px=lambda s:35+(s-s0)/20;py=lambda n:100-n/20;qx=lambda n:295+n/20;qy=lambda fl:220-fl/20
 solid=allrole(root,'plan-solid');assert len(solid)==2
 assert [e.get('data-solid-role')for e in solid]==['front-wall-station-start-jamb','front-wall-station-end-jamb']
 for e,expected in zip(solid,[[px(s0),py(n1),(left-s0)/20,t/20],[px(right),py(n1),(s1-right)/20,t/20]]):exact(vals(e,xywh),expected)
 planvoid=one(root,'plan-negative-aperture');assert planvoid.get('fill')=='none';exact(vals(planvoid,xywh),[px(left),py(n1),ow/20,t/20])
 sect=one(root,'section-solid');assert sect.get('data-solid-role')=='front-wall-lintel';exact(vals(sect,xywh),[qx(n0),qy(h),t/20,(h-oh)/20])
 void=one(root,'section-negative-aperture');assert void.get('fill')=='none';exact(vals(void,xywh),[qx(n0),qy(oh),t/20,oh/20])
 for role,coords in {'plan-thickness-dimension':[px(s1)+12,py(n1),px(s1)+12,py(n0)],'section-thickness-dimension':[qx(n0),qy(h)-9,qx(n1),qy(h)-9],'section-wall-height-dimension':[248,qy(h),248,220],'section-opening-height-dimension':[260,qy(oh),260,220],'section-lintel-height-dimension':[318,qy(h),318,qy(oh)],'print-scale-span':[345,280,395,280]}.items():exact(vals(one(root,role),xyxy),coords)
 assert one(root,'plan-cut').get('data-normal-increases')=='up' and one(root,'normal-section').get('data-normal-increases')=='right'
 text=[e.text for e in root.iter()if e.tag.endswith('text')];assert any('実通行幅未確認' in x for x in text) and any('規格適合未認証' in x for x in text)
 for e in root.iter():
  assert e.tag.split('}')[-1] in {'svg','rect','text','g','line'}
  for attr,value in e.attrib.items():assert not attr.lower().startswith('on') and not attr.endswith('href') and 'url(' not in value
  if e.tag.endswith('text'):assert float(e.get('font-size'))>=3
 manifest=z['manifest'];exact(manifest['wallStationMm'],[s0,s1]);exact(manifest['normalFacesMm'],[n0,n1]);assert manifest['aperture']['mesh'] is None
 volume=((s1-s0)*h-ow*oh)*t/1e9;assert abs(manifest['netVolumeM3']-volume)<1e-9
 row={'svgSha':sha(svg),'paperMm':{'wallWidth':(s1-s0)/20,'openingWidth':ow/20,'openingHeight':oh/20,'wallHeight':h/20,'jambWidths':[(left-s0)/20,(s1-right)/20],'headHeight':(h-oh)/20,'thickness':t/20,'paperWitness':50},'sourceNormalMm':[n0,n1],'netRegisteredVolumeM3':volume,'sourceNegativeApertureUnfilled':True}
 if a.render:
  png=a.evidence/(k+'-300dpi.png');assert not png.exists()
  subprocess.run(['/usr/bin/inkscape',str(svg.resolve()),'--export-type=png','--export-area-page','--export-width=4961','--export-height=3508','--export-filename='+str(png.resolve())],capture_output=True,check=True,timeout=90)
  with Image.open(png)as im:assert im.size==(4961,3508),im.size
  assert sha(svg)==z['svgSha'];row['rasterSha']=sha(png);row['rasterEngine']='Inkscape 4961×3508 reference raster'
 receipt['cases'][k]=row
assert receipt['cases'][keys[0]]['paperMm']['thickness']==6 and receipt['cases'][keys[1]]['paperMm']['thickness']==15
receipt['pass']=True
f=a.evidence/'independent-detail-audit.json';assert not f.exists();f.write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n');print(json.dumps(receipt,ensure_ascii=False,indent=2))
