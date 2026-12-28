"""Private PAVE1 top-face linear albedo; no geometry, no source storage, no view-dependent shader."""
import bpy,pathlib,json,hashlib,struct,copy
D=pathlib.Path(__file__).parent;H=lambda p:hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
assert H(D/'static.json')=='21a2c86dbf0d2f65a0913b4e72281f48b7d7197a60988e23a58ef22c98a11876'
S=json.loads((D/'static.json').read_text());Q=S['sourceSidewalk'];NAME='CINE48_SITE3_PAVE1__concrete_modules'
p=pathlib.Path('/tmp/ex1-door-source/make-driver.py');assert H(p)=='cb17652b03a7017d0a52ea9436c45ab94d34aa0354191eb7a6384ac90a62c35f'
def canon(x):return json.dumps(x,sort_keys=True,ensure_ascii=False,allow_nan=False,separators=(',',':')).encode()
s=p.read_text();exec(compile(s[s.index('def item_value('):s.index('def canonical_rows():')],str(p),'exec'),globals())
p=pathlib.Path('/tmp/cafe-facade-GLZ-COVER1-source/candidate.py');assert H(p)=='1f848cbe9f112b0f029d0b40c3fdeb185abaab45943a5cae9f583aac20115d11';s=p.read_text();exec(compile(s[s.index('def geometry('):s.index('def val(')],str(p),'exec'),globals())
def graphset(mats):
 mat_cache.clear();return {m.name:mat_graph(m)[0]for m in mats}
def attach(scene,site,base):
 assert len(site)==6 and not bpy.data.materials.get(NAME)
 o=next(x for x in site if x.get('sourceRole')=='sidewalk');assert o.name=='CINE48_SITE3_sidewalk' and o.get('presentationContextOnly') and o.data.users==1 and len(o.material_slots)==1
 old=o.material_slots[0].material;assert old.name==Q['material'];n0=old.node_tree.nodes['Principled BSDF'];basecol=tuple(n0.inputs['Base Color'].default_value)
 assert list(basecol)==Q['actualLinearBaseColor'] and n0.inputs['Roughness'].default_value==Q['actualRoughness'] and n0.inputs['Metallic'].default_value==Q['actualMetallic'] and not n0.inputs['Base Color'].is_linked
 mats={s.material for x in site for s in x.material_slots};before=graphset(mats);beforeLayout=layout(site);geo=geometry(site);digest=base.digest(site)
 mat=old.copy();mat.name=NAME;nt=mat.node_tree;n=nt.nodes['Principled BSDF']
 def node(t,name):
  q=nt.nodes.new(t);q.name='PAVE1_'+name;q.label=q.name;return q
 def ins(x,v):
  if isinstance(v,(int,float,tuple,list)):x.default_value=v
  else:nt.links.new(v,x)
 def math(op,name,a,b=None):
  q=node('ShaderNodeMath',name);q.operation=op;ins(q.inputs[0],a)
  if b is not None:ins(q.inputs[1],b)
  return q.outputs[0]
 g=node('ShaderNodeNewGeometry','WorldPositionNormal')
 v=node('ShaderNodeSeparateXYZ','Position');nt.links.new(g.outputs['Position'],v.inputs[0]);nor=node('ShaderNodeSeparateXYZ','Normal');nt.links.new(g.outputs['Normal'],nor.inputs[0])
 x=math('DIVIDE','ModuleU',math('ADD','OriginU',v.outputs['X'],19.5),1.25)
 y=math('DIVIDE','ModuleV',math('SUBTRACT','OriginV',math('MULTIPLY','GlTF_Z',v.outputs['Y'],-1),5.75),1.25)
 ix=math('FLOOR','CellX',x);iy=math('FLOOR','CellY',y)
 h=math('MODULO','DeterministicCell97',math('ADD','HashSum',math('MULTIPLY','HashX',ix,73),math('MULTIPLY','HashY',iy,151)),97)
 tone=math('ADD','CellLinearFactor',.88,math('MULTIPLY','CellLinearRange',h,.24/96))
 def dist(v,k):
  f=math('FRACT','Fraction'+k,v);return math('MINIMUM','EdgeDistance'+k,f,math('SUBTRACT','OppositeEdge'+k,1,f))
 md=math('MULTIPLY','EdgeDistanceM',math('MINIMUM','NearestJoint',dist(x,'U'),dist(y,'V')),1.25)
 # 10mm full joint width, 4mm linear feather beyond half-width on each side.
 t=math('MINIMUM','FeatherClampHigh',1,math('MAXIMUM','FeatherClampLow',0,math('DIVIDE','FeatherRatio',math('SUBTRACT','JointHalfWidth',md,.005),.004)))
 joint=math('ADD','JointMultiplier',.8,math('MULTIPLY','JointFade',t,.2))
 factor=math('MULTIPLY','CellTimesJoint',tone,joint)
 top=math('GREATER_THAN','UpwardOnly',nor.outputs['Z'],.9)
 final=math('ADD','FinalMultiplier',1,math('MULTIPLY','TopOnlyDelta',top,math('SUBTRACT','ToneDelta',factor,1)))
 mult=node('ShaderNodeMixRGB','LinearBaseColor');mult.blend_type='MULTIPLY';mult.inputs[0].default_value=1;mult.inputs[1].default_value=basecol;nt.links.new(final,mult.inputs[2]);nt.links.new(mult.outputs[0],n.inputs['Base Color'])
 assert n.inputs['Base Color'].is_linked and n.inputs['Roughness'].default_value==n0.inputs['Roughness'].default_value and n.inputs['Metallic'].default_value==n0.inputs['Metallic'].default_value
 mat_cache.clear();graph=mat_graph(mat)[0];og=mat_graph(old)[0]
 b=copy.deepcopy(beforeLayout);b[o.name][0][1]=NAME;o.material_slots[0].material=mat
 assert graphset(mats)==before and geometry(site)==geo and layout(site)==b and base.digest(site)!=digest
 receipt={'terminal':'PASS_PAVE1_PRIVATE_CONTEXT_COLOR_GRAPH_ONLY','oldContextDigest':digest,'candidateContextDigest':base.digest(site),'oldGraphSHA':og,'candidateGraphSHA':graph,'oldMaterial':old.name,'candidateMaterial':NAME,'graphNodes':len(nt.nodes),'graphLinks':len(nt.links),'sourceGeometryUnchanged':True,'oldMaterialsUnchanged':True,'nonTargetSlotsUnchanged':True,'unchangedRoughnessMetallic':True,'topOnlyWorldPosition':True,'sourceLinearBase':list(basecol),'scope':'fictional presentation albedo only, no real sidewalk product/construction'}
 return o,old,mat,mats,before,beforeLayout,geo,digest,receipt
def detach(site,base,state):
 o,old,mat,mats,before,bl,geo,digest,rec=state
 assert o.material_slots[0].material==mat and base.digest(site)==rec['candidateContextDigest']
 o.material_slots[0].material=old;assert mat.users==0;bpy.data.materials.remove(mat)
 assert base.digest(site)==digest and geometry(site)==geo and layout(site)==bl and graphset(mats)==before
