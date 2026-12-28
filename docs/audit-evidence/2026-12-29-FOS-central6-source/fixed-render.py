#!/usr/bin/env python3
"""Private FOS6 same fixed camera complete source geometry A0/B/A1 separate processes.
All arms use exactly same prior 12 source-linked analytic actors ON + external3; no stock."""
import hashlib,sys
from pathlib import Path
p=Path('/tmp/render_industry_source_stills_hibiki.py');raw=p.read_bytes()
assert hashlib.sha256(raw).hexdigest()=='7987daac13deb5caf08f4a6aff2ebd27ad510ebfd543e7c95ffa13ff32776ad8'
s=raw.decode()
key='  frozenRig=rig_signature()\n'
assert s.count(key)==1
insert=r'''
  need(plan['arm'] in ('A0','B','A1') and raw['arm']==plan['arm'] and cr['arm']==plan['arm'] and ar['arm']==plan['arm'],'exact actual source arm')
  need(len(shots)==1 and shots[0]['id']=='LOCALMART-central-six-reference' and plan['fixtureCount']==33 and len(tris)==(99710 if plan['arm']=='B' else 103406),'actual fixed source scope')
  need(cr['eyePlanMmFL']==[5213,8500,1620] and cr['targetPlanMmFL']==[5213,4300,900] and cr['lensMm']==24 and len(shots[0]['targetWitness'])==18 and len(cr['maskGrid'])==117,'predeclared fixed camera/source targets/mask')
  need(all(q['raw'] is None and q['actual'] is None for q in shots[0]['near5']),'near5 raw/import exact')
  # Verify entire preregistered 117-point source-owner diagnostic mask against actual import BVH, without a pixel exclusion.
  sh=shots[0];ee=Vector(sh['eyeWorldM']);ff=(Vector(sh['aimWorldM'])-ee).normalized();qq=ff.to_track_quat('-Z','Y');rr=qq@Vector((1,0,0));uu=qq@Vector((0,1,0));ss=18/24
  mask=[];maskCounts={}
  for z in cr['maskGrid']:
   x,y=z['ndc'];ray=rayproof(ee,ff+x*ss*rr+y*ss*9/16*uu)
   need(same_ray(z['rawFirstHit'],ray['actual']),'exact independent source owner mask raw/Blender witness')
   own=(ray['raw'].get('uniqueSourceOwner') or 'AMBIGUOUS') if ray['raw'] else 'NO_HIT';maskCounts[own]=maskCounts.get(own,0)+1
   mask.append({'ndc':[x,y],**ray})
  need(maskCounts==cr['maskOwnerCounts'],'exact coarse source mask grouping')
  actors=plan['xfxActors'];need(actors==cr['actors'] and len(actors)==12 and len({v['sourceOwnerId']for v in actors})==12,'exact previously source-linked actor positions')
  sourceLightIds={x['id']for x in doc['fixtures']if x.get('assetPresetId')=='panasonic-xfx450denle9'}
  need(sourceLightIds=={v['sourceOwnerId']for v in actors} and len(rig)==3,'same exact 12 OFF native owners / original external3')
  for a0 in actors:
   need(a0['sizeM']==[1.21,.076]and a0['illustrativeEnergyW']==36 and a0['colorRGB']==[1,1,1]and a0['rotationDeg']in(0,90)and abs(a0['centerWorldM'][2]-2.589)<1e-9 and len(a0['witnesses'])==3,'fixed source analytic geometry/CG-only units')
   for w0 in a0['witnesses']:
    e=Vector(w0['positionWorldM']);up=rayproof(e,Vector((0,0,1)),.01);down=rayproof(e,Vector((0,0,-1)),3.)
    need(up['raw'] and up['raw']['uniqueSourceOwner']==a0['sourceOwnerId'] and up['actual']['owner']==a0['sourceOwnerId'] and abs(up['actual']['pointM'][2]-2.59)<=EPS,'actual OFF source diffuser exact')
    need(same_ray(w0['up'],up['actual'])and same_ray(w0['down'],down['actual']),'current source raw/Blender receiver exact')
  # All arms always use the same ON illustrative actor state. No native emitter mutation.
  props=[]
  for a0 in actors:
   d=bpy.data.lights.new('CG_ONLY_XFX_SOURCE_'+a0['sourceOwnerId'],'AREA');d.shape='RECTANGLE';d.size=a0['sizeM'][0];d.size_y=a0['sizeM'][1];d.energy=a0['illustrativeEnergyW'];d.color=tuple(a0['colorRGB'])
   o=bpy.data.objects.new(d.name,d);s.collection.objects.link(o);o.location=a0['centerWorldM'];o.rotation_euler=(0,0,-math.radians(a0['rotationDeg']));o['cgSourceOwnerId']=a0['sourceOwnerId'];props.append(o)
  bpy.context.view_layer.update()
  need(len([o for o in s.objects if o.type=='LIGHT'])==15 and len(props)==12 and {o.get('cgSourceOwnerId')for o in props}==sourceLightIds,'same explicit 12+3 CG lighting, no hidden actor')
  def actor_sig():
   return [{'id':o.get('cgSourceOwnerId'),'name':o.name,'locationM':vec(o.location),'rotationRad':vec(o.rotation_euler),'shape':o.data.shape,'sizeM':[o.data.size,o.data.size_y],'energyReferenceUnits':o.data.energy,'rgb':vec(o.data.color)}for o in props]
  frozenActors=actor_sig()
  r['actorScope']={'arm':plan['arm'],'nativeOFFFixtures':12,'originalExternalLights':3,'sourceLinkedAnalyticActorsON':frozenActors,'sourceWitnesses':36,'maskGrid':mask,'maskOwnerCounts':maskCounts,'all18TargetWitnesses':True,'noHiddenFillStockOrOtherGeometry':True,'electricalLuxInstallationUnverified':True};save(rp,r)
'''
s=s.replace(key,key+insert)
before="need(base.digest(native)==fp and rig_signature()==frozenRig and len([o for o in s.objects if o.type=='MESH'])==len(meshes),'original source and rig immutable')"
after="need(base.digest(native)==fp and rig_signature()==frozenRig and actor_sig()==frozenActors and len([o for o in s.objects if o.type=='LIGHT'])==15 and len([o for o in s.objects if o.type=='MESH'])==len(meshes),'original source and all explicit lights immutable')"
assert s.count(before)==1;s=s.replace(before,after)
before2="need(base.digest(native)==fp and rig_signature()==frozenRig and dst.exists(),'original source after render exact')"
after2="need(base.digest(native)==fp and rig_signature()==frozenRig and actor_sig()==frozenActors and len([o for o in s.objects if o.type=='LIGHT'])==15 and dst.exists(),'original source and all explicit lights after render exact')"
assert s.count(before2)==1;s=s.replace(before2,after2)
exec(compile(s,str(p),'exec'),globals(),globals())
