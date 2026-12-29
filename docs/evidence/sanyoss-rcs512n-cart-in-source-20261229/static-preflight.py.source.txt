"""AST-only preflight for source geometry, independent checks, no bpy or Blender."""
import ast,math,collections,json
from pathlib import Path
s=Path('generate-512n.py').read_text();a=ast.parse(s); ns={'math':math}
# Run only pure geometry definitions. No script top-level I/O or Blender imports.
defs={'Surface','rounded','worktop','bracket','frame','panels'}
exec(compile(ast.Module(body=[x for x in a.body if isinstance(x,(ast.ClassDef,ast.FunctionDef)) and x.name in defs],type_ignores=[]),'source-only','exec'),ns)
def axis_bounds(ps):return [[round(min(x[i] for x in ps)*1000,5),round(max(x[i] for x in ps)*1000,5)]for i in range(3)]
def partset(g,p):return [x['boundsMm'] for x in g.parts if x['tag'].startswith(p)]
rows={}
for lod in ('near','mid','far'):
 w,f,p=[ns[k](lod) for k in ['worktop','frame','panels']]
 assert axis_bounds(w.points+f.points+p.points)==[[-762.5,762.5],[-300,300],[0,1200]]
 assert axis_bounds(w.points)==[[-762.5,762.5],[-300,250],[770,800]]
 posts=partset(f,'upright_');feet=partset(f,'foot_');panels=partset(p,'rear_panel_')
 # Fixed width35 and depth49.99, unchanged height, no global scale.
 assert len(feet)==len(posts)==3 and len(panels)==2
 assert [round((q[0]+q[1])/2,4) for q in posts]==[-745,0,745]
 assert all(round(q[1]-q[0],4)==35 and round(q[3]-q[2],4)==49.99 for q in posts)
 assert all(round(q[1]-q[0],4)==35 and q[3]-q[2]==600 for q in feet)
 assert all(round(q[1]-q[0],4)==709.98 for q in panels)
 assert all(q[2:]==[274,285,60.01,1179.99] for q in panels)
 tri=sum(sum(len(f)-2 for f in g.faces) for g in [w,f,p])
 draws=sum(len(set(g.mat)) for g in [w,f,p])
 assert tri<={'near':12000,'mid':3000,'far':500}[lod] and draws<=5
 marks=partset(f,'slot_indicator'); assert len(marks)==(210 if lod=='near' else 0)
 rows[lod]={'plannedTriangles':tri,'plannedDraws':draws,'plannedOuterMm':[1525,600,1200],'plannedTopMm':[1525,550,30],'postCentersMm':[-745,0,745],'nominalPanelSpanMm':709.98,'postCrossSectionMm':[35,49.99],'openBays':2,'slotIndicators':len(marks),'sourceExactWdhOnly':True}
print(json.dumps({'status':'PASS_SOURCE_GEOMETRY_PREFLIGHT_ONLY_NOT_RAW','blenderRun':False,'rows':rows},indent=2))
