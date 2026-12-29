import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {auditGlbArtifact as candidate} from './src/lib/artifactAudit.ts';
const p='/workspace/scratch/ccdb7c42ce26/floorplan-builtin-external-delivery-v1-rebased1427-work/raw-v4-diagnostic/glb-A0/diagnostic-only-candidate.glb';
const src=readFileSync(p),H=b=>createHash('sha256').update(b).digest('hex');
assert.equal(H(src),'5c7f3bec1fe791c6c65804eff770aaf0b192928b6bd644e1a50937560a487b20');
function mutated(fn){
 const n=src.readUInt32LE(12),d=JSON.parse(src.subarray(20,20+n));fn(d.nodes[0].extras,d.nodes[3].extras);
 const j=Buffer.from(JSON.stringify(d)),pad=(4-j.length%4)%4,js=Buffer.concat([j,Buffer.alloc(pad,32)]),h=Buffer.from(src.subarray(0,20));h.writeUInt32LE(20+js.length+src.length-20-n,8);h.writeUInt32LE(js.length,12);return Buffer.concat([h,js,src.subarray(20+n)]);
}
const cases=[
 ['off-tenth',a=>a.importedAssetReferenceSlatPanelGapMm=1.25,'GLB_SEMANTIC_SOURCE_DECIMAL_INVALID','importedAssetReferenceSlatPanelGapMm'],
 ['unsafe-deci',a=>a.importedAssetReferenceSlatPanelGapMm=Number.MAX_SAFE_INTEGER,'GLB_SEMANTIC_SOURCE_DECIMAL_INVALID','importedAssetReferenceSlatPanelGapMm'],
 ['serialized-nonfinite-null',a=>a.importedAssetReferenceWorktopSheetThicknessMm=Infinity,'GLB_SEMANTIC_SOURCE_DECIMAL_INVALID','importedAssetReferenceWorktopSheetThicknessMm'],
 ['invalid-shape',a=>a.importedAssetReferenceSlatPanelVisualWidthsMm=[348.8],'GLB_SEMANTIC_SOURCE_DECIMAL_SHAPE_INVALID','importedAssetReferenceSlatPanelVisualWidthsMm'],
 ['unknown-source',a=>a.importedAssetVerifiedSha256='0'.repeat(64),'GLB_SEMANTIC_INTEGER_INVALID','importedAssetReferenceSlatPanelGapMm'],
 ['other-mm',a=>a.centerXMm=1.2,'GLB_SEMANTIC_INTEGER_INVALID','centerXMm'],
 ['other-ppm',a=>a.referenceAccuracyPpm=1.2,'GLB_SEMANTIC_INTEGER_INVALID','referenceAccuracyPpm'],
 ['nested',a=>a.footprintRectMm={worktopSheetThicknessMm:1.2},'GLB_SEMANTIC_INTEGER_INVALID','footprintRectMm.worktopSheetThicknessMm'],
 ['other-native-asset',(_,b)=>b.assetId='unrelated','GLB_SEMANTIC_INTEGER_INVALID','worktopSheetThicknessMm'],
 ['unknown-estimate',a=>a.importedAssetReferenceSlatPanelGapStatus='unknown','GLB_SEMANTIC_INTEGER_INVALID','importedAssetReferenceSlatPanelGapMm']
];
const rows=[];
for(const [name,fn,code,path] of cases){
 const q=await candidate(mutated(fn),{requireSemanticNodes:true,requireReachableMesh:true});
 assert.equal(q.ok,false);assert(q.issues.some(i=>i.code===code&&i.path.endsWith(path)),name);rows.push({name,code,path,observedIssues:q.issues.map(i=>({code:i.code,path:i.path}))});
}
assert.equal(H(readFileSync(p)),H(src));const out={terminal:'PASS_SCOPE_NEGATIVE_SYNTHETIC_MUTATIONS_ONLY',actualInputUnmodified:true,cases:rows};
writeFileSync(new URL('./negative-audit.json',import.meta.url),JSON.stringify(out,null,2)+'\n',{flag:'wx'});console.log(out.terminal,rows.length);
