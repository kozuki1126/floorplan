import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import {drawingPdfBlob,jsonBlob,pdfArtifactLineage} from './exporters';
const mock=vi.hoisted(()=>({pdf:vi.fn(),svg:vi.fn()}));
vi.mock('./planSvgAsync',()=>({buildDrawingPdfAsync:mock.pdf,buildPlanSvgAsync:mock.svg}));
const doc=makeDocument(createDefaultProject('retail'),[],[],[]);
const options={levelId:doc.levels[0]!.id,drawingScaleMode:'jis' as const};
const expectedPdf=new Blob([Uint8Array.of(37,80,68,70)],{type:'application/pdf'});
beforeEach(()=>{vi.stubGlobal('window',{});mock.pdf.mockReset();mock.pdf.mockResolvedValue(expectedPdf);});
afterEach(()=>vi.unstubAllGlobals());
describe('ordinary A3 optional capture adapter, default no sidecar',()=>{
 it('default exact original normal arguments and Blob, no observer parameter',async()=>{
  const result=await drawingPdfBlob(doc,options);expect(result).toBe(expectedPdf);
  const args=mock.pdf.mock.calls[0]!;expect(args).toHaveLength(4);expect(args[0]).toBe(doc);expect(args[1]).toEqual(options);
  const m=pdfArtifactLineage(doc,'a3-jis-plan',options.levelId);expect(args[3]).toEqual({fileId:m.fileId,title:m.title,subject:m.subject,keywords:m.keywords,creator:'floorplan v3.0'});
 });
 it('enabled optional capture receives same original doc, canonical source, metadata, options and observer',async()=>{
  const captureSource=vi.fn(),onDiscardedOwnTimeout=vi.fn(),capture={ownerInvocation:{},captureSource,onDiscardedOwnTimeout};
  const result=await drawingPdfBlob(doc,options,capture);expect(result).toBe(expectedPdf);expect(captureSource).toHaveBeenCalledOnce();
  const args=mock.pdf.mock.calls[0]!;expect(args).toHaveLength(7);expect(args[4]).toBe(false);expect(args[5]).toBe(false);expect(args[6]).toBe(capture);
  const [input,sidecar]=captureSource.mock.calls[0]!;expect(input.document).toBe(doc);expect(input.options).toBe(args[1]);expect(input.creationDate).toBe(args[2]);expect(input.metadata).toBe(args[3]);expect(sidecar.canonicalText).toBe(await jsonBlob(doc).text());expect(sidecar.ownShapeText).toBeTruthy();
  expect(onDiscardedOwnTimeout).not.toHaveBeenCalled();const old=pdfArtifactLineage(doc,'a3-jis-plan',options.levelId),observed=vi.fn();expect(pdfArtifactLineage(doc,'a3-jis-plan',options.levelId,observed)).toEqual(old);expect(observed).toHaveBeenCalledOnce();
 });
 it('throwing optional callback cannot alter successful ordinary result, observer absent',async()=>{
  const captureSource=vi.fn(()=>{throw Error('sidecar failed');}),capture={ownerInvocation:{},captureSource,onDiscardedOwnTimeout:vi.fn()};
  expect(await drawingPdfBlob(doc,options,capture)).toBe(expectedPdf);expect(captureSource).toHaveBeenCalledOnce();expect(mock.pdf.mock.calls[0]).toHaveLength(4);
 });
 it('unrepresentable raw sidecar fails closed without affecting ordinary source or lineage',async()=>{
  const altered=Object.defineProperty({...doc},'hidden',{value:1,enumerable:false});const capture={ownerInvocation:{},captureSource:vi.fn(),onDiscardedOwnTimeout:vi.fn()};
  expect(await drawingPdfBlob(altered,options,capture)).toBe(expectedPdf);expect(capture.captureSource).not.toHaveBeenCalled();expect(mock.pdf.mock.calls[0]).toHaveLength(4);
  expect(await jsonBlob(altered).text()).toBe(await jsonBlob(doc).text());expect(pdfArtifactLineage(altered,'a3-jis-plan',options.levelId)).toEqual(pdfArtifactLineage(doc,'a3-jis-plan',options.levelId));
 });
 it('non-JIS fit and ordinary worker failures maintain original response/error without creating proof',async()=>{
  const capture={ownerInvocation:{},captureSource:vi.fn(),onDiscardedOwnTimeout:vi.fn()};
  expect(await drawingPdfBlob(doc,{...options,drawingScaleMode:'fit'},capture)).toBe(expectedPdf);expect(capture.captureSource).not.toHaveBeenCalled();expect(mock.pdf.mock.calls[0]).toHaveLength(4);
  const original=new Error('ordinary worker timeout');mock.pdf.mockRejectedValueOnce(original);await expect(drawingPdfBlob(doc,options,capture)).rejects.toBe(original);expect(capture.onDiscardedOwnTimeout).not.toHaveBeenCalled();
 });
});
