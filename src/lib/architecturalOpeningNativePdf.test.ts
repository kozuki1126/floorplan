import {it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {jsPDF} from 'jspdf';
import {loadBusinessSample} from './businessSampleLibrary';
import {admit,prepareFonts} from './architecturalOpeningNativePdf';
import {verifyFont} from './architecturalOpeningFontPack';
import {ARCHITECTURAL_OPENING_FONT_PACK_PATH} from './architecturalOpeningFontLoader';
import type {FloorplanDocument} from '../types';
it('dedicated cold jsPDF instance has exact FLATERGB processor prior to raster addImage',async()=>{
 let d:FloorplanDocument|null=null;await loadBusinessSample('bakery',false,raw=>{d=JSON.parse(raw);return true});
 if(!d)throw Error('missing canonical bakery source');
 const raw=Uint8Array.from(readFileSync(new URL('../../public/'+ARCHITECTURAL_OPENING_FONT_PACK_PATH,import.meta.url)));const fonts=await verifyFont(raw.buffer);
 const s=admit(d,'level_ground'),api=jsPDF.API as unknown as {processFLATERGB?:unknown},previous=api.processFLATERGB;
 delete api.processFLATERGB;
 try{
  const {pdf,measured}=prepareFonts(s,fonts);
  expect(measured).toHaveLength(1);
  expect(typeof (pdf as unknown as {processFLATERGB?:unknown}).processFLATERGB).toBe('function');
  expect(typeof api.processFLATERGB).toBe('function');
 }finally{if(previous===undefined)delete api.processFLATERGB;else api.processFLATERGB=previous;}
});
