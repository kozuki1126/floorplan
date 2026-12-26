import json,subprocess,sys,tempfile,unittest,zipfile
from pathlib import Path
SCRIPT=Path(__file__).with_name('audit-model-sku-coverage.py')
class SkuAuditTest(unittest.TestCase):
    def test_literal_and_archive_leads(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d);(root/'src').mkdir();(root/'evidence').mkdir()
            (root/'src'/'fixture.ts').write_text('MMS-25 MS-250 MS-25; 日本語MREY-L06',encoding='utf-8')
            with zipfile.ZipFile(root/'evidence'/'old-ms-25.zip','w') as z:
                z.writestr('output/actual-source-manifest.json','{"sku":"MS-25"}')
                z.writestr('output/MREY-L06.glb',b'not inspected binary')
            (root/'evidence'/'bad.zip').write_bytes(b'broken')
            (root/'evidence'/'split.zip.part-aa').write_bytes(b'not reconstructed')
            report=root/'audit.json'
            subprocess.run([sys.executable,str(SCRIPT),'--root',str(root),'--sku','MS-25','--sku','MREY-L06','--sku','MS-2500','--out',str(report)],check=True,capture_output=True)
            r=json.loads(report.read_text())
            self.assertEqual(r['results']['MS-25']['count'],3)
            self.assertEqual(r['results']['MREY-L06']['count'],2)
            self.assertEqual(r['results']['MS-2500']['count'],0)
            self.assertEqual(r['stats']['zip_unreadable'],1)
            self.assertEqual(r['stats']['split_or_other_archives_not_reconstructed'],1)
            self.assertIn('no hit is not proof',r['limits'][-1])
if __name__=='__main__':unittest.main()
