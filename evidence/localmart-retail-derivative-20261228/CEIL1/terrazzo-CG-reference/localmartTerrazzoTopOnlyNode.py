#!/usr/bin/env python3
"""Source-only local CG top-face terrazzo reference; no scene/render invocation.
Use one explicit clone of actual Shell_Floor material; preserve exact original RGB palette,
base color texture/factor outside mask, roughness, normals, existing textures, source geometry.
No product/material installation or slip certification."""
import math
FACTOR=(0.7304607400847158,0.6866853124288864,0.6104955708001716)
PALETTE=((220,219,214),(229,226,219),(211,212,209),(225,220,213))
BASE=(244,241,235)
def need(x,m):
 if not x:raise ValueError(m)
def srgb_linear(n):
 x=n/255.
 return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
def color(n):return tuple(srgb_linear(x)*f for x,f in zip(n,FACTOR))+(1.,)
def install_floor_variant(floor,all_source_objects):
 need(floor.name=='Shell_Floor' and floor.type=='MESH' and len(floor.material_slots)==1,'one explicit physical floor owner')
 original=floor.material_slots[0].material
 need(original and original.use_nodes,'actual source node material')
 owners=[o.name for o in all_source_objects if o.type=='MESH' and any(s.material==original for s in o.material_slots)]
 need(owners==['Shell_Floor'],'strict isolated actual source material ownership')
 prior=[n for n in original.node_tree.nodes if n.type=='BSDF_PRINCIPLED'];need(len(prior)==1,'actual one source shader')
 prior=prior[0];need(all(prior.inputs[k].is_linked for k in ('Base Color','Roughness','Normal')),'existing real source maps required')
 variant=original.copy();variant.name='CG_REFERENCE_LOCALMART_TERRAZZO_FINE_AGGREGATE_V1';floor.material_slots[0].material=variant
 nt=variant.node_tree;nodes=nt.nodes;links=nt.links
 bs=next(n for n in nodes if n.type=='BSDF_PRINCIPLED');old=bs.inputs['Base Color'].links[0];source_socket=old.from_socket
 # All new nodes named in explicit group; no image creation, loading, texture-size or native source change.
 created=[]
 def new(kind,label):
  n=nodes.new(kind);n.name='CG_TERRAZZO_'+label;n.label=n.name;created.append(n.name);return n
 def link(a,b):links.new(a,b)
 geom=new('ShaderNodeNewGeometry','world_surface')
 sep=new('ShaderNodeSeparateXYZ','position_xy');link(geom.outputs['Position'],sep.inputs[0])
 xy=new('ShaderNodeCombineXYZ','metres_xy');link(sep.outputs['X'],xy.inputs['X']);link(sep.outputs['Y'],xy.inputs['Y']);xy.inputs['Z'].default_value=0
 noise=new('ShaderNodeTexNoise','domain_warp');noise.noise_dimensions='2D';noise.inputs['Scale'].default_value=85.;noise.inputs['Detail'].default_value=2.;noise.inputs['Roughness'].default_value=.5;link(xy.outputs[0],noise.inputs['Vector'])
 sub=new('ShaderNodeVectorMath','warp_center');sub.operation='SUBTRACT';link(noise.outputs['Color'],sub.inputs[0]);sub.inputs[1].default_value=(.5,.5,.5)
 scale=new('ShaderNodeVectorMath','warp_metres');scale.operation='SCALE';link(sub.outputs['Vector'],scale.inputs[0]);scale.inputs['Scale'].default_value=.004
 warp=new('ShaderNodeVectorMath','warped_world_xy');warp.operation='ADD';link(xy.outputs[0],warp.inputs[0]);link(scale.outputs['Vector'],warp.inputs[1])
 vor=new('ShaderNodeTexVoronoi','aggregate_cell_31_25mm');vor.voronoi_dimensions='2D';vor.feature='F1';vor.distance='EUCLIDEAN';vor.inputs['Scale'].default_value=32.;vor.inputs['Randomness'].default_value=1.;link(warp.outputs['Vector'],vor.inputs['Vector'])
 idc=new('ShaderNodeSeparateColor','deterministic_cell_id');idc.mode='RGB';link(vor.outputs['Color'],idc.inputs['Color'])
 rad=new('ShaderNodeMapRange','radius_fraction_12_to_24');rad.clamp=True;link(idc.outputs['Red'],rad.inputs['Value']);rad.inputs['From Min'].default_value=0;rad.inputs['From Max'].default_value=1;rad.inputs['To Min'].default_value=.12;rad.inputs['To Max'].default_value=.24
 edge=new('ShaderNodeMath','distance_minus_radius');edge.operation='SUBTRACT';link(vor.outputs['Distance'],edge.inputs[0]);link(rad.outputs['Result'],edge.inputs[1])
 mask=new('ShaderNodeMapRange','smooth_half_mm_edge');mask.clamp=True;mask.interpolation_type='SMOOTHSTEP';link(edge.outputs[0],mask.inputs['Value']);mask.inputs['From Min'].default_value=-.015;mask.inputs['From Max'].default_value=.015;mask.inputs['To Min'].default_value=1;mask.inputs['To Max'].default_value=0
 # True Normal is unperturbed source geometric normal, top-only; bottom and sides remain exact old BaseColor.
 nsep=new('ShaderNodeSeparateXYZ','geometric_normal_z');link(geom.outputs['True Normal'],nsep.inputs[0])
 top=new('ShaderNodeMath','strict_top_face');top.operation='GREATER_THAN';link(nsep.outputs['Z'],top.inputs[0]);top.inputs[1].default_value=.99
 absz=new('ShaderNodeMath','position_fl_zero_abs');absz.operation='ABSOLUTE';link(sep.outputs['Z'],absz.inputs[0]);zgate=new('ShaderNodeMath','strict_source_top_fl_0');zgate.operation='LESS_THAN';link(absz.outputs[0],zgate.inputs[0]);zgate.inputs[1].default_value=.00001
 both=new('ShaderNodeMath','geometric_top_and_exact_fl');both.operation='MULTIPLY';link(top.outputs[0],both.inputs[0]);link(zgate.outputs[0],both.inputs[1])
 combined=new('ShaderNodeMath','top_only_chip_mask');combined.operation='MULTIPLY';link(mask.outputs['Result'],combined.inputs[0]);link(both.outputs[0],combined.inputs[1])
 ramp=new('ShaderNodeValToRGB','existing_source_chip_palette');ramp.color_ramp.interpolation='CONSTANT';elements=ramp.color_ramp.elements
 elements[0].position=0;elements[0].color=color(PALETTE[0]);elements[1].position=.75;elements[1].color=color(PALETTE[3])
 for i in (1,2):elements.new(i*.25).color=color(PALETTE[i])
 link(idc.outputs['Green'],ramp.inputs['Fac'])
 mix=new('ShaderNodeMixRGB','one_basecolor_socket');mix.blend_type='MIX';mix.use_clamp=False;link(combined.outputs[0],mix.inputs[0]);link(source_socket,mix.inputs[1]);link(ramp.outputs['Color'],mix.inputs[2]);links.remove(old);link(mix.outputs[0],bs.inputs['Base Color'])
 return original,variant,{'createdNodes':created,'owner':'Shell_Floor','roughnessSourcePreserved':True,'normalSourcePreserved':True,'baseColorOutsideChipMaskPreserved':True,'worldCellMm':31.25,'radiusFraction':[.12,.24],'unwarpedDiameterMm':[7.5,15.0],'worldWarpAmplitudeMm':4.0,'edgeHalfWidthMm':.46875,'paletteSrgb8':[list(x)for x in PALETTE],'paletteLinearAfterExactOriginalFactor':[list(color(x))for x in PALETTE],'explicitFictionalReference':True}
def restore_floor(floor,original,variant):
 need(floor.material_slots[0].material==variant,'exact material owner restoration');floor.material_slots[0].material=original
