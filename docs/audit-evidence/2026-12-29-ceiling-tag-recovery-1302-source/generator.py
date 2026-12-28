"""Source-only ceiling projection MARK placement recovery, conditional 1301-V2 base.
No source mutation, no SVG render/test until root grant."""
from pathlib import Path
import argparse,hashlib,json,os
BASE=Path('/tmp/offline-cg-source-package-w5-normal-asset-cause-rotation-1301-v2')
OLD='3bdccea7ab5f42be2289300792fad5726a568e1ddb16d0507cc4fc8cec73983c'
F='src/lib/planSvg.ts';T='src/lib/planSvgCeilingOpeningTagRecovery.test.ts'
PRE=(285983,'d2ade7002559d868cdf0dadd0c29d9aef5c7a0bed1fc540b40d96ebf6fd1da04')
TEST="import { describe,expect,it } from 'vitest';\nimport ceilingRaw from '../../assets/samples/fictional-projects/localmart-ceil1.floorplan.json?raw';\nimport ordinaryRaw from '../../assets/samples/fictional-projects/localmart-original.floorplan.json?raw';\nimport { parseDocument } from './storage';\nimport { buildPlanSvg } from './planSvg';\ntype Box={x:number;y:number;w:number;h:number};\nfunction overlap(a:Box,b:Box){\n return Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));\n}\nfunction tags(svg:string){\n return [...svg.matchAll(/data-role=\"opening-tag\" data-opening-tag=\"([^\"]+)\"[^>]*data-tag-screen-x=\"([^\"]+)\" data-tag-screen-y=\"([^\"]+)\" data-tag-screen-width=\"([^\"]+)\" data-tag-screen-height=\"([^\"]+)\"[^>]*>/g)].map(m=>({mark:m[1],x:+m[2],y:+m[3],w:+m[4],h:+m[5],recovered:m[0].includes('data-tag-recovery=\"ceiling-projection-reference\"')}));\n}\nfunction ceilingTags(svg:string){\n return [...svg.matchAll(/data-role=\"ceiling-callout\"[^>]*data-callout-screen-x=\"([^\"]+)\" data-callout-screen-y=\"([^\"]+)\" data-callout-screen-width=\"([^\"]+)\" data-callout-screen-height=\"([^\"]+)\"/g)].map(m=>({x:+m[1],y:+m[2],w:+m[3],h:+m[4]}));\n}\ndescribe('opening MARK recovery from authored ceiling projection',()=>{\n it('actual LOCAL MART CEIL1 native keeps all five marks distinct, no ceiling label collision, and preserves physical source/schedule',()=>{\n  const doc=parseDocument(ceilingRaw)!;const original=JSON.stringify(doc);const svg=buildPlanSvg(doc);\n  const boxes=tags(svg),ceiling=ceilingTags(svg);\n  expect(boxes.map(x=>x.mark)).toEqual(['D01','D02','W01','W02','D03']);\n  expect(boxes.some(x=>x.recovered)).toBe(true);\n  expect(ceiling).toHaveLength(1);\n  for(let i=0;i<boxes.length;i++){\n   // Renderer metadata has two decimal SVG-unit coordinates; allow only its serialization envelope.\n   for(const other of boxes.slice(i+1))expect(overlap(boxes[i]!,other)).toBeLessThanOrEqual(.25);\n   for(const note of ceiling)expect(overlap(boxes[i]!,note)).toBeLessThanOrEqual(.25);\n  }\n  const leaders=[...svg.matchAll(/data-role=\"opening-tag-leader\" data-opening-tag-leader=\"([^\"]+)\" d=\"M ([^ ]+) ([^ ]+) L ([^ ]+) ([^\"]+)\"/g)];\n  expect(leaders.map(x=>x[1])).toEqual(boxes.map(x=>x.mark));\n  for(const m of leaders)expect(Math.hypot(+m[2]-+m[4],+m[3]-+m[5])).toBeLessThan(240);\n  expect(svg.match(/data-opening-schedule-row=\"/g)).toHaveLength(5);\n  expect(svg).toContain('data-ceiling-schedule-row=\"C01\"');\n  expect(svg).toContain('data-role=\"ceiling-reference-overlay\"');\n  expect(svg).toContain('plan-ceiling-hatch');\n  expect(JSON.stringify(doc)).toBe(original);\n });\n it('ordinary real LOCAL MART without an authored ceiling uses no recovery branch and retains existing MARK coverage',()=>{\n  const doc=parseDocument(ordinaryRaw)!;const original=JSON.stringify(doc);const svg=buildPlanSvg(doc);\n  expect(doc.ceilings).toHaveLength(0);expect(tags(svg)).toHaveLength(5);\n  expect(svg).not.toContain('data-tag-recovery=\"ceiling-projection-reference\"');\n  expect(JSON.stringify(doc)).toBe(original);\n });\n it('actual CEIL1 with layer visibility respected and ceiling OFF keeps ordinary opening path, no hidden recovery',()=>{\n  const doc=parseDocument(ceilingRaw)!;expect(doc.viewSettings.layers.ceilings).toBe(false);\n  const svg=buildPlanSvg(doc,{respectLayerVisibility:true});\n  expect(tags(svg)).toHaveLength(5);expect(svg).not.toContain('data-tag-recovery=\"ceiling-projection-reference\"');\n  expect(svg).not.toContain('data-role=\"ceiling-reference-overlay\"');\n });\n it('holds output instead of stacking MARKs when all recovered candidate positions are genuinely blocked',()=>{\n  const doc=parseDocument(ceilingRaw)!;\n  const blocker={...doc.fixtures[0]!,id:'test-cover-all-annotation-candidates',x:-100,y:-100,width:200,depth:200,rotation:0};\n  const impossible={...doc,fixtures:[...doc.fixtures,blocker]};\n  expect(()=>buildPlanSvg(impossible)).toThrow(/製図注記の収容不可：建具MARK D01/);\n });\n});\n"
H=lambda b:hashlib.sha256(b).hexdigest()
def sig(b):return len(b),H(b)
def git(b):return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
def inventory(root):
 d={}
 for p in (root/'src').rglob('*'):
  assert not p.is_symlink()
  if p.is_file():d[str(p.relative_to(root))]=sig(p.read_bytes())
 return d
def invsha(d):return H(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(d.items())).encode())
def once(s,a,b):
 assert s.count(a)==1,a[:200]
 return s.replace(a,b,1)
def make(root):
 a=inventory(root);assert len(a)==1301 and invsha(a)==OLD and a[F]==PRE and T not in a
 s=(root/F).read_bytes().decode();initial=s
 # Move the existing ceiling annotation computation, byte-identical, ahead of opening tag allocation.
 start=s.index('  const ceilingAnnotations = showCeilings && showAnnotations\n')
 end=s.index('  // ゾーン注記は什器より後段に描き',start)
 annotation=s[start:end];assert annotation.endswith('\n\n')
 s=once(s,annotation,'')
 s=once(s,'  const openingCounters: Record<Opening[\'kind\'], number> = { door: 0, window: 0, passage: 0 };\n',annotation+'  const openingCounters: Record<Opening[\'kind\'], number> = { door: 0, window: 0, passage: 0 };\n')
 s=once(s,'  const openingTagBlockers: Rect[] = [\n','  const ceilingTagProjectionBlockers = showCeilings ? ceilings.map((ceiling) => polygonBounds(ceilingPolygon(ceiling))) : [];\n  const openingTagHardBlockers: Rect[] = [\n')
 s=once(s,'    ...(showCeilings ? ceilings.map((ceiling) => polygonBounds(ceilingPolygon(ceiling))) : []),\n','')
 s=once(s,'  ];\n  const openingEntries = planOpenings.flatMap((opening) => {','  ];\n  const openingTagBlockers = [...openingTagHardBlockers, ...ceilingTagProjectionBlockers];\n  const placedOpeningTagRects: Rect[] = [];\n  const openingEntries = planOpenings.flatMap((opening) => {')
 old="      .filter((candidate) => rectInsideRect(candidate.rect, planCalloutBounds))\n      .filter((candidate) => openingTagBlockers.every((blocker) => rectOverlapArea(candidate.rect, blocker) < 0.0001))\n      .sort((a, b) => Math.hypot(a.center.x - midpoint.x, a.center.y - midpoint.y) - Math.hypot(b.center.x - midpoint.x, b.center.y - midpoint.y));\n    const compactTag = tagCandidates[0] ?? {"
 new="""      .filter((candidate) => rectInsideRect(candidate.rect, planCalloutBounds));
    const midpointDistance = (candidate: typeof tagCandidates[number]) => Math.hypot(candidate.center.x - midpoint.x, candidate.center.y - midpoint.y);
    const strictTag = tagCandidates
      .filter((candidate) => openingTagBlockers.every((blocker) => rectOverlapArea(candidate.rect, blocker) < 0.0001))
      .sort((a, b) => midpointDistance(a) - midpointDistance(b))[0];
    // A ceiling projection is an overhead reference hatch, not a solid plan annotation.
    // Only repair the legacy no-candidate case, preserving the original strict choice elsewhere.
    // The actual ceiling label, physical blockers, prior MARKs and drawing bounds remain hard constraints.
    const recoverCeilingProjection = !strictTag && showOpenings && showAnnotations && ceilingTagProjectionBlockers.length > 0;
    const leaderDistance = (candidate: typeof tagCandidates[number]) => {
      const { start, end } = geometry.placement;
      const anchor = Math.hypot(candidate.center.x - start.x, candidate.center.y - start.y) <= Math.hypot(candidate.center.x - end.x, candidate.center.y - end.y) ? start : end;
      const edgeX = Math.min(candidate.rect.x + candidate.rect.width, Math.max(candidate.rect.x, anchor.x));
      const edgeY = Math.min(candidate.rect.y + candidate.rect.depth, Math.max(candidate.rect.y, anchor.y));
      return Math.hypot(anchor.x - edgeX, anchor.y - edgeY);
    };
    const recoveredTag = recoverCeilingProjection
      ? tagCandidates
        .filter((candidate) => openingTagHardBlockers.every((blocker) => rectOverlapArea(candidate.rect, blocker) < 0.0001))
        .filter((candidate) => placedOpeningTagRects.every((blocker) => rectOverlapArea(candidate.rect, blocker) <= 1e-12))
        .filter((candidate) => ceilingAnnotations.every(({rect}) => rectOverlapArea(candidate.rect, rect) <= 1e-12))
        .sort((a, b) => leaderDistance(a) - leaderDistance(b) || midpointDistance(a) - midpointDistance(b))[0]
      : undefined;
    if (recoverCeilingProjection && !recoveredTag) throw new Error('製図注記の収容不可：建具MARK '+mark+' の配置先を確保できません（出力保留）');
    const compactTag = strictTag ?? recoveredTag ?? {"""
 s=once(s,old,new)
 s=once(s,"    const tag = { ...compactTag, side: 0, shift: 0, mode: 'reference' as const };","    const tag = { ...compactTag, side: 0, shift: 0, mode: 'reference' as const, ceilingProjectionRecovery: Boolean(recoveredTag) };")
 s=once(s,"    openingTagBlockers.push(tag.rect);\n","    openingTagBlockers.push(tag.rect);\n    openingTagHardBlockers.push(tag.rect);\n    placedOpeningTagRects.push(tag.rect);\n")
 s=once(s,'data-tag-detail="${esc(tagLabel)}" transform="translate(${tagX} ${tagY}) rotate(${angle})">','data-tag-detail="${esc(tagLabel)}"${tag.ceilingProjectionRecovery?\' data-tag-recovery="ceiling-projection-reference"\':\'\'} transform="translate(${tagX} ${tagY}) rotate(${angle})">')
 assert s.count(annotation)==1 and s!=initial
 out={F:s.encode(),T:TEST.encode()};n={**a,**{k:sig(v)for k,v in out.items()}}
 return out,{'terminal':'SOURCE_ONLY_CEILING_OPENING_TAG_RECOVERY_V1','base':[len(a),invsha(a)],'candidate':[len(n),invsha(n)],'paths':[{'path':k,'pre':a.get(k),'post':sig(v),'git':git(v)}for k,v in sorted(out.items())],'legacyStrictCandidateUnchanged':True,'ceilingHatchAndPhysicalGeometryUnchanged':True,'actual':False}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--base',type=Path,default=BASE);p.add_argument('--payload',type=Path);a=p.parse_args();out,m=make(a.base)
 if a.payload:
  assert not os.path.lexists(a.payload);a.payload.mkdir(parents=True)
  for k,v in out.items():q=a.payload/k;q.parent.mkdir(parents=True,exist_ok=True);q.write_bytes(v)
 print(json.dumps(m,ensure_ascii=False,indent=2))
