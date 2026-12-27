import {afterEach,describe,it,expect,vi} from 'vitest';
import {OPENING_MARK_NATIVE_PROFILE,type OpeningMarkWorkerRequest} from './architecturalOpeningMarkWorkerProtocol';
const M=vi.hoisted(()=>({verify:vi.fn(),inspect:vi.fn(),build:vi.fn(),parse:vi.fn()}));
vi.mock('./architecturalOpeningFontPack',()=>({verifyFont:M.verify}));
vi.mock('./architecturalOpeningMarkDiagnostic',()=>({inspectOpeningMarkDiagnostic:M.inspect}));
vi.mock('./architecturalOpeningMarkDiagnosticPdf',()=>({buildOpeningMarkDiagnosticPdf:M.build}));
vi.mock('./svgCanvasRenderer',()=>({parseSvg:M.parse}));
const mark={mark:'E01',openingId:'opening',hostWallId:'wall',origin:'derived'},row={mark:'E01',sourceText:'E01 test'};
const source={ok:true,sourceSvg:'svg',marks:[mark],admitted:{rows:[row],observation:{projectId:'p',revision:'revision'}}};
async function fresh(){
 vi.resetModules();vi.clearAllMocks();
 const scope:{onmessage:((e:{data:unknown})=>Promise<void>)|null;postMessage:ReturnType<typeof vi.fn>}={onmessage:null,postMessage:vi.fn()};
 vi.stubGlobal('self',scope);vi.stubGlobal('OffscreenCanvas',class{});vi.stubGlobal('CompressionStream',class{});
 M.verify.mockResolvedValue('font');M.inspect.mockReturnValue(source);M.parse.mockReturnValue({attributes:{'data-scale-denominator':'100'}});
 const buffer=new TextEncoder().encode('%PDF-test').buffer;
 M.build.mockResolvedValue({profile:OPENING_MARK_NATIVE_PROFILE,sourceSvg:'svg',marks:[mark],rows:[row],id:'A'.repeat(32),buffer});
 await import('./architecturalOpeningMarkNative.worker');return {scope,buffer};
}
const req=()=>({kind:'opening-marks-native',document:{},levelId:'l',fontRaw:new ArrayBuffer(4)}as unknown as OpeningMarkWorkerRequest);
afterEach(()=>vi.unstubAllGlobals());
describe('explicit separate AOP3 worker contract (mock writer boundary; no raster claim)',()=>{
 it('verified exact lineage, one transfer and one terminal only',async()=>{
  const {scope,buffer}=await fresh(),r=req();await scope.onmessage!({data:r});await scope.onmessage!({data:r});
  expect(M.verify).toHaveBeenCalledWith(r.fontRaw);expect(M.build).toHaveBeenCalledTimes(1);expect(M.build).toHaveBeenCalledWith(r.document,'l','font');
  expect(scope.postMessage).toHaveBeenCalledTimes(1);
  expect(scope.postMessage).toHaveBeenCalledWith({ok:true,profile:OPENING_MARK_NATIVE_PROFILE,projectId:'p',levelId:'l',revision:'revision',rowCount:1,markCount:1,scale:100,fileId:'A'.repeat(32),buffer},[buffer]);
 });
 it('legacy profile request cannot be used for a marks export; no font/writer call',async()=>{
  const {scope}=await fresh();await scope.onmessage!({data:{...req(),kind:'opening-native'}});
  expect(M.verify).not.toHaveBeenCalled();expect(M.build).not.toHaveBeenCalled();expect(scope.postMessage).toHaveBeenCalledWith({ok:false,reason:'Error: worker unavailable'});
 });
 it('exact AOP2 admission negative stops before mark writer',async()=>{
  const {scope}=await fresh();M.inspect.mockReturnValue({ok:false,reason:'wrapped HOLD'});await scope.onmessage!({data:req()});
  expect(M.build).not.toHaveBeenCalled();expect(scope.postMessage).toHaveBeenCalledWith({ok:false,reason:'Error: wrapped HOLD'});
 });
 it('source/mark identity drift or mismatched profile is fail-closed',async()=>{
  const {scope}=await fresh();M.build.mockResolvedValue({profile:OPENING_MARK_NATIVE_PROFILE,sourceSvg:'svg',marks:[{...mark,openingId:'other'}],rows:[row]});await scope.onmessage!({data:req()});
  expect(scope.postMessage).toHaveBeenCalledWith({ok:false,reason:'Error: source identity HOLD'});
 });
});
