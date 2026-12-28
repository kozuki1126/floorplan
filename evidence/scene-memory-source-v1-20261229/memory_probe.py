#!/usr/bin/env python3
"""In-process read-only Blender scene inventory and Linux process counters.
No image pixel/geometry copy, no material/scene edits, same instrumentation all arms."""
import bpy,json,time,os,collections,resource
from pathlib import Path
def status():
 p=Path('/proc/self/status');out={}
 for l in p.read_text().splitlines():
  k,_,v=l.partition(':')
  if k in ('VmRSS','VmHWM','RssAnon','RssFile','RssShmem','VmSize'):
   vals=v.split();assert vals[-1]=='kB';out[k+'KiB']=int(vals[0])
 return out
def snap(phase,path,scene=None):
 # Count without retrieving image.pixels; has_data distinguishes loaded buffers. Sizes are nominal.
 scene=scene or bpy.context.scene
 rows=[]
 for im in bpy.data.images:
  w,h=map(int,im.size);rows.append({'name':im.name,'size':[w,h],'channels':int(im.channels),'hasData':bool(im.has_data),'isFloat':bool(im.is_float),'colorspace':im.colorspace_settings.name,'source':im.source,'users':int(im.users)})
 mats=list(bpy.data.materials);texnodes=[]
 for m in mats:
  if m.use_nodes and m.node_tree:
   texnodes.extend(n for n in m.node_tree.nodes if n.type=='TEX_IMAGE')
 used={n.image.as_pointer()for n in texnodes if n.image is not None}
 row={'phase':phase,'monotonicS':time.monotonic(),'pid':os.getpid(),'status':status(),'ruMaxRSSKiB':resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,'sceneObjects':dict(collections.Counter(o.type for o in scene.objects)),'meshDatablocks':len(bpy.data.meshes),'materialDatablocks':len(mats),'legacyTextureDatablocks':len(bpy.data.textures),'shaderImageNodes':len(texnodes),'uniqueImageDatablocksUsedByShader':len(used),'imageDatablocks':len(rows),'imageWithData':sum(x['hasData']for x in rows),'nominalRGBA8Bytes':sum(x['size'][0]*x['size'][1]*4 for x in rows),'images':rows}
 with Path(path).open('a') as f:f.write(json.dumps(row,ensure_ascii=False,separators=(',',':'))+'\n')
