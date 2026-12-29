"""Pure dry-run of 04186 component plans; no Blender, raw model, render, or registry operation.
Runs only our source function statements preceding raw export, replacing geometry creation
with independent coordinate capture; compares exact 4M actual pre-batch component plan."""
import json,ast,pathlib,hashlib,types,math
p=pathlib.Path('/tmp/mbk5m-ref');s=p/'generate-source.py';t=ast.parse(s.read_text());d=json.loads((p/'source.json').read_text())
cap={}
def record(name,vs,role):cap[name]={'partRole':role,'boundsMm':[[min(v[i] for v in vs),max(v[i]for v in vs)]for i in range(3)]}
def box(name,c,d,m,role):record(name,[(c[0]+a*d[0]/2,c[1]+b*d[1]/2,c[2]+z*d[2]/2)for a in [-1,1]for b in [-1,1]for z in [-1,1]],role)
def solid_mesh(name,vertices,faces,mat,role):record(name,vertices,role)
def frustum(name,x,y,z0,z1,r0,r1,N,m,role):
 r=max(r0,r1);record(name,[(x+a*r,y+b*r,z)for a in[-1,1]for b in[-1,1]for z in[z0,z1]],role)
def material(*args):return args[0]
bpy=types.SimpleNamespace(ops=types.SimpleNamespace(wm=types.SimpleNamespace(read_factory_settings=lambda **kw:None)))
defs=[]
for f in t.body:
 if isinstance(f,ast.FunctionDef)and f.name in ('top_cap','rail_angle','run'):
  if f.name=='run':
   idx=next(i for i,n in enumerate(f.body)if isinstance(n,ast.Assign) and isinstance(n.targets[0],ast.Name)and n.targets[0].id=='rows')
   f.body=f.body[:idx]
  defs.append(f)
assert len(defs)==3
exec(compile(ast.Module(body=defs,type_ignores=[]),str(s),'exec'),globals())
run('near',24)
actual4=pathlib.Path('/tmp/mbk4m-ref/v2/near-parts.json')
ref={r['name']:r for r in json.loads(actual4.read_text())}
def close(x,y):return abs(x-y)<.001
aabb=[[min(r['boundsMm'][i][0]for r in cap.values()),max(r['boundsMm'][i][1]for r in cap.values())]for i in range(3)]
def dims(b):return [q[1]-q[0]for q in b]
def center(b):return [(q[1]+q[0])/2 for q in b]
r5={k:v['boundsMm']for k,v in cap.items()}
r4={k:v['boundsMm']for k,v in ref.items()}
nonfeet=[k for k in r5 if not k.startswith('foot')]
foot5=[v for k,v in r5.items()if k.startswith('foot_floor_pad')]
foot4=[v for k,v in r4.items()if k.startswith('foot_floor_pad')]
c5=sorted([center(b)[:2]for b in foot5]);c4=sorted([center(b)[:2]for b in foot4])
rails=[v for k,v in r5.items()if k.startswith('rail_')]
rails4=[v for k,v in r4.items()if k.startswith('rail_')]
# Members with explicit source-specific depth changes, not a uniform scaling transform.
rows=[]
for k in nonfeet:
 assert k in r4,k
 a,b=dims(r4[k]),dims(r5[k]);rows.append({'part':k,'4MactualMm':a,'5MsourceCandidateMm':b,'deltaMm':[v-u for u,v in zip(a,b)],'centerDeltaMm':[v-u for u,v in zip(center(r4[k]),center(r5[k]))]})
railsDepth=[dims(v)[1]for v in rails];railsPitch=sorted(set(round(v[2][0]+1.2,4)for v in rails))
checks={
 'sourceIdentity':d['sourceDrawing']['number']=='04186' and d['sourceDrawing']['nominalMm']==[700,800,850],
 'footprintAndHeightFromComponents':aabb==[[-350,350],[-400,400],[0,850]],
 '4MActualFootCentersVs5MNewCoordinates':all(all(close(a,b)for a,b in zip(old,expect))for old,expect in zip(c4,[[-298,-284],[-298,298],[298,-284],[298,298]])) and c5==[[-298,-334],[-298,348],[298,-334],[298,348]],
 'footDiameterUnscaled':all(close(dims(v)[0],36)and close(dims(v)[1],36)and close(dims(v)[2],8)for v in foot5),
 'sourcePitch596and682':c5[2][0]-c5[0][0]==596 and c5[1][1]-c5[0][1]==682,
 '7PairedRailExactPitch':len(rails)==14 and railsPitch==[220,305,390,475,560,645,730],
 'memberSpecificDepthChange':all(close(r['deltaMm'][0],0)and close(r['deltaMm'][2],0)for r in rows) and all(close(x,720)for x in railsDepth) and all(close(dims(v)[1],620)for v in rails4),
 'nonUniformScaleForbidden':any(close(r['deltaMm'][1],100)for r in rows)and any(close(r['deltaMm'][1],0)for r in rows),
 'sourceCompatibilityNot4ME':d['currentCatalog']['currentCompatible']==['MBDO-5ME(L)','MBDO-D5ME(L)'],
 'sourceTrayAndMass':d['sourceDrawing']['sourceTrayCount400x300']==14 and d['sourceDrawing']['sourceTrayCount400x600Or6Tori']==7 and d['sourceDrawing']['productMassKg']==60 and d['sourceDrawing']['notLoadRating'] is True,
 'noNativeOrRawAdmission':not any(d[k]for k in ['rawGenerated','rendered','registry','placement','assembly'])
}
j={'terminal':'PASS_MBK5M_04186_SOURCE_COMPONENT_PLAN_ONLY_NOT_MODEL' if all(checks.values())else 'HOLD_SOURCE_COMPONENT_PLAN','generatorSHA256':hashlib.sha256(s.read_bytes()).hexdigest(),'sourceSHA256':hashlib.sha256((p/'source.json').read_bytes()).hexdigest(),'4MActualComponentPlanSHA256':hashlib.sha256(actual4.read_bytes()).hexdigest(),'5MSourceCandidateAabbMm':aabb,'4MActualFootCentersMm':c4,'5MSourceFootCentersMm':c5,'checks':checks,'partCount':len(cap),'memberComparison':rows,'sourceCandidateParts':cap,'scope':'Source math dry-run from explicit component coordinates without Blender or fabrication. Absolute rail FL, opening, foot diameter, orientation and rail length inferred and not physically verified. Wrong SKU guard enforced. No actual generation, render, adoption, placement or attachment claim.'}
print(json.dumps(j,indent=2));raise SystemExit(0 if all(checks.values())else 2)
