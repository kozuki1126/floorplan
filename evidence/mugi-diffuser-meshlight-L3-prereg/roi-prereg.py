"""Separate L3 admission correction only, source-pure L2 ROIs and all original metrics unchanged."""
import json,hashlib
from pathlib import Path
P=Path(__file__).resolve().parent;L2=Path('/tmp/mugi-diffuser-meshlight-L2-prereg');V=Path('/tmp/mugi-diffuser-meshlight-L3-probe-actual.json')
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
assert H(L2/'roi-prereg.json')=='71f79d5296614a2875d64f63fee4aef9ff5a72e081f9f8cd6222e56891cdb9fe'and H(V)=='32dc9d3e97e0bc8854227b27c2605a89d2257689950a99c5567f3b36ad6b0c56'
p=json.loads((L2/'roi-prereg.json').read_text());v=json.loads(V.read_text());assert v['terminal']=='PASS_ACTUAL_GLTF_IMPORTED_EFFECTIVE_OFF_SOCKET_EXACT'and all(v['gates'].values())
p['terminal']='PREREG_MESH_L3_EFFECTIVE_OFF_SOCKET_NO_RENDER';p['originalL2PreregSHA']=H(L2/'roi-prereg.json');p['actualProbeSHA']=H(V);p['correctedOffAdmission']={'color':[1,1,1,1],'strength':0,'unlinked':True,'effectiveRGB':[0,0,0],'restoreExact':True}
print(json.dumps(p,indent=2))
