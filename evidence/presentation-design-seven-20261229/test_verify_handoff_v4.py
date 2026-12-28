"""Synthetic test-only contract; never actual user ZIP or GLB renderer result."""
import importlib.util,json,struct,unittest,pathlib,tempfile,zipfile
P=pathlib.Path(__file__).with_name('verify_handoff_v4.py')
s=importlib.util.spec_from_file_location('verify',P);v=importlib.util.module_from_spec(s);s.loader.exec_module(v)
def canonical():
 return {'app':'floorplan','version':4,'project':{'id':'fake-test','name':'test','storeType':'cafe'},'fixtures':[],'fixtureTypes':[],'assets':[],'ceilings':[{'id':'white','materialId':'mat_ceiling_white'}],'materials':[{'id':'mat_ceiling_white','category':'ceiling'}],'underlays':[]}
def data():
 return {'asset':{'version':'2.0'},'scenes':[{'nodes':[0]}],'nodes':[{'name':'Floorplan_DetailedExportModel','extras':{'projectName':'test','storeType':'cafe','units':'meters','viewportIndependent':True,'exportQuality':'detailed','importedFixtureCount':0,'cgExport':{'version':1,'ceilingPolicy':'include-registered','registeredCeilingIds':['white'],'includedCeilingIds':['white'],'passiveCeiling':{'policy':'passive-registered-white','changedCeilingIds':['white'],'untouchedCeilingIds':[]}}}}],'buffers':[{'byteLength':8}],'bufferViews':[{'buffer':0,'byteLength':8}],'images':[{'mimeType':'image/png','bufferView':0}],'textures':[{'source':0}],'materials':[{'pbrMetallicRoughness':{'baseColorTexture':{'index':0}}}]}
def pack(j):
 b=json.dumps(j,separators=(',',':')).encode();b+=b' '*(-len(b)%4);p=b'\x89PNG\r\n\x1a\n'
 return struct.pack('<IIIII',0x46546c67,2,28+len(b)+len(p),len(b),0x4e4f534a)+b+struct.pack('<II',len(p),0x004e4942)+p
class Contract(unittest.TestCase):
 def test_positive_resource_only(self):
  r=v.check_raw(pack(data()),canonical());self.assertEqual(r['externalUris'],0);self.assertEqual(r['uniqueEmbeddedImageViews'],1)
 def test_negative_raw(self):
  for mutate in [lambda j:j['buffers'][0].update(uri='network.bin'),lambda j:j['images'][0].update(uri='data:image/png;base64,AA'),lambda j:j['bufferViews'][0].update(byteLength=9),lambda j:j['textures'][0].update(source=2),lambda j:j['materials'][0]['pbrMetallicRoughness']['baseColorTexture'].update(index=-1),lambda j:j['nodes'][0]['extras']['cgExport'].update(tenantAuthoredReference={}),lambda j:j['nodes'][0]['extras']['cgExport']['passiveCeiling'].update(changedCeilingIds=[]),lambda j:j['nodes'][0]['extras'].update(importedFixtureCount=1)]:
   j=data();mutate(j);self.assertRaises(ValueError,v.check_raw,pack(j),canonical())
 def test_negative_zip_entry(self):
  # No synthetic positive ZIP download: assert a malformed temp test ZIP rejected,
  # not an admitted package or live request. No user data or file publication.
  with tempfile.TemporaryDirectory()as t:
   p=pathlib.Path(t)/'malformed.zip'
   with zipfile.ZipFile(p,'w')as z:z.writestr('../outside','x')
   self.assertRaises(ValueError,v.verify_zip,p)
if __name__=='__main__':unittest.main()
