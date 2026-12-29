import sys,pathlib,hashlib,json
P=pathlib.Path
base=P('/tmp/atelier-facility-xfx6-cg-source-v1/render.py')
b=base.read_bytes()
assert hashlib.sha256(b).hexdigest()=='e5312fdce5c4ad53dbfe9abff7c620e28f00c3e8c13bfac4c4b6e3a4245c1c97'
s=b.decode().split("  sh=next(x for x in old['cameraProof']")[0]
# Do not write any file. Retain all exact source/import gates.
s=s.replace("need(not OUT.exists(),'fresh actual output');OUT.mkdir();r=", "r=")
s=s.replace(";rec(r)","")
tail=r'''  cuts=[('A3',(-.95,-3.95,5.82),(-2.4,-.8,5.05),35),('C1',(.8,-4.55,5.82),(2.75,-3.15,5.10),35)]
  result=[]
  for ident,xyz,aim,lens in cuts:
   e=Vector(xyz);f=(Vector(aim)-e).normalized();q=f.to_track_quat('-Z','Y');right=q@Vector((1,0,0));up=q@Vector((0,1,0));rays=[]
   ndcs=[(float(x),float(y),'grid')for y in np.linspace(-.95,.95,17)for x in np.linspace(-.95,.95,31)]
   ndcs += [(x,y,'corner')for x in (-1.,1.)for y in(-1.,1.)]
   for x,y,kind in ndcs:
    actual=src.hit(t,e,f+right*x*36/(2*lens)+up*y*20.25/(2*lens))
    rays.append(dict(ndc=[x,y],kind=kind,actual=actual))
   result.append(dict(id=ident,position=xyz,aim=aim,lens=lens,rays=rays))
  p0=np.array(cuts[0][1]);p1=np.array(cuts[1][1]);length=float(np.linalg.norm(p1-p0));count=math.ceil(length/.05);positions=[]
  for k in range(count+1):
   p=p0+(p1-p0)*k/count;e=Vector(p)
   down=src.hit(t,e,Vector((0,0,-1)));up=src.hit(t,e,Vector((0,0,1)))
   nearest=[]
   for h in np.linspace(.35,1.82,31):
    hit=t[0].find_nearest(Vector((e.x,e.y,4.2+float(h))))
    need(hit[0]is not None,'actual nearest body witness')
    nearest.append(float(hit[3]))
   positions.append(dict(point=p.tolist(),down=down,up=up,minBodyNearest=min(nearest)))
  need(base.digest(native)==fp and base.digest(allgeo)==fullfp,'source geometry unchanged')
  print('DIAGNOSTIC_JSON='+json.dumps({'terminal':'MEASURED_ONLY_NO_ADMISSION','v6SourceBlob':'f252b26804131b9bd30b03c065dd97280e6a78b1','nativeTriangles':tree[3],'presentationTriangles':t[3],'nativeFingerprint':fp,'allGeoFingerprint':fullfp,'cuts':result,'path':positions,'frames':0,'nativeMutation':False,'videoAdmission':False},ensure_ascii=False,separators=(',',':')))
 except Exception as e:
  import traceback;traceback.print_exc();return 2
 return 0
if __name__=='__main__':raise SystemExit(main())
'''
assert "OUT.mkdir()" not in s and "rec(r)" not in s[s.index("def main"):]+tail
exec(compile(s+tail,str(base)+':route-v6-instrument','exec'),{'__name__':'__main__','__file__':str(base)})
