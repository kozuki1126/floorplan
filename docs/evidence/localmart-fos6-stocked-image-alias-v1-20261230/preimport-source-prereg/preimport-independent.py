"""Independent exact image+actual process RSS comparison of stocked material B alias snapshots. No Blender."""
from pathlib import Path as P
import json,hashlib,struct,zlib,numpy as np
from PIL import Image
D=P('/tmp/fos6-stocked-alias-snapshot-v1');ROOT=P('/workspace/scratch/ccdb7c42ce26/fos6-stocked-preimport-alias-v1');H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest();J=lambda p:json.loads(P(p).read_bytes())
mrp=ROOT/'materialized-alias/receipt.json';m=J(mrp);assert m['terminal']=='MATERIALIZED_FOS6_STOCKED_ALIAS_SNAPSHOT_PENDING_FRESH_REOPEN'and m['postSaveExact']and m['sourceGeometryRolesMaterialSlotsRigCameraExact']and m['packedImageCountBefore']==345 and m['packedImageCountAfter']==16 and len(m['exactActualBlenderDecodeGroups'])==16
orig=P('/workspace/scratch/ccdb7c42ce26/fos6-carton-material-snapshot-v3/materialized-scene/fos6-204-carton-B-reference.blend');alias=ROOT/'materialized-alias/fos6-stocked-B-alias-only.blend';prior=orig.parent.parent/'actual-A0/receipt.json';assert H(prior)=='62a966a6608a4f6a251e335af07b6845e07c82e95e0ad57fb8dd6d31b45ea106' and J(prior)['resourceAtFreshOpen']['MemAvailableKiB']==4460428 and not J(prior)['frames']
assert H(orig)==m['originalSnapshotSHA'] and H(alias)==m['snapshot']['sha256']
rows={};raw={};ims={}
for arm in ('A0','B','A1'):
 p=ROOT/('render-'+arm)/'receipt.json';e=D/('preimport-external-memory-'+arm+'.json');r=J(p);o=J(e);on=arm=='B'
 assert r['terminal']=='CAPTURED_FOS6_STOCKED_ALIAS_ARM_PENDING_INDEPENDENT'and o['terminal']=='CAPTURED_FOS6_STOCKED_ALIAS_EXTERNAL_MEMORY_ARM_PENDING_INDEPENDENT'and o['exitCode']==0 and o['armReceiptSHA']==H(p)
 assert r['freshPostRenderExact']and r['sourceGeometryRolesRigCameraExact']and r['variantCartonBPreserved']and r['packedImageClosureExact']and r['canonicalFloatDecode16AllArms']and r['sourceOwnerSupportProofFromV3Materializer']and r['actualSupportFirstHitRepeated']is False
 assert r['sourcePackedImageCount']==(16 if on else 345)and r['shaderImageNodes']==516 and r['sourceMaterialSHA']==(m['aliasOnlySourceMaterialSHAExpected']if on else m['originalSourceMaterialSHA'])and r['snapshotSHA']==(H(alias)if on else H(orig))and r['aliasMaterializerReceiptSHA']==H(mrp)
 assert all(r[k]['MemAvailableKiB']>=4500000 for k in ('resourceGateAtFreshOpen','resourceGateBeforeRender'))and o['resourceBeforeLaunchKiB']>=4500000
 assert len(r['frames'])==1;f=p.parent/(arm+'.png');x=r['frames'][0];assert x['sha256']==H(f)and x['bytes']==f.stat().st_size;im=np.asarray(Image.open(f).convert('RGB'));assert im.shape==(360,640,3)
 assert o['rawLogSHA']==H(D/o['rawLog'])and o['renderPhaseSampleCount']>=20 and o['internalKernelMaxRSSKiB']==r['internalKernelMaxRSSKiB'] and o['sampleWholePeakRSSKiB']==max(q['VmRSSKiB']for q in o['samples']) and o['kernelObservedVmHWMKiB']==max(q['VmHWMKiB']for q in o['samples'])and o['renderPhaseSamplePeakKiB']==max(q['VmRSSKiB']for q in o['samples']if q['phase']=='RENDER')
 ims[arm]=im;raw[arm]=f.read_bytes();rows[arm]={'receiptSHA':H(p),'externalMemorySHA':H(e),'pngSHA':H(f),'decodedRGBSHA':hashlib.sha256(im.tobytes()).hexdigest(),'sourceGeometrySHA':r['staticSourceGeometrySHA'],'propGeometrySHA':r['propGeometrySHA'],'canonicalFloatDecodeSHA':r['canonicalFloatDecodeSHA'],'imageCount':r['sourcePackedImageCount'],'preRenderRSSKiB':r['resourceGateBeforeRender']['processRSSKiB'],'internalKernelMaxRSSKiB':o['internalKernelMaxRSSKiB'],'sampleWholePeakRSSKiB':o['sampleWholePeakRSSKiB'],'kernelObservedVmHWMKiB':o['kernelObservedVmHWMKiB'],'renderPhaseSamplePeakKiB':o['renderPhaseSamplePeakKiB'],'renderSeconds':x['seconds'],'elapsedS':o['elapsedS']}
for k in ('sourceGeometrySHA','propGeometrySHA','canonicalFloatDecodeSHA'):assert len({r[k]for r in rows.values()})==1
def chunks(b):
 assert b[:8]==b'\x89PNG\r\n\x1a\n';i=8;out=[]
 while i<len(b):
  n,k=struct.unpack_from('>I4s',b,i);d=b[i+8:i+8+n];crc=struct.unpack_from('>I',b,i+8+n)[0];assert len(d)==n and zlib.crc32(k+d)&0xffffffff==crc;out.append((k,d,crc));i+=12+n
 assert i==len(b)and out[-1][0]==b'IEND';return out
def compare(a,b):
 x,y=chunks(raw[a]),chunks(raw[b]);assert [q[0]for q in x]==[q[0]for q in y];allowed={'Date','RenderTime','cycles.ViewLayer.total_time','cycles.ViewLayer.render_time','cycles.ViewLayer.synchronization_time'};diff=[];other=True
 for q,w in zip(x,y):
  if q==w:continue
  k=q[1].split(b'\0',1)[0].decode(errors='replace');l=w[1].split(b'\0',1)[0].decode(errors='replace')
  if q[0]==w[0]==b'tEXt'and k==l and k in allowed:diff.append(k)
  else:other=False
 return {'decodedExact':bool(np.array_equal(ims[a],ims[b])),'IDATExact':all(q==w for q,w in zip(x,y)if q[0]==b'IDAT'),'nonVolatileExact':other,'rawExact':raw[a]==raw[b],'volatileMetadataDiffs':diff}
pix={'A0B':compare('A0','B'),'A0A1':compare('A0','A1')};pg=all(v[k]for v in pix.values()for k in ('decodedExact','IDATExact','nonVolatileExact'))
gates={}
for k in ('internalKernelMaxRSSKiB','sampleWholePeakRSSKiB','kernelObservedVmHWMKiB','renderPhaseSamplePeakKiB'):
 a0=min(rows['A0'][k],rows['A1'][k]);b=rows['B'][k];delta=a0-b;pc=100*delta/a0;gates[k]={'controlMinimumKiB':a0,'BKiB':b,'reductionKiB':delta,'reductionPercent':pc,'pass':delta>=20480 and pc>=5}
res={'terminal':'PASS_FOS6_STOCKED_ALIAS_RENDER_MEMORY_LOCAL_ONLY'if pg and all(v['pass']for v in gates.values())else'HOLD_FOS6_STOCKED_ALIAS_RENDER_MEMORY_LOCAL','scope':'One actual private fixed CPU1 stocked B scene only. Exact image alias vs original identical scene; no ordinary/native/public/GPU/video/whole quality admission. Historical bare FOS6 memory PASS and original current A0 resource HOLD retained.','materializerReceiptSHA':H(mrp),'originalA0ResourceHoldSHA':H(prior),'arms':rows,'exactPixelControls':pix,'pixelGate':pg,'memoryGates':gates,'actualImageDatablockReduction':True,'newAliasSnapshotBytes':alias.stat().st_size,'originalSnapshotBytes':orig.stat().st_size,'wholeVisualQualityAdmission':False}
p=D/'preimport-actual-independent.json';assert not p.exists();p.write_text(json.dumps(res,indent=2)+'\n');print(res['terminal'],flush=True);raise SystemExit(0 if res['terminal'].startswith('PASS')else 2)
