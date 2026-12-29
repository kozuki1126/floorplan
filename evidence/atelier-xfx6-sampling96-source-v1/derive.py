from pathlib import Path as P
import hashlib
D=P('/tmp/atelier-xfx6-sampling96-source-v1')
old=P('/tmp/atelier-facility-xfx6-cg-source-v1/render.py')
s=old.read_text()
assert hashlib.sha256(old.read_bytes()).hexdigest()=='e5312fdce5c4ad53dbfe9abff7c620e28f00c3e8c13bfac4c4b6e3a4245c1c97'
def edit(a,b):
 global s
 assert s.count(a)==1
 s=s.replace(a,b)
edit("D=P('/tmp/atelier-facility-xfx6-cg-source-v1');OUT=P('/tmp/atelier-facility-xfx6-cg-actual-v1')","D=P('/tmp/atelier-xfx6-sampling96-source-v1');OUT=P('/tmp/atelier-xfx6-sampling96-actual-v1')")
edit("need(len(args)==1 and len(args[0])==64,'explicit final actual receipt SHA permit')","need(len(args)==2 and len(args[0])==64 and args[1] in ('A0','B','A1'),'explicit final actual receipt SHA permit and arm');arm=args[1];global OUT;OUT=OUT/arm")
edit("scene.cycles.samples=32;scene.cycles.seed=17","scene.cycles.samples=96 if arm=='B' else 32;scene.cycles.seed=17")
start=s.index("  additions=[]\n")
end=s.index("  read(GLB,GS);read(RAW,RS);read(FINAL,fsha);",start)
new="""  additions=[]
  for q in actorrows:
   name='CG_ONLY_ANALYTIC_'+q['sourceOwnerId'];da=bpy.data.lights.new(name,'AREA');da.shape='RECTANGLE';da.size=1.21;da.size_y=.076;da.energy=36;da.color=(1,1,1);ob=bpy.data.objects.new(name,da);scene.collection.objects.link(ob);ob.location=q['centerWorldM'];ob.rotation_euler=(0,0,0);ob['sourceOwnerId']=q['sourceOwnerId'];additions.append(ob)
  bpy.context.view_layer.update();need(len(additions)==6 and sum(x.data.energy for x in additions)==216 and all((x.matrix_world.to_3x3()@Vector((0,0,-1))).dot(Vector((0,0,-1)))>.999999 for x in additions),'six actual downward analytic only exact energy')
  def actor_signature():
   return [{'name':x.name,'owner':str(x['sourceOwnerId']),'location':list(x.location),'energyReference':x.data.energy,'size':[x.data.size,x.data.size_y],'type':x.data.shape,'rotation':list(x.rotation_euler)}for x in additions]
  r['analyticActors']=actor_signature();rec(r)
  history=json.loads(read(P('/tmp/atelier-facility-xfx6-cg-actual-v1/receipt.json'),'10e712d1b445efd892b41cb8905993576548d3b7e9251b0cc908058f640cff3a'))
  hp=history['preflight'];p0=json.loads(json.dumps(r['preflight']));normalized=json.loads(json.dumps(p0['signature']));normalized[6]=32
  need(normalized==hp['signature'] and all(p0[k]==hp[k] for k in ('nativeFingerprint','allGeoFingerprint','nativeTriangles','presentationTriangles','nativeOFFMaterials','sourceBarRays','sourceActorRays','camera','rawRolePixels','erodedPixels')) and r['analyticActors']==history['analyticActors'],'historical B32 exact scene except samples')
  histmask=P('/tmp/atelier-facility-xfx6-cg-actual-v1/owner-mask.npz');read(histmask,'eb480dca8b23b38371fbb0812b0321dc39f1bd7dd325dde277e6611f9c266d38');hm=np.load(histmask,allow_pickle=False);need(np.array_equal(owner,hm['owner']) and np.array_equal(masks,hm['masks']),'historical B32 exact source mask')
  gate(6);need(np.array_equal(mask(),owner),'same full source role mask '+arm)
  p=OUT/(arm+'.png');scene.render.filepath=str(p);start=time.monotonic();bpy.ops.render.render(write_still=True);gate(6);need(actor_signature()==r['analyticActors'] and p.exists(),'actual actor signature and PNG')
  r['frames'].append({'arm':arm,'file':p.name,'sha256':H(p.read_bytes()),'seconds':time.monotonic()-start,'samples':scene.cycles.samples});rec(r)
"""
s=s[:start]+new+s[end:]
edit("CAPTURED_ATELIER_XFX6_CG_A0_B_A1_PENDING_INDEPENDENT_OPTICS","CAPTURED_ATELIER_XFX6_B_SAMPLING_ARM_PENDING_INDEPENDENT")
(D/'render.py').write_text(s)
