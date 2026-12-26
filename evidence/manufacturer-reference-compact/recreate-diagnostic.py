"""Recover the isolated condition exclusion fixture from the exact prior SAR loaded input."""
import json,hashlib,sys
from pathlib import Path
src,dest=map(Path,sys.argv[1:3]);assert not dest.exists()
assert hashlib.sha256(src.read_bytes()).hexdigest()=='70f9c2aad4bb54dfb5b64cb143df36355c340cf250d20fca8bbe512896fcee0e'
d=json.loads(src.read_text())
a=[f for f in d['fixtures']if f.get('assetPresetId')=='panasonic-sar-es90fu-four-side-open-island-reference']
assert len(a)==2 and a[0]['depth']==a[1]['depth']==.87 and a[0]['phase']==a[1]['phase']=='new'
assert a[0]['id']=='fixture-mini-super-sar-es90fu-island-trial-deli-sar-es90fu-1' and a[1]['id']=='fixture-mini-super-sar-es90fu-island-trial-deli-sar-es90fu-2'
a[0]['phase']='existing';a[1]['depth']=.871
raw=(json.dumps(d,ensure_ascii=False,sort_keys=True,separators=(',',':'))+'\n').encode()
assert hashlib.sha256(raw).hexdigest()=='003da4509406b75bdf4cbfc8af1a341217752253d9bb689935f26c8fbcc613d3'
dest.write_bytes(raw)
