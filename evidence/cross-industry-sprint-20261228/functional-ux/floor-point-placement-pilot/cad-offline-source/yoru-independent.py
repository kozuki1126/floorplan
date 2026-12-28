#!/usr/bin/env python3
"""Independent raw audit; no runtime/export calls. A known precision mismatch is HOLD."""
import argparse,csv,hashlib,json,math,sys,traceback,xml.etree.ElementTree as ET
from pathlib import Path
from decimal import Decimal
FIX='private-floor-point-cad-hr-001'
OLD='fixture-fictional-ramen-yoru-fridge'
SRC='5d1c415c754247b6aae0c0fbecabd90b09c1816696526cbbf7e0d95ea1ea0c8f'
SHA='c40c6c344e23c54cff0207fbbe0b6d6fed4999a246d0d909848c86a699f62ad8'
D=Decimal
EXT=['json','svg','dxf','fixtures.csv','zones.csv','specifications.csv']
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def norm(d):return {k:v for k,v in d.items()if k!='updatedAt'}
def csvrows(p,k):
 with p.open(encoding='utf-8-sig',newline='')as f:
  rows=list(csv.DictReader(f))
 assert all(k in x for x in rows)
 assert len({x[k]for x in rows})==len(rows)
 return {x[k]:x for x in rows}
def pairs(raw):
 s=raw.decode('ascii').splitlines()
 assert len(s)%2==0
 return [(int(k),v)for k,v in zip(s[::2],s[1::2])]
def entities(raw):
 a=pairs(raw);rows=[];row=None;inside=False
 for k,v in a:
  if (k,v)==(0,'SECTION'):row=[];continue
  if k==2 and v=='ENTITIES' and row==[]:inside=True;row=None;continue
  if not inside:continue
  if (k,v)==(0,'ENDSEC'):
   if row:rows.append(row)
   break
  if k==0:
   if row:rows.append(row)
   row=[(k,v)]
  elif row is not None:row.append((k,v))
 return rows
def meta(row):
 data={};chunks={}
 for k,v in row:
  if k!=1000:continue
  if ' UTF8HEX 'in v:
   key,t=v.split(' UTF8HEX ',1);part,h=t.split(' ',1);i,n=map(int,part.split('/'))
   assert 1<=i<=n;group=chunks.setdefault(key,[None]*n);assert len(group)==n and group[i-1]is None;group[i-1]=h
  else:
   key,value=v.split('=',1);assert key not in data;data[key]=value
 for k,group in chunks.items():
  assert k not in data and all(x is not None for x in group)
  data[k]=bytes.fromhex(''.join(group)).decode('utf8')
 return data
def vals(row,nums):
 out=[]
 for n in nums:
  vv=[v for k,v in row if k==n];assert len(vv)==1,(n,row[:6]);out.append(vv[0])
 return out
def fixture_lines(raw):
 rows=entities(raw);out={}
 for i,row in enumerate(rows):
  if row[0]!=(0,'LINE'):continue
  m=meta(row)
  if m.get('ROLE')!='FIXTURE':continue
  fid=m['FIXTURE_ID'];assert fid not in out
  group=rows[i:i+4];assert len(group)==4
  layer=vals(row,[8])[0];verts=[]
  for j,line in enumerate(group):
   assert line[0]==(0,'LINE')and vals(line,[8])==[layer]
   if j:assert not meta(line)
   v=vals(line,[10,20,11,21]);verts.append(v)
  assert all(verts[j][2:]==verts[(j+1)%4][:2]for j in range(4))
  out[fid]={'layer':layer,'vertices':verts,'metadata':m}
 return out
def polyrows(p):
 root=ET.fromstring(p.read_bytes());rows={}
 for n in root.iter():
  k=n.get('data-fixture-id')
  if n.tag.split('}')[-1]=='polygon'and k and n.get('data-fixture-kind'):
   assert k not in rows
   coords=[tuple(map(float,q.split(',')))for q in n.get('points').split()]
   assert len(coords)==4
   rows[k]={'coords':coords,'attrs':dict(n.attrib)}
 return root,rows
def native_vertices(f):
 ang=math.radians(f['rotation']);c,s=math.cos(ang),math.sin(ang);w,d=f['width'],f['depth'];cx,cy=f['x']+w/2,f['y']+d/2
 return [(cx+x*c-y*s,cy+x*s+y*c)for x,y in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]]
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--actual',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);a=ap.parse_args()
 assert a.out.resolve().is_relative_to(Path('/tmp'))and not a.out.exists()
 r={'terminal':'UNEXPECTED_HOLD','checks':[],'limitations':['No browser/renderer/JIS/physical compliance','Legacy source metadata precision stays unchanged; no repair in this audit']}
 def save():
  a.out.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
 def ck(n,v):
  r['checks'].append({'name':n,'pass':bool(v)});save();assert v,n
 save()
 try:
  p=a.actual;receipt=json.loads((p/'receipt.json').read_bytes());r['sourceReceiptSHA']=digest(p/'receipt.json')
  ck('exact terminal native/export worker source',receipt['terminal']=='OFFLINE_NATIVE_AND_ORDINARY_RAW_EXPORTS_ONLY' and receipt['source']==[1271,SRC] and receipt['sourceInput']==SHA and receipt['target']==FIX)
  expected={arm+'.'+k for arm in ['A0','B','A1']for k in EXT};ck('all 18 original paths recorded',set(receipt['outputs'])==expected)
  for k in sorted(expected):
   row=receipt['outputs'][k];ck('raw byte hash '+k,(p/k).stat().st_size==row['bytes']and digest(p/k)==row['sha256'])
  for k in EXT:ck('A0/A1 exact '+k,(p/('A0.'+k)).read_bytes()==(p/('A1.'+k)).read_bytes())
  a0,b,a1=[json.loads((p/(arm+'.json')).read_bytes())for arm in ['A0','B','A1']]
  old={q['id']:q for q in a0['fixtures']};new={q['id']:q for q in b['fixtures']}
  ck('one added fixture and immutable original 24 source records',len(old)==24 and len(new)==25 and set(new)-set(old)=={FIX} and all(new[k]==v for k,v in old.items()))
  f=new[FIX];typ=next(t for t in b['fixtureTypes']if t['id']==f['fixtureTypeId'])
  ck('native exact authored envelope and linked existing stock',[f[k]for k in ['x','y','width','depth','height','rotation']]==[4.4001,1.8587,1.2,.683,1.91,0]and f['assetPresetId']=='hoshizaki-hr120bt-handle683'and typ['assetModelId']=='builtin-hoshizaki-hr120bt-handle683-0.1.0-near-53735430e539'and 'unitCostYen'not in f and a0['assets']==b['assets'])
  restored=norm(b);restored['fixtures']=[q for q in b['fixtures']if q['id']!=FIX];restored['fixtureTypes']=[q for q in b['fixtureTypes']if q['id']!=typ['id']]
  ck('all non-target native exact',restored==norm(a0)and norm(a1)==norm(a0))
  ca,cb=[csvrows(p/(arm+'.fixtures.csv'),'什器ID')for arm in ['A0','B']]
  ck('all old fixture CSV rows exact',len(ca)==24 and len(cb)==25 and all(cb[k]==v for k,v in ca.items()))
  row=cb[FIX]
  ck('fixture CSV exact authored and projected 0.1mm',[row[k]for k in ['X(m)','Y(m)','幅(mm)','奥行(mm)','高さ(mm)','平面投影Xmin(mm)','平面投影Ymin(mm)','平面投影X幅(mm)','平面投影Y幅(mm)']]==['4.4001','1.8587','1200','683','1910','4400.1','1858.7','1200','683'])
  ss=csvrows(p/'B.specifications.csv','什器ID')[FIX]
  ck('specification stock match and no entered price',ss['登録製品ID']=='hoshizaki-hr120bt-handle683'and [ss[k]for k in ['登録幅(mm)','編集幅(mm)','幅差(mm)','登録奥行(mm)','編集奥行(mm)','奥行差(mm)','登録高さ(mm)','編集高さ(mm)','高さ差(mm)']]==['1200','1200','0','683','683','0','1910','1910','0']and ss['入力・登録単価(円)']=='')
  da,db=[fixture_lines((p/(arm+'.dxf')).read_bytes())for arm in ['A0','B']]
  ck('DXF all original 24 fixture 4-line groups and metadata exact',set(da)==set(old)and set(db)==set(new)and all(db[k]==v for k,v in da.items()))
  target=db[FIX];vertices=target['vertices'];points={(D(q[0]),D(q[1]))for q in vertices}
  ck('DXF actual target four contiguous metre vertices exact0.1mm',target['layer']=='FIXTURE'and points=={(D('4.4001'),D('9.6413')),(D('5.6001'),D('9.6413')),(D('5.6001'),D('8.9583')),(D('4.4001'),D('8.9583'))}and all(len(v.split('.')[-1])==4 for q in vertices for v in q))
  md=target['metadata'];ck('DXF registered stock W/D and identity',[md[k]for k in ['FIXTURE_ID','REG_W_MM','REG_D_MM','XY_ANCHOR','PLAN_AXES']]==[FIX,'1200','683','UNROTATED_TOP_LEFT','X_RIGHT_Y_DOWN'])
  sr,sb=polyrows(p/'B.svg');ck('SVG all 25 source polygons exact identity',set(sb)==set(new))
  anchor=sb[OLD]['coords'];anchor_native=old[OLD]
  scale=(max(x for x,y in anchor)-min(x for x,y in anchor))/anchor_native['width'];scale_y=(max(y for x,y in anchor)-min(y for x,y in anchor))/anchor_native['depth']
  origin=(min(x for x,y in anchor)-scale*anchor_native['x'],min(y for x,y in anchor)-scale*anchor_native['y'])
  ck('SVG independent anchor scale equal declared',(abs(scale-scale_y)<1e-8 and abs(scale-float(sr.get('data-scale-svg-units-per-meter')))<5.1e-7))
  maxerr=0.0
  for k,f0 in new.items():
   measured=sorted(((x-origin[0])/scale,(y-origin[1])/scale)for x,y in sb[k]['coords'])
   # Match four distinct physical corners one-to-one by exhaustive small permutation.
   import itertools
   truth=native_vertices(f0)
   err=min(max(math.hypot(x-u,y-v)for (x,y),(u,v)in zip(measured,perm))for perm in itertools.permutations(truth))
   maxerr=max(maxerr,err)
  r['svgMaxWorldErrorM']=maxerr;ck('SVG all source body geometry inverse-transform exact numerical witness',maxerr<=1e-8)
  svg=sb[FIX]['attrs'];dxf_actual=[D(md['PLAN_X_MIN_MM']),D(md['PLAN_Y_MIN_MM'])];svg_actual=[D(svg['data-plan-x-min-mm']),D(svg['data-plan-y-min-mm'])];truth=[D('4400.1'),D('1858.7')]
  raw=(p/'B.dxf').read_bytes();ck('legacy DXF declared 1mm and LUPREC3 present',b'PRECISION_MM=1' in raw and b'$LUPREC\r\n70\r\n3' in raw)
  r['precisionWitness']={'nativeCsvMm':[str(x)for x in truth],'dxfVerticesM':vertices,'dxfXdataProjectedMinMm':[str(x)for x in dxf_actual],'svgDataProjectedMinMm':[str(x)for x in svg_actual],'dxfMetadataErrorMm':[str(x-y)for x,y in zip(dxf_actual,truth)],'svgMetadataErrorMm':[str(x-y)for x,y in zip(svg_actual,truth)],'scope':'Position summary metadata is rounded independently of actual exact geometry. No waiver.'}
  ck('known legacy projection metadata exact rounded integer witness',dxf_actual==svg_actual==[D('4400'),D('1859')]and dxf_actual!=truth)
  r['terminal']='OFFLINE_NATIVE_CSV_AND_CAD_GEOMETRY_PASS__SVG_DXF_METADATA_PRECISION_HOLD';save();return 2
 except Exception as e:r['failure']=str(e);r['traceback']=traceback.format_exc();save();return 1
if __name__=='__main__':raise SystemExit(main())
