#!/usr/bin/env python3
"""Read-only exact MUGI B64 albedo guide crop diagnosis. ZIP scanline blocks only, no render/filter/clamp."""
import pathlib,struct,zlib,json,hashlib,collections,math
import numpy as np
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
D=P('/tmp/mugi-xfx-B64-guide-actual');exr=D/'guide/albedo-0001.exr'
badFile=P('/tmp/mugi-xfx-crop-convergence-v2-prereg/invalid-albedo-pixels.json')
rayFile=P('/tmp/mugi-xfx-crop-convergence-v2-actual/source-ray-pixels.json')
raw=exr.read_bytes();assert H(raw)=='a00087f5a99862ead5848ebdc3682aeaa07527ad13edab6c83957ec18b556f64'
guide=json.loads((D/'guide-range.json').read_text());bad=json.loads(badFile.read_text());rays=json.loads(rayFile.read_text())
assert guide['terminal']=='HOLD_MUGI_XFX12_B64_TRUE_GUIDE_RANGE' and guide['guide']['albedo']['outOfRangePixels']==233
assert bad['sourceAlbedoSHA']==H(raw);expected={tuple(x)for x in bad['pixelsTopDownXY']};assert len(expected)==233
assert struct.unpack_from('<II',raw)==(20000630,2)
def zstr(i):
 p=raw.index(b'\0',i);return raw[i:p].decode('ascii'),p+1
attributes={};p=8
while raw[p]!=0:
 name,p=zstr(p);kind,p=zstr(p);n=struct.unpack_from('<I',raw,p)[0];p+=4;attributes[name]=(kind,raw[p:p+n]);p+=n
p+=1
assert attributes['compression']==('compression',b'\x03')
assert struct.unpack('<iiii',attributes['dataWindow'][1])==(0,0,959,539)
a=attributes['channels'][1];channels=[];k=0
while a[k]!=0:
 n=a.index(b'\0',k);name=a[k:n].decode();typ,lin,x,y=struct.unpack_from('<iB3xii',a,n+1);assert (typ,lin,x,y)==(2,0,1,1);channels.append(name);k=n+17
assert channels==['B','G','R']
W,Ht=960,540;blocks=(Ht+15)//16;offsets=struct.unpack_from('<'+'Q'*blocks,raw,p)
# Only exact pre-existing glass ROI source rows y155..189, i.e. 3 ZIP blocks.
range_y=range(155,190);rows={};decodedBlocks=[]
for bi in sorted({y//16 for y in range_y}):
 off=offsets[bi];start,n=struct.unpack_from('<ii',raw,off);assert start==bi*16
 count=min(16,Ht-start);b=raw[off+8:off+8+n];required=count*W*3*4
 if n==required:out=b
 else:
  z=zlib.decompress(b);assert len(z)==required
  pred=np.frombuffer(z,dtype=np.uint8).astype(np.int64)
  pred[1:]-=128
  dec=np.cumsum(pred,dtype=np.int64).astype(np.uint8)
  out=np.empty(required,dtype=np.uint8);half=(required+1)//2;out[::2]=dec[:half];out[1::2]=dec[half:]
  out=out.tobytes()
 v=np.frombuffer(out,dtype='<f4').reshape(count,3,W).transpose(0,2,1)[:,:,::-1]
 for y in range(start,start+count):
  if y in range_y:rows[y]=v[y-start,240:360,:].copy()
 decodedBlocks.append({'block':bi,'startY':start,'compressedBytes':n,'decodedBytes':required})
assert len(rows)==35
crop=np.stack([rows[y]for y in range_y]);assert crop.shape==(35,120,3)and np.isfinite(crop).all()
invalid=(crop>1)|(crop<0)
found={(int(x)+240,int(y)+155)for y,x in np.argwhere(invalid.any(2))}
assert found==expected and int(invalid.sum())==696 and abs(float(crop.max())-guide['guide']['albedo']['max'])<1e-7
rayrows=rays['regions']['glass']['pixels'];raymap={(r[0],r[1]):tuple(r[2:])for r in rayrows};assert len(raymap)==4200
for r in rays['historicInvalidAlbedoPixels']:assert tuple(r[2:])==raymap[tuple(r[:2])] and tuple(r[:2]) in found
def stats(vals):
 a=np.array(vals,dtype=np.float64);return {'count':len(a),'min':float(a.min()),'median':float(np.median(a)),'p95':float(np.percentile(a,95)),'max':float(a.max())}
invalidRgb=np.array([crop[y-155,x-240]for x,y in sorted(found)],dtype=np.float64)
byMesh={}
for own in sorted(set(raymap.values())):
 coords=[q for q,v in raymap.items()if v==own];n=sum(q in found for q in coords)
 if n or own[0]=='registered-window':
  vals=np.array([crop[y-155,x-240]for x,y in coords],dtype=np.float64);valid=vals[(vals<=1).all(1)&(vals>=0).all(1)]
  byMesh['|'.join(own)]={'total':len(coords),'invalidPixels':n,'fraction':n/len(coords),'validRGBMaxStats':stats(valid.max(1)) if len(valid) else None}
perRow={}
for y in sorted({y for x,y in found}):
 coords=[q for q in found if q[1]==y];pool=[q for q,v in raymap.items()if q[1]==y and v[2]=='Mesh_815']
 perRow[str(y)]={'invalid':len(coords),'mesh815':len(pool),'invalidFraction':len(coords)/len(pool)if pool else None}
# Matched first-hit node only, same historical 64spp accumulation. No per-sample ray/event telemetry exists.
mcoords=[q for q,v in raymap.items()if v[2]=='Mesh_815'and q not in found];valid815=np.array([crop[y-155,x-240]for x,y in mcoords],dtype=np.float64)
high=sorted([(float(crop[y-155,x-240].max()),x,y,[float(v)for v in crop[y-155,x-240]])for x,y in found],reverse=True)[:10]
source=P('/tmp/mugi-xfx-reference-actual/B/cg-passive.glb').read_bytes();assert H(source)=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6';jsize=struct.unpack_from('<I',source,12)[0];gj=json.loads(source[20:20+jsize])
assert gj['nodes'][836]['extras']['selectableId']=='opening-fictional-bakery-mugi-20261227-production-view'
materialInfo={}
for node,mesh,mat in ((837,815,200),(841,819,201)):
 assert gj['nodes'][node]['mesh']==mesh and node in gj['nodes'][836]['children']
 assert {p['material']for p in gj['meshes'][mesh]['primitives']}=={mat}
 materialInfo[str(mesh)]={'rawNode':node,'rawMaterialIndex':mat,'material':gj['materials'][mat]}
receipt={'terminal':'MUGI_TRUE_GUIDE_CROP_VALUE_OWNER_ASSOCIATION_DIAGNOSTIC_ONLY','sourceAlbedoSHA':H(raw),'sourceGuideRangeSHA':H((D/'guide-range.json').read_bytes()),'sourceInvalidPixelsSHA':H(badFile.read_bytes()),'sourceRayPixelReceiptSHA':H(rayFile.read_bytes()),'decodedBlocks':decodedBlocks,'ROI':[240,155,360,190],'allHistoricalInvalidCoordinatesExact':True,'invalidComponents':int(invalid.sum()),'invalidRGBChannelsAbove1':dict(zip(('R','G','B'),map(int,(invalidRgb>1).sum(0)))),'invalidPixelsComponentCountHistogram':dict(collections.Counter(map(int,(invalidRgb>1).sum(1)))),'invalidRGBMaxStats':stats(invalidRgb.max(1)),'invalidRGBSpreadStats':stats(invalidRgb.max(1)-invalidRgb.min(1)),'invalidChannelRatiosRtoB':stats(invalidRgb[:,0]/invalidRgb[:,2]),'invalidChannelRatiosGtoB':stats(invalidRgb[:,1]/invalidRgb[:,2]),'exactRawSourceMaterialAssociation':materialInfo,'validSameMesh815MaxStats':stats(valid815.max(1)),'invalidByActualFirstHit':byMesh,'invalidPerRow':perRow,'largest10ExactRGB':high,'perSampleEventsUnavailable':True,'onlyAveragedGuideData':True,'noSourceOrPixelModification':True,'noFilterNoClamp':True,'causeNotEstablished':True}
print(json.dumps(receipt,indent=2))
