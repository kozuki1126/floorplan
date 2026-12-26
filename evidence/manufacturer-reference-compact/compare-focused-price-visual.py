"""Exact explicit F reference scope only. Natural divergence remains separate."""
import sys,json
from pathlib import Path
p=Path(sys.argv[1]);out=Path(sys.argv[2]);assert not out.exists()
a=json.loads((p/'A0/receipt.json').read_text());b=json.loads((p/'B/receipt.json').read_text())
o={'scope':'explicit F selected-fixture comparison only; original natural-fit and prior whole-viewport HOLD not changed','outcome':'HOLD','errors':[],'states':{}}
try:
 assert a['outcome']==b['outcome']=='EXPLICIT_F_LOCAL_VISUAL_PASS'and a['build']!=b['build']and a['lane']=='A0'and b['lane']=='B'
 assert all(a[k]==b[k]for k in ('inputSha','fixtureId','clock','viewport','sourcePins'))and not a['errors']and not b['errors']
 for tag in ('natural','explicit-F','active','building'):
  x=a['states'][tag];y=b['states'][tag];same=x['terminal']==y['terminal'];images=(p/'A0'/(tag+'-svg.png')).read_bytes()==(p/'B'/(tag+'-svg.png')).read_bytes()
  o['states'][tag]={'terminalPoseExact':same,'actualSvgPNGExact':images,'fullViewportEvidenceExactInformationalOnly':(p/'A0'/(tag+'-full.png')).read_bytes()==(p/'B'/(tag+'-full.png')).read_bytes()}
  if tag!='natural':assert same and images and x['stable']and y['stable'],(tag,o['states'][tag])
 assert set(a['exports'])==set(b['exports']) and len(a['exports'])==12
 o['rawAllExportsExact']=all((p/'A0'/f).read_bytes()==(p/'B'/f).read_bytes()for f in a['exports']);assert o['rawAllExportsExact']
 o['outcome']='EXPLICIT_F_CONTROL_ONLY_PASS'
except (AssertionError,KeyError,ValueError,OSError)as e:o['errors'].append(str(e))
out.write_text(json.dumps(o,ensure_ascii=False,indent=2));print(o['outcome'],o['errors']);raise SystemExit(0 if o['outcome']!='HOLD'else 2)
