import json,pathlib,hashlib
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
b=P('/tmp/atelier-right2-successor-v1/b2-browse-static-actual.log').read_bytes();assert H(b)=='70a428e41f060ccfa380b72ce77f7dd66716d1e6dd724a9c06b1d269aa719f8b'
q=b.decode().split('B2_BROWSE_STATIC_JSON:',1)[1];s,i=json.JSONDecoder().raw_decode(q);assert H(q[:i].encode())=='7792af6f83c9b630281cf654b50639ae1112c4571e82b4f0f9644f95b03d0016';B=s['sourceInvariant']['allImageRows']
hold=P('/tmp/atelier-right2-successor-b2-v1-preview-actual/receipt.json').read_bytes();assert H(hold)=='c608a8af13b1200b7a9855ce062a8c39942d0439c84087fc5744789804e85667' and not json.loads(hold)['frames']
src=P('/tmp/atelier-master-camera-u4-32-v1/preview.py').read_text();assert "int(im.as_pointer())"in src and "int(n.image.as_pointer())"in src and "links=sorted(("in src
def verify(v):
 rows=v['rows'];assert len(rows)==39 and len(v['materialImageLinks'])==55;ptr={x['name']:x['pointer']for x in rows}
 assert len(ptr)==len(set(ptr.values()))==39 and all(isinstance(k,int)and k>0 for k in ptr.values())and all(x[3]==ptr[x[2]]for x in v['materialImageLinks'])
 return ptr
bp=verify(B);comparisons=[]
for name,path,sha in [('Q2 exact actual','/tmp/atelier-right2-successor-q2-v1-preview-actual/receipt.json','e56840253ef2cbe97bd2d4b2e045122bdc14f975d23c27b1bed093ddf3c6fb73'),('W1 exact actual','/tmp/atelier-right2-successor-w1-v1-actual/receipt.json','4a324b8d92280e3262e78fe1ff24f84e6ec209bc94c72547db96b56a46c97d87')]:
 raw=P(path).read_bytes();assert H(raw)==sha;v=json.loads(raw)['preRenderInvariant']['allImageRows'];vp=verify(v)
 assert [{k:y for k,y in x.items()if k!='pointer'}for x in B['rows']]==[{k:y for k,y in x.items()if k!='pointer'}for x in v['rows']] and [x[:3]for x in B['materialImageLinks']]==[x[:3]for x in v['materialImageLinks']]
 rename={vp[k]:bp[k]for k in bp};assert len(rename)==len(set(rename.values()))==39
 remapped=dict(rows=[dict(x,pointer=rename[x['pointer']])for x in v['rows']],materialImageLinks=[x[:3]+[rename[x[3]]]for x in v['materialImageLinks']]);assert remapped==B
 comparisons.append(dict(name=name,receiptSHA=sha,rowPointersDiffer=sum(bp[k]!=vp[k]for k in bp),linkPointersDiffer=sum(x[3]!=y[3]for x,y in zip(B['materialImageLinks'],v['materialImageLinks'])),allNonPointerRowsExact=True,allSemanticLinksExact=True,bijectionCount=len(rename),allLinkIdentityConsistent=True,remappedCompleteRosterExact=True))
print(json.dumps(dict(terminal='PROVEN_CROSS_PROCESS_POINTER_AND_TUPLE_JSON_SCHEMA_DIFFERENCE_NOT_NEW_RECOMPUTE_PROOF',sourceDefinitionSHA=H(src.encode()),acceptedB2MarkerSHA=H(q[:i].encode()),failedPreviewReceiptSHA=H(hold),historicalComparisons=comparisons,tupleOrigin="roster links=sorted((material,node,image,pointer)...) produces Python tuples; exact JSON persistence uses lists.",scope="Existing independent actual Q2/W1 and B2 receipts prove cross-session raw pointer identities are non-portable and semantic roster is stable. This does not prove failed B2 preview all other actual fields matched; separate instrument-only recomputation is required.",actualRender=False,previewHoldPreserved=True),indent=2))

