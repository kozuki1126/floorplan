#!/usr/bin/env python3
"""Private SHIORI CG-only fictional stock layer; no native fixture, price, inventory, load or anchor admission."""
import hashlib,sys,os
from pathlib import Path
p=Path('/tmp/render_industry_source_stills_hibiki.py')
original=p.read_bytes()
assert hashlib.sha256(original).hexdigest()=='7987daac13deb5caf08f4a6aff2ebd27ad510ebfd543e7c95ffa13ff32776ad8'
a=sys.argv.index('--stock-manifest'); stockpath=Path(sys.argv[a+1]); del sys.argv[a:a+2]
stockbytes=stockpath.read_bytes()
assert hashlib.sha1(b'blob '+str(len(stockbytes)).encode()+b'\x00'+stockbytes).hexdigest()=='6599cff1f33ec27b4a561b5efd448f7d3bec4c1f'
s=original.decode()
# preserve generic source/import/ray/lighting checks; replace only render loop with three arms
start=s.index('  for sh in shots:\n   cam.location=')
end=s.index('  exact(a.glb,src[',start)
replacement=r'''
  spec=json.loads(stockbytes)
  need(spec['schema']=='shiori-fictional-cg-book-stock-v1' and spec['sourceRawSha']==src['glbSha256'] and spec['sourceNativeSha']==src['nativeSha256'],'CG-only manifest source exact')
  rows=spec['props']; need(len(rows)==401 and len({q['id'] for q in rows})==401,'exact bounded prop IDs')
  owners={x['id'] for x in doc['fixtures'] if x['model']=='BILLY 005.220.47 / white'}
  need(owners=={q['ownerFixtureId'] for q in rows} and len(owners)==5,'source BILLY only')
  groups=collections.defaultdict(list); mn=tris.min(axis=1); mx=tris.max(axis=1)
  for q in rows:
   lo=np.array(q['minM']);hi=np.array(q['maxM']);need(np.all(hi>lo),'nondegenerate stock box')
   need(not (np.all(mx>lo+.0002,axis=1)&np.all(mn<hi-.0002,axis=1)).any(),'conservative all-raw triangle intrusion')
   need(q['frontSignX'] in (-1,1) and len(q['supportWitnessM'])==5,'exact orientation and support source witnesses')
   for x,y,z in q['supportWitnessM']:
    # actual imported mesh witness, not load/anchor/installation approval
    hit=actual_ray(tree,Vector((x,y,lo[2]+.002)),Vector((0,0,-1)),.01)
    need(hit and hit['owner']==q['ownerFixtureId'] and abs(hit['pointM'][2]-z)<=EPS,'actual same shelf support witness')
   groups[(q['ownerFixtureId'],q['tier'])].append(q)
  need(len(groups)==30,'six tiers each five owners')
  for i,q in enumerate(rows):
   lo=np.array(q['minM']);hi=np.array(q['maxM'])
   for p0 in rows[:i]:
    need(not np.all(np.minimum(hi,p0['maxM'])-np.maximum(lo,p0['minM'])>0),'no stock overlap')
  cg_materials={}
  def linear(c):
   return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
  def material(color):
   if color in cg_materials:return cg_materials[color]
   mm=bpy.data.materials.new('CG_ONLY_FICTIONAL_BOOK_'+color);mm.use_nodes=True
   bs=mm.node_tree.nodes.get('Principled BSDF')
   rgb=tuple(linear(int(color[i:i+2],16)/255)for i in (1,3,5))
   bs.inputs['Base Color'].default_value=rgb+(1,);bs.inputs['Roughness'].default_value=.78
   cg_materials[color]=mm;return mm
  # each book has colored cover/spine, paper top/back/bottom; no logos, no catalogue labels
  # one grouped mesh per shelf tier, no fixture selection ID and no native document mutation
  def add_stock():
   col=bpy.data.collections.new('CG_ONLY_FICTIONAL_BOOK_STOCK_NOT_NATIVE');s.collection.children.link(col)
   result=[];actual=[]
   for (owner,tier),group in sorted(groups.items()):
    vs=[];faces=[];colors=[];ranges=[]
    for q in group:
     x,y,z=q['minM'];X,Y,Z=q['maxM'];off=len(vs)
     cover=q['coverSRGB']; paper='#DDD7C4'; band=q['band']
     t0=.70 if band==1 else .22;t1=t0+.055
     heights=[z,Z] if not band else [z,z+(Z-z)*t0,z+(Z-z)*t1,Z]
     for hz in heights:vs.extend([(x,y,hz),(X,y,hz),(X,Y,hz),(x,Y,hz)])
     faces.append(tuple(off+j for j in (0,3,2,1)));colors.append(paper)
     for li in range(len(heights)-1):
      a0=off+4*li;b0=a0+4
      for k,side in enumerate([(0,1),(1,2),(2,3),(3,0)]):
       p0,p1=side;faces.append((a0+p0,a0+p1,b0+p1,b0+p0))
       front=(k==1 and q['frontSignX']==1)or(k==3 and q['frontSignX']==-1)
       back=(k==1 and q['frontSignX']==-1)or(k==3 and q['frontSignX']==1)
       colors.append(('#C4AD7E' if cover not in ('#DDD5BD','#E2DFC9') else '#59616B')if front and band and li==1 else paper if back else cover)
     top=off+4*(len(heights)-1);faces.append(tuple(top+j for j in (0,1,2,3)));colors.append(paper)
     ranges.append((q,off,len(vs)))
    me=bpy.data.meshes.new('CG_ONLY_BOOKS_'+owner+'_'+str(tier));me.from_pydata(vs,[],faces);me.update()
    ob=bpy.data.objects.new(me.name,me);col.objects.link(ob);ob['cgOnly']=True;ob['sourceShelfOwnerId']=owner;ob['sourceTier']=tier
    need('selectableId' not in ob and 'assetPresetId' not in ob,'no native identity impostor')
    unique=sorted(set(colors));need(len(unique)<=13,'bounded shared materials')
    for color in unique:me.materials.append(material(color))
    for p0,color in zip(me.polygons,colors):p0.material_index=unique.index(color)
    me.calc_loop_triangles()
    edges=collections.Counter(tuple(sorted((p0.vertices[i],p0.vertices[(i+1)%len(p0.vertices)])))for p0 in me.polygons for i in range(len(p0.vertices)))
    need(set(edges.values())=={2},'each actual closed mesh edge twice; no T-junction')
    for q,off,end in ranges:
     vv=np.array([vec(me.vertices[i].co)for i in range(off,end)])
     bb=bounds(vv);need(max(abs(x-y) for x,y in zip(sum(bb,[]),q['minM']+q['maxM']))<2e-6,'actual mesh box exact')
     actual.append({'id':q['id'],'ownerFixtureId':owner,'tier':tier,'actualBoundsM':bb,'actualVertexCount':end-off,'band':q['band'],'coverSRGB':q['coverSRGB']})
    result.append(ob)
   bpy.context.view_layer.update()
   need(len(result)==30 and len(actual)==401,'actual stock roster')
   need(sum(len(o.data.loop_triangles) for o in result)==sum(12+(16 if q['band'] else 0)for q in rows),'actual exact stock triangle count')
   return col,result,actual
  r['stockScope']={'sourceManifestGit':'6599cff1f33ec27b4a561b5efd448f7d3bec4c1f','sourceManifestSHA256':H(stockbytes),'schema':spec['schema'],'ownerCount':5,'tierCount':30,'fictionalRenderPropCount':401,'nativeStockCountChanged':False,'sourceGeometryUnchanged':True,'physicalLoadAnchorNotAssessed':True,'collisionScope':'strict all raw triangle AABB with 0.2mm numeric allowance; actual 5 shelf support witnesses per prop; no physics certification'}
  props=[];stockcol=None
  for phase in ('A0','B','A1'):
   if phase=='B':
    stockcol,props,actual=add_stock();r['stockScope']['actualRows']=actual;r['stockScope']['actualTriangles']=sum(len(o.data.loop_triangles) for o in props)
   elif phase=='A1':
    for ob in props:
     me=ob.data;bpy.data.objects.remove(ob,do_unlink=True);need(me.users==0,'private mesh cleanup');bpy.data.meshes.remove(me)
    bpy.data.collections.remove(stockcol);props=[];bpy.context.view_layer.update()
   for sh in shots:
    cam.location=sh['eyeWorldM'];cam.rotation_mode='QUATERNION';cam.rotation_quaternion=sh['quaternionWXYZ'];camd.lens=sh['lensMm'];bpy.context.view_layer.update()
    need(base.digest(native)==fp and rig_signature()==frozenRig and len([o for o in s.objects if o.type=='MESH'])==len(meshes)+len(props),'original source/rig exact + explicit only stock meshes')
    dst=a.out/(phase+'-'+sh['id']+'.png');need(not dst.exists(),'fresh output image');s.render.filepath=str(dst);t0=time.monotonic();bpy.ops.render.render(write_still=True)
    need(base.digest(native)==fp and rig_signature()==frozenRig and dst.exists(),'original source after render exact')
    b=dst.read_bytes();need(b[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack_from('>II',b,16)==(w,h) and b[24:26]==bytes([8,2]),'actual RGB8 PNG dimensions')
    r['frames'].append({'phase':phase,'id':sh['id'],'file':dst.name,'bytes':len(b),'sha256':H(b),'secondsObserved':time.monotonic()-t0});save(rp,r)
  need(not props and base.digest(native)==fp,'CG props cleaned up')
'''
s=s[:start]+replacement+s[end:]
# global stockbytes supplied from this wrapper; no change to original plan schema or camera contract
exec(compile(s,str(p),'exec'),globals(),globals())
