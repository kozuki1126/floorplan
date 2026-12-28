"""Independent non-Blender readback; never create frame/producer receipts."""
import argparse,json,pathlib,struct,sys
P=pathlib.Path;sys.path.insert(0,'/tmp/w5-default-off-1303-private-stage/scripts')
import walkthrough_frame_ledger_v1 as l
H=lambda p:l.hashed(l.safe_read(p,128*1024*1024))
def need(v,c):
 if not v:raise ValueError(c)
ap=argparse.ArgumentParser();ap.add_argument('probe',type=P);ap.add_argument('probe_sha');ap.add_argument('render',type=P);ap.add_argument('render_sha');ap.add_argument('permit',type=P);ap.add_argument('permit_sha');a=ap.parse_args()
p=json.loads(l.safe_read(a.probe,l.RECEIPT_MAX));r=json.loads(l.safe_read(a.render,l.RECEIPT_MAX));q=json.loads(l.safe_read(a.permit,l.RECEIPT_MAX))
need(H(a.probe)==a.probe_sha and H(a.render)==a.render_sha and H(a.permit)==a.permit_sha,'pinned-receipts')
need(p['terminal']=='PASS_PRIVATE_V4_SLOT48_ACTUAL_SOURCE_PROBE_ONLY'and r['terminal']=='CAPTURED_PRIVATE_V4_SLOT48_BENCHMARK_PENDING_INDEPENDENT_REVIEW'and r['probeSha256']==a.probe_sha and r['permitSha256']==a.permit_sha,'actual-terminal')
need(q['probeSha256']==a.probe_sha and q['configurationSha256']==r['configurationSha256'] and q['frameIdentitySha256']==r['frameIdentitySha256'],'permit-link')
need(all(p[k]==r[k]for k in ('jobFingerprintSha256','frameManifestSha256','frameIdentitySha256','sourceSha256','blenderVersion','blenderBinarySha256','historical640Meta','sourceGraphSha256','owner','configuration','configurationSha256','slot')),'replayed-proof')
need(r['jobFingerprintSha256']=='be74d646267d295da4d061410413b301d676fa14a8a7892b0332583aa48ff5fd'and r['frameManifestSha256']=='37db3985894b88eee0c1b15fea0fdaea192dccf515aa721af3499737e500190c'and r['frameIdentitySha256']=='8e4f46e06c2f15baf59a83df851e4bfba58aa0148261717536419c99ee15f14f','job-identities')
f=r['slot'];need(l.hashed(l.canonical(f['pose']))==f['poseSha256'] and l.hashed(l.canonical({'jobFingerprintSha256':r['jobFingerprintSha256'],'slot':f['slot'],'poseSha256':f['poseSha256']}))==r['frameIdentitySha256'],'slot-hash')
need(l.hashed(l.canonical(r['configuration']))==r['configurationSha256'],'configuration-hash')
for key in ('rendererAdmission','packageAdmission','videoAdmission','qualityAdmission','browserAdmission'):need(p[key]is r[key]is False,'no-admissions')
mp=l.safe_read(a.probe.parent/'owner-mask-i16le.bin',2*1280*720);mr=l.safe_read(a.render.parent/'owner-mask-i16le.bin',2*1280*720)
need(mp==mr and len(mp)==2*1280*720 and l.hashed(mp)==r['owner']['maskSha256'],'owner-bytes')
owner=r['owner'];names=owner['ownerNames'];counts=[0]*len(names)
for v, in struct.iter_unpack('<h',mr):need(0<=v<len(names),'owner-index');counts[v]+=1
need(all(counts[names.index(k)]==n and n>=1600 for k,n in owner['subjectPixels'].items())and len(owner['subjectPixels'])==3 and sum(counts)==921600,'owner-counts')
need(owner['nearEyeM']>=.23 and owner['near5']==[True]*5 and owner['triangles']==102162,'near-geometry')
need(H(a.probe.parent/'source-from-package.glb')==H(a.render.parent/'source-from-package.glb')==r['sourceSha256']=='c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09','source-bytes')
need(r['candidate']['path']=='candidate-slot-000048.png','private-capture-name')
png=l.safe_read(a.render.parent/r['candidate']['path'],l.PNG_MAX);st=l.png_structure(png,1280,720);need(r['candidate']=={'path':'candidate-slot-000048.png',**st},'png-exact')
print(json.dumps({'terminal':'PASS_PRIVATE_V4_SLOT48_CAPTURE_STRUCTURE_ONLY_VISUAL_AND_LEDGER_BLOCKED','jobFingerprintSha256':r['jobFingerprintSha256'],'frameIdentitySha256':r['frameIdentitySha256'],'configurationSha256':r['configurationSha256'],'png':st,'ownerCounts':owner['subjectPixels'],'elapsedSec':r['elapsedSec'],'renderedFrameCount':None,'visualReview':'PENDING','ledgerProducerReceiptEmitted':False,'ledgerFrameReceiptEmitted':False,'rendererAdmission':False,'packageAdmission':False,'videoAdmission':False,'qualityAdmission':False,'browserAdmission':False,'audio':'none','video':'none'},ensure_ascii=False,sort_keys=True))
