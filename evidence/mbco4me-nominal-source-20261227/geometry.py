"""Original, nominal planning-reference geometry. MM coordinates: X width, -Y front, +Z up.
Dimensions of individual visual parts are provisional source-photo estimates, not surveyed.
Known 700 x 700 x 580 is a nominal body/reference frame, not certified occupied envelope.
No powered/on, actual connections, labels, logo, tray, operation, or load claims.
"""
from math import sin,cos,pi,sqrt
ASSET='maruzen-mbco-4me-standard-nominal-reference-UNADOPTED'
LIMITS={'near':12000,'mid':3000,'far':500}
MATS={
 'Exterior_stainless_proxy':((.61,.64,.65,1),.78,.31),
 'Interior_stainless_proxy':((.48,.51,.53,1),.65,.36),
 'Ruby_panel_proxy':((.48,.032,.028,1),.18,.37),
 'Dark_static_hardware':((.024,.027,.029,1),.08,.49),
 'Door_glass_proxy':((.92,.95,.96,1),0.,.09),
}
def geometry(lod):
 assert lod in LIMITS
 near=lod=='near';far=lod=='far';parts=[]
 def add(role,mat,v,f):
  assert mat in MATS and v and f
  assert role not in [p['role']for p in parts]
  parts.append(dict(role=role,mat=mat,v=v,f=f))
 def box(role,mat,x0,x1,y0,y1,z0,z1):
  assert x1>x0 and y1>y0 and z1>z0
  v=[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]
  add(role,mat,v,[(0,3,2,1),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)])
 def cyl(role,mat,axis,lo,hi,u,v,r,n,tilt_x=0):
  def p(z,x,y):
   if axis=='z':return(x+tilt_x*(z-lo)/(hi-lo),y,z)
   if axis=='y':return(y,z,x)
   raise ValueError(axis)
  vv=[p(h,u+r*cos(2*pi*i/n),v+r*sin(2*pi*i/n))for h in(lo,hi)for i in range(n)]
  vv += [p(lo,u,v),p(hi,u,v)]
  f=[(i,(i+1)%n,(i+1)%n+n,i+n)for i in range(n)]+[(2*n,(i+1)%n,i)for i in range(n)]+[(2*n+1,i+n,(i+1)%n+n)for i in range(n)]
  add(role,mat,vv,f)
 E,I,R,D,G=MATS.keys()
 # Nominal body outer faces: X[-350,350], plan Y[-350,350], FL0..580.
 # Feet FL0..50 is inferred from catalog system 530+850; not confirmed loose foot detail.
 # Door depth and projection are independent visual estimates; projection NOT nominal.
 box('outer_left',E,-350,-332,-319.5,350,50,576)
 box('outer_right',E,332,350,-319.5,350,50,576)
 box('outer_top',E,-350,350,-319.5,350,576.2,580)
 box('outer_bottom',E,-332,332,-319.5,349.8,50,62)
 box('back_plain_unverified',E,-331.8,331.8,345,350,62.2,576)
 # Nominal closed door at the left, right distinct red vertical fascia.
 # Source-photo anchor ratios: left door ~0.80 front width; window ~0.58.
 # Rectangular window opening approximation. Rounded corners/door seals exact shape unknown.
 box('door_frame_left',E,-350,-287.2,-350,-320,62.2,575.8)
 box('door_frame_right',E,112.2,206,-350,-320,62.2,575.8)
 box('door_frame_lower',E,-287,112,-350,-320,62.2,132)
 box('door_frame_upper',E,-287,112,-350,-320,462,575.8)
 box('bottom_fascia',E,-350,350,-350,-320,50,62)
 box('top_fascia',E,-350,350,-350,-320,576,580)
 box('control_fascia',R,210,350,-350,-320,62.2,575.8)
 box('door_dark_seam',D,206.4,209.5,-349.8,-320,62.2,575.8)
 # Double glazed source. Maintain gap and two panes in Near/Mid; Far also keeps both.
 box('glazing_front',G,-286.8,111.8,-347,-344,132.2,461.8)
 box('glazing_rear',G,-286.8,111.8,-329,-326,132.2,461.8)
 # Handle visible dark vertical rounded lever shape: x167, front of panel.
 # Nominal body edge y=-350; handle projection to y=-388 (38mm visual estimate).
 # No mechanical joint motion; no latch shape beyond these separate static cues.
 if far:
  box('handle_static',D,151,183,-388,-350.2,226,366)
 else:
  n=16 if near else 10
  cyl('handle_pivot',D,'y',-383,-350.2,351,167,17,n)
  box('handle_lever',D,155,179,-388,-371,226,351)
  cyl('handle_bottom_round',D,'y',-388,-371.2,226,167,12,n)
 # Four foot proxies as source-photo/three-view silhouette, no support certification.
 for k,(x,y)in enumerate([(-270,-255),(270,-255),(-270,255),(270,255)]):
  if far:box(f'foot_{k}',D,x-15,x+15,y-15,y+15,0,49.8)
  else:
   cyl(f'foot_pad_{k}',D,'z',0,12,x,y,16,12 if near else 8)
   cyl(f'foot_body_{k}',E,'z',12.2,49.8,x,y,12,12 if near else 8)
 # Top rear/right projected vent silhouette. Diagram exact projection not readable.
 # Actual source image shows tilted cylinder; closed geometry proxy does not encode duct size/connection.
 # Keep within separate projected preview extent (580+55); no verified installed height.
 if far:box('vent_static_proxy',E,249,291,245,287,580.2,635)
 else:
  cyl('vent_base_proxy',E,'z',580.2,588,270,266,22,16 if near else 10)
  cyl('vent_body_proxy',E,'z',588.2,634.6,270,266,18,16 if near else 10,tilt_x=-12)
  cyl('vent_dark_cap_proxy',D,'z',634.7,635,258,266,18,16 if near else 10)
 # Published interior W450 x D330 x H350; source inner placement is provisional.
 # Open chamber x[-300,150], y[-320,10], z[127,477], fixed liner walls.
 box('liner_left',I,-304,-300,-319.8,14,123,481)
 box('liner_right',I,150,154,-319.8,14,123,481)
 box('liner_back',I,-299.8,149.8,10,14,127,477)
 box('liner_bottom',I,-299.8,149.8,-319.8,9.8,123,127)
 box('liner_top',I,-299.8,149.8,-319.8,9.8,477,481)
 # Four-tier side rail geometry only, empty. No tray panels or operating fan blades.
 # Support positions/pitch estimates only; preserve four visible empty levels in all LODs.
 for j,z in enumerate((151,237,323,409)):
  for k,(x0,x1)in enumerate(((-299.6,-285),(135,149.6))):
   box(f'empty_rail_{j}_{k}',I,x0,x1,-309,4,z,z+5)
 # Fan guard is visible circle in glass; dark static disc (not fan blades/grille specification).
 if far:box('fan_static_cue',D,-111,21,9.1,9.8,247,379)
 else:
  cyl('fan_static_cue',D,'y',8.8,9.8,313,-45,68,24 if near else 12)
  # Source photo shows a grid over the circular dark region. Density/diameter
  # are explicit visual estimates; bars are separate static indicators, not a real protective device.
  pitch=13 if near else 23
  for j in range(-4 if near else -2,5 if near else 3):
   d=j*pitch;l=sqrt(64*64-d*d)-1.8
   box(f'guard_vertical_{j}',I,-45+d-1.2,-45+d+1.2,7.5,8.2,313-l,313+l)
   box(f'guard_horizontal_{j}',I,-45-l,-45+l,6.6,7.3,313+d-1.2,313+d+1.2)
 # OFF display is a dark insert; exact button labels/no unproven numeric readouts.
 box('display_off',D,226,334,-351,-350.1,214,450)
 if not far:
  for j,z in enumerate((227,255,285,345,375,414)):
   for k,x in enumerate((242,280,318)):
    if j in (2,4) and k==1:continue
    cyl(f'control_mark_{j}_{k}',E,'y',-351.8,-351.2,z,x,4.5,8 if near else 4)
  for j,z in enumerate((325,396)):
   box(f'display_blank_{j}',D,237,323,-351.7,-351.2,z,z+14)
 # Lower visible right side louver represented by authored dark static strips (not airflow apertures).
 if far:
  box('right_lower_louver_far_cue',D,350.1,350.4,110,317,75,125)
 else:
  for j in range(18 if near else 9):
   y=110+12*j if near else 110+24*j
   box(f'right_lower_louver_{j}',D,350.1,350.4,y,y+3,75,125)
 # Far keeps all meaningful roles. Projected extents deliberately documented separately.
 return parts
