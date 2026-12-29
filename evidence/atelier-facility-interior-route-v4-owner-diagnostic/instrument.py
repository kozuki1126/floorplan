import sys,pathlib,hashlib,json
P=pathlib.Path
base=P('/tmp/atelier-facility-xfx6-cg-source-v1/render.py')
b=base.read_bytes()
assert hashlib.sha256(b).hexdigest()=='e5312fdce5c4ad53dbfe9abff7c620e28f00c3e8c13bfac4c4b6e3a4245c1c97'
old=P('/tmp/atelier-facility-interior-route-v4-preview-actual/receipt.json')
assert hashlib.sha256(old.read_bytes()).hexdigest()=='f34f8c2abf08ba7737ce52e6de0c9b424b2e1a58f0941f5a66d14fcc58242a2a'
s=b.decode().split("  sh=next(x for x in old['cameraProof']")[0]
# Do not write any file. Retain all exact source/import gates.
s=s.replace("need(not OUT.exists(),'fresh actual output');OUT.mkdir();r=", "r=")
s=s.replace(";rec(r)","")
tail=r'''  import struct
  rb=P('/tmp/atelier-facility-interior-route-v4/actual.json').read_bytes()
  need(hashlib.sha1(b'blob '+str(len(rb)).encode()+b'\0'+rb).hexdigest()=='049dc255325ebfebe7a68ef3a1d1d9745bf69048','route pin')
  route=json.loads(rb)
  rawb=GLB.read_bytes();n=struct.unpack_from('<I',rawb,12)[0];jg=json.loads(rawb[20:20+n]);owners={x.get('name'):x.get('extras',{}).get('selectableId',x.get('name')) for x in jg['nodes'] if x.get('name')}
  result=[]
  for row in route['views']:
   e=Vector(row['position']);f=(Vector(row['aim'])-e).normalized();q=f.to_track_quat('-Z','Y');right=q@Vector((1,0,0));up=q@Vector((0,1,0))
   for ray in row['rays']:
    x,y=ray['ndc'];dr=f+right*x*36/48+up*y*20.25/48
    actual=src.hit(t,e,dr);old=ray['hit'];expect=owners.get(old['role'],old['role'])
    result.append({'arc':row['arc'],'ndc':[x,y],'expected':expect,'raw':old,'actual':actual,'ownerExact':bool(actual and actual['owner']==expect),'distanceErrorM':None if actual is None else abs(actual['distanceM']-old['distance'])})
  need(base.digest(native)==fp and base.digest(allgeo)==fullfp,'source geometry unchanged')
  print('DIAGNOSTIC_JSON='+json.dumps({'terminal':'MEASURED_ONLY_NO_ADMISSION','oldHoldSHA256':'f34f8c2abf08ba7737ce52e6de0c9b424b2e1a58f0941f5a66d14fcc58242a2a','routeBlob':'049dc255325ebfebe7a68ef3a1d1d9745bf69048','nativeTriangles':tree[3],'presentationTriangles':t[3],'nativeFingerprint':fp,'allGeoFingerprint':fullfp,'views':result,'frameCount':0,'nativeMutation':False,'videoAdmission':False},ensure_ascii=False,separators=(',',':')))
 except Exception as e:
  import traceback;traceback.print_exc();return 2
 return 0
if __name__=='__main__':raise SystemExit(main())
'''
assert "OUT.mkdir()" not in s and "rec(r)" not in s[s.index("def main"):]+tail
exec(compile(s+tail,str(base)+':route-v4-diagnostic','exec'),{'__name__':'__main__','__file__':str(base)})
