"""H1 separate fixed-budget hybrid material+analytic proxy candidate. Source only; no render."""
import bpy,sys,json,hashlib,math,struct,importlib.util
from pathlib import Path
P=Path(__file__).resolve().parent;H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
Q=Path('/tmp/mugi-diffuser-meshlight-L5-prereg/candidate.py');PR=json.loads((P/'prereg.json').read_text());B=PR['fixedBudget'];assert H(Q)==PR['L5CandidateSHA']
sp=importlib.util.spec_from_file_location('l5_hybrid_source',Q);l5=importlib.util.module_from_spec(sp);sp.loader.exec_module(l5);l3=l5.l3
f32=lambda x:struct.unpack('<f',struct.pack('<f',x))[0]
def attach(scene,imported,ancestor):
 # A0 pristine analytic source before call. L5 exact face partition is reused, no extra light geometry.
 geom0=l5.shape_digest(imported);layout0=l5.material_layout(imported);off0=l3.material_snapshot(imported);light0=l3.light_snapshot(scene)
 state=l3.attach(scene,imported,ancestor);state5=l5.attach(scene,imported,ancestor,state);alias=state5[0];layoutB=l5.material_layout(imported);mat5=l3.material_snapshot(imported);light5=l3.light_snapshot(scene)
 assert state5[-1]['sameSelectedWorldSourceFaces'] and state5[-1]['L4EmitterTrianglesPerFixture']==112 and state5[-1]['L4OffTrianglesPerFixture']==100 and state5[-1]['noDoubleCount']
 proxies=state5[2];assert len(proxies)==12 and all(o.data.energy==0 for o in proxies)
 scale=alias.node_tree.nodes['MESH_L1 matched nominal radiance'];assert scale.operation=='MULTIPLY' and abs(scale.inputs[1].default_value-l3.R['candidateMeshRadianceNominal'])<1e-4
 oldScale=float(scale.inputs[1].default_value);scale.inputs[1].default_value=B['nominalMeshFrontRadiance']
 for o in proxies:o.data.energy=B['analyticProxyNominalFlux']
 assert float(scale.inputs[1].default_value)==B['storedFloat32MeshRadiance'] and all(float(o.data.energy)==B['storedFloat32ProxyEnergy'] for o in proxies)
 represented=float(scale.inputs[1].default_value)*math.pi*B['sourceDownwardAreaM2']+B['storedFloat32ProxyEnergy'];assert abs(represented-B['perFixtureIllustrativeTotal'])<=B['actualRepresentedPerFixtureBudgetToleranceW']
 # No other node/socket/material/rig/geometry changes. Explicit partition still active, both paths physically light transport.
 matB=l3.material_snapshot(imported);lightB=l3.light_snapshot(scene)
 assert set(matB)==set(mat5) and all(matB[k]==mat5[k]for k in mat5 if k!=alias.name)
 import copy
 expected=copy.deepcopy(mat5[alias.name]);node=expected['nodes'][scale.name];changes=[i for i,x in enumerate(node[1]) if x[1]==oldScale];assert len(changes)==1;node[1][changes[0]][1]=B['storedFloat32MeshRadiance'];assert matB[alias.name]==expected
 for k,v in light5.items():assert lightB[k]==([*v[:3],B['storedFloat32ProxyEnergy'],*v[4:]] if k.startswith('PRESENTATION_ONLY__')else v)
 assert l5.shape_digest(imported)==geom0 and l5.material_layout(imported)==layoutB and matB[l3.MATERIAL]==off0[l3.MATERIAL]
 return state5,oldScale,geom0,layout0,off0,light0,{'sourceFaceEvidence':state5[-1],'nominalMeshFlux':B['physicalMeshNominalFlux'],'nominalProxyFlux':B['analyticProxyNominalFlux'],'representedPerFixtureBudget':represented,'totalNominalBudget':B['nominalTotalIllustrativeBudget'],'nativeOFFSourceExact':True,'sameGeometry':True,'noDuplicateFullEnergy':True,'bothPhysicalTransport':True,'cameraOnly':False,'otherLightsExact':True,'materialOnlyRadianceChanged':True}
def detach(scene,imported,ancestor,state):
 state5,oldScale,geom0,layout0,off0,light0,evidence=state;alias=state5[0];alias.node_tree.nodes['MESH_L1 matched nominal radiance'].inputs[1].default_value=oldScale
 for o in state5[2]:o.data.energy=0.
 restored=l5.detach_and_restore_L3(scene,imported,ancestor,state5);l3.detach(scene,imported,restored)
 assert l5.shape_digest(imported)==geom0 and l5.material_layout(imported)==layout0 and l3.material_snapshot(imported)==off0 and l3.light_snapshot(scene)==light0
