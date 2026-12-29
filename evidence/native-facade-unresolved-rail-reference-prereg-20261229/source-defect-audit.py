"""Source-only MUGI unresolved rail ownership, no drawing or ordinary mutation."""
import json,hashlib,xml.etree.ElementTree as E
from pathlib import Path
p=Path('/tmp/a3-worker-raster-parity-v2-b/ordinary.svg');b=p.read_bytes();assert hashlib.sha256(b).hexdigest()=='3c536890bbe0119392a9e2751ff5190966967b6564a0b0cf46e436f7c6f855a1'
r=E.fromstring(b)
def one(k,v,tag=None):
 xs=[x for x in r.iter()if x.get(k)==v and (tag is None or x.tag.endswith('}'+tag))]
 assert len(xs)==1,(k,v,len(xs));return xs[0]
z=one('data-zone-label','6');lead=one('data-zone-leader','6');z3=one('data-zone-label','3')
assert z.get('data-facade-rail-repair')=='unresolved'and lead.get('data-route-clear')=='false'and lead.get('data-route-clearance')=='0.00'
box=lambda q:[float(q.get('data-label-screen-'+k))for k in ('x','y','width','height')]
a=box(z);rows=[]
for role in ['facade-design-label','facade-material-signage-schedule','street-label']:
 x=one('data-role',role,'text');y=float(x.get('y'));rows.append({'role':role,'sourceText':x.text,'x':float(x.get('x')),'baselineY':y,'baselineInsideZone6OpaqueCard':a[1]<=y<=a[1]+a[3] and a[0]<=float(x.get('x'))<=a[0]+a[2]})
assert [x['baselineInsideZone6OpaqueCard']for x in rows]==[True,True,False]
opening=[{'mark':m,'rawPath':next(x.get('d')for x in r.iter()if x.get('data-opening-tag-leader')==m and x.get('data-role')=='opening-tag-leader')}for m in ['D01','W01','W03']]
print(json.dumps({'terminal':'MUGI_NATIVE_SOURCE_FACADE_RAIL_UNRESOLVED_EXACT_STATIC_DIAGNOSIS','sourceSVGsha':hashlib.sha256(b).hexdigest(),'zone6BoxXYWH':a,'zone3BoxXYWH':box(z3),'zone6LabelMode':z.get('data-label-mode'),'zone6RouteClearanceSVG':lead.get('data-route-clearance'),'zone6Lead':lead.get('d'),'facadeSourceRows':rows,'threeOpeningLeadersSeparateIssue':opening,'oldSourceCanonicalUnchanged':True,'noActualNewRaster':True},ensure_ascii=False,indent=2))
