"""Check actual imported GLB bowl and drainboard heights via independent ray tests."""
import bpy,json
from pathlib import Path
from mathutils import Vector
out=Path(__file__).resolve().parent
results=[]
for lod in ['near','mid','far']:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(out/('maruzen-bsm1-126rn-'+lod+'.glb')))
    sc=bpy.context.scene;dg=bpy.context.evaluated_depsgraph_get()
    rays={}
    for k,x,expected in [('leftBasin',-.28,.55),('rightDrainboard',.28,.7825)]:
        hit,loc,normal,index,obj,matrix=sc.ray_cast(dg,Vector((x,-.08,1.2)),Vector((0,0,-1)))
        rays[k]={'rayOriginMm':[x*1000,-80,1200],'hitZmm':loc.z*1000 if hit else None,'expectedZmm':expected*1000,'mesh':obj.name if hit else None,'pass':bool(hit and abs(loc.z-expected)<=.001)}
    results.append({'lod':lod,'rays':rays,'pass':all(x['pass'] for x in rays.values())})
report={'result':'PASS' if all(x['pass'] for x in results) else 'FAIL','meaning':'Imported model geometry only; right slope is illustrative, not manufacturer certified.','results':results}
(out/'basin-ray-validation.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report));assert report['result']=='PASS'
