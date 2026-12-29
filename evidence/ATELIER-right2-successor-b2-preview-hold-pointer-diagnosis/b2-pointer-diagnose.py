"""B2 independent pointer/schema diagnosis: import-only, no render, no threshold changes."""
import ast,pathlib,hashlib,shutil
P=pathlib.Path;mem=int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
assert mem>=4500000 and shutil.disk_usage('/tmp').free>=40*1024**2,'B2 diagnosis memory/disk budget'
raw=P('/tmp/atelier-right2-successor-v1/b2-browse-static.py').read_bytes();assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='6bcaafa2a5d408c3fe6feadbbffd7abf71346115'
a=ast.parse(raw.decode());a.body[-1:]=ast.parse("compile(s+t,'<b2-static-only>','exec')").body;ast.fix_missing_locations(a);ns={};exec(compile(a,'<b2-static-wrapper>','exec'),ns)
s=ns['s'];t=ns['t'];needle="  print('B2_BROWSE_STATIC_JSON:'+json.dumps(result2,separators=(',',':'),allow_nan=False))";assert needle in t
t=t.replace(needle,r'''  previous=P('/tmp/atelier-right2-successor-b2-v1-preview-actual/receipt.json')
  oldHold=json.loads(read(previous,'c608a8af13b1200b7a9855ce062a8c39942d0439c84087fc5744789804e85667'))
  read(R/'b2-preview-actual.log','d85668c6aaaa5f34ae0b4fac3e32324559f6e0d318d2624c157f303954e86705')
  need(oldHold['terminal']=='HOLD_B2_ACTUAL_PREVIEW'and not oldHold['frames']and oldHold['failure']=='all-field exact B2 static replication; no B1/B2 gate relaxation','preserve exact original failed no-render receipt')
  rawlog=read(R/'b2-browse-static-actual.log','70a428e41f060ccfa380b72ce77f7dd66716d1e6dd724a9c06b1d269aa719f8b')
  marker='B2_BROWSE_STATIC_JSON:';hits=[x.split(marker,1)[1]for x in rawlog.decode().splitlines()if marker in x];need(len(hits)==1,'unique accepted actual marker')
  accepted,j=json.JSONDecoder().raw_decode(hits[0]);staticBytes=hits[0][:j].encode()
  need(hits[0][j:].strip()in ('','Blender 4.3.2')and H(staticBytes)=='7792af6f83c9b630281cf654b50639ae1112c4571e82b4f0f9644f95b03d0016'and accepted['terminal']=='PASS_B2_ORIGINAL_RIGHT2_ACTUAL_STATIC_ONLY','exact accepted static proof')
  import copy
  def canon(o):return json.dumps(o,ensure_ascii=False,separators=(',',':'),sort_keys=True,allow_nan=False).encode()
  # Canonicalize exactly through existing JSON persistence; record type-only paths separately.
  def typediff(a,b,path='$'):
   d=[]
   if type(a)!=type(b):d.append(dict(path=path,currentType=type(a).__name__,acceptedType=type(b).__name__))
   if isinstance(a,dict)and isinstance(b,dict):
    for k in sorted(set(a)&set(b)):d.extend(typediff(a[k],b[k],path+'.'+k))
   elif isinstance(a,(tuple,list))and isinstance(b,(tuple,list)):
    for i,(q,w)in enumerate(zip(a,b)):d.extend(typediff(q,w,path+'['+str(i)+']'))
   return d
  types=typediff(result2,accepted);current=json.loads(canon(result2));old=json.loads(canon(accepted))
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
  rawDiff=differences(current,old)
  def checked(o):
   q=o['sourceInvariant']['allImageRows'];rows=q['rows'];links=q['materialImageLinks'];need(len(rows)==39 and len(links)==55,'exact 39 source images and 55 links')
   ip={x['name']:x['pointer']for x in rows}
   need(len(ip)==len(set(ip.values()))==39 and all(type(v)is int and v>0 for v in ip.values())and all(len(x)==4 and x[2]in ip and x[3]==ip[x[2]]for x in links),'image pointer bijection and every material link referential consistency')
   noPtr=[{k:v for k,v in x.items()if k!='pointer'}for x in rows];sem=[x[:3]for x in links];need(len({tuple(x)for x in sem})==55,'unique material/node/image links')
   return ip,noPtr,sem
  curPtr,curRows,curLinks=checked(current);oldPtr,oldRows,oldLinks=checked(old)
  need(set(curPtr)==set(oldPtr)and curRows==oldRows and curLinks==oldLinks,'all non-pointer image rows and semantic links identical')
  renaming={curPtr[k]:oldPtr[k]for k in sorted(curPtr)};need(len(renaming)==len(set(renaming.values()))==39,'explicit bijective pointer rename')
  equivalent=copy.deepcopy(current);rr=equivalent['sourceInvariant']['allImageRows'];rr['rows']=[dict(x,pointer=renaming[x['pointer']])for x in rr['rows']];rr['materialImageLinks']=[x[:3]+[renaming[x[3]]]for x in rr['materialImageLinks']]
  semDiff=differences(equivalent,old);maskSame=H(bio.getvalue())==accepted['maskSHA256']=='cd53192038f957f729ccf8e774b5831981395813ff2bba57fc41e65420fd9107'and bio.getvalue()==base64.b64decode(accepted['maskBase64'],validate=True)
  typeOnly=all(x['currentType']=='tuple'and x['acceptedType']=='list'and x['path'].startswith('$.sourceInvariant.allImageRows.materialImageLinks[')for x in types)
  allowedRawPaths=all(x['path'].startswith('$.sourceInvariant.allImageRows.rows[')and x['path'].endswith('.pointer')or x['path'].startswith('$.sourceInvariant.allImageRows.materialImageLinks[')and x['path'].endswith('[3]')for x in rawDiff)
  semanticExact=canon(equivalent)==canon(old)and not semDiff and allPass and maskSame and typeOnly and allowedRawPaths
  resultDiag=dict(terminal='PASS_B2_POINTER_BIJECTION_JSON_SERIALIZATION_ONLY'if semanticExact else 'HOLD_B2_POINTER_DIAGNOSIS',prereg='fd52ca96b927c46cb64566eb100756dca4dc3673',acceptedStaticSHA=H(staticBytes),oldPreviewHoldSHA='c608a8af13b1200b7a9855ce062a8c39942d0439c84087fc5744789804e85667',currentOriginalStaticTerminal=result2['terminal'],sourceTriangles=full[3],allOriginalGatesPass=allPass,originalMaskExact=maskSame,rawPythonEqual=result2==accepted,typeDiffs=types,rawCanonicalDiffs=rawDiff,rawChangesOnlyImagePointers=allowedRawPaths,tupleListOnly=typeOnly,explicitImagePointerMap=[dict(image=k,current=curPtr[k],accepted=oldPtr[k])for k in sorted(curPtr)],pointerBijectionCount=len(renaming),nonPointerRowsExact=curRows==oldRows,materialNodeImageLinksExact=curLinks==oldLinks,linksReferentialConsistency=True,canonicalAcceptedSHA=H(canon(old)),canonicalCurrentSHA=H(canon(current)),canonicalCurrentRemappedSHA=H(canon(equivalent)),semanticDiffs=semDiff,completeCanonicalSemanticEqual=semanticExact,actualRawRecomputed=current,actualRender=False,actualVideo=False,nativeMutation=False,qualityAdmission=False)
  print('B2_POINTER_DIAG_JSON:'+json.dumps(resultDiag,separators=(',',':'),allow_nan=False))''')
needle2="  print('B2_BROWSE_STATIC_JSON:'+json.dumps(dict(terminal='HOLD_B2_ORIGINAL_RIGHT2_ACTUAL_STATIC',failure=str(e),traceback=traceback.format_exc())))";assert needle2 in t
t=t.replace(needle2,"  print('B2_POINTER_DIAG_JSON:'+json.dumps(dict(terminal='HOLD_B2_POINTER_DIAGNOSIS',failure=str(e),traceback=traceback.format_exc())))")
assert 'bpy.ops.render.render' not in s+t
exec(compile(s+t,'<b2-pointer-diagnosis-no-render>','exec'),{'__name__':'__main__','__file__':'/tmp/atelier-facility-xfx6-cg-source-v1/render.py'})
