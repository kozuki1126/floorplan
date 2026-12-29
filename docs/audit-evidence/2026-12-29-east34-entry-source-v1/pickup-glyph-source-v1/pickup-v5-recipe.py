"""Original simple 5x7 procedural glyphs; no external font or image dependencies.
Exact fixed source panel. Surface lettering offset 0.1mm, as previously preregistered text plane."""
def recipe():
    patterns={
        'P':('11110','10001','10001','11110','10000','10000','10000'),
        'I':('11111','00100','00100','00100','00100','00100','11111'),
        'C':('01111','10000','10000','10000','10000','10000','01111'),
        'K':('10001','10010','10100','11000','10100','10010','10001'),
        'U':('10001','10001','10001','10001','10001','10001','01110')}
    text='PICK UP'; cursor=0; ink=[]
    for i,ch in enumerate(text):
        if ch==' ': cursor+=2; continue
        for row,r in enumerate(patterns[ch]):
            for col,b in enumerate(r):
                if b=='1':ink.append((cursor+col,row))
        cursor+=5+(i<len(text)-1)
    assert cursor==37 and len(ink)==len(set(ink))
    x0=2.2-cursor*.016/2; top=1.716; z=-2.4469
    # Panel exactly unchanged, outward-facing closed manifold. Blender xyz=(gltf x,-gltf z,gltf y).
    x,y,w=1.8,1.55,-2.455;X,Y,W=2.6,1.77,-2.447
    v=[[x,y,w],[X,y,w],[X,Y,w],[x,Y,w],[x,y,W],[X,y,W],[X,Y,W],[x,Y,W]]
    # outward winding: raw source board prior geometric set, correct normals for rendering.
    f=[[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]]
    # Glyph cells use shared vertices, no overlapping coplanar triangles or font file.
    chars=[];idx={};faces=[]
    def vi(col,row):
        key=(col,row)
        if key not in idx:idx[key]=len(chars);chars.append([x0+col*.016,top-row*.016,z])
        return idx[key]
    for col,row in ink:
        a,b,c,d=vi(col,row),vi(col,row+1),vi(col+1,row+1),vi(col+1,row)
        faces.extend([[a,b,c],[a,c,d]])
    return {'text':text,'cellMm':16,'gridColumns':cursor,'inkCellCount':len(ink),'inkCells':ink,'roles':[{'name':'pickupPanel','vertsGltf':v,'faces':f,'sRGB':'#e2d8c5','roughness':.72},{'name':'pickupGlyph','vertsGltf':chars,'faces':faces,'sRGB':'#35423a','roughness':.8}]}
if __name__=='__main__':
    import json
    print(json.dumps(recipe(),indent=2))
