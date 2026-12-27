"""Authored source numeric reproduction only; no Blender. Float32 global-origin
determinant vs centered binary64 determinant of the same 36 exact marker cylinders."""
import numpy as np,math,json,pathlib
rows=[]
for lo,hi in [(-427.4,-427.2),(427.2,427.4)]:
 for y in(-245,225):
  for j in range(9):
   u0,v0,r,n=y,130+j*60,1.6,8
   vs=[(x,u0+r*math.cos(2*math.pi*i/n),v0+r*math.sin(2*math.pi*i/n))for x in(lo,hi) for i in range(n)]+[(lo,u0,v0),(hi,u0,v0)]
   f=[(i,(i+1)%n,(i+1)%n+n,i+n)for i in range(n)]+[(2*n,(i+1)%n,i)for i in range(n)]+[(2*n+1,i+n,(i+1)%n+n)for i in range(n)]
   p=np.array(vs,dtype=np.float32)*.001;stable=p.astype(float)-p.astype(float).mean(0)
   def calc(q):return math.fsum(float(np.dot(q[a],np.cross(q[b],q[c])))/6 for face in f for a,b,c in [(face[0],face[i],face[i+1])for i in range(1,len(face)-1)])
   old=calc(p);new=calc(stable);expected=.0002*.5*n*(.0016**2)*math.sin(2*math.pi/n)
   assert new>0 and abs(new-expected)/expected<.005
   rows.append({'xMm':[lo,hi],'yMm':y,'zMm':v0,'sourceGlobalFloat32VolumeM3':old,'sameVerticesLocalBinary64VolumeM3':new,'theoreticalVolumeM3':expected})
assert len(rows)==36 and any(r['sourceGlobalFloat32VolumeM3']<0 for r in rows)
out={'terminal':'STATIC_FLOAT32_CANCELLATION_REPRODUCTION_NOT_ACTUAL_BMESH','negativeGlobalFloat32':sum(r['sourceGlobalFloat32VolumeM3']<0 for r in rows),'allSameVerticesLocalPositive':36,'rows':rows,'limits':'Does not prove actual BMesh component orientation. Candidate stable audit must run fresh, stop on any nonpositive component; no sign flip.'}
pathlib.Path(__file__).with_name('static-numeric-receipt.json').write_text(json.dumps(out,indent=2)+'\n');print(out['terminal'],out['negativeGlobalFloat32'])
