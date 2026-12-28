#!/usr/bin/env python3
"""Actual importer index lineage after source insertion; independent, no rendering."""
import json,struct,hashlib,copy,sys,pathlib,collections,re
H=lambda b:hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
def glb(b):return json.loads(b[20:20+struct.unpack_from('<I',b,12)[0]])
def verify(d,ar,br):
 need(H(ar)=='5158e3c69ebd9ab2c08adc28e720efc1a5e73ed304c815fc4c4737d6619c468b'and H(br)=='474a85fb4431da6776193060364568b79deee5e088a0f2df55c5a90864a89283','exact raw arms')
 a,b=glb(ar),glb(br);ce=[n for n in b['nodes']if n.get('extras',{}).get('selectableId')=='ceiling-mart-fitout-reference-ceil1'];need(len(ce)==1 and ce[0]['mesh']==778,'actual raw mesh index insertion')
 mat=b['meshes'][778]['primitives'][0]['material'];need(mat==193 and b['materials'][mat]['extras']['materialDefinitionId']=='mat_ceiling_white','actual raw material insertion')
 m=b['materials'][mat];tx=[m['pbrMetallicRoughness']['baseColorTexture']['index'],m['pbrMetallicRoughness']['metallicRoughnessTexture']['index'],m['normalTexture']['index']];need([b['textures'][i]['source']for i in tx]==[4,337,338],'actual ceiling shares albedo index4, adds two images at337,338')
 need([len(a[k])for k in ('nodes','meshes','materials','images')]==[1088,926,238,343] and [len(b[k])for k in ('nodes','meshes','materials','images')]==[1089,927,239,345],'exact raw structural insertion')
 x,y=copy.deepcopy(d['a']),copy.deepcopy(d['b']);need(d['terminal']=='LOCALMART_CEIL1_IMPORT_DIFFERENTIAL_REPORT_ONLY' and x['baseFingerprint']=='311fa408c38c4bbc9e4f90c8f157f05dfca38754490c6ca18d60e63fce967858' and x['triangles']==86690 and y['triangles']==86702 and x['meshCount']==975 and y['meshCount']==976 and len(x['objects'])==len(y['objects'])==1088 and len(x['materials'])==len(y['materials'])==238,'exact actual source/import roster')
 need(x['objects'].keys()==y['objects'].keys(),'exact named object identity bijection');meshes={};materials={};images={};counts=collections.Counter();w=[]
 def map_name(u,v,prefix,k,delta,mapping):
  if u is None:need(v is None,'empty slot exact');return
  match=re.fullmatch(prefix+r'_(\d+)',u)
  expected=prefix+'_'+str(int(match[1])+delta)if match and int(match[1])>=k else u
  need(v==expected,'exact source-derived positional index mapping '+str((u,v,expected)));need(mapping.setdefault(u,v)==v,'consistent binding '+u)
 old,new='facade-design-10ewbrv12ceots','facade-design-05wh6ve1yxfa34'
 for name,o in x['objects'].items():
  q=y['objects'][name]
  if 'geometry'in o:
   u,v=o['geometry']['dataName'],q['geometry']['dataName'];map_name(u,v,'Mesh',778,1,meshes)
   if u!=v:counts['meshUses']+=1;w.append([name,'mesh',u,v]);q['geometry']['dataName']=u
   need(len(o['materials'])==len(q['materials']),'slot count')
   for i,(u,v)in enumerate(zip(o['materials'],q['materials'])):
    map_name(u,v,'Material',193,1,materials)
    if u!=v:counts['materialUses']+=1;w.append([name,'materialSlot',i,u,v]);q['materials'][i]=u
  for k in ('facadeDesignId','facadeAssemblyId','facadeElementId'):
   if k in o['props'] and o['props'][k]!=q['props'][k]:
    u,v=o['props'][k],q['props'][k]
    need(u!=v and old in u and v==u.replace(old,new,1),'precise source façade identity');counts[k]+=1;q['props'][k]=u
  if name=='Floorplan_DetailedExportModel':
   l,r=o['props'],q['props'];need(l['projectName']=='LOCAL MART 10.8 ／ 架空路面コンビニ' and r['projectName']=='LOCAL MART 10.8 ／ 架空路面コンビニ・CEIL1天井参考','exact independent display name')
   r['projectName']=l['projectName'];lc,rc=l['cgExport'],r['cgExport'];cid='ceiling-mart-fitout-reference-ceil1'
   for k in ('registeredCeilingIds','includedCeilingIds'):need(lc[k]=='<bpy id property array [0]>' and rc[k]==[cid],'exact registry change');rc[k]=lc[k]
   need(rc.pop('passiveCeiling')=={'policy':'passive-registered-white','changedCeilingIds':[cid],'untouchedCeilingIds':'<bpy id property array [0]>'},'explicit passive policy')
  need(o==q,'all other object geometry/UV/normals/transform/metadata exact '+name)
 need(len(meshes)==len(set(meshes.values()))==926 and len(materials)==len(set(materials.values()))==238,'unique mesh/material binding bijections')
 for u,v in materials.items():
  l,r=x['materials'][u],y['materials'][v];need(l['name']==u and r['name']==v,'bound material data name');r['name']=u
  need(len(l['nodes'])==len(r['nodes']),'shader node roster')
  for i,(n,z)in enumerate(zip(l['nodes'],r['nodes'])):
   if n['image'] is not None:
    need(z['image']is not None and n['image']['packedSha'] is not None,'genuine packed image')
    un,vn=n['image']['name'],z['image']['name'];map_name(un,vn,'Image',337,2,images)
    if un!=vn:counts['imageUses']+=1;w.append([u,'image',n['name'],un,vn]);z['image']['name']=un
  need(l==r,'all material shader/texture/packed hash/config exact '+u)
 need(len(images)==len(set(images.values())),'image binding bijection')
 need(sum(k!=v for k,v in meshes.items())==148 and sum(k!=v for k,v in materials.items())==8 and sum(k!=v for k,v in images.items())==6,'exact changed data index rosters')
 need(dict(counts)=={'meshUses':197,'materialUses':28,'facadeDesignId':587,'facadeAssemblyId':579,'facadeElementId':3,'imageUses':8},'all exact recorded identity uses '+str(counts))
 return {'terminal':'LOCALMART_CEIL1_IMPORT_INDEX_LINEAGE_PASS_REFERENCE_ONLY','sourceRawA':H(ar),'sourceRawB':H(br),'allObjectNamesExact1088':True,'allGeometryUvNormalTransformsPropsExactExceptDeclared':True,'allMaterialShaderImagePackedBytesExact':True,'changedIndexUses':dict(counts),'meshMap':meshes,'materialMap':materials,'imageMap':images,'changedNameWitnesses':w,'rendererAdmission':False}
if __name__=='__main__':
 need(len(sys.argv)==4,'diagnostic Araw Braw');d=pathlib.Path(sys.argv[1]).read_bytes();need(H(d)=='de27e5cbcb137650c03202dbf3a6fc48795de53870b6f2558f5e9925372d070f','actual prior diagnostic SHA')
 print(json.dumps(verify(json.loads(d),pathlib.Path(sys.argv[2]).read_bytes(),pathlib.Path(sys.argv[3]).read_bytes()),indent=2,ensure_ascii=False))
