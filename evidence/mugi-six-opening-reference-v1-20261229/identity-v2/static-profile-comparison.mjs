// Read-only independent raw JSON source profile comparison; not parser execution.
import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
const p='/tmp/mugi-current1255-cad-w5-1303-native/';
const rawText=readFileSync(p+'parsed.json','utf8'),raw=JSON.parse(rawText),old=readFileSync(p+'canonical.json','utf8');
const sort=v=>Array.isArray(v)?v.map(sort):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sort(v[k])])):v;
const stringify=v=>JSON.stringify(sort(v),null,2),H=s=>createHash('sha256').update(s).digest('hex');
const neutral={template:'work',projection:'perspective',layers:{spaces:true,walls:true,openings:true,ceilings:false,fixtures:true,obstacles:true,annotations:true,underlays:true},sectionBox:{enabled:false,minX:-1000,maxX:1000,minY:-1000,maxY:1000,minZ:-1000,maxZ:1000},showShadows:true,showEdges:true,showGrid:true,exposure:1};
const full=stringify(raw),walk=stringify({...raw,updatedAt:'1970-01-01T00:00:00.000Z',viewSettings:neutral});
if(H(rawText)!=='86671fdaf5554d081d5b67d19bb2076a744294341c46115627da7ff663749850'||H(full)!=='015ca5c9c0a66392d9f4975bf34781d82a980b41515d1bd6880ddd4d2d62be5e'||H(walk)!=='2bb505687985b92e123b47481fb919fc1ac0b2ba77073f4950d8b53451a515a7'||walk!==old||full===old)throw Error('identity profile witness HOLD');
const oldDoc=JSON.parse(old);
const differences=Object.keys(raw).filter(k=>stringify(raw[k])!==stringify(oldDoc[k]));
if(JSON.stringify(differences.sort())!==JSON.stringify(['updatedAt','viewSettings']))throw Error('other source changed');
console.log(JSON.stringify({terminal:'RAW_NATIVE_FULL_VS_HISTORICAL_NEUTRAL_PROFILE_STATIC_EXACT',rawNativeSHA:H(rawText),fullCanonicalSHA:H(full),historicalSceneCanonicalSHA:H(old),historicalSceneReproducedByteExact:walk===old,differingTopLevelKeys:differences,actualCurrentParserNotExecuted:true,rawUpdatedAt:raw.updatedAt,historicalUpdatedAt:oldDoc.updatedAt,rawViewSettings:raw.viewSettings,historicalViewSettings:oldDoc.viewSettings},null,2));
