import pathlib,json,hashlib,struct,base64,copy
import numpy as np
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest();p=P('/tmp/atelier-right2-successor-b2-v1-pilot-actual');rb=(p/'receipt.json').read_bytes();r=json.loads(rb)
assert r['terminal']in ('B2_NATIVE_PILOT_CAPTURE_IN_PROGRESS','CAPTURED_ALL_10_B2_NATIVE_PILOT_FRAMES_PENDING_INDEPENDENT_ENCODE_AND_VISUAL_REVIEW')and r['prereg']=='3e2f5aa67832ad1768d0b0d28cd51923fb455247'and r['expectedFrameCount']==10 and r['fps']==4 and r['durationSeconds']==2.5 and r['resolution']==[320,180]and r['samples']==32 and r['seed']==17 and r['CPUThreads']==1 and r['silent']and r['noInterpolation']and r['noDenoise']and r['noAdaptive']and r['sourceTriangles']==71516 and not r['nativeMutation']and not r['checkoutIncluded']and not r['hardCutIncluded']and not r['productionPathActual']and not r['physicalSupportAdmission']and not r['qualityAdmission']and not r['videoAdmission']and not r['wholeVisualAdmission']
s0=(p/'b2-static-proof.json').read_bytes();s=json.loads(s0);assert H(s0)==r['acceptedStaticSHA']=='7792af6f83c9b630281cf654b50639ae1112c4571e82b4f0f9644f95b03d0016' and s['terminal']=='PASS_B2_ORIGINAL_RIGHT2_ACTUAL_STATIC_ONLY'and s['triangles']==71516 and s['bodyPass']and s['productionProjectionPass']and s['diagnosticPass']and len(s['diagnostic'])==10
l0=(p/'b2-static-owners.npz').read_bytes();assert H(l0)==r['staticMaskSHA']==s['maskSHA256']=='cd53192038f957f729ccf8e774b5831981395813ff2bba57fc41e65420fd9107'and l0==base64.b64decode(s['maskBase64'],validate=True)
with np.load(p/'b2-static-owners.npz',allow_pickle=False)as z:ms=z['owner'];roles=list(z['roles'])
assert ms.shape==(10,180,320)and len(roles)==90 and not np.any(ms==0)
def can(o):return json.dumps(o,ensure_ascii=False,separators=(',',':'),sort_keys=True,allow_nan=False).encode()
def roster(x):
 q=x['sourceInvariant']['allImageRows'];rows=q['rows'];links=q['materialImageLinks'];ip={v['name']:v['pointer']for v in rows}
 assert len(rows)==len(ip)==len(set(ip.values()))==39 and all(type(x)is int and x>0 for x in ip.values())and len(links)==55 and len({tuple(x[:3])for x in links})==55 and all(len(x)==4 and x[2]in ip and x[3]==ip[x[2]]for x in links)
 return ip,[{k:y for k,y in x.items()if k!='pointer'}for x in rows],[x[:3]for x in links]
op,orows,olinks=roster(s)
for name,sha in [('prior-pointer-diagnosis.json',r['priorPointerDiagSHA']),('current-pointer-proof.json',r['currentPointerProofSHA'])]:
 b=(p/name).read_bytes();assert H(b)==sha
 if name.startswith('prior'):assert sha=='d9321c304555e47a7905e9f19a0f535709a7b83645e10f6c0309263486bef6a7'
 d=json.loads(b);assert d['terminal']=='PASS_B2_POINTER_BIJECTION_JSON_SERIALIZATION_ONLY'and d['acceptedStaticSHA']==H(s0)and d['completeCanonicalSemanticEqual']and d['allOriginalGatesPass']and d['originalMaskExact']and d['rawChangesOnlyImagePointers']and d['tupleListOnly']and d['pointerBijectionCount']==39 and not d['semanticDiffs']
 cur=d['actualRawRecomputed'];ip,rows,links=roster(cur);assert set(ip)==set(op)and rows==orows and links==olinks
 mp={ip[k]:op[k]for k in op};assert len(mp)==len(set(mp.values()))==39 and d['explicitImagePointerMap']==[dict(image=k,current=ip[k],accepted=op[k])for k in sorted(op)]
 eq=copy.deepcopy(cur);rr=eq['sourceInvariant']['allImageRows'];rr['rows']=[dict(x,pointer=mp[x['pointer']])for x in rr['rows']];rr['materialImageLinks']=[x[:3]+[mp[x[3]]]for x in rr['materialImageLinks']]
 assert can(eq)==can(s)and H(can(eq))==d['canonicalCurrentRemappedSHA']==d['canonicalAcceptedSHA']==r['canonicalSemanticSourceSHA']=='48951e1154206eebe98909d6b9c88cebbd54e6845fe524f685b628a105dc1066'and H(can(cur))==d['canonicalCurrentSHA']and cur['maskBase64']==s['maskBase64']
 if name.startswith('current'):assert cur['sourceInvariant']==r['preRenderInvariant']
for i,f in enumerate(r['frames']):
 d=s['diagnostic'][i];b=(p/f['file']).read_bytes();fr=(p/f['receiptFile']).read_bytes()
 assert f['frame']==i and f['file']==f'frame-{i:06d}.png'and f['receiptFile']==f'frame-{i:06d}.receipt.json'and f['pose']==d['pose']and f['pose']['timeSeconds']==i/4 and f['quaternion']==d['quaternion']and f['ownerDigest']==d['ownerDigest']==H(ms[i].tobytes())and f['denseCounts']==d['denseCounts']and f['gridCounts']==d['gridCounts']and f['acceptedStaticSHA']==r['acceptedStaticSHA']and f['currentPointerProofSHA']==r['currentPointerProofSHA']and f['sourceImagesExact']and f['sourceFingerprintUnchanged']and not f['visualQualityAdmission']
 assert H(b)==f['sha256']and len(b)==f['bytes']and b[:8]==b'\x89PNG\r\n\x1a\n'and struct.unpack('>II',b[16:24])==(320,180)and H(fr)==f['receiptSHA']and json.loads(fr)=={k:v for k,v in f.items()if k not in ('receiptFile','receiptSHA')}
pre=r['preRenderInvariant']['allImageRows'];assert len(pre['rows'])==39 and len(pre['materialImageLinks'])==55 and r['preRenderInvariant']['sourceImagesExact']
if r['frames']:
 post=r['postRenderInvariant']['allImageRows'];assert pre['rows']==[x for x in post['rows']if x['name']!='Render Result']and pre['materialImageLinks']==post['materialImageLinks']and r['postRenderInvariant']['sourceImagesExact']and r['postRenderInvariant']['runtimeOnly']
assert len({f['sha256']for f in r['frames']})==len(r['frames'])
if r['terminal']=='CAPTURED_ALL_10_B2_NATIVE_PILOT_FRAMES_PENDING_INDEPENDENT_ENCODE_AND_VISUAL_REVIEW':assert len(r['frames'])==10
print(json.dumps(dict(terminal=r['terminal'],verifiedFrames=len(r['frames']),frames=r['frames'],receiptSHA=H(rb),currentPointerProofSHA=r['currentPointerProofSHA'],acceptedStaticSHA=r['acceptedStaticSHA'],canonicalSemanticSourceSHA=r['canonicalSemanticSourceSHA']),indent=2))

