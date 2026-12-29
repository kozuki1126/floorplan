from pathlib import Path as P
import hashlib,json,os,re,stat,difflib,sys,base64
A=P('/tmp/combined-dirty-idb-1315-private')
H=lambda x:hashlib.sha256(x).hexdigest()
G=lambda x:hashlib.sha1(b'blob '+str(len(x)).encode()+b'\0'+x).hexdigest()
paths=['src/components/Inspector.tsx','src/components/SelectedFixturePlacement.css','src/components/InspectorBasicPlacementOrder.test.tsx']
before=[(A/p).read_bytes()for p in paths]
assert [H(x) for x in before]==['ed93c86b6a139ab9aad7d835876ad92a81d415b33ff128d75744de54cec51077','ba20c6d4124d8e62c7582e7029729a0e6f69dea6a59a9ad2964ae584a78cc4f7','bb13aacb6c6c42286ecaeb6fb88a3f787f18902babf201a63c37f4dc20047663']
i,css,t=[x.decode()for x in before];assert all('\r' not in x for x in [i,css,t])
marker='          <fieldset className="property-fields" disabled={readOnly || fixture.locked} aria-label="基本配置" aria-disabled={readOnly || fixture.locked}>'
start=i.index(marker)
end=i.index('          </fieldset>',start)
region=i[start:end]
angle='''          <label className="field">
            <span>回転角度（30°刻み）</span>
            <div className="field-input">
              <BasicFixtureAngleInput key={fixture.id} value={fixture.rotation}
                disabled={readOnly||fixture.locked||Boolean(selectedSupportFixture)}
                onCommit={rotation=>onUpdateFixture(fixture.id,{rotation})}/>
            </div>
          </label>
'''
assert region.count(angle)==1
m='''          <div className="field-grid">
            {(
'''
assert region.count(m)==1
point='''            ))}
          </div>
          <label className="field">
            <span>名称</span>
'''
assert region.count(point)==1
newangle=angle.replace('className="field"','className="field selected-fixture-pose-angle"',1)
newangle=''.join('  '+line if line.strip()else line for line in newangle.splitlines(keepends=True))
r=region.replace(angle,'').replace(m,m.replace('className="field-grid"','className="field-grid selected-fixture-pose-grid" data-role="selected-fixture-pose-grid"')).replace(point,'            ))}\n'+newangle+'          </div>\n          <label className="field">\n            <span>名称</span>\n')
assert r.count('<BasicFixtureAngleInput')==1
# Inverse exact: only relocate unchanged angle label (class/indent added) and one grid marker.
assert r.replace(newangle,'').replace('className="field-grid selected-fixture-pose-grid" data-role="selected-fixture-pose-grid"','className="field-grid"')+angle==region
i2=i[:start]+r+i[end:]
css2=css+'''
/* Normal Inspector selected pose only: six native fields, DOM order = tab order.
   The dormant floor-point Inspector does not use these class names. */
.inspector .selected-fixture-pose-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.inspector .selected-fixture-pose-grid > .field,
.inspector .selected-fixture-pose-grid > .field > .field-input,
.inspector .selected-fixture-pose-grid > .field > .field-input > input {
  min-width: 0;
}
.inspector .selected-fixture-pose-grid > .field > span {
  overflow-wrap: anywhere;
}
/* Preserve label/value/error width on very narrow mobile viewport; no saving claim here. */
@media (max-width: 340px) {
  .inspector .selected-fixture-pose-grid > .selected-fixture-pose-angle {
    grid-column: 1 / -1;
  }
}
'''
# Keep prior four cases and verify the angle lives in the exact one grid before name.
t2=t.replace("'<span>高さ</span>','<span>名称</span>','<span>回転角度（30°刻み）</span>'","'<span>高さ</span>','<span>回転角度（30°刻み）</span>','<span>名称</span>'")
assert t2!=t
old="""      for(const marker of [markers[0],markers[1],markers[8]])expect(html.split(marker).length).toBe(2);"""
new="""      for(const marker of [markers[0],markers[1],markers[7],markers[8]])expect(html.split(marker).length).toBe(2);
      expect(group.match(/data-role="selected-fixture-pose-grid"/g)).toHaveLength(1);
      expect(group.match(/data-role="basic-fixture-angle-input"/g)).toHaveLength(1);
      const gridStart=group.indexOf('data-role="selected-fixture-pose-grid"');
      const angle=group.match(/<input[^>]*data-role="basic-fixture-angle-input"[^>]*>/)?.[0]??'';
      expect(angle).toContain('aria-label="回転角度（30°刻み）"');
      expect(angle).toContain('value="30"');
      expect(angle.includes(' disabled')).toBe(readOnly||locked);
      expect(group.slice(gridStart)).toMatch(/<label class="field selected-fixture-pose-angle">[\\s\\S]*?data-role="basic-fixture-angle-input"[\\s\\S]*?<\\/label><\\/div><label class="field"><span>名称<\\/span>/);
      expect(group).toContain('X/Yは回転前の左上基準。中心');"""
assert t2.count(old)==1
t2=t2.replace(old,new)
# Explicit supported case in existing Inspector SSR suite independent of physical safety.
old2="""  const markup=(readOnly:boolean,locked:boolean)=>{
    const fixture={...base,locked,x:1.0251,y:2.1002,width:1.1003,depth:.6704,rotation:30};
    return renderToStaticMarkup(<Inspector fixtureInputUnit="mm" readOnly={readOnly}
      zones={[]} fixtures={[fixture]} obstacles={[]} walls={[]} openings={[]} ceilings={[]} materials={[]}
"""
new2="""  const markup=(readOnly:boolean,locked:boolean,supported=false)=>{
    const table=createFixtureFromPreset(findAssetPreset('tanico-tre-wt180nb')!,3,4);
    const standalone={...base,locked,x:1.0251,y:2.1002,width:1.1003,depth:.6704,rotation:30};
    const fixture=supported?{...createFixtureFromPreset(findAssetPreset('maruzen-m822e')!,3,4),supportFixtureId:table.id,locked}:standalone;
    return renderToStaticMarkup(<Inspector fixtureInputUnit="mm" readOnly={readOnly}
      zones={[]} fixtures={supported?[table,fixture]:[fixture]} obstacles={[]} walls={[]} openings={[]} ceilings={[]} materials={[]}
"""
assert t2.count(old2)==1
t2=t2.replace(old2,new2)
assert t2.endswith('  }\n});\n')
t2=t2[:-4]+'''  it('keeps grounded support angle disabled in the paired pose row',()=>{
    const html=markup(false,false,true);
    expect(html).toContain('支持什器を選択');
    const angle=html.match(/<input[^>]*data-role="basic-fixture-angle-input"[^>]*>/)?.[0]??'';
    expect(angle).toContain(' disabled');
    expect(angle).toContain('aria-label="回転角度（30°刻み）"');
    expect(angle).toContain('value="0"');
  });
});
'''
# count ordinary source roster. No writing.
out=dict(zip(paths,[i2.encode(),css2.encode(),t2.encode()]))
inv={str(f.relative_to(A)):(f.stat().st_size,H(f.read_bytes()))for f in (A/'src').rglob('*')if f.is_file()}
assert len(inv)==1315
fp=lambda d:H(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(d.items())).encode())
assert fp(inv)=='c01b962b22f2072d2ec10016ba40e9bd8f771bd1fa6e41a350565e9b92a3c1ad'
for k,b in out.items():inv[k]=(len(b),H(b))
def row(x):return {'bytes':len(x),'sha256':H(x),'git':G(x),'mode':'100644'}
if len(sys.argv)>1:
 k=sys.argv[1];offset=int(sys.argv[2]);print(base64.b64encode(out[k][offset:offset+24000]).decode())
else:
 print(json.dumps({'source':[len(inv),fp(inv)],'delta':{k:{'old':row(x),'new':row(out[k])}for k,x in zip(paths,before)},'patch':''.join(''.join(difflib.unified_diff(x.decode().splitlines(True),out[k].decode().splitlines(True),fromfile='a/'+k,tofile='b/'+k))for k,x in zip(paths,before))}))
