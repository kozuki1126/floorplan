import {it,expect} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compileAtelierC01HatchSourceTapeV1} from '../src/lib/a3AtelierCeilingHatchV1';
const H=(b:Uint8Array)=>createHash('sha256').update(b).digest('hex');
it('exact ordinary ATELIER C01 source and canonical, typed hatch tape only',async()=>{
 const P='/workspace/scratch/ccdb7c42ce26/floor-point-anchor-keyboard1432-work/raw-B/atelier',out=process.env.ATELIER_C01_HATCH_TAPE_OUT!;
 expect(out).toMatch(/^\/tmp\/atelier-c01-hatch-v1-[a-z0-9-]+$/);mkdirSync(out,{recursive:false});
 const s=readFileSync(P+'/ordinary-plan.svg'),c=readFileSync(P+'/native.json');
 expect(H(s)).toBe('0c492e37c74da15cfc3d7765b91190deb57304ac8e2b8eb1cad35e207c168c42');
 expect(H(c)).toBe('e6ef6fea421e53931b98c337ebdab44b599c2ebeaacd1074ecf62f44a02e6bbc');
 const q=await compileAtelierC01HatchSourceTapeV1(s.toString('utf8'),c.toString('utf8'),true);
 const write=(n:string,v:string|Uint8Array)=>writeFileSync(out+'/'+n,v,{flag:'wx'});write('source-FP-01.svg',s);write('source-native.json',c);write('actual-c01-hatch-tape.json',JSON.stringify(q,null,2)+'\n');
 expect(q.ok,q.ok?'':q.issue+':'+q.reason).toBe(true);if(!q.ok)throw Error(q.issue);
 expect(q.sourcePattern.tiles).toHaveLength(567);expect(q.sourcePaintLeafIndex).toBe(29);expect(q.nativePdfProduced).toBe(false);expect(q.fullDrawingTapeProduced).toBe(false);
});
