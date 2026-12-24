import {describe,expect,it,vi} from 'vitest';
import {selectShaderMaterialLease,shaderLeaseExpiryAction,releaseShaderMaterialLease, type LeaseCandidate} from './shaderMaterialLease';
const p=(id:number)=>({id,key:'exact-key-'+id});
const t=(id:string,estimatedBytes:number)=>({id,estimatedBytes});
const c=(id:string,programs:number[],textures=[t('shared',100)])=>({id,material:id,programs:programs.map(p),textures});
describe('bounded shader program owners',()=>{
 it('selects deterministic exact key cover with deduplicated texture memory and counts all retained programs',()=>{
  const out=selectShaderMaterialLease([p(1),p(2),p(3)],[c('a',[1,2]),c('b',[3,4]),c('c',[1]),c('d',[3])]);
  expect(out?.materials).toEqual(['a','d']);expect(out?.estimatedTextureBytes).toBe(100);expect(out?.programIds).toEqual([1,2,3]);
  const extra=selectShaderMaterialLease([p(1),p(2)],[c('a',[1,2,3])]);expect(extra?.programIds).toEqual([1,2,3]);
 });
 it('fails closed for incomplete coverage, unknown/invalid budget, duplicates and key mismatches',()=>{
  expect(selectShaderMaterialLease([p(1),p(2)],[c('a',[1])])).toBeNull();
  expect(selectShaderMaterialLease([p(1)],[c('a',[1], [t('x',NaN)])])).toBeNull();
  expect(selectShaderMaterialLease([p(1),p(1)],[c('a',[1])])).toBeNull();
  expect(selectShaderMaterialLease([p(1)],[{...c('a',[1]),programs:[{id:1,key:'wrong'}]}])).toBeNull();
  expect(selectShaderMaterialLease([p(1)],[c('a',[1], [t('x',101)])],{materials:16,programs:16,textureBytes:100})).toBeNull();
  expect(selectShaderMaterialLease([p(1)],[c('a',[1,2,3])],{materials:16,programs:2,textureBytes:100})).toBeNull();
  expect(selectShaderMaterialLease([p(1),p(2)],[c('a',[1]),c('b',[2])],{materials:1,programs:16,textureBytes:100})).toBeNull();
 });
 it('rejects two materials describing inconsistent texture source identity',()=>{
  const owners:LeaseCandidate<string>[]=[c('a',[1],[t('s',100)]),c('b',[2],[t('s',101)])];
  expect(selectShaderMaterialLease([p(1),p(2)],owners)).toBeNull();
 });
 it('defer TTL eviction across proof; never dispose twice; cleanup all even after one throws',()=>{
  expect(shaderLeaseExpiryAction({now:10,expiresAt:30,valid:true,pendingProof:false})).toBe('retain');
  expect(shaderLeaseExpiryAction({now:30,expiresAt:30,valid:true,pendingProof:true})).toBe('defer-release');
  expect(shaderLeaseExpiryAction({now:31,expiresAt:30,valid:true,pendingProof:false})).toBe('release');
  expect(shaderLeaseExpiryAction({now:10,expiresAt:30,valid:false,pendingProof:true})).toBe('defer-release');
  const dispose=vi.fn((x:string)=>{if(x==='a')throw Error('bad')});const release=releaseShaderMaterialLease(['a','b','a'],dispose);
  expect(release).toThrow();expect(dispose.mock.calls).toEqual([['a'],['b']]);release();expect(dispose).toHaveBeenCalledTimes(2);
 });
});
