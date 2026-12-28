"""Pure deterministic renderer-reference unit tests. No Blender/browser/render."""
import copy,hashlib,json,struct,unittest,zlib
from walkthrough_renderer_image_alias_v1 import prepare_renderer_reference,_analyze_exact,parse,MAX_IMAGES
def chunk(k,d):
 return struct.pack('>I4s',len(d),k)+d+struct.pack('>I',zlib.crc32(k+d)&0xffffffff)
def png():
 return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',1,1,8,6,0,0,0))+chunk(b'IDAT',zlib.compress(b'\0\x10\x20\x30\xff'))+chunk(b'IEND',b'')
def pack(j,b):
 q=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode();q+=b' '*(-len(q)%4)
 payload=struct.pack('<I4s',len(q),b'JSON')+q+struct.pack('<I4s',len(b),b'BIN\0')+b
 return struct.pack('<4sII',b'glTF',2,len(payload)+12)+payload
def fixture():
 p=png();p+=b'\0'*(-len(p)%4)
 j={'asset':{'version':'2.0'},'scenes':[{'nodes':[]}],'scene':0,'nodes':[],'bufferViews':[{'buffer':0,'byteOffset':0,'byteLength':len(p)}],'buffers':[{'byteLength':len(p)}],'accessors':[],'materials':[{'pbrMetallicRoughness':{'baseColorTexture':{'index':0,'texCoord':0}}},{'pbrMetallicRoughness':{'baseColorTexture':{'index':1,'texCoord':1}}}],'textures':[{'source':0,'sampler':0,'name':'A'},{'source':1,'sampler':1,'name':'B'}],'images':[{'bufferView':0,'mimeType':'image/png'},{'bufferView':0,'mimeType':'image/png'}],'samplers':[{'wrapS':10497,'wrapT':10497},{'wrapS':10497,'wrapT':10497}],'meshes':[]}
 return j,p
class RendererImageAliasV1(unittest.TestCase):
 def test_disabled_never_rewrites_or_admits(self):
  raw=b'not-glb'
  o,r=prepare_renderer_reference(raw);self.assertIs(o,raw);self.assertEqual(r['sourceSHA'],r['candidateSHA']);self.assertFalse(r['rendererAdmission'])
 def test_unadmitted_and_source_mismatch(self):
  raw=pack(*fixture());sha=hashlib.sha256(raw).hexdigest()
  with self.assertRaises(AssertionError):prepare_renderer_reference(raw,enabled=True,expected_source_sha=sha)
  with self.assertRaises(AssertionError):prepare_renderer_reference(raw,enabled=True,expected_source_sha='c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09')
 def test_exact_alias_keeps_wrappers_material_slots_json_bin(self):
  j,b=fixture();raw=pack(j,b);before=raw[:]
  out,r=_analyze_exact(raw);k,kbin=parse(out)
  self.assertEqual(raw,before);self.assertEqual(kbin,b);self.assertEqual(k['materials'],j['materials'])
  self.assertEqual(len(k['images']),1);self.assertEqual(k['textures'],[{**t,'source':0}for t in j['textures']])
  self.assertEqual(r['candidateImageRows'],1);self.assertEqual(r['textureWrapperCount'],2);self.assertFalse(r['rendererAdmission']);self.assertEqual(_analyze_exact(raw),(out,r))
 def test_no_alias_is_byte_exact(self):
  j,b=fixture();j['images'].pop();j['textures'][1]['source']=0;raw=pack(j,b);out,r=_analyze_exact(raw)
  self.assertEqual(out,raw);self.assertEqual(r['candidateSHA'],r['sourceSHA'])
 def test_different_semantic_role_is_hold(self):
  j,b=fixture();j['materials'][1]={'normalTexture':{'index':1}}
  with self.assertRaises(AssertionError):_analyze_exact(pack(j,b))
 def test_different_sampler_is_hold(self):
  j,b=fixture();j['samplers'][1]['wrapS']=33071
  with self.assertRaises(AssertionError):_analyze_exact(pack(j,b))
 def test_equal_bytes_but_separate_views_is_hold(self):
  j,b=fixture();j['bufferViews'].append({'buffer':0,'byteOffset':len(b),'byteLength':len(b)});j['images'][1]['bufferView']=1;j['buffers'][0]['byteLength']=2*len(b)
  with self.assertRaises(AssertionError):_analyze_exact(pack(j,b+b))
 def test_external_image_or_buffer_is_hold(self):
  j,b=fixture();j['images'][1]={'uri':'external.png','mimeType':'image/png'}
  with self.assertRaises(AssertionError):_analyze_exact(pack(j,b))
  j,b=fixture();j['buffers'][0]['uri']='external.bin'
  with self.assertRaises(AssertionError):_analyze_exact(pack(j,b))
 def test_unknown_extensions_and_role_are_hold(self):
  j,b=fixture();j['extensionsUsed']=['KHR_texture_basisu']
  with self.assertRaises(AssertionError):_analyze_exact(pack(j,b))
  j,b=fixture();j['materials'][0]['extensions']={'unknown':{}}
  with self.assertRaises(AssertionError):_analyze_exact(pack(j,b))
  j,b=fixture();j['materials'][1]={'emissiveTexture':{'index':1}}
  with self.assertRaises(AssertionError):_analyze_exact(pack(j,b))
 def test_unknown_texture_metadata_or_unused_wrapper_is_hold(self):
  j,b=fixture();j['textures'][0]['extensions']={'KHR_texture_transform':{}}
  with self.assertRaises(AssertionError):_analyze_exact(pack(j,b))
  j,b=fixture();j['materials'].pop()
  with self.assertRaises(AssertionError):_analyze_exact(pack(j,b))
 def test_png_crc_malformed_and_accessor_sharing_hold(self):
  j,b=fixture();bad=bytearray(b);bad[29]^=1
  with self.assertRaises(AssertionError):_analyze_exact(pack(j,bytes(bad)))
  j,b=fixture();j['accessors']=[{'bufferView':0}]
  with self.assertRaises(AssertionError):_analyze_exact(pack(j,b))
 def test_malformed_glb_and_duplicate_json_key_hold(self):
  raw=pack(*fixture())
  with self.assertRaises(AssertionError):_analyze_exact(raw[:-1])
  jb=b'{"images":[],"images":[]}';jb+=b' '*(-len(jb)%4)
  body=struct.pack('<I4s',len(jb),b'JSON')+jb+struct.pack('<I4s',0,b'BIN\0')
  with self.assertRaises(ValueError):parse(struct.pack('<4sII',b'glTF',2,len(body)+12)+body)
 def test_image_count_cap(self):
  j,b=fixture();j['images']=[j['images'][0]]*(MAX_IMAGES+1)
  with self.assertRaises(AssertionError):_analyze_exact(pack(j,b))
if __name__=='__main__':unittest.main()
