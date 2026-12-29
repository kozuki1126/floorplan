"""RT-63PTE1 D06152 rev4 source-derived closed/off exterior reference. MM coordinates.
Not a real functional refrigerator, no food/brand/logo/cooling system, drain hose or wiring.
Exact source nominal/handle projection/body and foot dimensions; visible closed detail approximate.
"""
from math import sin,cos,pi
ASSET='hoshizaki-rt63pte1-d06152-closed-reference-UNADOPTED'
SPECS={'near':(20,16,11,5),'mid':(12,8,6,3),'far':(8,3,3,1)}
MATS={'RT63_satin_stainless_proxy':((.53,.56,.58,1),.72,.35),'RT63_galvanized_back_bottom_proxy':((.43,.45,.47,1),.67,.46),'RT63_front_ABS_dark_proxy':((.045,.049,.053,1),.04,.48),'RT63_visual_grille_and_off_proxy':((.10,.11,.12,1),.12,.44),'RT63_dark_resin_handles_and_feet':((.027,.029,.033,1),.03,.51)}
def box(x0,x1,y0,y1,z0,z1):
 assert x0<x1 and y0<y1 and z0<z1
 v=[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]
 f=[(0,3,2,1),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)];return v,f
def extrusion_x(x0,x1,yz):
 n=len(yz);v=[(x,y,z)for x in (x0,x1)for y,z in yz];f=[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]
 for i in range(n):j=(i+1)%n;f.append((i,j,j+n,i+n))
 return v,f
def top_roll(seg):
 yz=[(-225,760),(225,760),(225,800),(-205,800)]
 for i in range(1,seg+1):
  ang=pi/2+pi/2*i/seg;yz.append((-205+20*cos(ang),780+20*sin(ang)))
 return extrusion_x(-315,315,yz)
def frustum(x,y,z0,z1,r0,r1,n):
 v=[(x+r*cos(2*pi*k/n),y+r*sin(2*pi*k/n),z)for r,z in [(r0,z0),(r1,z1)]for k in range(n)]
 v += [(x,y,z0),(x,y,z1)]
 f=[(i,(i+1)%n,(i+1)%n+n,i+n)for i in range(n)]
 f += [(2*n,(i+1)%n,i)for i in range(n)]+[(2*n+1,i+n,(i+1)%n+n)for i in range(n)]
 return v,f
def geometry(lod):
 n,slots,ng,nv=SPECS[lod];parts=[]
 def add(name,mat,vf):
  v,f=vf;parts.append(dict(role=name,mat=mat,v=v,f=f))
 S,G,A,C,R=MATS
 def B(name,mat,*coords):add(name,mat,box(*coords))
 # Chassis envelope FL100..800. Nominal D450 is body/closed face, handle protrudes15.
 B('chassis_outer_closed_body',S,-315,315,-210,223,101.2,759.9)
 B('galvanized_rear_panel_proxy',G,-315,315,223.05,225,100,759.9)
 B('galvanized_bottom_panel_proxy',G,-315,315,-210,223,100,101.15)
 add('source_top_40mm_R20_roll',S,top_roll(8 if lod=='near' else 4 if lod=='mid' else 2))
 B('front_lower_28mm_fascia',S,-315,315,-225,-210.05,100,127.9)
 B('front_upper_fascia',S,-315,315,-225,-210.05,751.1,759.9)
 B('front_right_trim',S,301.1,315,-225,-210.05,128,751)
 # Source top-section 430 mark used as leaf reference; exact leaf edge shape not certified.
 B('closed_right_hinged_door_leaf_reference',S,-129,301,-225,-210.05,128,751)
 B('left_vertical_separator',R,-140,-129.05,-224.9,-210.05,128,751)
 # Dark ABS module left, with static visual cues only (not ventilation geometry).
 B('left_ABS_machine_panel_closed',A,-315,-140.1,-223,-210.05,128,751)
 B('left_filter_dark_inset',A,-310,-145,-224.9,-223.2,145,415)
 # OFF display and dark blank panel, no brand, no numeric display.
 B('display_blank_OFF',C,-274,-163,-224.9,-223.2,693,733)
 for k in range(slots):
  z=440+((k+.5)*238/slots);B(f'upper_static_slot_cue_{k}',C,-309,-285,-224.9,-223.2,z-2,z+2)
 # Static grid cues with split vertical segments to avoid exact coplanar cross intersections.
 dz=246/(ng+1);xs=[-301+(i+1)*141/(nv+1) for i in range(nv)]
 zs=[155+i*dz for i in range(1,ng+1)]
 for k,z in enumerate(zs):B(f'filter_horizontal_cue_{k}',C,-307,-148,-225,-224.95,z-1.1,z+1.1)
 zcuts=[154]+zs+[406]
 for i,x in enumerate(xs):
  for k,(za,zb)in enumerate(zip(zcuts,zcuts[1:])):
   lo=za+1.2;hi=zb-1.2
   if hi>lo:B(f'filter_vertical_cue_{i}_{k}',C,x-1.1,x+1.1,-225,-224.95,lo,hi)
 # Static top-left dark handle: exact front projection 15, all other handle dimensions inferred.
 B('closed_upper_left_handle_reference',R,-126,-6,-240,-225.05,732,750)
 # Four nominal FL100 resin foot proxies; current source center chains exact, diameter inferred.
 for k,(x,y)in enumerate([(-185,-116),(220,-116),(-185,173),(220,173)]):
  add(f'foot_pad_{k}',R,frustum(x,y,0,8,15,15,n))
  add(f'foot_taper_{k}',R,frustum(x,y,8.05,100,14,21,n))
 return parts
