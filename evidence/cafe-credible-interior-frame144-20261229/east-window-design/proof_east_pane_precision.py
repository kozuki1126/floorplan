#!/usr/bin/env python3
"""Independent new private source A0/B/A1 six native pane compensation proof. No render/export."""
import argparse,hashlib,importlib.util,json,sys
from pathlib import Path
sys.dont_write_bytecode=True
import bpy
from io_scene_gltf2.blender.imp.node import BlenderNode
RAW='dbdc485f8c71ca4479fb4d0d4e828ca508bcd778f9abd0ab7777acaa555f5f30';PRIVATE='b2168f37c7bf1c4d7509d5229d41a9a4211d892108d60567c23634ae119a2755'
IMP='8828628be834d462b9e3ac809442495f100315b0845dbfdd96225fb7707420bd';BINARY='0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4'
IMPORT_METHOD='c9a518df450646fe769df154f336d3fa95db7499f3ceede683e65f400d8affe9';BASE='bb4bc13b0c6a9a15b17af6deff921c43b092b49e64e9fce793c17c4097966704';PRECISION='812a3d56586f620074688d28dd77dd5868f33c69ed602a412363c95be7721226'
def sha(b):return hashlib.sha256(b).hexdigest()
def need(v,m):
 if not v:raise ValueError(m)
def exact(p,h):
 b=Path(p).read_bytes();need(sha(b)==h,'pin '+str(p));return b
def module(p,h):
 exact(p,h);s=importlib.util.spec_from_file_location('exact_'+p.stem,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def main():
 ap=argparse.ArgumentParser()
 for k in ('raw','private','import-receipt','import-method','geometry-helper','precision-method','diagnostic','opening-receipt','out'):ap.add_argument('--'+k,type=Path,required=True)
 a=ap.parse_args(sys.argv[sys.argv.index('--')+1:]);need(not a.out.exists(),'fresh result');r={'terminal':'HOLD_EAST_COURT_PRIVATE_PANE_PRECISION','originalV1HoldRetained':True,'scope':'private scene hierarchy correction only, no rendering or native source mutation','rendererAdmission':False,'videoAdmission':False,'qualityAdmission':False}
 try:
  need(bpy.app.version_string=='4.3.2'and sha(Path(bpy.app.binary_path).read_bytes())==BINARY,'Blender binary')
  raw=exact(a.raw,RAW);private=exact(a.private,PRIVATE);ir=json.loads(exact(a.import_receipt,IMP));need(ir['terminal']=='EAST_COURT_DIRECTED_IMPORT_GEOMETRY_PASS_ONLY'and ir['privateDerivativeSha256']==PRIVATE and ir['B']==189990,'prior directed proof')
  audit=module(a.import_method,IMPORT_METHOD);base=module(a.geometry_helper,BASE);precision=module(a.precision_method,PRECISION)
  j,buf=audit.raw.decode(raw);recreated,proof=audit.raw.build(raw);need(recreated==private and proof['allDirectedAttributesAndMaterialsExact'],'exact private derivative')
  original=BlenderNode.create_object;mapping={}
  def hook(g,vnode_id):
   obj=original(g,vnode_id)
   if isinstance(vnode_id,int):need(vnode_id not in mapping,'duplicate actual source node');mapping[vnode_id]=obj
   return obj
  BlenderNode.create_object=staticmethod(hook)
  try:actual=audit.imported(a.private,j)
  finally:BlenderNode.create_object=staticmethod(original)
  refs={x['node']:x for x in ir['rows']};lines={x['node']:x for x in ir['lineRows']};need(set(actual)==set(refs)|set(lines),'actual roster')
  for i,x in actual.items():
   if i in lines:need(audit.digest(x['edges'])==lines[i]['B']==lines[i]['rawEndpointSha256']and x['materialSource']==lines[i]['materialSource'],'line exact')
   else:need(audit.digest(x['faces'])==refs[i]['B']and audit.digest(x['positions'])==refs[i]['rawDirectedPosition']and x['materialSource']==refs[i]['materialSource'],'actual directed exact')
  del actual
  imported=list(bpy.context.scene.objects);need(not any(o.type in ('LIGHT','CAMERA')for o in imported),'no added source camera/light')
  fp=base.digest(imported)
  report,restore=precision.apply(imported,base,j,buf,audit.raw,mapping,a.diagnostic,a.opening_receipt)
  r['candidate']=report
  if restore is not None:
   restore();need(base.digest(imported)==fp,'A1 complete rollback')
   r['A1FullFingerprintExact']=True;r['terminal']='EAST_COURT_PRIVATE_PANE_PRECISION_A0_B_A1_PASS_ONLY'
  exact(a.raw,RAW);exact(a.private,PRIVATE);exact(a.import_receipt,IMP)
 except Exception as e:r['error']=str(e)
 with a.out.open('x')as f:json.dump(r,f,indent=2,allow_nan=False);f.write('\n')
 print(r['terminal']);return 0 if r['terminal']=='EAST_COURT_PRIVATE_PANE_PRECISION_A0_B_A1_PASS_ONLY'else 2
if __name__=='__main__':raise SystemExit(main())
