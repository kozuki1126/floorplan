import sys,pathlib,hashlib
P=pathlib.Path
base=P('/tmp/atelier-facility-xfx6-cg-source-v1/render.py')
b=base.read_bytes();assert hashlib.sha256(b).hexdigest()=='e5312fdce5c4ad53dbfe9abff7c620e28f00c3e8c13bfac4c4b6e3a4245c1c97'
hold=P('/tmp/atelier-combined-left1-qt300-v1-preview-actual/receipt.json')
assert hashlib.sha256(hold.read_bytes()).hexdigest()=='855d2ad4b928a2125088d4d60e76f350590d0917e677ecf0e214d3b4489da2f9'
s=b.decode().split("  sh=next(x for x in old['cameraProof']")[0]
s=s.replace("need(not OUT.exists(),'fresh actual output');OUT.mkdir();r=", "r=").replace(";rec(r)","")
tail=r'''  import struct
  left1=json.loads(read(P('/tmp/atelier-left1-props-static-v1/receipt.json'),'ccdce5c7c24c1d0173742abe6dacae7e64571c99b119a1e3ec569584f67989f9'))
  need(left1['baselineFingerprint']==fullfp and left1['nativeFingerprint']==fp,'same historical baseline')
  variants=[]
  for key,delta in [('faulty-double',np.array([0,2.15,0])),('original-Vector',np.asarray(Vector((0,2.15,0))))]:
   left=[];mats=[];meshes2=[];detail=[]
   for q in spec['objects']:
    name=q['name'].replace('ATELIER_GARMENT_','ATELIER_LEFT1_GARMENT_');vs=np.asarray(q['verticesM'])+delta
    me=bpy.data.meshes.new(name);me.from_pydata(vs.tolist(),[],q['triangles']);me.update();me.calc_loop_triangles();need(len(me.loop_triangles)==len(q['triangles'])and np.max(abs(np.array([tuple(v.co)for v in me.vertices])-vs))<5e-7,'exact translated geometry')
    ob=bpy.data.objects.new(me.name,me);scene.collection.objects.link(ob);ob['cgOnly']=True;ob['visualHostFixtureId']='fx-atelier-left1';mat=bpy.data.materials.new(name+'_mat');mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF');ms=q['material'];c=ms['baseColorSrgb'];bs.inputs['Base Color'].default_value=tuple(linear(int(c[i:i+2],16)/255)for i in(1,3,5))+(1,);bs.inputs['Roughness'].default_value=ms['roughness'];bs.inputs['Metallic'].default_value=ms['metallic'];me.materials.append(mat)
    left.append(ob);mats.append(mat);meshes2.append(me)
   bpy.context.view_layer.update();fp2=base.digest(allgeo+left);tt=src.build(geo+left)
   for ob in left:
    m=ob.data;verts=np.array([tuple(v.co)for v in m.vertices],dtype='<f4');polys=np.array([tuple(x.vertices)for x in m.polygons],dtype='<u4');mat=m.materials[0];bs=mat.node_tree.nodes.get('Principled BSDF')
    detail.append(dict(name=ob.name,mesh=m.name,owner=src.owner(ob)[0],v=verts.tolist(),vertexSHA=H(verts.tobytes()),polygonSHA=H(polys.tobytes()),triangles=len(m.loop_triangles),material=mat.name,baseColor=list(bs.inputs['Base Color'].default_value),roughness=float(bs.inputs['Roughness'].default_value),metallic=float(bs.inputs['Metallic'].default_value),matrix=[list(x)for x in ob.matrix_world]))
   variants.append(dict(key=key,delta=[float(x)for x in delta],combinedFingerprint=fp2,expected=left1['candidateFingerprint'],match=fp2==left1['candidateFingerprint'],triangles=tt[3],detail=detail))
   for ob in left:bpy.data.objects.remove(ob,do_unlink=True)
   for m in meshes2:need(m.users==0,'unused candidate mesh');bpy.data.meshes.remove(m)
   for m in mats:need(m.users==0,'unused candidate material');bpy.data.materials.remove(m)
   bpy.context.view_layer.update();need(base.digest(allgeo)==fullfp and base.digest(native)==fp,'native+old unchanged')
  wrong,correct=variants
  same=True;count=0;mx=0
  for a,b in zip(wrong['detail'],correct['detail']):
   same &= all(a[k]==b[k]for k in ['name','mesh','owner','polygonSHA','triangles','material','baseColor','roughness','metallic','matrix']);diff=np.abs(np.asarray(a['v'])-np.asarray(b['v']));count+=int(np.count_nonzero(diff));mx=max(mx,float(diff.max()))
  print('DIAGNOSTIC_JSON='+json.dumps(dict(terminal='PASS_TRANSLATION_PRECISION_CAUSE_ONLY'if not wrong['match']and correct['match']and same and count==1591 else'HOLD_TRANSLATION_PRECISION_CAUSE',sourceHoldSha='855d2ad4b928a2125088d4d60e76f350590d0917e677ecf0e214d3b4489da2f9',baseFingerprint=fullfp,variants=variants,otherComponentsExact=bool(same),changedCoordinateCount=count,maxCoordinateDifferenceM=mx,actualRender=False,frames=0,nativeMutation=False),ensure_ascii=False,separators=(',',':')))
 except Exception as e:
  import traceback;traceback.print_exc();return 2
 return 0
if __name__=='__main__':raise SystemExit(main())
'''
assert "OUT.mkdir()" not in s and "rec(r)" not in s[s.index("def main"):]+tail
exec(compile(s+tail,str(base)+':combined-translation-diagnostic','exec'),{'__name__':'__main__','__file__':str(base)})
