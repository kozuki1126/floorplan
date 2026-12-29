from pathlib import Path
import json
from patch import patch,G,ASSET,PINS
from verify_v3 import parse_actual,ACTUAL_PINS,sha
rows=[]
for lod in PINS:
 b,proof=patch((G/(ASSET+'-'+lod+'.glb')).read_bytes(),lod)
 assert sha(b)==ACTUAL_PINS[lod]
 raw=parse_actual(b,lod)
 assert raw['actualFit']==None and raw['nativeAdmission']==False
 rows.append({'patch':proof,'rawDerivativeInMemory':raw})
print(json.dumps({'status':'PASS_IN_MEMORY_EXACT_DERIVATIVE_RAW_PRECHECK_NO_MODEL_WRITTEN','rows':rows,'actualRender':False,'anyFileWritten':False,'allAuthorityFalse':True},indent=2))
