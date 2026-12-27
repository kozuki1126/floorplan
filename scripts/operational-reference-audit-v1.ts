#!/usr/bin/env node
import {constants as fsConstants} from 'node:fs';
import {lstat,mkdir,open,realpath,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {basename,dirname,isAbsolute,join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parseDocument} from '../src/lib/storage';
import {buildOperationalReferenceAuditExportV1,OPERATIONAL_REFERENCE_EXPORT_CSV_FILENAME_V1,OPERATIONAL_REFERENCE_EXPORT_JSON_FILENAME_V1,OPERATIONAL_REFERENCE_EXPORT_NOTE_V1} from '../src/lib/operationalReferenceAuditExportV1';
import type {OperationalFrontRequestV1,OperationalProjectionRequestV1,OperationalReferenceSourceV1} from '../src/lib/operationalReferenceAuditV1';

/** Local, explicit reference report CLI. Never opens a Vite server, browser, or app.
 * Parser admission + raw/parsed reference-result parity; raw exact reference facts
 * remain the report source, no inferred defaults, migration or source file writes. */
const VERSION=1,MAX_NATIVE_BYTES=4*1024*1024,MAX_REQUEST_BYTES=64*1024;
const RECEIPT='operational-reference-audit-receipt.json';
const HELP='Usage: node operational-reference-audit-v1.mjs --source ABS_NATIVE_V4_JSON --requests ABS_EXPLICIT_REQUEST_JSON --out-dir ABS_NEW_DIRECTORY\n出力は別資料JSON/CSV/receiptのみ。開口・方向・奥行・対向什器は明示指定。実運用・法令・施工未評価。';
class CliError extends Error {constructor(public readonly code:string){super(code);this.name='OperationalReferenceCliError';}}
const fail=(code:string):never=>{throw new CliError(code);};
const sha=(b:Uint8Array|string)=>createHash('sha256').update(b).digest('hex');
const abs=(v:string)=>isAbsolute(v)&&resolve(v)===v&&basename(v)!==''&&basename(v)!=='.'&&basename(v)!=='..';
const isObj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exactKeys=(v:unknown,keys:readonly string[]):v is Record<string,unknown>=>isObj(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const id=(v:unknown):v is string=>typeof v==='string'&&v.length>0&&v.length<=256&&v.trim()===v;
export type OperationalReferenceCliRequestsV1={schemaVersion:1;projectionRequest:OperationalProjectionRequestV1|null;frontRequest:OperationalFrontRequestV1|null};
function parseRequests(v:unknown):OperationalReferenceCliRequestsV1{
 if(!exactKeys(v,['schemaVersion','projectionRequest','frontRequest'])||v.schemaVersion!==1)return fail('invalid-request-envelope');
 const p=v.projectionRequest,f=v.frontRequest;
 if(p!==null&&(!exactKeys(p,['levelId','openingId','toward','depthMm','basis'])||!id(p.levelId)||!id(p.openingId)||(p.toward!=='positive-normal'&&p.toward!=='negative-normal')||typeof p.depthMm!=='number'||!Number.isFinite(p.depthMm)||p.depthMm<=0||p.depthMm>100000||p.basis!=='nominal-opening-cut-from-wall-face'))return fail('invalid-explicit-projection-request');
 const ref=(x:unknown)=>exactKeys(x,['fixtureId','presetId','revision','basis'])&&id(x.fixtureId)&&id(x.presetId)&&id(x.revision)&&x.basis==='registered-native-plan-negative-y-reference';
 if(f!==null&&(!exactKeys(f,['levelId','first','second'])||!id(f.levelId)||!ref(f.first)||!ref(f.second)))return fail('invalid-explicit-front-request');
 return v as unknown as OperationalReferenceCliRequestsV1;
}
function parseArgs(args:readonly string[]){
 if(args.length!==6)return fail('invalid-arguments');const out:Record<string,string>=Object.create(null);const allowed=['--source','--requests','--out-dir'];for(let i=0;i<args.length;i+=2){const k=args[i],v=args[i+1];if(!allowed.includes(k)||Object.hasOwn(out,k)||!abs(v))return fail('invalid-absolute-path-arguments');out[k]=v;}if(new Set(Object.values(out)).size!==3)return fail('paths-must-be-distinct');return{source:out['--source'],requests:out['--requests'],outDir:out['--out-dir']};
}
async function readNativeInput(path:string,max:number,label:string){
 try{const before=await lstat(path);if(!before.isFile()||before.isSymbolicLink()||before.size<=0||before.size>max||await realpath(path)!==path)return fail(label+'-not-regular-canonical-file');
  const handle=await open(path,fsConstants.O_RDONLY|(fsConstants.O_NOFOLLOW??0));try{const s=await handle.stat();if(!s.isFile()||s.dev!==before.dev||s.ino!==before.ino||s.size!==before.size||s.mtimeMs!==before.mtimeMs)return fail(label+'-changed-during-open');const b=await handle.readFile();const after=await handle.stat();if(b.length!==before.size||after.size!==before.size||after.mtimeMs!==before.mtimeMs||after.ino!==before.ino||after.dev!==before.dev)return fail(label+'-changed-during-read');let text:string;try{text=new TextDecoder('utf-8',{fatal:true}).decode(b);}catch{return fail(label+'-invalid-utf8');}return{bytes:b.length,sha256:sha(b),text,device:s.dev,inode:s.ino};}finally{await handle.close();}
 }catch(e){if(e instanceof CliError)throw e;return fail(label+'-read-failed');}
}
async function notExisting(out:string){
 const parent=dirname(out);try{const stat=await lstat(parent);if(!stat.isDirectory()||stat.isSymbolicLink()||await realpath(parent)!==parent)return fail('output-parent-not-canonical-directory');}catch(e){if(e instanceof CliError)throw e;return fail('output-parent-missing');}
 try{await lstat(out);return fail('output-already-exists');}catch(e){if(e instanceof CliError)throw e;if((e as NodeJS.ErrnoException).code!=='ENOENT')return fail('output-path-check-failed');}
}
function parseJson(text:string,label:string):unknown{try{return JSON.parse(text);}catch{return fail(label+'-invalid-json');}}
function requireNativeV4(v:unknown):OperationalReferenceSourceV1{
 if(!isObj(v)||v.app!=='floorplan'||v.version!==4||Object.hasOwn(v,'document')||!isObj(v.project)||!id(v.project.id)||!id(v.updatedAt))return fail('direct-native-v4-required');
 for(const key of ['levels','verticalConnections','walls','openings','fixtures','fixtureTypes','assets'])if(!Array.isArray(v[key]))return fail('native-reference-array-missing');
 return v as unknown as OperationalReferenceSourceV1;
}
/** Only creates a new directory after all checks succeed. No existing path will be
 * overwritten, including symlink/file/dir. Last receipt is the completion witness. */
export async function runOperationalReferenceAuditCliV1(args:readonly string[]){
 const paths=parseArgs(args);await notExisting(paths.outDir);
 const raw=await readNativeInput(paths.source,MAX_NATIVE_BYTES,'source'),request=await readNativeInput(paths.requests,MAX_REQUEST_BYTES,'requests');if(raw.device===request.device&&raw.inode===request.inode)return fail('inputs-must-be-distinct-files');
 const native=requireNativeV4(parseJson(raw.text,'source'));const requests=parseRequests(parseJson(request.text,'requests'));
 let parsed;try{parsed=parseDocument(raw.text);}catch{return fail('native-parser-rejected');}if(!parsed||parsed.app!=='floorplan'||parsed.version!==4)return fail('native-parser-rejected');
 const opts={projectionRequest:requests.projectionRequest,frontRequest:requests.frontRequest};const original=await buildOperationalReferenceAuditExportV1({source:native,...opts});const parser=await buildOperationalReferenceAuditExportV1({source:parsed,...opts});
 if(original.report.source.state!=='captured'||parser.report.source.state!=='captured')return fail('source-fingerprint-unconfirmed');
 // Never let native parser normalizers silently make an operational fact known.
 // Both reports include exact geometry snapshot hashes when available. Source subset
 // fingerprints may differ because parser adds non-audit default metadata, but the
 // exact explicit request + reference result (including unassessed) must be identical.
 if(JSON.stringify(original.report.projection)!==JSON.stringify(parser.report.projection)||JSON.stringify(original.report.front)!==JSON.stringify(parser.report.front))return fail('native-parser-reference-mismatch');
 if(original.jsonFilename!==OPERATIONAL_REFERENCE_EXPORT_JSON_FILENAME_V1||original.csvFilename!==OPERATIONAL_REFERENCE_EXPORT_CSV_FILENAME_V1)return fail('unexpected-output-filename');
 const output=[{name:original.jsonFilename,text:original.json},{name:original.csvFilename,text:original.csv}];
 const receipt={schemaVersion:VERSION,terminal:'WRITTEN_OPERATIONAL_REFERENCE_ONLY',source:{file:basename(paths.source),format:'direct-native-floorplan-v4-utf8-json',bytes:raw.bytes,sha256:raw.sha256,referenceSubsetFingerprint:original.report.source},requests:{file:basename(paths.requests),bytes:request.bytes,sha256:request.sha256,selected:requests},parser:{entry:'src/lib/storage.ts:parseDocument',acceptedNativeV4:true,rawAndParsedExactReferenceResultsEqual:true,parsedReferenceSubsetFingerprint:parser.report.source,subsetFingerprintsEqual:original.report.source.sha256===parser.report.source.sha256,reportSource:'raw-native-after-parser-admission-and-reference-result-parity'},outputs:output.map(x=>({name:x.name,bytes:Buffer.byteLength(x.text,'utf8'),sha256:sha(x.text)})),status:{projection:original.report.projection.status==='reference-result'?original.report.projection.result.status:original.report.projection.status,front:original.report.front.status==='reference-result'?original.report.front.result.status:original.report.front.status},scope:original.report.scope,note:OPERATIONAL_REFERENCE_EXPORT_NOTE_V1,actualOperation:'not-assessed',legal:'not-assessed',installation:'not-assessed',approval:'not-assessed'};
 // Last path check plus atomic nonrecursive exclusive mkdir, file writes each wx.
 // If interrupted after mkdir, preserve any partial new outputs; absent final receipt
 // means incomplete. Never clean/delete/overwrite any existing directory or input.
 await notExisting(paths.outDir);try{await mkdir(paths.outDir,{recursive:false,mode:0o700});}catch{return fail('output-directory-create-failed');}
 try{for(const x of [...output,{name:RECEIPT,text:JSON.stringify(receipt,null,2)+'\n'}]){if(await realpath(paths.outDir)!==paths.outDir)return fail('output-directory-changed');await writeFile(join(paths.outDir,x.name),x.text,{encoding:'utf8',mode:0o600,flag:'wx'});}}catch(e){if(e instanceof CliError)throw e;return fail('output-write-failed-incomplete-retained');}
 return receipt;
}
async function main(){if(process.argv.length===3&&process.argv[2]==='--help'){console.log(HELP);return;}
 try{const r=await runOperationalReferenceAuditCliV1(process.argv.slice(2));console.log(JSON.stringify({terminal:r.terminal,files:[...r.outputs.map(x=>x.name),RECEIPT],status:r.status,actualOperation:r.actualOperation,note:r.note}));}catch(e){console.error(JSON.stringify({terminal:'HOLD_OPERATIONAL_REFERENCE_CLI',reason:e instanceof CliError?e.code:'unexpected-error',actualOperation:'not-assessed'}));process.exitCode=1;}}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)void main();
