import {it,expect} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {parseDocument} from '../src/lib/storage';
import {captureCanonicalDocument} from '../src/lib/a3RecoveryCanonicalSource';
import {buildPlanSvg,observeDensePrimaryLayoutV1} from '../src/lib/planSvg';
import {dxfBlob} from '../src/lib/exporters';
const OUT='/tmp/dense-primary-observer-v1-1342-actual';
const sha=(b:Uint8Array|string)=>createHash('sha256').update(b).digest('hex');
it('actual HIBIKI pre-throw common primary fragments; original HOLD and no export',async()=>{
 expect(existsSync(OUT)).toBe(false);
 const raw=readFileSync('assets/samples/fictional-projects/hibiki-original.floorplan.json','utf8');expect(sha(raw)).toBe('1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd');
 const d=parseDocument(raw);if(!d)throw Error('native source');const before=captureCanonicalDocument(d)!;expect(sha(before.canonicalText)).toBe('4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c');
 const hold='製図表の収容不可：ゾーン表の続き図面が必要です（出力保留）';
 expect(()=>buildPlanSvg(d,{levelId:'level_ground'})).toThrow(hold);const dx=await dxfBlob(d,{levelId:'level_ground'}).text();
 const r=observeDensePrimaryLayoutV1(d,'level_ground');if(!r.ok)throw Error(r.issue);
 expect(observeDensePrimaryLayoutV1(d,'level_ground')).toEqual(r);expect(()=>buildPlanSvg(d,{levelId:'level_ground'})).toThrow(hold);const dx1=await dxfBlob(d,{levelId:'level_ground'}).text();expect(dx1).toBe(dx);expect(captureCanonicalDocument(d)).toEqual(before);
 const {commonPrefix,...o}=r.observation;expect(o.drawingNumber).toBe('FP-01');expect(o.zoneRows).toHaveLength(9);expect(o.openingRows).toHaveLength(7);expect(o.fixtureIds).toHaveLength(28);
 mkdirSync(OUT);
 const outputs:Record<string,{bytes:number;sha256:string}>={};
 function save(name:string,data:string){const b=Buffer.from(data);writeFileSync(OUT+'/'+name,b,{flag:'wx'});outputs[name]={bytes:b.length,sha256:sha(b)};}
 save('source.canonical.json',before.canonicalText);save('primary-common-prefix.fragment.txt',commonPrefix);save('observation.json',JSON.stringify(o,null,2)+'\n');save('A0-ordinary.dxf',dx);save('A1-ordinary.dxf',dx1);
 writeFileSync(OUT+'/receipt.json',JSON.stringify({terminal:'DENSE_PRIMARY_OBSERVER_RAW_PENDING_INDEPENDENT',outputs,sourceSHA:sha(before.canonicalText),ordinaryHold:hold,primaryPlanRendered:false,drawingSetComplete:false,publicExport:false,jisCertification:false,physicalAdmission:false,svgExported:false},null,2)+'\n',{flag:'wx'});
},30000);
