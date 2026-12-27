import {describe,it,expect} from 'vitest';
import {fixtureCsvPositionMetres,fixtureCsvProjectedMm} from './fixtureCsvPrecisionReference';
describe('CSV display representation only',()=>{
 it('preserves existing integral mm rows',()=>{expect(fixtureCsvPositionMetres(7)).toBe('7.000');expect(fixtureCsvPositionMetres(2.45)).toBe('2.450');expect(fixtureCsvProjectedMm(743)).toBe('743');});
 it('retains actual 90-degree MRS-060 source quarter/half mm',()=>{expect(fixtureCsvPositionMetres(11.72075)).toBe('11.72075');expect(fixtureCsvPositionMetres(6.22925)).toBe('6.22925');expect(fixtureCsvProjectedMm(743.5)).toBe('743.5');});
 it('declared max representation precision, no float-noise/exponent',()=>{expect(fixtureCsvProjectedMm(743.50000000001)).toBe('743.5');expect(fixtureCsvPositionMetres(1.23456789)).toBe('1.234568');expect(fixtureCsvProjectedMm(123.456789)).toBe('123.457');expect(fixtureCsvPositionMetres(-0)).toBe('0.000');expect(fixtureCsvProjectedMm(-0.000001)).toBe('0');expect(()=>fixtureCsvPositionMetres(NaN)).toThrow();expect(()=>fixtureCsvProjectedMm(Infinity)).toThrow();});
});