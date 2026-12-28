#!/usr/bin/env python3
import argparse,csv,hashlib,json,math,sys,traceback,re,xml.etree.ElementTree as ET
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
 r={'terminal':'HOLD','checks':[],'scope':'optional source analytic AABB metadata only; no physical or CAD application import/re-save certification'}
 def save():a.out.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
 def ck(n,v):r['checks'].append({'name':n,'pass':bool(v)});save();assert v,n
 save()
 try:
  p=a.actual;receipt=json.loads((p/'receipt.json').read_bytes());r['workerReceiptSHA']=digest(p/'receipt.json')
  ck('exact completed source exporter worker',receipt['terminal']=='OFFLINE_V2_METADATA_ACTUAL_RAW_ONLY_PENDING_INDEPENDENT'and receipt['source'] in [[1266,'3e32f44a9a293280751acb9b2706e2743fb64a7e7d6147646696bb5f1f834be3'],[1279,'8323a861ff779c71213a355d37377e5eb68854d93838fa83d235d0915c46d3ec']] and receipt['sourceNativeSHA']=='e37f39a54ad750f62be4f0a57b906ce9bc62a0d2c383a5be60be8c61d6bf1d93')
  expected={arm+'.'+k for arm in ['A0','B','A1']for k in EXT};ck('all18 raw exact paths specified',set(receipt['outputs'])==expected)
  for k in sorted(expected):
   v=receipt['outputs'][k];ck('raw SHA/bytes '+k,digest(p/k)==v['sha256']and(p/k).stat().st_size==v['bytes'])
  for k in EXT:
   ck('both legacy arms exact archived YORU source '+k,(p/('A0.'+k)).read_bytes()==(p/('A1.'+k)).read_bytes()and digest(p/('A0.'+k))==receipt['sourceOriginals'][k])
   if k not in ('dxf','svg'):ck('B non-target ordinary exact '+k,(p/('B.'+k)).read_bytes()==(p/('A0.'+k)).read_bytes())
  native=json.loads((p/'B.json').read_bytes());fixtures={f['id']:f for f in native['fixtures']}
  ck('same 25 fixture and 12 asset native',len(fixtures)==25 and len(native['assets'])==12)
  olddx=(p/'A0.dxf').read_bytes();newdx=(p/'B.dxf').read_bytes()
  oldsvg=(p/'A0.svg').read_bytes();newsvg=(p/'B.svg').read_bytes()
  stripped_dxf,n1=re.subn(rb'1000\r\nSOURCE_AABB_[A-Z_]+=[^\r\n]*\r\n',b'',newdx)
  stripped_svg,n2=re.subn(rb' data-source-aabb-[a-z-]+="[^"]*"',b'',newsvg)
  ck('DXF whole file only exact 250 new direct XDATA fields (25×10)',n1==250 and stripped_dxf==olddx)
  ck('SVG whole file only exact 225 new attributes (25×9)',n2==225 and stripped_svg==oldsvg)
  da,db=fixture_lines(olddx),fixture_lines(newdx)
  _,sa=polyrows(p/'A0.svg');_,sb=polyrows(p/'B.svg')
  ck('all25 fixture identities identical in native SVG DXF',set(da)==set(db)==set(sa)==set(sb)==set(fixtures))
  fields=['SOURCE_AABB_X_MIN_MM','SOURCE_AABB_Y_MIN_MM','SOURCE_AABB_X_WIDTH_MM','SOURCE_AABB_Y_WIDTH_MM']
  profile={'SOURCE_AABB_PROFILE':'SOURCE-AABB-MM-DECIMAL-V2','SOURCE_AABB_UNIT':'MM','SOURCE_AABB_AXES':'X_RIGHT_Y_DOWN','SOURCE_AABB_SCOPE':'NATIVE_ANALYTIC_FIXTURE_PLAN_AABB','SOURCE_AABB_MAX_DECIMALS':'3'}
  maxerr=0.0;new_target=None
  for k,f in fixtures.items():
   arow,brow=da[k],db[k];md=brow['metadata'];svg=sb[k]['attrs']
   fresh={key:val for key,val in md.items()if key.startswith('SOURCE_AABB_')};old={key:val for key,val in md.items()if not key.startswith('SOURCE_AABB_')}
   assert old==arow['metadata']and brow['vertices']==arow['vertices']and brow['layer']==arow['layer']
   assert set(fresh)==set(profile)|set(fields)|{'SOURCE_AABB_DXF_LINE_DECIMALS_M'}
   assert all(fresh[key]==value for key,value in profile.items())
   assert all(fresh[key]==svg['data-'+key.lower().replace('_','-')]for key in list(profile)+fields)
   assert sb[k]['coords']==sa[k]['coords']and {key:val for key,val in svg.items()if not key.startswith('data-source-aabb-')}==sa[k]['attrs']
   decimals={len(q.split('.')[-1])for row in brow['vertices']for q in row};assert len(decimals)==1 and str(next(iter(decimals)))==fresh['SOURCE_AABB_DXF_LINE_DECIMALS_M']
   vs=native_vertices(f);xs=[x for x,y in vs];ys=[y for x,y in vs]
   truth=[min(xs)*1000,min(ys)*1000,(max(xs)-min(xs))*1000,(max(ys)-min(ys))*1000]
   measured=[]
   for fld in fields:
    val=fresh[fld];assert re.fullmatch(r'-?\d+(?:\.\d{1,3})?',val)and val!='-0';measured.append(float(val))
   err=max(abs(m-v)for m,v in zip(measured,truth));maxerr=max(maxerr,err);assert err<=.000500001
   if k==FIX:new_target={'new':{fld:fresh[fld]for fld in fields},'old':[old['PLAN_X_MIN_MM'],old['PLAN_Y_MIN_MM']],'actualLineDecimalsM':fresh['SOURCE_AABB_DXF_LINE_DECIMALS_M']}
  ck('all25 new analytic projection fields agree with independent source and actual line representation; old exact',maxerr<=.000500001 and new_target is not None)
  r['maxAnalyticRepresentationErrorMm']=maxerr;r['target']=new_target
  ck('exact 0.1mm target metadata now provided while legacy integer summary retained',list(new_target['new'].values())==['4400.1','1858.7','1200','683']and new_target['old']==['4400','1859']and new_target['actualLineDecimalsM']=='4')
  ck('legacy global DXF profile remains exact',b'PRECISION_MM=1'in newdx and b'$LUPREC\r\n70\r\n3'in newdx)
  r['terminal']='OFFLINE_OPTIONAL_METADATA_V2_RAW_TARGET_ONLY_PASS';save();return 0
 except Exception as e:r['failure']=str(e);r['traceback']=traceback.format_exc();save();return 1
if __name__=='__main__':raise SystemExit(main())
