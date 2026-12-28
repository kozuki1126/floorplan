"""Private EAST wall-continuous macro bridge, source-side exact coefficients; no raw/native edits."""
import pathlib,json,hashlib,struct,copy,bpy
from mathutils import Vector
D=pathlib.Path(__file__).parent;H=lambda p:hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
assert H(D/'static.json')=='eeb106facb9f11c686f0729756e268f83a5386dde42467d36ba8e872e746165b'
S=json.loads((D/'static.json').read_text());assert S['terminal']=='PASS_EAST_WALLMACRO1_STATIC_SOURCE_ONLY'and all(S['gates'].values())
p=pathlib.Path('/tmp/ex1-door-source/make-driver.py');assert H(p)=='cb17652b03a7017d0a52ea9436c45ab94d34aa0354191eb7a6384ac90a62c35f'
def canon(x):return json.dumps(x,sort_keys=True,ensure_ascii=False,allow_nan=False,separators=(',',':')).encode()
s=p.read_text();exec(compile(s[s.index('def item_value('):s.index('def canonical_rows():')],str(p),'exec'),globals())
p=pathlib.Path('/tmp/cafe-facade-GLZ-COVER1-source/candidate.py');assert H(p)=='1f848cbe9f112b0f029d0b40c3fdeb185abaab45943a5cae9f583aac20115d11';s=p.read_text();exec(compile(s[s.index('def geometry('):s.index('def val(')],str(p),'exec'),globals())
def graphset(mats):
 mat_cache.clear();return {m.name:mat_graph(m)[0]for m in mats}
def preflight_graphs(imported,mapping,base):
 assert base.digest(imported)=='c1269ff8445aca1075f145442eda735cd97732bb7254335779644cc20785ea17'
 rows=[]
 for q in S['sourceRows']:
  o=mapping[q['node']];assert o in imported and o.type=='MESH' and o.data.users==1 and len(o.material_slots)==1 and not o.hide_render
  m=o.material_slots[0].material;n=m.node_tree.nodes.get('Principled BSDF');assert n and n.inputs['Base Color'].is_linked and n.inputs['Roughness'].is_linked
  assert not any(x.bl_idname=='ShaderNodeNewGeometry' or getattr(x,'operation','') in ('SINE','COSINE','TANGENT','DOT_PRODUCT') or x.name.startswith('MACRO1_')for x in m.node_tree.nodes),('preexisting macro graph',o.name)
  images={hashlib.sha256(f.packed_file.data).hexdigest()for x in m.node_tree.nodes if getattr(x,'image',None)for f in x.image.packed_files};assert set(v['imageSHA']for v in q['maps'].values())<=images,('packed map parity',q['node'])
  rows.append({'node':q['node'],'owner':o.name,'material':m.name,'nodeTypes':[list(x)for x in sorted((z.name,z.bl_idname,str(getattr(z,'operation','')))for z in m.node_tree.nodes)],'imageSHA':sorted(images)})
 assert len(rows)==19 and len({q['owner']for q in rows})==19;return rows
def attach_unchecked(imported,mapping,base):
 initial=base.digest(imported);assert initial=='c1269ff8445aca1075f145442eda735cd97732bb7254335779644cc20785ea17'
 mats={s.material for o in imported if o.type=='MESH'for s in o.material_slots if s.material};before=graphset(mats);oldLayout=layout(imported);geo=geometry(imported);newLayout=copy.deepcopy(oldLayout);states=[];rows=[]
 for spec in S['sourceRows']:
  o=mapping[spec['node']];assert o in imported and o.type=='MESH'and o.data.users==1 and len(o.material_slots)==1 and not o.hide_render
  o.data.calc_loop_triangles();faces=[p for p in o.data.polygons if (o.matrix_world.to_3x3().inverted().transposed()@p.normal).normalized().x<-.9]
  assert faces and all(abs((o.matrix_world@o.data.vertices[i].co).x-4.42)<=2e-5 for p in faces for i in p.vertices)
  old=o.material_slots[0].material;n0=old.node_tree.nodes.get('Principled BSDF');assert n0 and n0.inputs['Base Color'].is_linked and n0.inputs['Roughness'].is_linked
  actualImages={}
  for n in old.node_tree.nodes:
   im=getattr(n,'image',None)
   if im is not None:
    assert len(im.packed_files)>0
    for f in im.packed_files:actualImages[hashlib.sha256(f.packed_file.data).hexdigest()]={'name':im.name,'colorspace':im.colorspace_settings.name,'size':list(im.size)}
  assert set(v['imageSHA']for v in spec['maps'].values())<=set(actualImages)
  name='EAST_WALLMACRO1__'+str(spec['node']);assert not bpy.data.materials.get(name)
  mat=old.copy();mat.name=name;nt=mat.node_tree;n=nt.nodes['Principled BSDF']
  def node(t,k):
   x=nt.nodes.new(t);x.name='MACRO1_'+k;x.label=x.name;return x
  def ins(s,v):
   if isinstance(v,(int,float,tuple,list)):s.default_value=v
   else:nt.links.new(v,s)
  def f(op,k,a,b=None):
   x=node('ShaderNodeMath',k);x.operation=op;ins(x.inputs[0],a)
   if b is not None:ins(x.inputs[1],b)
   return x.outputs[0]
  g=node('ShaderNodeNewGeometry','WorldGeometry');pos=node('ShaderNodeSeparateXYZ','WorldPosition');nor=node('ShaderNodeSeparateXYZ','TrueNormal');nt.links.new(g.outputs['Position'],pos.inputs[0]);nt.links.new(g.outputs['True Normal'],nor.inputs[0])
  x=f('MULTIPLY','TangentX',pos.outputs['Y'],-1);y=f('SUBTRACT','TangentY',pos.outputs['Z'],1.4);z=f('SUBTRACT','TangentZ',4.5,pos.outputs['X'])
  def wave(k,coeff,phase,op):
   d=f('ADD',k+'DotSum',f('ADD',k+'DotXY',f('MULTIPLY',k+'X',x,coeff[0]),f('MULTIPLY',k+'Y',y,coeff[1])),f('MULTIPLY',k+'Z',z,coeff[2]))
   return f(op,k+'Wave',f('ADD',k+'Phase',f('MULTIPLY',k+'Radians',d,6.28318530718),phase))
  R=f('ADD','Response',f('MULTIPLY','PrimaryWeight',wave('P',[.58,.43,.19],.35,'SINE'),.68),f('MULTIPLY','SecondaryWeight',wave('S',[.23,.81,.11],-.35,'COSINE'),.32))
  face=f('LESS_THAN','InteriorFacing',nor.outputs['X'],-.9);plane=f('LESS_THAN','InteriorPlane',f('ABSOLUTE','PlaneError',f('SUBTRACT','PlaneDelta',pos.outputs['X'],4.42)),.00002);sel=f('MULTIPLY','OnlyInterior',face,plane)
  # Preserve original PBR graph outputs. Albedo factor exactly existing author source, clamp; exterior factor1.
  bc=n.inputs['Base Color'];oldColor=bc.links[0].from_socket;nt.links.remove(bc.links[0])
  mult=f('ADD','AlbedoFactor',1,f('MULTIPLY','AlbedoResponse',f('MULTIPLY','InteriorResponse',sel,R),.045));mult=f('MAXIMUM','AlbedoClampLo',.82,f('MINIMUM','AlbedoClampHi',1.18,mult))
  c=node('ShaderNodeMixRGB','LinearAlbedo');c.blend_type='MULTIPLY';c.inputs[0].default_value=1;nt.links.new(oldColor,c.inputs[1]);nt.links.new(mult,c.inputs[2]);nt.links.new(c.outputs[0],bc)
  rough=n.inputs['Roughness'];oldR=rough.links[0].from_socket;nt.links.remove(rough.links[0]);candidate=f('MAXIMUM','RoughClampLo',.04,f('MINIMUM','RoughClampHi',1,f('ADD','RoughResponse',oldR,f('MULTIPLY','RoughAmount',R,.07))))
  # Exact old output on non-target surfaces, not even clamp applied there.
  roughOut=f('ADD','RoughOutput',oldR,f('MULTIPLY','RoughInteriorDelta',sel,f('SUBTRACT','RoughDelta',candidate,oldR)));nt.links.new(roughOut,rough)
  o.material_slots[0].material=mat;newLayout[o.name][0][1]=name;states.append((o,old,mat))
  mat_cache.clear();rows.append({'rawNode':spec['node'],'actualOwner':o.name,'oldMaterial':old.name,'candidateMaterial':name,'actualInteriorFaces':len(faces),'originalImages':actualImages,'originalGraphSHA':mat_graph(old)[0],'candidateGraphSHA':mat_graph(mat)[0],'candidateNodes':len(nt.nodes),'candidateLinks':len(nt.links)})
 assert len(states)==19 and geometry(imported)==geo and layout(imported)==newLayout and graphset(mats)==before and base.digest(imported)!=initial
 ev={'terminal':'PASS_EAST_WALLMACRO1_PRIVATE_MATERIAL_GRAPH_ONLY','initialSourceFingerprint':initial,'candidateSourceFingerprint':base.digest(imported),'originalMaterialsUnchanged':True,'geometryUVNormalsUnchanged':True,'nonTargetSlotsUnchanged':True,'sourceOwnerRows':rows,'scope':'private fictional source macro response reconstruction; one continuous wall tangent field, no native data or physical finish certification'}
 return states,mats,before,oldLayout,geo,initial,ev
def attach(imported,mapping,base):
 pre=preflight_graphs(imported,mapping,base);oldSlots={mapping[q['node']]:mapping[q['node']].material_slots[0].material for q in S['sourceRows']}
 try:
  state=attach_unchecked(imported,mapping,base);state[-1]['oldActualGraphPreflight']=pre;return state
 except Exception:
  for o,old in oldSlots.items():o.material_slots[0].material=old
  for q in S['sourceRows']:
   m=bpy.data.materials.get('EAST_WALLMACRO1__'+str(q['node']))
   if m is not None and m.users==0:bpy.data.materials.remove(m)
  assert base.digest(imported)=='c1269ff8445aca1075f145442eda735cd97732bb7254335779644cc20785ea17','rollback after candidate attach HOLD'
  raise
def detach(imported,base,state):
 states,mats,before,bl,geo,initial,ev=state;assert base.digest(imported)==ev['candidateSourceFingerprint']
 for o,old,mat in states:
  assert o.material_slots[0].material==mat;o.material_slots[0].material=old;assert mat.users==0;bpy.data.materials.remove(mat)
 assert base.digest(imported)==initial and geometry(imported)==geo and layout(imported)==bl and graphset(mats)==before
