"""Blender-only candidate material factory, source plan; no rendering/native mutation."""
import json,hashlib
from pathlib import Path
P=Path;D=P('/tmp/atelier-w1-jacket-drape-normal-v1')
def make_candidate_material(obj):
    import bpy
    receipt=json.loads((D/'analytic-receipt.json').read_text())
    assert receipt['terminal']=='PASS_SOURCE_ANALYTIC_JACKET_DRAPE_ONLY' and receipt['targetObject']==obj.name
    assert obj.type=='MESH' and len(obj.data.vertices)==370;obj.data.calc_loop_triangles();assert len(obj.data.loop_triangles)==736 and len(obj.data.materials)==1
    old=obj.data.materials[0];assert old and old.use_nodes
    bs=[n for n in old.node_tree.nodes if n.type=='BSDF_PRINCIPLED'];assert len(bs)==1
    b0=bs[0];assert not b0.inputs['Normal'].is_linked and not b0.inputs['Base Color'].is_linked and not b0.inputs['Roughness'].is_linked and not b0.inputs['Metallic'].is_linked
    color=tuple(b0.inputs['Base Color'].default_value);rough=float(b0.inputs['Roughness'].default_value);metal=float(b0.inputs['Metallic'].default_value)
    lin=lambda c:c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
    expected=tuple(lin(int('A48C67'[i:i+2],16)/255)for i in (0,2,4))+(1.0,)
    assert max(abs(a-b)for a,b in zip(color,expected))<1e-6 and abs(rough-.83)<1e-6 and metal==0
    m=old.copy();m.name='CG_ONLY_ATELIER_RIGHT2_JACKET_DRAPE_NORMAL_V1';tree=m.node_tree;nodes=tree.nodes;links=tree.links
    b=[n for n in nodes if n.type=='BSDF_PRINCIPLED'][0];before=len(nodes);p=receipt['field'];baseImages=len(bpy.data.images)
    geo=nodes.new('ShaderNodeNewGeometry');geo.label='Source world coordinates, metre';sep=nodes.new('ShaderNodeSeparateXYZ');links.new(geo.outputs['Position'],sep.inputs[0])
    def make(op,a,v=None,label=None):
        n=nodes.new('ShaderNodeMath');n.operation=op
        if label:n.label=label
        for i,val in enumerate((a,v)):
            if val is None:continue
            if isinstance(val,(int,float)):n.inputs[i].default_value=float(val)
            else:links.new(val,n.inputs[i])
        return n.outputs[0]
    y=make('SUBTRACT',sep.outputs['Y'],p['YcenterM'],'Y centered');z=make('SUBTRACT',sep.outputs['Z'],p['ZBottomM'],'Z bottom anchored')
    u=make('DIVIDE',y,p['YHalfM']);u2=make('MULTIPLY',u,u);uw=make('MAXIMUM',make('SUBTRACT',1.0,u2),0.0);wy=make('MULTIPLY',uw,uw)
    t=make('MINIMUM',make('MAXIMUM',make('DIVIDE',z,p['ZSpanM']),0.0),1.0);sw=make('SINE',make('MULTIPLY',t,3.141592653589793));wz=make('MULTIPLY',sw,sw);window=make('MULTIPLY',wy,wz,'hem/edge taper')
    terms=[]
    for i,q in enumerate(p['terms']):
        phase=make('ADD',make('MULTIPLY',y,2*3.141592653589793/q['wavelengthM']),make('MULTIPLY',z,q['driftRadPerM']))
        terms.append(make('MULTIPLY',make('SINE',phase),q['weight'],'anonymous fold component '+str(i+1)))
    field=make('MULTIPLY',window,make('ADD',make('ADD',terms[0],terms[1]),terms[2]),'drape height only')
    bump=nodes.new('ShaderNodeBump');bump.label='Normal only - 3.4mm nominal scale';bump.invert=False;bump.inputs['Strength'].default_value=p['strength'];bump.inputs['Distance'].default_value=p['distanceM'];links.new(field,bump.inputs['Height']);links.new(bump.outputs['Normal'],b.inputs['Normal'])
    assert tuple(b.inputs['Base Color'].default_value)==color and float(b.inputs['Roughness'].default_value)==rough and float(b.inputs['Metallic'].default_value)==metal and b.inputs['Normal'].is_linked
    assert not any(x.type in ('TEX_IMAGE','DISPLACEMENT')for x in nodes) and len(bpy.data.images)==baseImages and not b0.inputs['Normal'].is_linked
    return old,m,{'targetObject':obj.name,'sourceVertices':370,'sourceTriangles':736,'normalOnly':True,'addedNodes':len(nodes)-before,'newTextureImages':0,'sourceBaseColorRGBA':list(color),'sourceRoughness':rough,'sourceMetallic':metal,'fieldReceiptSHA':hashlib.sha256((D/'analytic-receipt.json').read_bytes()).hexdigest()}
