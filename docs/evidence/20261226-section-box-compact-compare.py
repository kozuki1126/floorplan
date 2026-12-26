import json,sys,hashlib
from pathlib import Path
p=Path(sys.argv[1]);out=Path(sys.argv[2]);assert not out.exists()
A=json.loads((p/'A0/receipt.json').read_text());B=json.loads((p/'B/receipt.json').read_text())
o={'scope':'local off section box density and public functional gate only; full viewport screenshots evidence, not geometry/3D certification','outcome':'HOLD','widths':{},'errors':[]}
try:
 assert A['outcome']==B['outcome']=='STRICT_SECTION_BOX_UI_PASS'
 assert A['lane']=='A0' and B['lane']=='B' and A['build']!=B['build'] and A['inputSha']==B['inputSha'] and A['clock']==B['clock']
 assert set(A['runs'])==set(B['runs'])=={'1440','1281','390','320'}
 for w in A['runs']:
  a=A['runs'][w];b=B['runs'][w];assert all(a['checks'].values())and all(b['checks'].values())and not a['errors']and not b['errors']
  q={}
  for phase in ('off-initial','off-restored'):
   x=a['metrics'][phase];y=b['metrics'][phase];old=x['card']['height'];new=y['card']['height'];advance=(x['nextHeader']['y']-x['card']['y'])-(y['nextHeader']['y']-y['card']['y'])
   q[phase]={'oldPx':old,'newPx':new,'reductionPx':old-new,'nextHeaderAdvancePx':advance,'otherSectionsExact':x['otherSections']==y['otherSections'],'originalFieldValuesExact':[j['value']for j in x['controls']]==[j['value']for j in y['controls']]}
   assert old-new>=80 and abs((old-new)-advance)<=1 and q[phase]['otherSectionsExact'] and q[phase]['originalFieldValuesExact'],(w,phase,q[phase])
  # Byte exact common original and all actual intended section-setting states.
  common=set(a['exports'])&set(b['exports']);assert {'loaded.json','enabled.json','enabled-undo.json','off-configured.json','active-configured.json','viewing-disabled.json','before.json','after.json','before.svg','after.svg','before.dxf','after.dxf','before.csv','after.csv','before.zones.csv','after.zones.csv'}<=common
  q['rawExportsExact']=all((p/'A0'/w/f).read_bytes()==(p/'B'/w/f).read_bytes()for f in common)
  assert q['rawExportsExact'],(w,'rawExportsExact')
  q['reservationOrderExact']=a['metrics']['natural-order']['topLevels']==b['metrics']['natural-order']['topLevels']
  assert q['reservationOrderExact']
  q['activeFieldValuesExact']=[j['value']for j in a['metrics']['active-configured']['controls']]==[j['value']for j in b['metrics']['active-configured']['controls']]
  assert q['activeFieldValuesExact']
  o['widths'][w]=q
 o['outcome']='STRICT_SECTION_BOX_LOCAL_UI_PASS'
except (KeyError,ValueError,AssertionError,OSError)as e:o['errors'].append(str(e))
out.write_text(json.dumps(o,ensure_ascii=False,indent=2));print(o['outcome'],o['errors']);raise SystemExit(0 if o['outcome']!='HOLD'else 1)
