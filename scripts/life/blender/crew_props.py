# Blender 5.2, run from the project root. Local game axes: forward -Z, height Y.
import bpy, json, math, pathlib
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
data={}
def piece(color,x,y,z,w,h,d,shape='sphere',tilt=0):
    if shape=='ring':
        bpy.ops.mesh.primitive_torus_add(major_radius=.78,minor_radius=.22,major_segments=20,minor_segments=6,rotation=(0,math.pi/2,0))
        bpy.ops.object.transform_apply(location=False,rotation=True,scale=False)
    elif shape=='cube':
        bpy.ops.mesh.primitive_cube_add()
    else:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=10,ring_count=6)
    o=bpy.context.object
    o.name=kind+'_'+color
    o.location=(x,y,z)
    o.scale=(w,h,d)
    o.rotation_euler.x=tilt
    bpy.context.view_layer.update()
    mesh=o.data
    mesh.calc_loop_triangles()
    v,f=data.setdefault(kind,{}).setdefault(color,[[],[]])
    start=len(v)//3
    for p in mesh.vertices:
        v.extend(round(t*1000) for t in o.matrix_world @ p.co)
    for tri in mesh.loop_triangles:
        f.extend(start+i for i in tri.vertices)
kind='scooter'
for z in (-.62,.62):
    piece('202333',0,.28,z,.48,.28,.28,'ring')
    piece('a8afb1',0,.28,z,.096,.18,.18)
    piece('club',0,.45,z,.15,.13,.32)
piece('282939',0,.3,0,.175,.038,.44,'cube')
piece('club',0,.56,.4,.235,.25,.49)
piece('292432',0,.79,.32,.2,.08,.37)
piece('club',0,.66,-.42,.235,.47,.085,tilt=.23)
piece('club',0,1.08,-.32,.19,.15,.15)
piece('fffce8',0,1.1,-.44,.115,.115,.052)
piece('252536',0,1.09,-.3,.43,.028,.03,'cube')
piece('ea473c',0,.63,.86,.12,.046,.026)
for x in (-.28,.28):
    piece('91949a',x,1.19,-.32,.012,.12,.012,'cube')
    piece('282939',x,1.31,-.32,.075,.05,.024)
kind='max'
piece('bd7240',0,.44,0,.19,.225,.4)
piece('ffe3b7',0,.5,-.23,.16,.205,.15)
piece('club',0,.63,-.25,.18,.055,.17)
piece('bf7542',0,.76,-.28,.205,.19,.2)
piece('ffe3b7',0,.715,-.44,.116,.085,.12)
piece('28212a',0,.753,-.546,.05,.036,.03)
piece('eb847e',0,.65,-.48,.05,.061,.014)
piece('b36b3c',0,.535,.41,.054,.215,.05,tilt=.84)
for x in (-1,1):
    for z in (-.22,.2):
        piece('bc7042',.115*x,.225,z,.064,.208,.072)
        piece('ffe3b7',.115*x,.054,z-.023,.072,.054,.095)
    piece('754135',.184*x,.77,-.27,.065,.16,.108,tilt=.35)
    piece('241f26',.085*x,.803,-.453,.026,.032,.02)
    piece('ffffff',.084*x,.814,-.471,.009,.01,.009)
path=pathlib.Path('components/clubs/life/hood/acts/crewProps.json')
path.write_text(json.dumps(data,separators=(',',':'))+'\n')
print(path,path.stat().st_size)
