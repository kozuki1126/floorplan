#!/usr/bin/env python3
"""Private LOCAL MART native OFF XFX12 A0/B/A1. Exact source model, B-only attributed analytic lights."""
import hashlib,sys
from pathlib import Path
p=Path('/tmp/render_industry_source_stills_hibiki.py');raw=p.read_bytes()
assert hashlib.sha256(raw).hexdigest()=='7987daac13deb5caf08f4a6aff2ebd27ad510ebfd543e7c95ffa13ff32776ad8'
s=raw.decode();start=s.index('  for sh in shots:\n   cam.location=');end=s.index('  exact(a.glb,src[',start)
replacement=r'''
  actors=plan['xfxActors'];need(actors==cr['actors'] and len(actors)==12 and len({v['sourceOwnerId']for v in actors})==12,'exact independent source actor manifest')
  need(len(shots)==1 and shots[0]['id']=='LOCALMART-sales-whole' and plan['fixtureCount']==33 and len(tris)==103406,'exact current native OFF source/camera')
  sourceLightIds={x['id']for x in doc['fixtures']if x.get('assetPresetId')=='panasonic-xfx450denle9'}
  need(sourceLightIds=={v['sourceOwnerId']for v in actors} and len(rig)==3,'exact source IDs and original illustrative external rig')
  for a0 in actors:
   need(a0['sizeM']==[1.21,.076]and a0['illustrativeEnergyW']==36 and a0['colorRGB']==[1,1,1]and a0['rotationDeg']in(0,90)and abs(a0['centerWorldM'][2]-2.589)<1e-9 and len(a0['witnesses'])==3,'fixed source analytic dimensions/pose/CG units')
   for w0 in a0['witnesses']:
    e=Vector(w0['positionWorldM']);up=rayproof(e,Vector((0,0,1)),.01);down=rayproof(e,Vector((0,0,-1)),3.)
    need(up['raw'] and up['raw']['uniqueSourceOwner']==a0['sourceOwnerId'] and up['actual']['owner']==a0['sourceOwnerId'] and abs(up['actual']['pointM'][2]-2.59)<=EPS,'actual OFF source diffuser first hit')
    need(same_ray(w0['up'],up['actual'])and same_ray(w0['down'],down['actual']),'independent raw receiver witnesses match actual import')
  def rig_all_signature(objects):
   return [{'name':o.name,'locationM':vec(o.location),'rotationRad':vec(o.rotation_euler),'shape':o.data.shape,'sizeM':[o.data.size,o.data.size_y],'CGReferenceEnergy':o.data.energy,'colorRGB':vec(o.data.color),'sourceOwnerId':o.get('cgSourceOwnerId')}for o in objects]
  r['actorScope']={'currentNativeSource':src['nativeSha256'],'currentRaw':src['glbSha256'],'nativeOFFFixtures':12,'originalExternalLights':3,'BExplicitAnalyticActors':12,'analyticEnergyTotalReferenceUnits':432,'sourceGeometryAndMaterialsUnchanged':True,'physicalElectricalLoadIESLuxInstallationUnverified':True,'noHiddenFill':True,'sourceWitnesses':36}
  props=[];allphase=[]
  for phase in ('A0','B','A1'):
   if phase=='B':
    for a0 in actors:
     d=bpy.data.lights.new('CG_ONLY_XFX_SOURCE_'+a0['sourceOwnerId'],'AREA');d.shape='RECTANGLE';d.size=a0['sizeM'][0];d.size_y=a0['sizeM'][1];d.energy=a0['illustrativeEnergyW'];d.color=tuple(a0['colorRGB'])
     o=bpy.data.objects.new(d.name,d);s.collection.objects.link(o);o.location=a0['centerWorldM'];o.rotation_euler=(0,0,-math.radians(a0['rotationDeg']));o['cgSourceOwnerId']=a0['sourceOwnerId'];props.append(o)
    bpy.context.view_layer.update()
   elif phase=='A1':
    for o in props:
     d=o.data;bpy.data.objects.remove(o,do_unlink=True);need(d.users==0,'private CG actor data cleanup');bpy.data.lights.remove(d)
    props=[];bpy.context.view_layer.update()
   count=12 if phase=='B' else 0;need(len(props)==count and len([o for o in s.objects if o.type=='LIGHT'])==len(rig)+count and set([o.get('cgSourceOwnerId')for o in props])==(sourceLightIds if phase=='B'else set()),'only source-linked explicit B actors')
   actualActors=rig_all_signature(props);allphase.append({'phase':phase,'sourceActors':actualActors,'originalRigLights':len(rig),'nativeFingerprint':base.digest(native)})
   for sh in shots:
    cam.location=sh['eyeWorldM'];cam.rotation_mode='QUATERNION';cam.rotation_quaternion=sh['quaternionWXYZ'];camd.lens=sh['lensMm'];bpy.context.view_layer.update()
    need(base.digest(native)==fp and rig_signature()==frozenRig and len([o for o in s.objects if o.type=='MESH'])==len(meshes),'original source meshes/materials/rig exact')
    dst=a.out/(phase+'-'+sh['id']+'.png');need(not dst.exists(),'fresh output image');s.render.filepath=str(dst);t0=time.monotonic();bpy.ops.render.render(write_still=True)
    need(base.digest(native)==fp and rig_signature()==frozenRig and dst.exists() and rig_all_signature(props)==actualActors,'original source and explicit actor state after render exact')
    b=dst.read_bytes();need(b[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack_from('>II',b,16)==(w,h) and b[24:26]==bytes([8,2]),'actual RGB8 PNG dimensions')
    r['frames'].append({'phase':phase,'id':sh['id'],'file':dst.name,'bytes':len(b),'sha256':H(b),'secondsObserved':time.monotonic()-t0});r['actorScope']['phases']=allphase;save(rp,r)
  need(not props and base.digest(native)==fp,'explicit actor cleanup and native OFF unchanged')
'''
s=s[:start]+replacement+s[end:];exec(compile(s,str(p),'exec'),globals(),globals())
