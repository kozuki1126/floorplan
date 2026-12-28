import json,pathlib,hashlib,math
p=pathlib.Path('/tmp/mugi-shelf-dressing-prereg-20261228/static-receipt.json')
assert hashlib.sha256(p.read_bytes()).hexdigest()=='691d9652572e72a4cc73e37d3c791312a6f4d5f117bf4547ab595692da1eb203'
d=json.loads(p.read_text());assert d['sourceGLBSHA']=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6'
assert d['sourceProjectSHA']=='bad7ed5d20438214a35db27a425ebd98553eeeab3359f0d36d87ab9b50cf6db2'
rows=[]
for id,s in d['shelves'].items():
    for deck in s['platforms']:
        lo,hi=deck['box'];cx=(lo[0]+hi[0])/2;cz=(lo[2]+hi[2])/2;fl=deck['height']
        assert abs((hi[0]-lo[0])*1000-1120)<.001 and abs((hi[2]-lo[2])*1000-320)<.001
        for dx in [-.230,.230]:
            box=[[cx+dx-.200,fl+.001,cz-.125],[cx+dx+.200,fl+.036,cz+.125]]
            marg=[(box[0][0]-lo[0])*1000,(hi[0]-box[1][0])*1000,(box[0][2]-lo[2])*1000,(hi[2]-box[1][2])*1000]
            assert min(marg)>=18
            hits=[p['id'] for p in d['props'] if p['host']==id and all(min(p['boxGlTF'][1][k],box[1][k])-max(p['boxGlTF'][0][k],box[0][k])>0 for k in range(3))]
            rows.append(dict(host=id,platformFLmm=fl*1000,referenceBoxGlTF=box,deckMarginsMM=marg,oldPresentationPropAABBOverlap=hits))
assert len(rows)==12 and all(r['oldPresentationPropAABBOverlap'] for r in rows)
print(json.dumps(dict(terminal='PASS_NOMINAL_CONTAINMENT_ARITHMETIC_HOLD_EXISTING_PRESENTATION_PROPS_NO_PLACEMENT',source=d['sourceGLBSHA'],project=d['sourceProjectSHA'],existing48=d['scope'],rows=rows,scope='AABB reference only; no real support/load/operation/hygiene, no actual scene edits'),ensure_ascii=False,indent=2))
