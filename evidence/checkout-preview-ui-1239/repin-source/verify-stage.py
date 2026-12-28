#!/usr/bin/env python3
import os,hashlib,sys,json
from pathlib import Path
P=Path('/tmp/offline-cg-source-package-checkout-1237');Q=Path(sys.argv[1])
expected=json.loads("[{\"path\":\"src/App.tsx\",\"change\":\"modify\",\"before\":{\"size\":257543,\"sha256\":\"aa7449acbed48c5c6d9a2bacf2d02790fab019fb6a0ce52704f59a9be46554f2\"},\"after\":{\"size\":260856,\"sha256\":\"0137a58505eac71720a54a80fde33daff7965fffc24f74ee351b9923e6e8f50d\"}},{\"path\":\"src/components/CheckoutPlacementPreviewPanel.test.tsx\",\"change\":\"add\",\"before\":null,\"after\":{\"size\":5682,\"sha256\":\"8dff81928507393a16039c9ff9f2f51442154ded6d73a011e6c70a4788d37131\"}},{\"path\":\"src/components/CheckoutPlacementPreviewPanel.tsx\",\"change\":\"add\",\"before\":null,\"after\":{\"size\":3023,\"sha256\":\"80aba8d6467b74b57ae1508abc8b1fd8f51af05746b0ed4fcfb34be1202850e1\"}},{\"path\":\"src/components/CheckoutReservationComparison.tsx\",\"change\":\"modify\",\"before\":{\"size\":4054,\"sha256\":\"d77b6833b22e86ac507afffa6ce1b5e1cba91cf220de934608ee18e0704f4893\"},\"after\":{\"size\":4336,\"sha256\":\"23674cda42a3afd5b6bd8da70b40abb5b49944d2afded1cfabba2d86f06fcca9\"}},{\"path\":\"src/components/PlanningReservationReference.tsx\",\"change\":\"modify\",\"before\":{\"size\":17152,\"sha256\":\"50495e2a16cadea3afa7dc864818182f71155ce56b890d4f342a718333a02701\"},\"after\":{\"size\":18778,\"sha256\":\"bcf981fb607b1158739de53d5bc9242c85acf59e97fb06eff1978e78bf792430\"}}]")
def inv(r):
 rows={}
 for d,dirs,files in os.walk(r/'src',followlinks=True):
  for n in files:
   p=Path(d)/n;b=p.read_bytes();rows[p.relative_to(r).as_posix()]={'size':len(b),'sha256':hashlib.sha256(b).hexdigest()}
 h=hashlib.sha256()
 for k,v in sorted(rows.items()):h.update((k+chr(0)+str(v['size'])+chr(0)+v['sha256']+chr(10)).encode())
 return rows,(len(rows),h.hexdigest())
a,x=inv(P);b,y=inv(Q);assert x==(1237,'65a1f559313b14474f65a171112055b88098c7fc4e258926b1be9a41dcdb1574') and y==(1239,'996b4dfe8b387a7dfa0e547921a94d4bb11dd5401893fa6b3bf1ff2e2671bd34')
diff={k:(a.get(k),b.get(k))for k in a.keys()|b.keys()if a.get(k)!=b.get(k)}
assert diff=={i['path']:(i['before'],i['after']) for i in expected}
print('PASS_SOURCE_1239_EXACT_CHECKOUT_PREVIEW_FIVE_PATHS')
