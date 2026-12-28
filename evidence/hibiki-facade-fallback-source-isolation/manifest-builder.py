"""Create fresh native-raw manifest only after actual synthetic isolation PASS. No rendering or source edits."""
import pathlib,sys,json,hashlib
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
a=sys.argv[1:];assert len(a)==1;out=P(a[0]);assert out==P('/tmp/hibiki-retail-1258-facade-fallback-isolation-native-raw.manifest.json')and not out.exists()
prior=P('/tmp/hibiki-retail-1258-memo-v2-native-raw-mutation-diagnostic.manifest.json').read_bytes();assert H(prior)=='79410fc5981a9b97a8808572f208d08f463f4ced4965b1d0d13c7b16e25b6895'
p=P('/tmp/hibiki-facade-fallback-isolation-synthetic/receipt.json');b=p.read_bytes();r=json.loads(b)
assert r['terminal']=='PASS_HIBIKI_FACADE_FALLBACK_SOURCE_ISOLATION_SYNTHETIC_ONLY' and r['sourceInventory']['sha256']=='0cf97960e1081dd14c012aa3f8a8ee84c0ec26b7cc81cccffbfc431e7de72f63' and r['exactA0BA1RawBytes'] and len(r['negatives'])==10 and len(r['arms'])==3
m=json.loads(prior);m.update(scope='hibiki-facade-fallback-isolation-native-raw-only',sourceRoot='/tmp/offline-cg-source-package-hibiki-facade-fallback-isolation-1258',sourceSha='0cf97960e1081dd14c012aa3f8a8ee84c0ec26b7cc81cccffbfc431e7de72f63',outputDir='/tmp/hibiki-retail-1258-facade-fallback-isolation-native-raw',workerSha='f9622d5dfd4064bd3e81de72ff49962ecdff2e91d7c4632e71e50deeabebee0d',configSha='62011ba5c447bd794730b4c7ff246d5b5c77d7627c15eb481465ef836d22e4b0',adapterSha='dc7f6f3528788fdefbedf6cefe278b505e0ef9c42cdea768bb4329f7e027f204',instrumentHoldReceiptSha='2ef788f62556c3daa2066f4e5286d4c9e20f435456f64669ad6038a63b7f3487',syntheticIsolationReceiptSha=H(b))
# All inherited syntheticScopes remain exact previous source proofs, not silently repinned.
raw=(json.dumps(m,ensure_ascii=False,indent=2,separators=(',',': '))+'\n').encode()
out.write_bytes(raw);print(H(raw))
