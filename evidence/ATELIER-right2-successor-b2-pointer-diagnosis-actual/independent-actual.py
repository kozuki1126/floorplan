import pathlib,json,hashlib,base64,copy
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest();R=P('/tmp/atelier-right2-successor-v1')
def marker(p,m):
 raw=p.read_bytes();m0=m.encode();assert raw.count(m0)==1;off=raw.index(m0)+len(m0);t=raw[off:].decode();x,i=json.JSONDecoder().raw_decode(t);assert t[i:].strip()in ('','Blender 4.3.2');return raw,t[:i].encode(),x,off,t[i:]
oldlog,oldbytes,old,oo,os=marker(R/'b2-browse-static-actual.log','B2_BROWSE_STATIC_JSON:')
assert H(oldlog)=='70a428e41f060ccfa380b72ce77f7dd66716d1e6dd724a9c06b1d269aa719f8b' and H(oldbytes)=='7792af6f83c9b630281cf654b50639ae1112c4571e82b4f0f9644f95b03d0016' and old['terminal']=='PASS_B2_ORIGINAL_RIGHT2_ACTUAL_STATIC_ONLY'
hold=P('/tmp/atelier-right2-successor-b2-v1-preview-actual/receipt.json').read_bytes();assert H(hold)=='c608a8af13b1200b7a9855ce062a8c39942d0439c84087fc5744789804e85667' and not json.loads(hold)['frames']
raw,rb,d,offset,suffix=marker(R/'b2-pointer-diagnose-actual.log','B2_POINTER_DIAG_JSON:')
out=dict(terminal='INDEPENDENT_B2_POINTER_DIAG_ACTUAL_AUDIT',rawLogSHA=H(raw),markerSHA=H(rb),markerOffset=offset,markerBytes=len(rb),logBytes=len(raw),suffix=suffix,actualTerminal=d['terminal'],originalPreviewHoldSHA=H(hold),acceptedStaticSHA=H(oldbytes))
if d['terminal']!='PASS_B2_POINTER_BIJECTION_JSON_SERIALIZATION_ONLY':
 out.update(terminal='INDEPENDENT_B2_POINTER_DIAG_ACTUAL_HOLD',diagnostic=d);print(json.dumps(out,indent=2));raise SystemExit(0)
assert d['prereg']=='fd52ca96b927c46cb64566eb100756dca4dc3673' and d['acceptedStaticSHA']==H(oldbytes) and d['oldPreviewHoldSHA']==H(hold)
assert d['sourceTriangles']==71516 and d['allOriginalGatesPass']and d['originalMaskExact']and d['rawChangesOnlyImagePointers']and d['tupleListOnly']and d['nonPointerRowsExact']and d['materialNodeImageLinksExact']and d['linksReferentialConsistency']and d['completeCanonicalSemanticEqual']and not d['actualRender']and not d['actualVideo']and not d['nativeMutation']and not d['qualityAdmission']
c=d['actualRawRecomputed'];assert c['terminal']=='PASS_B2_ORIGINAL_RIGHT2_ACTUAL_STATIC_ONLY'and c['triangles']==71516 and c['bodyPass']and c['productionProjectionPass']and c['diagnosticPass']
def can(o):return json.dumps(o,ensure_ascii=False,separators=(',',':'),sort_keys=True,allow_nan=False).encode()
assert H(can(old))==d['canonicalAcceptedSHA']and H(can(c))==d['canonicalCurrentSHA']
def roster(x):
 q=x['sourceInvariant']['allImageRows'];rows=q['rows'];links=q['materialImageLinks'];ip={v['name']:v['pointer']for v in rows}
 assert len(rows)==len(ip)==len(set(ip.values()))==39 and all(type(x)is int and x>0 for x in ip.values())and len(links)==55 and len({tuple(x[:3])for x in links})==55 and all(len(x)==4 and x[2]in ip and x[3]==ip[x[2]]for x in links)
 return ip,[{k:y for k,y in x.items()if k!='pointer'}for x in rows],[x[:3]for x in links]
a,ar,al=roster(old);b,br,bl=roster(c);assert set(a)==set(b)and ar==br and al==bl
rename={b[k]:a[k]for k in a};assert len(rename)==len(set(rename.values()))==39 and d['pointerBijectionCount']==39
assert d['explicitImagePointerMap']==[dict(image=k,current=b[k],accepted=a[k])for k in sorted(a)]
remapped=copy.deepcopy(c);ro=remapped['sourceInvariant']['allImageRows'];ro['rows']=[dict(x,pointer=rename[x['pointer']])for x in ro['rows']];ro['materialImageLinks']=[x[:3]+[rename[x[3]]]for x in ro['materialImageLinks']]
assert can(remapped)==can(old)and H(can(remapped))==d['canonicalCurrentRemappedSHA']==d['canonicalAcceptedSHA']and not d['semanticDiffs']
mask=base64.b64decode(c['maskBase64'],validate=True);assert mask==base64.b64decode(old['maskBase64'],validate=True)and H(mask)==c['maskSHA256']==old['maskSHA256']=='cd53192038f957f729ccf8e774b5831981395813ff2bba57fc41e65420fd9107'
assert len(c['continuous'])==271 and len(c['productionProjection'])==60 and len(c['diagnostic'])==10 and all(x['passed']for x in c['continuous'])and all(x['passed']for x in c['productionProjection'])and all(x['gridPass']and x['densePass']and x['projectionPass']for x in c['diagnostic'])
def differences(a,b,path='$'):
 d=[]
 if isinstance(a,dict)and isinstance(b,dict):
  for k in sorted(set(a)|set(b)):
   if k not in a or k not in b:d.append(dict(path=path+'.'+k,reason='missing key'))
   else:d.extend(differences(a[k],b[k],path+'.'+k))
 elif isinstance(a,list)and isinstance(b,list):
  if len(a)!=len(b):d.append(dict(path=path,reason='list length',current=len(a),accepted=len(b)))
  for i,(q,w)in enumerate(zip(a,b)):d.extend(differences(q,w,path+'['+str(i)+']'))
 elif a!=b:
  def short(o):return o if not isinstance(o,str)or len(o)<160 else dict(stringLength=len(o),sha256=H(o.encode()))
  d.append(dict(path=path,current=short(a),accepted=short(b)))
 return d
diff=differences(c,old);assert diff==d['rawCanonicalDiffs']and all((x['path'].startswith('$.sourceInvariant.allImageRows.rows[')and x['path'].endswith('.pointer'))or(x['path'].startswith('$.sourceInvariant.allImageRows.materialImageLinks[')and x['path'].endswith('[3]'))for x in diff)
assert len(d['typeDiffs'])==55 and all(x['currentType']=='tuple'and x['acceptedType']=='list'and x['path'].startswith('$.sourceInvariant.allImageRows.materialImageLinks[')for x in d['typeDiffs'])
out.update(terminal='INDEPENDENT_B2_ACTUAL_POINTER_BIJECTION_ONLY_PASS',sourceTriangles=71516,pointerRowsDifferent=sum(a[k]!=b[k]for k in a),linkPointerDiffs=sum(x[3]!=y[3]for x,y in zip(old['sourceInvariant']['allImageRows']['materialImageLinks'],c['sourceInvariant']['allImageRows']['materialImageLinks'])),rawCanonicalDiffCount=len(diff),tupleListDiffCount=len(d['typeDiffs']),allNonPointerRowsExact=True,allSemanticLinksExact=True,explicitBijectionCount=39,canonicalAcceptedSHA=H(can(old)),canonicalCurrentRemappedSHA=H(can(remapped)),fullOtherFieldsExact=True,ownerNPZSHA=H(mask),ownerNPZBytes=len(mask),originalBody271Pass=True,originalProduction60Pass=True,originalDiagnostic10Pass=True,originalPreviewHoldPreserved=True,actualRender=False,actualVideo=False,nativeMutation=False)
print(json.dumps(out,indent=2))

