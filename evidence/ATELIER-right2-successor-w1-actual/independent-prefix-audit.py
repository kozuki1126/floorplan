import json,hashlib,pathlib,struct
p=pathlib.Path('/tmp/atelier-right2-successor-w1-v1-actual');r=json.load(open(p/'receipt.json'));s=json.load(open(p/'static-proof.json'));H=lambda b:hashlib.sha256(b).hexdigest()
assert H((p/'static-proof.json').read_bytes())==r['staticActualSHA'] and H((p/'successor-owners.npz').read_bytes())==r['maskSHA']
for i,f in enumerate(r['frames']):
 b=(p/f['file']).read_bytes();rb=(p/f['receiptFile']).read_bytes();assert H(b)==f['sha256'] and len(b)==f['bytes'] and struct.unpack('>II',b[16:24])==(320,180) and H(rb)==f['receiptSHA'] and json.loads(rb)=={k:v for k,v in f.items()if k not in ('receiptFile','receiptSHA')} and f['frame']==i and f['pose']==s['wideFrames'][i]['pose'] and f['ownerDigest']==s['wideFrames'][i]['ownerDigest'] and f['sourceImagesExact']and f['sourceFingerprintUnchanged']
assert r['sourceTriangleCount']==71516 and not r['checkoutIncluded'] and not r['hardCutIncluded'] and not r['productionPathActual'] and s['widePass'] and s['selectedCheckout'] is None
pre=r['preRenderInvariant']['allImageRows'];post=r['postRenderInvariant']['allImageRows'];assert len(pre['rows'])==39 and len(pre['materialImageLinks'])==55 and pre['rows']==[x for x in post['rows']if x['name']!='Render Result']and pre['materialImageLinks']==post['materialImageLinks'] and r['postRenderInvariant']['runtimeOnly']
print(json.dumps(dict(terminal=r['terminal'],verifiedFrames=len(r['frames']),frames=r['frames'],receiptSHA=H((p/'receipt.json').read_bytes())),indent=2))
