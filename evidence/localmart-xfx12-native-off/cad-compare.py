#!/usr/bin/env python3
"""Independent XFX12 native CAD source semantics; no visual/JIS certification."""
import pathlib,sys,json,hashlib,collections,csv,io,xml.etree.ElementTree as E
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest();refs=json.loads("[{\"id\":\"fixture-fictional-localmart-xfx-stock\",\"role\":\"stock\",\"centerMm\":[1650,1100],\"rotationDeg\":0,\"rectMm\":[1025,985,2275,1215],\"hostId\":\"ceiling-mart-fitout-reference-ceil1\",\"hostFLmm\":2640,\"fixtureFLmm\":[2590,2640],\"analyticCGOnly\":{\"centerMmFL\":[1650,1100,2589],\"sizeMm\":[1210,76],\"rotationDeg\":0,\"illustrativeEnergyW\":36,\"linearRGB\":[1,1,1]}},{\"id\":\"fixture-fictional-localmart-xfx-chilled-west\",\"role\":\"chilled-west\",\"centerMm\":[5200,1450],\"rotationDeg\":0,\"rectMm\":[4575,1335,5825,1565],\"hostId\":\"ceiling-mart-fitout-reference-ceil1\",\"hostFLmm\":2640,\"fixtureFLmm\":[2590,2640],\"analyticCGOnly\":{\"centerMmFL\":[5200,1450,2589],\"sizeMm\":[1210,76],\"rotationDeg\":0,\"illustrativeEnergyW\":36,\"linearRGB\":[1,1,1]}},{\"id\":\"fixture-fictional-localmart-xfx-chilled-east\",\"role\":\"chilled-east\",\"centerMm\":[8900,1450],\"rotationDeg\":0,\"rectMm\":[8275,1335,9525,1565],\"hostId\":\"ceiling-mart-fitout-reference-ceil1\",\"hostFLmm\":2640,\"fixtureFLmm\":[2590,2640],\"analyticCGOnly\":{\"centerMmFL\":[8900,1450,2589],\"sizeMm\":[1210,76],\"rotationDeg\":0,\"illustrativeEnergyW\":36,\"linearRGB\":[1,1,1]}},{\"id\":\"fixture-fictional-localmart-xfx-staff-north\",\"role\":\"staff-north\",\"centerMm\":[1650,3650],\"rotationDeg\":90,\"rectMm\":[1535,3025,1765,4275],\"hostId\":\"ceiling-mart-fitout-reference-ceil1\",\"hostFLmm\":2640,\"fixtureFLmm\":[2590,2640],\"analyticCGOnly\":{\"centerMmFL\":[1650,3650,2589],\"sizeMm\":[1210,76],\"rotationDeg\":90,\"illustrativeEnergyW\":36,\"linearRGB\":[1,1,1]}},{\"id\":\"fixture-fictional-localmart-xfx-central-north\",\"role\":\"central-north\",\"centerMm\":[5200,3650],\"rotationDeg\":90,\"rectMm\":[5085,3025,5315,4275],\"hostId\":\"ceiling-mart-fitout-reference-ceil1\",\"hostFLmm\":2640,\"fixtureFLmm\":[2590,2640],\"analyticCGOnly\":{\"centerMmFL\":[5200,3650,2589],\"sizeMm\":[1210,76],\"rotationDeg\":90,\"illustrativeEnergyW\":36,\"linearRGB\":[1,1,1]}},{\"id\":\"fixture-fictional-localmart-xfx-east-north\",\"role\":\"east-north\",\"centerMm\":[8900,3650],\"rotationDeg\":90,\"rectMm\":[8785,3025,9015,4275],\"hostId\":\"ceiling-mart-fitout-reference-ceil1\",\"hostFLmm\":2640,\"fixtureFLmm\":[2590,2640],\"analyticCGOnly\":{\"centerMmFL\":[8900,3650,2589],\"sizeMm\":[1210,76],\"rotationDeg\":90,\"illustrativeEnergyW\":36,\"linearRGB\":[1,1,1]}},{\"id\":\"fixture-fictional-localmart-xfx-staff-south\",\"role\":\"staff-south\",\"centerMm\":[1650,5950],\"rotationDeg\":90,\"rectMm\":[1535,5325,1765,6575],\"hostId\":\"ceiling-mart-fitout-reference-ceil1\",\"hostFLmm\":2640,\"fixtureFLmm\":[2590,2640],\"analyticCGOnly\":{\"centerMmFL\":[1650,5950,2589],\"sizeMm\":[1210,76],\"rotationDeg\":90,\"illustrativeEnergyW\":36,\"linearRGB\":[1,1,1]}},{\"id\":\"fixture-fictional-localmart-xfx-central-south\",\"role\":\"central-south\",\"centerMm\":[5200,5950],\"rotationDeg\":90,\"rectMm\":[5085,5325,5315,6575],\"hostId\":\"ceiling-mart-fitout-reference-ceil1\",\"hostFLmm\":2640,\"fixtureFLmm\":[2590,2640],\"analyticCGOnly\":{\"centerMmFL\":[5200,5950,2589],\"sizeMm\":[1210,76],\"rotationDeg\":90,\"illustrativeEnergyW\":36,\"linearRGB\":[1,1,1]}},{\"id\":\"fixture-fictional-localmart-xfx-east-south\",\"role\":\"east-south\",\"centerMm\":[8900,5950],\"rotationDeg\":90,\"rectMm\":[8785,5325,9015,6575],\"hostId\":\"ceiling-mart-fitout-reference-ceil1\",\"hostFLmm\":2640,\"fixtureFLmm\":[2590,2640],\"analyticCGOnly\":{\"centerMmFL\":[8900,5950,2589],\"sizeMm\":[1210,76],\"rotationDeg\":90,\"illustrativeEnergyW\":36,\"linearRGB\":[1,1,1]}},{\"id\":\"fixture-fictional-localmart-xfx-checkout\",\"role\":\"checkout\",\"centerMm\":[1650,8150],\"rotationDeg\":0,\"rectMm\":[1025,8035,2275,8265],\"hostId\":\"ceiling-mart-fitout-reference-ceil1\",\"hostFLmm\":2640,\"fixtureFLmm\":[2590,2640],\"analyticCGOnly\":{\"centerMmFL\":[1650,8150,2589],\"sizeMm\":[1210,76],\"rotationDeg\":0,\"illustrativeEnergyW\":36,\"linearRGB\":[1,1,1]}},{\"id\":\"fixture-fictional-localmart-xfx-entry\",\"role\":\"entry\",\"centerMm\":[5200,8150],\"rotationDeg\":0,\"rectMm\":[4575,8035,5825,8265],\"hostId\":\"ceiling-mart-fitout-reference-ceil1\",\"hostFLmm\":2640,\"fixtureFLmm\":[2590,2640],\"analyticCGOnly\":{\"centerMmFL\":[5200,8150,2589],\"sizeMm\":[1210,76],\"rotationDeg\":0,\"illustrativeEnergyW\":36,\"linearRGB\":[1,1,1]}},{\"id\":\"fixture-fictional-localmart-xfx-frozen\",\"role\":\"frozen\",\"centerMm\":[8900,8150],\"rotationDeg\":0,\"rectMm\":[8275,8035,9525,8265],\"hostId\":\"ceiling-mart-fitout-reference-ceil1\",\"hostFLmm\":2640,\"fixtureFLmm\":[2590,2640],\"analyticCGOnly\":{\"centerMmFL\":[8900,8150,2589],\"sizeMm\":[1210,76],\"rotationDeg\":0,\"illustrativeEnergyW\":36,\"linearRGB\":[1,1,1]}}]")
def need(v,m):
 if not v:raise ValueError(m)
p=P(sys.argv[1]);r=json.loads((p/'receipt.json').read_bytes());need(r['terminal']=='LOCALMART_1255_XFX12_NATIVE_OFF_CAD_HOST_PASS_ONLY','actual CAD terminal')
names=['plan.svg','plan.dxf','fixtures.csv','zones.csv','native.json'];ids={x['id']for x in refs}
for name in names:need((p/'A0'/name).read_bytes()==(p/'A1'/name).read_bytes(),'A0/A1 exact '+name)
for a in r['arms']:
 for name,q in a['outputs'].items():
  b=(p/a['arm']/name).read_bytes();need(H(b)==q['sha256']and len(b)==q['bytes'],'actual output digest')
def csvrows(path):return list(csv.DictReader(io.StringIO(path.read_text(encoding='utf-8-sig'))))
a,b=csvrows(p/'A0/fixtures.csv'),csvrows(p/'B/fixtures.csv');need(b[:21]==a and len(a)==21 and len(b)==33 and {q['什器ID']for q in b[21:]}==ids,'all original rows exact and 12 new')
for q in b[21:]:
 f=next(x for x in refs if x['id']==q['什器ID']);x,y,X,Y=f['rectMm']
 need(q['型番']=='XFX450DEN LE9' and [q[k]for k in ('幅(mm)','奥行(mm)','高さ(mm)','設置方式','FL下端参考(mm)')]==['1250','230','50','ceiling','2590'],'source dimension and FL exact')
 need([int(q[k])for k in ('平面投影Xmin(mm)','平面投影Ymin(mm)','平面投影X幅(mm)','平面投影Y幅(mm)')]==[x,y,X-x,Y-y],'projected footprint exact')
need((p/'A0/zones.csv').read_bytes()==(p/'B/zones.csv').read_bytes(),'existing zones exact')
def records(path):
 lines=path.read_text().splitlines();need(len(lines)%2==0,'DXF pairs');pairs=[(int(lines[i]),lines[i+1])for i in range(0,len(lines),2)]
 start=pairs.index((2,'ENTITIES'))+1;end=pairs.index((0,'ENDSEC'),start);entities=[]
 for q in pairs[start:end]:
  if q[0]==0:entities.append([q])
  else:need(bool(entities),'DXF entity group');entities[-1].append(q)
 return pairs[:start],entities,pairs[end:]
def field(e,k):
 raw=[v for c,v in e if c==1000 and (v.startswith(k+'=')or v.startswith(k+' UTF8HEX '))]
 if not raw:return None
 if raw[0].startswith(k+'='):need(len(raw)==1,'xdata exact');return raw[0].split('=',1)[1]
 parts=[v.split(' ')for v in raw];need(all(len(x)==4 for x in parts),'xdata chunks');return bytes.fromhex(''.join(x[3]for x in sorted(parts,key=lambda x:int(x[2].split('/')[0])))).decode()
def one(e,k):
 q=[v for c,v in e if c==k];need(len(q)==1,'single DXF group');return q[0]
ah,ae,at=records(p/'A0/plan.dxf');bh,be,bt=records(p/'B/plan.dxf');need(ah==bh and at==bt,'DXF tables/header/footer exact')
lights=[];remove=set()
for i,e in enumerate(be):
 id=field(e,'FIXTURE_ID')
 if id not in ids:continue
 need(field(e,'PROJECTION_PURPOSE')=='CEILING_LIGHT'and field(e,'CEILING_HOST_STATUS')=='VALID'and field(e,'FL_BASE_MM')=='2590','source ceiling projection and geometric host markers')
 q=next(x for x in refs if x['id']==id);x,y,X,Y=q['rectMm'];corners=[(x/1000,9.6-y/1000),(X/1000,9.6-y/1000),(X/1000,9.6-Y/1000),(x/1000,9.6-Y/1000)]
 seg=be[i:i+4];need(len(seg)==4 and all(p0[0]==(0,'LINE') and (8,'FIXTURE_CEILING_PROJECTION')in p0 for p0 in seg),'four projection edges')
 edge={tuple(sorted(((round(float(one(z,10)),3),round(float(one(z,20)),3)),(round(float(one(z,11)),3),round(float(one(z,21)),3)))))for z in seg}
 expected={tuple(sorted(((round(corners[j][0],3),round(corners[j][1],3)),(round(corners[(j+1)%4][0],3),round(corners[(j+1)%4][1],3)))))for j in range(4)}
 need(edge==expected,'entire native fixture projection rectangle exact '+id);lights.append(id);remove.update(range(i,i+4))
need(len(lights)==12 and set(lights)==ids and len(remove)==48,'exact 12 XFX projections/48 edges')
need([e for i,e in enumerate(be)if i not in remove]==ae,'all other DXF entities exact; no unknown exception')
xa=E.parse(p/'A0/plan.svg').getroot();xb=E.parse(p/'B/plan.svg').getroot()
def frows(x):return {e.attrib['data-fixture-id']:e for e in x.iter()if 'data-fixture-id'in e.attrib}
fa,fb=frows(xa),frows(xb);need(len(fa)==21 and len(fb)==33 and set(fb)-set(fa)==ids,'SVG source fixture identities exact')
for k,a in fa.items():need({q:v for q,v in a.attrib.items()if q!='points'}=={q:v for q,v in fb[k].attrib.items()if q!='points'},'all original fixture visual source metadata exact '+k)
marks=[e for e in xb.iter()if e.attrib.get('data-role')=='fixture-xfx-cover-reference'];need(len(marks)==12,'12 source XFX diffuser drawing references')
print(json.dumps({'terminal':'LOCALMART_1255_XFX12_CAD_INDEPENDENT_SOURCE_PROJECTIONS_PASS_ONLY','original21FixtureCSVExact':True,'new12FL2590':True,'DXFExact48CeilingProjectionEdges':True,'DXFAllOtherEntitiesExact':True,'SVG33FixtureIdentitiesAnd12CoverMarks':True,'A0A1FiveExportsExact':True,'noPhysicalFixingElectricalLuxAdmission':True},indent=2,ensure_ascii=False))
