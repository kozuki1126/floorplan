"""Private CG-only exact E01 leaf binding to existing source window glass; no renderer, native or geometry edit."""
import bpy,pathlib,json,hashlib,struct,copy
P=pathlib.Path;D=P(__file__).parent;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
assert H(D/'static.json')=='40198ab997a3deae2028ae51bda43b3674bbccc9c3be14383f84d548cf3ffadc';S=json.loads((D/'static.json').read_text());assert S['terminal']=='PASS_ENTRY_GLASS_R1_CURRENT_SOURCE_REFERENCE_ONLY'
# Reuse the prior D1 independent material canonical graph exactly, no material names in graph hash.
old=P('/tmp/ex1-door-source/make-driver.py');assert H(old)=='cb17652b03a7017d0a52ea9436c45ab94d34aa0354191eb7a6384ac90a62c35f'
oldGraph=P('/tmp/ex1-door-actual/B/D1-source-owners.json');assert H(oldGraph)=='7c7fc120bb867071d73f99cf3881cfc02f27a2c60b3a66952560e701c2c2559a';G=json.loads(oldGraph.read_text());assert G['glassGraphSHA']=='91f2f5c4983b71f9f26a92e4cf916edf4fe4da784ddd63e6bf85c5ba3d775340'
def canon(x):return json.dumps(x,sort_keys=True,ensure_ascii=False,allow_nan=False,separators=(',',':')).encode()
s=old.read_text();i=s.index('def item_value(');j=s.index('def canonical_rows():',i);exec(compile(s[i:j],str(old),'exec'),globals())
# Exact geometry-only UV/normal/slot-index fingerprint from prior candidate source.
p=P('/tmp/cafe-facade-GLZ-COVER1-source/candidate.py');assert H(p)=='1f848cbe9f112b0f029d0b40c3fdeb185abaab45943a5cae9f583aac20115d11';s=p.read_text();i=s.index('def geometry(');j=s.index('def val(',i);exec(compile(s[i:j],str(p),'exec'),globals())
def graphset(mats):
 mat_cache.clear();return {m.name:mat_graph(m)[0]for m in mats}
def attach(scene,imported,base):
 expected='32673ce4b56e8580a563ae0eaafa89a3cf5cf7852b99612ca4ee64afd22b12e1';beforeDigest=base.digest(imported);assert beforeDigest==expected
 by={o.name:o for o in imported};leaves=[]
 for spec in S['leafSource']:
  o=by[spec['object']];assert base.object_role(o)==spec['sourceRole'] and o.data.users==1 and len(o.material_slots)==1 and o.material_slots[0].material.name==spec['oldMaterialName'] and not o.hide_render
  leaves.append(o)
 oldmat=leaves[0].material_slots[0].material;assert leaves[1].material_slots[0].material==oldmat
 assert set(o.name for o in imported if o.type=='MESH'and any(s.material==oldmat for s in o.material_slots))==set(o.name for o in leaves)
 refs=[]
 for key in ['exactWindowOwner179','exactWindowOwner187']:
  q=S[key];o=by[q['object']];assert base.object_role(o)==q['sourceRole'] and len(o.material_slots)==1 and o.material_slots[0].material.name==q['materialNamesImported'][0];refs.append(o.material_slots[0].material)
 mat_cache.clear();assert mat_graph(refs[0])[0]==mat_graph(refs[1])[0]==G['glassGraphSHA']
 m=refs[0];n=m.node_tree.nodes['Principled BSDF'];sockets={k:[item_value(n.inputs[k].default_value),n.inputs[k].is_linked]for k in G['glassSockets']};assert sockets==G['glassSockets']
 mats={sl.material for o in imported if o.type=='MESH'for sl in o.material_slots if sl.material};beforeGraphs=graphset(mats);beforeLayout=layout(imported);geo=geometry(imported)
 targetLayout=copy.deepcopy(beforeLayout)
 for o in leaves:
  targetLayout[o.name][0][1]=m.name;o.material_slots[0].material=m
 afterDigest=base.digest(imported);assert afterDigest!=beforeDigest and geometry(imported)==geo and layout(imported)==targetLayout and graphset(mats)==beforeGraphs
 ev={'terminal':'PASS_ENTRY_GLASS_R1_PRIVATE_BINDING_ONLY','leafNames':[o.name for o in leaves],'targetMaterial':m.name,'existingSourceWindowGraphSHA':G['glassGraphSHA'],'actualSocketReadback':sockets,'nativeOwnerCountChanged':2,'beforeSourceDigest':beforeDigest,'afterPrivateSourceDigest':afterDigest,'sameAllGeometryUVNormalsAndSlotIndices':True,'sameAllOriginalMaterialGraphsIncludingUnusedFallback':True,'sameNonTargetSlotBindings':True,'nativeSourceGLBUnchanged':True,'scope':'explicit optional presentation alternative, no native authorization or actual product/door construction'}
 return leaves,oldmat,m,mats,beforeGraphs,beforeLayout,geo,beforeDigest,ev
def detach(scene,imported,base,state):
 leaves,old,m,mats,bg,bl,geo,digest,ev=state
 for o in leaves:assert o.material_slots[0].material==m;o.material_slots[0].material=old
 assert base.digest(imported)==digest and geometry(imported)==geo and layout(imported)==bl and graphset(mats)==bg
