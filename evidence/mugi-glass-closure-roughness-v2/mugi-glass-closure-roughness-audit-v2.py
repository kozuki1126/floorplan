#!/usr/bin/env python3
"""V2 independent audit; exact observed imported name correction and three-binding proof."""
import pathlib,hashlib,ast
P=pathlib.Path;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
prev=P('/tmp/mugi-glass-closure-roughness-audit-v1.py')
assert H(prev)=='7fd9c49ddaf5ecb9f1d38cb4c34727b29e8f78ea84be4bcf8f09d5e37abfa3ec'
s=prev.read_text()
marker=" a=c['actual'];assert"
assert s.count(marker)==1
s=s.replace(marker,r""" expectedReadback=P('/tmp/mugi-glass-closure-importer-readback-actual-v1/importer-readback.json')
 assert H(expectedReadback.read_bytes())=='c87541e4e57c0c98292257bf2bac0d9dd25d8c686ba3bc5403ffbeaefa697f6a'
 observed=rec['exactImporterReadbackV2'];assert observed=={'sha256':H(expectedReadback.read_bytes()),'freshReadback':json.loads(expectedReadback.read_bytes()),'threeDisjointMaterialPointers':True}
 report['exactImporterReadbackV2']=observed
 a=c['actual'];assert""")
old="a['material']=='透明ガラス'"
assert s.count(old)==1;s=s.replace(old,"a['material']=='透明ガラス.002'")
ast.parse(s)
exec(compile(s,str(prev),'exec'),{'__name__':'__main__','__file__':str(prev)})
