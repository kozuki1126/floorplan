import json,io,re,collections
from pathlib import Path
import ezdxf
out=Path(__file__).parent
def decodeField(values):
 res={};chunk=collections.defaultdict(list)
 for v in values:
  m=re.match(r'^(\S+) UTF8HEX (\d+)/(\d+) (.*)$',v)
  if m:chunk[m[1]].append((int(m[2]),int(m[3]),m[4]))
  elif '=' in v:
   k,value=v.split('=',1);res[k]=value
 for k,parts in chunk.items():
  parts.sort();assert [x[0] for x in parts]==list(range(1,parts[0][1]+1))
  res[k]=bytes.fromhex(''.join(x[2] for x in parts)).decode()
 return res
def snapshot(d,text):
 m=d.modelspace();a=d.audit()
 lines=sorted((e.dxf.layer,*e.dxf.start,*e.dxf.end) for e in m.query('LINE'))
 texts=sorted((e.dxf.layer,e.dxf.text,*e.dxf.insert,e.dxf.rotation,e.dxf.halign,*e.dxf.get('align_point',(0,0,0))) for e in m.query('TEXT'))
 xdata=[]
 for e in m:
  if e.has_xdata('FLOORPLAN'):
   tags=e.get_xdata('FLOORPLAN')
   fields=decodeField([v.value for v in tags if v.code==1000])
   xdata.append({'layer':e.dxf.layer,'kind':e.dxftype(),'fields':fields})
 tokens=text.splitlines();headers={v:[tokens[i+2] for i,t in enumerate(tokens[:-2]) if t==v] for v in ['$ACADVER','$INSUNITS','$MEASUREMENT','$LUNITS','$LUPREC']}
 return {'version':d.dxfversion,'units':d.units,'errors':len(a.errors),'fixes':len(a.fixes),'entities':len(m),'header':headers,'comments':len([i for i in tokens if i.strip()=='999']),'registeredAppId':'FLOORPLAN' in d.appids,'xdata':xdata,'lineGeometry':lines,'textGeometry':texts}
r={}
for key,file in [('prior','prior.dxf'),('new','plan.dxf')]:
 raw=(out/file).read_text();d=ezdxf.read(io.StringIO(raw));r[key]=snapshot(d,raw)
 output=io.StringIO();d.write(output);newRaw=output.getvalue();(out/(key+'-roundtrip.dxf')).write_text(newRaw)
 d2=ezdxf.read(io.StringIO(newRaw));r[key+'Roundtrip']=snapshot(d2,newRaw)
 r[key+'RoundtripGeometrySame']=r[key]['lineGeometry']==r[key+'Roundtrip']['lineGeometry'] and r[key]['textGeometry']==r[key+'Roundtrip']['textGeometry']
r['sameAllLineGeometry']=r['prior']['lineGeometry']==r['new']['lineGeometry']
r['sameAllTextGeometry']=r['prior']['textGeometry']==r['new']['textGeometry']
r['sameAllXdataAfterSave']=r['new']['xdata']==r['newRoundtrip']['xdata']
(out/'roundtrip-audit.json').write_text(json.dumps(r,ensure_ascii=False,indent=2))
for key in ('prior','priorRoundtrip','new','newRoundtrip'):
 q=r[key]; print(key,q['version'],q['units'],q['entities'],q['errors'],q['fixes'],q['header'],q['comments'],'XDATA',len(q['xdata']),collections.Counter(e['fields'].get('ROLE') for e in q['xdata']))
print('geometry',r['sameAllLineGeometry'],r['sameAllTextGeometry'],'roundtrip',r['newRoundtripGeometrySame'],'XDATA same',r['sameAllXdataAfterSave'])
print('sample',r['newRoundtrip']['xdata'][:3])
