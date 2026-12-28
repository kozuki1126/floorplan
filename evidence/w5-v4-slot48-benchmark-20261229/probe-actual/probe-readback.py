"""Read-only actual probe verification and optional local permit proposal; never execute renderer."""
import argparse,collections,hashlib,json,pathlib,struct,sys,tarfile,zipfile,io
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
D=P('/tmp/w5-v4-slot48-probe-actual');R=P('/tmp/w5-v4-slot48-benchmark-source');PRE=P('/tmp/w5-v4-slot48-benchmark-probe-2045.log')
RP='c6a68f9015386a9a0118d04a2599c132c8814378d4c3e49422a855dfe9c045ed'
MP='afbdc3422195a8ce2d3bff4a2ebd2a1b311168c51b367ec4e774a129ba18ee59'
GP='c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09'
AP='4731388b5216fdbea6ecd4a4b6afc2e5ccc48efc6c9e7953c5bd1e3b94ee83d7'
TAR='c4185a159ab8916833ec63d7902901ece5c2d66524a837e86778735fa71525df'
def need(v,c):
 if not v:raise ValueError(c)
def main():
 a=argparse.ArgumentParser();a.add_argument('mode',choices=['audit','permit']);x=a.parse_args()
 rb=(D/'receipt.json').read_bytes();mb=(D/'owner-mask-i16le.bin').read_bytes();gb=(D/'source-from-package.glb').read_bytes()
 need(H(rb)==RP and H(mb)==MP and H(gb)==GP,'actual-probe-pins');r=json.loads(rb)
 need(r['terminal']=='PASS_PRIVATE_V4_SLOT48_ACTUAL_SOURCE_PROBE_ONLY'and r['slot']['slot']['index']==48 and r['configurationSha256']=='ff62cd6487eb915ebf5bcefb5f56452e701908dcfe2284362804048363857e27','actual-slot')
 need(all(r[k]is False for k in ('rendererAdmission','packageAdmission','videoAdmission','qualityAdmission','browserAdmission')),'no-admission')
 o=r['owner'];names=o['ownerNames'];c=collections.Counter(v for v, in struct.iter_unpack('<h',mb))
 need(len(mb)==2*720*1280 and sum(c.values())==921600 and min(c)>=0 and max(c)<len(names),'owner-mask-size')
 need(all(c[names.index(k)]==v and v>=1600 for k,v in o['subjectPixels'].items())and len(o['subjectPixels'])==3 and o['near5']==[True]*5 and o['nearEyeM']>=.23,'source-owner')
 tar=P('/tmp/w5-real-native-1301-private-actual.tar.gz');need(H(tar.read_bytes())==TAR,'prior-durable-archive')
 with tarfile.open(tar,'r:gz')as t: zb=t.extractfile('offline-cg-result-mugi-current1255-w5-1301-private/worker/private-w5-diagnostic-only.zip').read()
 need(H(zb)==AP,'exact-archive-package')
 with zipfile.ZipFile(io.BytesIO(zb))as z:need(z.read('scene.cg.glb')==gb,'exact-archive-source-alias')
 hh=H((R/'actual.py').read_bytes());need(hh=='e2fbc73b7e7d3acefe68f446d3a81b6a3bb75afd247c40c964782612f86f40ed','driver-pin')
 permit={'schema':'floorplan-private-v4-one-frame-local-permit-v1','action':'capture-one-private-benchmark-not-ledger','jobFingerprintSha256':r['jobFingerprintSha256'],'frameManifestSha256':r['frameManifestSha256'],'frameIdentitySha256':r['frameIdentitySha256'],'probeSha256':RP,'driverSha256':hh,'blenderBinarySha256':r['blenderBinarySha256'],'configurationSha256':r['configurationSha256']}
 if x.mode=='permit':print(json.dumps(permit,sort_keys=True,separators=(',',':')));return
 print(json.dumps({'terminal':'PASS_READONLY_SLOT48_PROBE_OWNER_AND_PACKAGE_EXACT','receiptSha256':RP,'geometryRays':sum(c.values()),'subjectPixels':o['subjectPixels'],'ownerMaskSha256':MP,'sceneSha256':GP,'packageSha256':AP,'priorDurableTarSha256':TAR,'priorArchiveGitManifest':'24c42b3627bff232dfc8de6c7c783e65994a060d','sourceAlias':'byte-exact scene.cg.glb from actual durable archived W5 ZIP','rootProbeLogSha256':H(PRE.read_bytes()),'configurationSha256':r['configurationSha256'],'sourceGraphSha256':r['sourceGraphSha256'],'rendererAdmission':False,'videoAdmission':False,'qualityAdmission':False,'renderedFrameCount':None,'permitNotIssued':True},sort_keys=True,indent=2))
if __name__=='__main__':main()
