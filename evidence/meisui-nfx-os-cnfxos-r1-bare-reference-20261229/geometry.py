"""MEISUI NFX-OS bare-unit reference from CNFXOS R1. Millimetres.
No clamp/hanger, no actual outlet/inlet threads or flow-path, no mounting. Source official bare diameter
and port height/center geometry only; profile, port diameters, blind bore are visual inferences.
"""
from math import sin, cos, pi
ASSET='meisui-nfx-os-cnfxos-r1-bare-unit-reference-UNADOPTED'
SPECS={'near':64,'mid':32,'far':16}
MATS={'NFX_OS_body_silver_proxy':((.55,.59,.61,1),.78,.32),'NFX_OS_cap_silver_proxy':((.56,.59,.61,1),.76,.37),'NFX_OS_symbolic_socket_proxy':((.37,.40,.43,1),.77,.35)}
# Exterior source reference lathe profiles from drawing-relative geometry; only Ø104/415/27 known.
def lathe(cx,cy,profile,n):
 v=[(cx+r*cos(2*pi*i/n),cy+r*sin(2*pi*i/n),z)for r,z in profile for i in range(n)]
 f=[]
 for k in range(len(profile)-1):
  for i in range(n):
   j=(i+1)%n;f.append((k*n+i,k*n+j,(k+1)*n+j,(k+1)*n+i))
 # Explicit triangle fans for planar caps; avoids zero tessellation.
 v.append((cx,cy,profile[0][1]));start=len(v)-1;v.append((cx,cy,profile[-1][1]));end=len(v)-1
 for i in range(n):
  j=(i+1)%n;f.extend([(start,j,i),(end,(len(profile)-1)*n+i,(len(profile)-1)*n+j)])
 return v,f
def socket(cx,cy,n):
 # Blind symbolic socket: top mouth open, closed solid pocket floor, no connection bore.
 profile=[(10,388),(10,415),(6.5,415),(6.5,408)]
 return lathe(cx,cy,profile,n)
def geometry(lod):
 n=SPECS[lod];parts=[]
 def part(role,mat,geom):
  v,f=geom;parts.append(dict(role=role,mat=mat,v=v,f=f))
 part('bare_cylindrical_body_profile','NFX_OS_body_silver_proxy',lathe(0,0,[(43,0),(48,2),(51,7),(52,14),(52,341),(51,346)],n))
 part('bare_upper_cap_profile','NFX_OS_cap_silver_proxy',lathe(0,0,[(51,346.05),(52,351),(52,373),(49.5,383),(47,388)],n))
 part('OUT_symbolic_G1_2_unthreaded','NFX_OS_symbolic_socket_proxy',socket(0,0,n))
 part('IN_symbolic_G1_2_unthreaded','NFX_OS_symbolic_socket_proxy',socket(35,0,n))
 return parts
