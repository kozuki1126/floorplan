"""Exact source-based anonymous garments, independent silhouettes; no Blender/native changes."""
from pathlib import Path as P
import json,numpy as np,hashlib,collections
D=P('/tmp/atelier-w1-multirack-density-v1');s=(D/'plan-density.py').read_text();s=s[:s.index('# Only candidate cloth')];ns={};exec(compile(s,'<source-prelude>','exec'),ns);globals().update(ns);D=P('/tmp/atelier-w1-multirack-safe-left-v2')
sel=json.loads((D/'depth-plan.json').read_bytes());assert sel['terminal']=='SOURCE_SAFE_LEFT_PROJECTED_SCOPE_ONLY_NOT_ADMISSION' and not sel['targetFeasibilityProjectionOnly'] and len(sel['selected'])==5
palette=['#938B7B','#687887','#BEA796','#657361','#B9B5AB','#A98E78','#536570','#C0B4A5','#71685B','#89948A','#7A8790','#9B746C','#6F7169']
objects=[];garm=[];old={}
for host,(dx,dy)in hosts.items():
 old[host]={i:[np.asarray(o['verticesM'])+np.array([dx,dy,0])for o in base[i]]for i in range(1,5)}
for i,a in enumerate(sel['selected']):
 host=a['host'];slot=a['slot'];variant=a['variant'];x=a['xSource'];dx,dy=hosts[host];center=[x+dx,centers[variant][1]+dy,5.345];gid=f'CG_ONLY_ATELIER_SAFELEFT_{host.upper()}_{slot+1:02d}';rows=body(variant,host,x);bounds=[]
 for o,v in rows:
  tri=np.asarray(o['triangles'],int);mat=dict(o['material']);name=gid+'_'+o['name'].split('_',5)[-1] if False else gid+'_'+o['name'].split(f'_{variant}_',1)[1]
  if name.endswith('_cloth'):mat.update(baseColorSrgb=palette[i],role='fictional-matte-textile-'+variants[variant][0],roughness=.88,metallic=0)
  area=.5*np.linalg.norm(np.cross(v[tri[:,1]]-v[tri[:,0]],v[tri[:,2]]-v[tri[:,0]]),axis=1);edges=collections.Counter(tuple(sorted((int(a),int(b))))for face in tri for a,b in zip(face,np.roll(face,-1)));assert np.isfinite(v).all()and area.min()>0 and all(j==2 for j in edges.values())
  bb=np.array([v.min(0),v.max(0)]);bounds.append(bb);objects.append({'name':name,'garment':gid,'hostId':'fx-atelier-'+host,'sourceObject':o['name'],'verticesM':v.tolist(),'triangles':tri.tolist(),'material':mat,'boundsM':bb.tolist(),'minTriangleAreaM2':float(area.min()),'closedManifoldEdges':len(edges),'supportImmutableTranslationOnly':not name.endswith('_cloth')})
 b=np.array([np.min(np.stack(bounds)[:,0],axis=0),np.max(np.stack(bounds)[:,1],axis=0)])
 def gap(bb): return max(b[0,0]-bb[1,0],bb[0,0]-b[1,0])
 gaps=[]
 for j,parts in old[host].items():
  other=np.concatenate(parts);bb=np.array([other.min(0),other.max(0)]);gaps.append(gap(bb))
 assert min(gaps)>.015,(gid,min(gaps))
 same=[q for q in garm if q['host']==host]
 for q in same:assert gap(np.array(q['boundsM']))>.015,(gid,q['id'],gap(np.array(q['boundsM'])))
 garm.append({'id':gid,'host':host,'slot':slot,'shapeSource':variant,'shapeIntent':variants[variant][0],'colorSrgb':palette[i],'railCenterWorldM':center,'sourceWitnessBaseIndex':variant-1,'boundsM':b.tolist(),'minExistingGarmentXAabbGapM':min(gaps),'projection':a})
assert len(objects)==20 and len({x['name']for x in objects})==20 and len(set(x['shapeSource']for x in garm))==4
n=sum(len(o['triangles'])for o in objects);receipt={'terminal':'SOURCE_ONLY_SAFELEFT_FIVE_GARMENT_RECIPE','parentDensityTargetHOLD':True,'sourceMeshSHA':H(R),'sourceWitnessSHA':H(S),'currentOwnerSHA':H(O),'candidateProjectionSHA':H(D/'depth-plan.json'),'priorSourceTriangleCount':73136,'addedTriangles':n,'totalTriangles':73136+n,'garmentCount':5,'meshCount':20,'garments':garm,'objects':objects,'physicalSupportAdmission':False,'nativeMutation':False,'actualBlender':False,'actualRender':False,'nativeAssetRegistryModified':False,'stockContribution':0,'priceContribution':0}
p=D/'mesh-recipe.json';p.write_text(json.dumps(receipt,separators=(',',':'))+'\n');print(n,len(p.read_bytes()),hashlib.sha1(b'blob '+str(p.stat().st_size).encode()+b'\0'+p.read_bytes()).hexdigest())
