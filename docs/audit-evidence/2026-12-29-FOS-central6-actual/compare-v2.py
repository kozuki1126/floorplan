#!/usr/bin/env python3
"""Independent strict CAD audit of private 6-part FOS custom variant. No mask or fit/physical certification."""
import json,hashlib,sys,csv,io,xml.etree.ElementTree as E
from pathlib import Path as P
H=lambda b:hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
D,O=map(P,sys.argv[1:]);need(not O.exists(),'fresh audit')
ids=[f'fx-mart-gondola{i}-{j}'for i in(1,2)for j in(1,2,3)]
name='楽棚 FOS両面・基本タイプ W1200（上段4枚・寸法参考／外観未承認）';sku='9999-8181rk1512';url='https://rakudana.com/products/h1500-w1230-d830mm'
centers=[(x,y)for x in(3638,6788)for y in(3613,4913,6213)]
oldRects=[(x-438,y-613,876,1226)for x,y in centers];newRects=[(x-440,y-600,880,1200)for x,y in centers]
r={'terminal':'HOLD_LOCALMART_FOS6_CAD','rendererAdmission':False,'builtinAdmission':False,'physicalAdmission':False,'routeAdmission':False,'nearestCartGapMm':327,'routeClearanceUnverified':True}
def rows(p):return list(csv.DictReader(io.StringIO(p.read_text(encoding='utf-8-sig'))))
def records(path):
 lines=path.read_text().splitlines();need(len(lines)%2==0,'DXF pairs')
 pairs=[(int(lines[i]),lines[i+1])for i in range(0,len(lines),2)]
 start=pairs.index((2,'ENTITIES'))+1;end=pairs.index((0,'ENDSEC'),start);entities=[]
 for q in pairs[start:end]:
  if q[0]==0:entities.append([q])
  else:need(bool(entities),'DXF entity group');entities[-1].append(q)
 return pairs[:start],entities,pairs[end:]
def field(e,k):
 raw=[v for c,v in e if c==1000 and(v.startswith(k+'=')or v.startswith(k+' UTF8HEX '))]
 if not raw:return None
 if raw[0].startswith(k+'='):need(len(raw)==1,'xdata exact');return raw[0].split('=',1)[1]
 parts=[v.split(' ')for v in raw];need(all(len(x)==4 for x in parts),'xdata chunks')
 return bytes.fromhex(''.join(x[3]for x in sorted(parts,key=lambda x:int(x[2].split('/')[0])))).decode()
def one(e,k):
 q=[v for c,v in e if c==k];need(len(q)==1,'single DXF group');return q[0]
try:
 p=json.loads((D/'receipt.json').read_bytes());need(p['terminal']=='LOCALMART_1255_FOS6_CUSTOM_GLTF_IMPORT_AND_NATIVE_CAD_PASS_ONLY','native parser/CAD and actual custom GLB import terminal')
 need(p['customAsset']['sha256']=='0745b2915d4b186dfc26d07ee5c377213918470489ea6cc22481fa8ad3708efc' and p['customAsset']['builtinRegistryAuthentication'] is None and len(p['customRows'])==6,'exact actual custom import identity, not builtin')
 need([q['id']for q in p['customRows']]==ids and all(q['scaleMicrounits']==1000000 and q['triangles']==492 and q['physicalSupportAdmission'] is False for q in p['customRows']),'six exact imports/no support')
 for k in ['plan.svg','plan.dxf','fixtures.csv','zones.csv','native.json']:
  u=(D/'A0'/k).read_bytes();need(u==(D/'A1'/k).read_bytes(),'A0/A1 exact '+k)
  need(u==(P('/tmp/localmart-xfx12-cad-v1/B')/k).read_bytes(),'same prior source baseline '+k)
 need((D/'A0'/'zones.csv').read_bytes()==(D/'B'/'zones.csv').read_bytes(),'all zone CSV exact')
 a,b=[rows(D/k/'fixtures.csv')for k in ('A0','B')]
 need(len(a)==len(b)==33 and [x['什器ID']for x in a]==[x['什器ID']for x in b],'33 exact source fixture IDs/order')
 need([x for x in a if x['什器ID']not in ids]==[x for x in b if x['什器ID']not in ids],'all27 non-target fixture CSV exact')
 for i,id in enumerate(ids):
  f=next(x for x in b if x['什器ID']==id);cx,cy=centers[i]
  need([f[k]for k in ('名称','メーカー','型番','幅(mm)','奥行(mm)','高さ(mm)','回転(度)','寸法ソース','設置方式')]==[name,'楽棚',sku,'1200','880','1500','90',url,'floor'],'exact FOS6 CSV source row '+id)
  need(f['X(m)']==f'{(cx-600)/1000:.3f}'and f['Y(m)']==f'{(cy-440)/1000:.3f}','exact unrotated anchor CSV '+id)
  need(f['支持什器ID']==''and f['壁ID']==''and f['載置支持状態']=='','no support/host CSV claim')
  need(tuple(int(f[k])for k in ('平面投影Xmin(mm)','平面投影Ymin(mm)','平面投影X幅(mm)','平面投影Y幅(mm)'))==newRects[i],'exact rotated CSV projection '+id)
 ah,ae,at=records(D/'A0'/'plan.dxf');bh,be,bt=records(D/'B'/'plan.dxf');need(ah==bh and at==bt,'DXF nonentity bytes/group exact')
 def extract(es,isB):
  remove=set();owned={}
  for i,e in enumerate(es):
   owner=field(e,'FIXTURE_ID')
   if owner not in ids:continue
   need(owner not in owned,'one exact outline per owner')
   j=ids.index(owner);sg=es[i:i+4];need(len(sg)==4 and all(z[0]==(0,'LINE')and (8,'FIXTURE')in z for z in sg),'four source fixture outline edges')
   x,y,w,h=(newRects if isB else oldRects)[j]
   if isB:
    need(field(e,'NAME')==name and field(e,'PLACEMENT')=='floor'and field(e,'HOST_ID')==''and field(e,'SUPPORT_ID')=='','exact custom floor drawing/no host support')
    need(field(e,'REG_W_MM')=='1200'and field(e,'REG_D_MM')=='880','exact nominal W D DXF')
    need([field(e,k)for k in ('PLAN_X_MIN_MM','PLAN_Y_MIN_MM','PLAN_X_WIDTH_MM','PLAN_Y_WIDTH_MM')]==list(map(str,(x,y,w,h))),'exact projected metadata DXF')
    need(not any(v.startswith(('FOS_REFERENCE_STATUS','FOS_SINGLE_SIDE','KZ_BOARD_REFERENCE_STATUS','KZ_DOUBLE_REFERENCE_STATUS'))for c,v in e if c==1000),'no false registered FOS single or KZ metadata')
   corners=[(x/1000,9.6-y/1000),((x+w)/1000,9.6-y/1000),((x+w)/1000,9.6-(y+h)/1000),(x/1000,9.6-(y+h)/1000)]
   ed={tuple(sorted(((round(float(one(z,10)),3),round(float(one(z,20)),3)),(round(float(one(z,11)),3),round(float(one(z,21)),3)))))for z in sg}
   expect={tuple(sorted((tuple(round(v,3)for v in corners[k]),tuple(round(v,3)for v in corners[(k+1)%4]))))for k in range(4)}
   need(ed==expect,'exact target world DXF edge geometry '+owner);remove.update(range(i,i+4));owned[owner]=list(ed)
  need(set(owned)==set(ids)and len(remove)==24,'six target owners four edges each')
  return [e for i,e in enumerate(es)if i not in remove],owned
 aother,ad=extract(ae,False);bother,bd=extract(be,True)
 r.update(targetDXFEdgesA=ad,targetDXFEdgesB=bd,nonTargetDXFExact=aother==bother);need(r['nonTargetDXFExact'],'all non-target DXF entities exact; no annotation masking')
 xa=E.parse(D/'A0'/'plan.svg').getroot();xb=E.parse(D/'B'/'plan.svg').getroot()
 def group(root):
  g=next(e for e in root.iter()if e.attrib.get('id')=='fixtures');owned={};cur=None
  for e in g:
   if 'data-fixture-id'in e.attrib:cur=e.attrib['data-fixture-id'];need(cur not in owned,'unique SVG source fixture owner');owned[cur]=[]
   need(cur is not None,'SVG owned fixture detail');owned[cur].append(E.tostring(e,encoding='unicode'))
  return owned
 fa,fb=group(xa),group(xb);need(set(fa)==set(fb)and len(fa)==33,'SVG all source owners exact')
 need(all(fa[k]==fb[k]for k in fa if k not in ids),'all27 non-target fixture SVG segments exact')
 for i,id in enumerate(ids):
  e=next(q for q in xb.iter()if q.attrib.get('data-fixture-id')==id)
  need(e.attrib.get('data-fixture-placement')=='floor'and e.attrib.get('data-registered-width-mm')=='1200'and e.attrib.get('data-registered-depth-mm')=='880','custom nominal floor SVG')
  need(not any(k.startswith(('data-fos-reference','data-fos-single','data-kz-board-reference','data-kz-double-reference','data-surface-support'))for k in e.attrib),'no registered or physical support metadata')
  need(tuple(int(e.attrib[k])for k in ('data-plan-x-min-mm','data-plan-y-min-mm','data-plan-x-width-mm','data-plan-y-width-mm'))==newRects[i],'exact SVG world footprint')
 r.update(A0A1FiveExact=True,priorBaselineFiveExact=True,nonTargetCSVExact=True,nonTargetSVGFixtureOwnedExact=True,zoneCSVExact=True)
 otherA=[E.tostring(e,encoding='unicode')for e in xa if e.attrib.get('id')!='fixtures'];otherB=[E.tostring(e,encoding='unicode')for e in xb if e.attrib.get('id')!='fixtures']
 r['otherSvgTopLevelExact']=otherA==otherB;r['otherSvgTopLevelChangedCount']=sum(a!=b for a,b in zip(otherA,otherB))+abs(len(otherA)-len(otherB))
 need(r['otherSvgTopLevelExact'],'all other SVG top-level exact; annotation change separate HOLD')
 r['terminal']='LOCALMART_FOS6_CAD_INDEPENDENT_STRICT_PASS_ONLY'
except Exception as e:r['error']=str(e)
O.write_text(json.dumps(r,indent=2,ensure_ascii=False)+'\n')
print(r['terminal']);raise SystemExit(0 if r['terminal'].endswith('PASS_ONLY')else 2)
