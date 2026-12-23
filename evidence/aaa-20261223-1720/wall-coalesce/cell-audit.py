import json,struct,hashlib,collections,sys
from pathlib import Path
p=Path(sys.argv[1] if len(sys.argv)>1 else '../../1650/cutaway/before.glb')
b=p.read_bytes();j=json.loads(b[20:20+struct.unpack_from('<I',b,12)[0]])
groups=collections.defaultdict(list)
for n in j['nodes']:
 e=n.get('extras',{});r=e.get('facadeShellCellRectMm')
 if e.get('exteriorShellSolid') and r:groups[e['shellEdgeIndex']].append([r['xMm'],r['xMm']+r['widthMm'],r['yMm'],r['yMm']+r['heightMm']])
result={'sourceGlbSha256':hashlib.sha256(b).hexdigest(),'source':'Actual 16:50 authored export, partition metadata; analysis predicts exact viewport row coalescence, not new artifact partition','edges':[]}
for edge,cs in sorted(groups.items()):
 out=[]
 for c in sorted(cs,key=lambda r:(r[2],r[3],r[0],r[1])):
  if out and out[-1][2:]==c[2:] and out[-1][1]==c[0]:out[-1][1]=c[1]
  else:out.append(c.copy())
 xs=sorted({n for r in cs for n in r[:2]});ys=sorted({n for r in cs for n in r[2:]})
 n=delta=0
 for a,b in zip(xs,xs[1:]):
  for c,d in zip(ys,ys[1:]):
   x=(a+b)/2;y=(c+d)/2
   f=lambda arr:sum(x0<x<x1 and y0<y<y1 for x0,x1,y0,y1 in arr)
   delta+=f(cs)!=f(out);n+=1
 area=lambda cells:sum((x1-x0)*(y1-y0) for x0,x1,y0,y1 in cells)
 result['edges'].append({'edge':edge,'beforeCells':len(cs),'afterCells':len(out),'beforeAreaMm2':area(cs),'afterAreaMm2':area(out),'elementaryCellChecks':n,'coverageMismatch':delta})
result['pass']=all(e['coverageMismatch']==0 and e['beforeAreaMm2']==e['afterAreaMm2'] for e in result['edges'])
Path('cell-audit.json').write_text(json.dumps(result,indent=2));print(json.dumps(result))
