#!/usr/bin/env python3
"""MEW-S350 closed empty OFF tabletop reference, no float-stop installed. Analytic authoring from source diagram, not copied photo geometry."""
import math,json,hashlib,struct,sys
from pathlib import Path
SKU='MEW-S350';ID='maruzen-mew-s350-closed-off-float-stop-unmounted-reference'
NOMINAL=[350,450,260];REFERENCE=[350,475,270]
MATS={
 'SUS430_body_number4_proxy':((.52,.54,.55,1),.72,.38),
 'SUS304_wet_lids_pots_drain_proxy':((.48,.51,.53,1),.78,.28),
 'dark_NBR_panel_OFF_proxy':((.035,.038,.04,1),.05,.65),
 'orange_control_graphic_proxy':((.63,.13,.045,1),0,.55),
 'green_drain_lever_proxy':((.075,.20,.105,1),.10,.55)}
class Batch:
 def __init__(self):self.vertices=[];self.faces=[];self.parts=[]
 def add(self,role,V,F):
  off=len(self.vertices);self.vertices+=V;self.faces += [tuple(off+i for i in f)for f in F]
  self.parts.append({'role':role,'triangles':len(F),'boundsMm':[[min(v[k]for v in V)for k in range(3)],[max(v[k]for v in V)for k in range(3)]]})
def connect(F,a,b):
 assert len(a)==len(b);n=len(a)
 for i in range(n):
  j=(i+1)%n;F.extend([(a[i],a[j],b[j]),(a[i],b[j],b[i])])
def fan(V,F,ids,up):
 c=tuple(sum(V[i][k]for i in ids)/len(ids)for k in range(3));p=len(V);V.append(c)
 for i in range(len(ids)):
  a,b=ids[i],ids[(i+1)%len(ids)];F.append((p,a,b)if up else(p,b,a))
def loop(V,xy,z,cx=0,cy=0):
 i=len(V);V.extend((cx+x,cy+y,z)for x,y in xy);return list(range(i,len(V)))
def rr(w,d,r,s):
 assert 0<2*r<min(w,d);hw=w/2;hd=d/2
 out=[]
 for x,y,a in [(hw-r,hd-r,0),(-hw+r,hd-r,90),(-hw+r,-hd+r,180),(hw-r,-hd+r,270)]:
  for j in range(s+1):
   t=math.radians(a+90*j/s);out.append((x+r*math.cos(t),y+r*math.sin(t)))
 return out
def oval(w,d,n):
 return [(w/2*math.cos(i*2*math.pi/n),d/2*math.sin(i*2*math.pi/n))for i in range(n)]
def solid_loops(batch,role,sections,cx=0,cy=0):
 V=[];F=[];ids=[loop(V,xy,z,cx,cy)for xy,z in sections]
 for a,b in zip(ids,ids[1:]):connect(F,a,b)
 fan(V,F,ids[0],False);fan(V,F,ids[-1],True);batch.add(role,V,F)
def shell(batch,role,outer_sections,inner_sections,cx=0,cy=0):
 # True closed wall with outer bottom, inner bottom and open mouth; no filling volume.
 V=[];F=[];o=[loop(V,xy,z,cx,cy)for xy,z in outer_sections];inn=[loop(V,xy,z,cx,cy)for xy,z in inner_sections]
 for a,b in zip(o,o[1:]):connect(F,a,b)
 connect(F,o[-1],inn[-1])
 for a,b in zip(inn[::-1],inn[-2::-1]):connect(F,a,b)
 fan(V,F,o[0],False);fan(V,F,inn[0],True);batch.add(role,V,F)
def annulus(batch,role,outer,inner,z0,z1,cx=0,cy=0,axis=None):
 V=[];F=[];ob=loop(V,outer,z0,cx,cy);ot=loop(V,outer,z1,cx,cy);ib=loop(V,inner,z0,cx,cy);it=loop(V,inner,z1,cx,cy)
 connect(F,ob,ot);connect(F,ot,it);connect(F,it,ib);connect(F,ib,ob)
 if axis is not None:V=[(axis[0]+x,axis[1]-z,axis[2]+y)for x,y,z in V]
 batch.add(role,V,F)
def box(batch,role,x0,x1,y0,y1,z0,z1):
 V=[(x,y,z)for z in(z0,z1)for x,y in((x0,y0),(x1,y0),(x1,y1),(x0,y1))];Q=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
 F=[t for a,b,c,d in Q for t in ((a,b,c),(a,c,d))];batch.add(role,V,F)
def cyl(batch,role,r,axis,z0,z1,n):
 V=[];F=[];a=loop(V,oval(2*r,2*r,n),z0);b=loop(V,oval(2*r,2*r,n),z1);connect(F,a,b);fan(V,F,a,False);fan(V,F,b,True)
 if axis[3]=='front':V=[(axis[0]+x,axis[1]-z,axis[2]+y)for x,y,z in V]
 else:V=[(axis[0]+x,axis[1]+y,axis[2]+z)for x,y,z in V]
 batch.add(role,V,F)
def tube(batch,role,axis,sections,inner,n):
 V=[];F=[];o=[loop(V,oval(2*r,2*r,n),z)for z,r in sections]
 for a,b in zip(o,o[1:]):connect(F,a,b)
 ib=loop(V,oval(2*inner,2*inner,n),sections[0][0]);it=loop(V,oval(2*inner,2*inner,n),sections[-1][0])
 connect(F,o[-1],it);connect(F,it,ib);connect(F,ib,o[0])
 V=[(axis[0]+x,axis[1]-z,axis[2]+y)for x,y,z in V];batch.add(role,V,F)
def build_data(lod):
 B={k:Batch()for k in MATS};body,wet,dark,orange,green=B.values();far=lod=='far';s={'near':6,'mid':3,'far':1}[lod];n=4*(s+1)
 # Nominal cabinet W350 D450 H260. Body only, closed reference drain extends to front−250.
 box(body,'lower recessed body',-171,171,-222,222,17.2,70.8)
 if not far:
  box(body,'main front skin',-173.6,173.6,-225,-223.8,71.2,258)
  box(body,'main rear skin',-173.6,173.6,223.8,225,71.2,258)
  box(body,'main left skin',-175,-173.8,-223.6,223.6,71.2,258)
  box(body,'main right skin',173.8,175,-223.6,223.6,71.2,258)
  # Open perimeter, not a solid fake worktop; actual two closed lids sit just above.
  box(body,'front top perimeter',-175,175,-225,-145.2,258.2,260)
  box(body,'rear top perimeter',-175,175,210.7,225,258.2,260)
  box(body,'left top perimeter',-175,-163.2,-145,210.5,258.2,260)
  box(body,'right top perimeter',163.2,175,-145,210.5,258.2,260)
  # Tank dimensions from drawing 315×370×160; profile/thickness/offset inferred.
  shell(wet,'hidden open bath tank',[ (rr(315,370,4,s),97.8),(rr(315,370,4,s),257.8)],[(rr(312.6,367.6,3,s),99),(rr(312.6,367.6,3,s),257.8)],0,30)
 else:
  # Far is exterior closed silhouette only; internal cavity intentionally omitted.
  box(body,'Far exterior closed main',-175,175,-225,225,71.2,258)
  box(body,'Far exterior closed top',-175,175,-225,225,258.2,260)
 # Two 1/3 pans aligned with long side X; y centers are diagram-derived, not measured.
 for j,cy in enumerate([121,-56],1):
  if not far:
   shell(wet,f'pot{j} open tapered shell',[(rr(288,145,17,s),110),(rr(310,164,24,s),257.8)],[(rr(285.6,142.6,16,s),111.2),(rr(307.6,161.6,23,s),257.8)],0,cy)
   annulus(wet,f'pot{j} 325x176 flange',rr(325,176,14,s),rr(307.6,161.6,23,s),258,260,0,cy)
  # Each closed lid true rounded exterior and recessed handle cup, independent parts.
  if far:sections=[(rr(325,176,14,s),260.2),(rr(325,176,14,s),263.2),(oval(62,38,n),263.7),(oval(56,32,n),261.5)]
  else:sections=[(rr(325,176,14,s),260.2),(rr(325,176,14,s),263.2),(rr(319,170,15,s),264.4),(rr(291,139,35,s),263.7),(oval(62,38,n),263.9),(oval(56,32,n),261.5)]
  solid_loops(wet,f'closed lid {j} with cup depression',sections,0,cy)
  box(wet,f'lid {j} handle bar estimate',-29,29,cy-3,cy+3,264.5,270)
  # Two source-approximate bridge feet inside real recessed cup; tiny seams are visual only.
  for lo,hi in [(-25,-22),(22,25)]:box(wet,f'lid {j} bridge foot {lo}',lo,hi,cy-3,cy+3,261.7,264.3)
 # Source NBR foot centres x±149, y−174/+202, FL17; foot radius inferred.
 seg={'near':16,'mid':10,'far':6}[lod]
 for x in(-149,149):
  for y in(-174,202):cyl(dark,f'foot {x} {y}',13,(x,y,0,'up'),0,17,seg)
 # Source front drain at x40 from left and FL40, φ10 hose spigot and +25 fixed protrusion.
 sec=[(0,5),(27.8,5)]if far else[(0,7.5),(2,7.5),(2.2,5),(26,5),(27.8,5)]
 tube(wet,'open hose spigot fixed estimate',(-135,-222.2,40),sec,2.8,seg)
 box(green,'drain valve lever estimate',-151,-125,-236,-222.6,48,54)
 box(dark,'recessed front control plate',-25,135,-224,-222.2,20,70)
 box(orange,'front switch accent',-23,54,-224.4,-224.1,25,65)
 if not far:
  annulus(orange,'front knob accent ring',oval(48,48,seg),oval(41,41,seg),0,.2,axis=(90,-224.1,44))
 # Unlit OFF representations: no numeric indicators, logo, warning text, or functional controls.
 cyl(dark,'OFF switch estimate',8,(-1,-224.6,44,'front'),0,6.2,seg)
 cyl(dark,'unlit power lamp estimate',4,(28,-224.6,44,'front'),0,2.8,4 if far else seg)
 cyl(dark,'thermostat knob estimate',19.5,(90,-224.6,44,'front'),0,10.4,seg)
 return B

def main():
 import bpy
 out=Path(sys.argv[sys.argv.index('--')+1]);out.mkdir(parents=True,exist_ok=False)
 records=[]
 for lod in ('near','mid','far'):
  bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene;scene.unit_settings.system='METRIC'
  B=build_data(lod);root=bpy.data.objects.new(ID,None);scene.collection.objects.link(root)
  root['assetId']=ID;root['sku']=SKU;root['lod']=lod;root['nominalMm']=NOMINAL;root['modeledReferenceMm']=REFERENCE;root['referenceHeightEstimated']=True;root['floatStopInstalled']=False;root['sourceFloatStopInstalledWidthMm']=370;root['tabletopLocalZ0NotHost']=True;root['operationCertified']=False;root['sourceScope']='closed empty OFF unmounted float-stop static design reference; not installation, power, support, load, drainage, sanitation, calibration, or heat validation'
  parts=[]
  for name,bb in B.items():
   color,metal,rough=MATS[name];m=bpy.data.materials.new(name);m.diffuse_color=color;m.use_nodes=True
   shader=m.node_tree.nodes.get('Principled BSDF');shader.inputs['Base Color'].default_value=color;shader.inputs['Metallic'].default_value=metal;shader.inputs['Roughness'].default_value=rough
   mesh=bpy.data.meshes.new(name);mesh.from_pydata([[x*.001 for x in p]for p in bb.vertices],[],bb.faces);mesh.update()
   ob=bpy.data.objects.new(name,mesh);scene.collection.objects.link(ob);ob.parent=root;ob.data.materials.append(m);ob['assetId']=ID;parts.extend({'material':name,**p}for p in bb.parts)
  f=out/f'{ID}-{lod}.glb';bpy.ops.wm.save_as_mainfile(filepath=str(out/f'{ID}-{lod}.blend'));bpy.ops.export_scene.gltf(filepath=str(f),export_format='GLB',export_yup=True,export_extras=True)
  raw=f.read_bytes();n=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+n]);tri=sum(j['accessors'][p['indices']]['count']//3 for m in j['meshes']for p in m['primitives'])
  draws=sum(len(m['primitives'])for m in j['meshes']);assert tri==sum(p['triangles']for p in parts)and tri=={'near':2808,'mid':1740,'far':480}[lod]and draws==5
  records.append({'lod':lod,'sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw),'triangles':tri,'draws':draws,'parts':parts})
 (out/'manifest.json').write_text(json.dumps({'assetId':ID,'sku':SKU,'scope':'closed empty OFF unmounted float-stop reference only, H270 estimated; separate supplied float-stop W370, cord/hose not modeled','blenderVersion':bpy.app.version_string,'lods':records},indent=2))
if __name__=='__main__':main()
