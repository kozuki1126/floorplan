#!/usr/bin/env python3
"""Independent frozen1255 FOS wall-pair CAD audit, no visual/JIS/install claim."""
import json,hashlib,sys,csv,io,xml.etree.ElementTree as E
from pathlib import Path as P
H=lambda b:hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
D,O=map(P,sys.argv[1:]);need(not O.exists(),'fresh audit')
ids=['fx-mart-wall-single1','fx-mart-wall-single2'];r={'terminal':'HOLD_LOCALMART_FOS_WALL_PAIR_CAD','physicalAdmission':False,'rendererAdmission':False}
def rows(p):return list(csv.DictReader(io.StringIO(p.read_text(encoding='utf-8-sig'))))
def records(path):
 lines=path.read_text().splitlines();need(len(lines)%2==0,'DXF pairs');pairs=[(int(lines[i]),lines[i+1])for i in range(0,len(lines),2)];start=pairs.index((2,'ENTITIES'))+1;end=pairs.index((0,'ENDSEC'),start);entities=[]
 for q in pairs[start:end]:
  if q[0]==0:entities.append([q])
  else:need(bool(entities),'DXF entity group');entities[-1].append(q)
 return pairs[:start],entities,pairs[end:]
def field(e,k):
 raw=[v for c,v in e if c==1000 and(v.startswith(k+'=')or v.startswith(k+' UTF8HEX '))]
 if not raw:return None
 if raw[0].startswith(k+'='):need(len(raw)==1,'xdata exact');return raw[0].split('=',1)[1]
 parts=[v.split(' ')for v in raw];need(all(len(x)==4 for x in parts),'xdata chunks');return bytes.fromhex(''.join(x[3]for x in sorted(parts,key=lambda x:int(x[2].split('/')[0])))).decode()
def one(e,k):
 q=[v for c,v in e if c==k];need(len(q)==1,'single DXF group');return q[0]
try:
 p=json.loads((D/'receipt.json').read_bytes());need(p['terminal']=='LOCALMART_1255_FOS_WALL_PAIR_NATIVE_CAD_PASS_ONLY','native parser CAD actual')
 for k in ['plan.svg','plan.dxf','fixtures.csv','zones.csv','native.json']:
  need((D/'A0'/k).read_bytes()==(D/'A1'/k).read_bytes(),'fresh A0/A1 exact '+k)
  need((D/'A0'/k).read_bytes()==(P('/tmp/localmart-xfx12-cad-v1/B')/k).read_bytes(),'same frozen prior native source export baseline '+k)
 need((D/'A0'/'zones.csv').read_bytes()==(D/'B'/'zones.csv').read_bytes(),'zone source exact')
 a,b=[rows(D/k/'fixtures.csv')for k in ('A0','B')];need(len(a)==len(b)==33 and [x['什器ID']for x in a]==[x['什器ID']for x in b],'all exact fixture ids')
 lo=[x for x in a if x['什器ID']not in ids];hi=[x for x in b if x['什器ID']not in ids];need(lo==hi,'31 non-target CSV rows exact')
 expected=[(9824,3013,470,900),(9824,4113,470,900)]
 for i,id in enumerate(ids):
  f=next(x for x in b if x['什器ID']==id);need([f[k]for k in ('メーカー','型番','X(m)','Y(m)','幅(mm)','奥行(mm)','高さ(mm)','回転(度)','設置方式')]==['楽棚','FOS片面・基本タイプ H1500×W900×D470 棚板2枚構成','9.609','4.328'if i else '3.228','900','470','1500','90','floor'],'exact FOS CSV source row');need(tuple(int(f[k])for k in ('平面投影Xmin(mm)','平面投影Ymin(mm)','平面投影X幅(mm)','平面投影Y幅(mm)'))==expected[i],'exact rotated FOS CSV bounds')
 ah,ae,at=records(D/'A0'/'plan.dxf');bh,be,bt=records(D/'B'/'plan.dxf');need(ah==bh and at==bt,'DXF headers/tables/footer exact')
 def extract(es,isB):
  remove=set();owned={}
  for i,e in enumerate(es):
   owner=field(e,'FIXTURE_ID')
   if owner not in ids:continue
   need(owner not in owned,'one exact outline per source owner');j=ids.index(owner);sg=es[i:i+4];need(len(sg)==4 and all(z[0]==(0,'LINE')and (8,'FIXTURE')in z for z in sg),'four actual fixture outline edges')
   if isB:
    need(field(e,'FOS_REFERENCE_STATUS')=='VALID'and field(e,'FOS_TOP_SUPPORT')=='NONE'and field(e,'FOS_UPPER_SHELVES')=='2'and field(e,'FOS_SHELF_HEIGHTS')=='ILLUSTRATIVE','correct source FOS non-support drawing metadata')
    x,y,w,h=expected[j]
   else:x,y,w,h=(9820,3000+1100*j,478,926)
   corners=[(x/1000,9.6-y/1000),((x+w)/1000,9.6-y/1000),((x+w)/1000,9.6-(y+h)/1000),(x/1000,9.6-(y+h)/1000)]
   edges={tuple(sorted(((round(float(one(z,10)),3),round(float(one(z,20)),3)),(round(float(one(z,11)),3),round(float(one(z,21)),3)))))for z in sg};exp={tuple(sorted((tuple(round(v,3)for v in corners[k]),tuple(round(v,3)for v in corners[(k+1)%4]))))for k in range(4)};need(edges==exp,'exact raw DXF footprint edges '+owner);remove.update(range(i,i+4));owned[owner]=list(edges)
  need(set(owned)==set(ids)and len(remove)==8,'two target owner four edges each');return [e for i,e in enumerate(es)if i not in remove],owned
 aother,aowned=extract(ae,False);bother,bowned=extract(be,True);need(aother==bother,'all non-target DXF entities exact; no zone/label masking')
 xa=E.parse(D/'A0'/'plan.svg').getroot();xb=E.parse(D/'B'/'plan.svg').getroot()
 def group(root):
  g=next(e for e in root.iter()if e.attrib.get('id')=='fixtures');owned={};cur=None
  for e in g:
   if 'data-fixture-id'in e.attrib:cur=e.attrib['data-fixture-id'];need(cur not in owned,'unique SVG fixture owner');owned[cur]=[]
   need(cur is not None,'owned fixture symbols');owned[cur].append(E.tostring(e,encoding='unicode'))
  return owned
 fa,fb=group(xa),group(xb);need(set(fa)==set(fb)and len(fa)==33,'SVG exact all source ids');need(all(fa[k]==fb[k]for k in fa if k not in ids),'31 non-target SVG owned geometry and metadata exact')
 for i,id in enumerate(ids):
  e=next(q for q in xb.iter()if q.attrib.get('data-fixture-id')==id);need(e.attrib.get('data-fos-reference-status')=='valid'and e.attrib.get('data-fos-upper-shelf-count')=='2'and e.attrib.get('data-fos-top-support')=='none'and e.attrib.get('data-fos-shelf-height-status')=='illustrative','SVG exact source FOS metadata');need(tuple(int(e.attrib[k])for k in ('data-plan-x-min-mm','data-plan-y-min-mm','data-plan-x-width-mm','data-plan-y-width-mm'))==expected[i],'SVG projection exact')
 r.update(A0A1FiveExact=True,previousBaselineFiveExact=True,nonTargetDXFExact=True,nonTargetSVGFixtureOwnedExact=True,nonTargetCSVExact=True,zonesCSVExact=True,targetDXFEdgesA=aowned,targetDXFEdgesB=bowned,sourceOnlyNoRouteInstallPrice=True)
 # Keep non-fixture SVG top-level changes inspectable. Actual schedule/labels may reflect selected target dimensions/names, but no general mask.
 otherA=[E.tostring(e,encoding='unicode')for e in xa if e.attrib.get('id')!='fixtures'];otherB=[E.tostring(e,encoding='unicode')for e in xb if e.attrib.get('id')!='fixtures'];r['otherSvgTopLevelExact']=otherA==otherB;r['otherSvgTopLevelChangedCount']=sum(a!=b for a,b in zip(otherA,otherB))+abs(len(otherA)-len(otherB));r['svgOtherScope']='separate output visual/schedule comparison, if changed HOLD unresolved; do not classify target schedule without source owner evidence'
 need(r['otherSvgTopLevelExact'],'other SVG top-level raw exact; output schedule/annotation difference separately HOLD')
 r['terminal']='LOCALMART_FOS_WALL_PAIR_INDEPENDENT_CAD_STRICT_PASS_ONLY'
except Exception as e:r['error']=str(e)
O.write_text(json.dumps(r,indent=2,ensure_ascii=False)+'\n');print(r['terminal']);raise SystemExit(0 if r['terminal'].endswith('PASS_ONLY')else 2)
