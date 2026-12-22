"""Blender -b -t 2 -P scripts/life/terrace.py -- output.json
Orthographic terrace kit. X across, Y up the rake, Z height. No imported assets."""
import bpy, json, sys, math
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
def box(x,y,z,w,d,h,k):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x,y,z))
    obj=bpy.context.object
    obj.scale=(w,d,h)
    obj.name=k
    obj['ink']=k
for i in range(6):
    box(0,i,i*.48-0.18,12,1,.36,'step')
    box(0,i-.5,i*.48,12,.06,.05,'edge')
for x in [-5.7,5.7]:
    box(x,5,4,.2,.3,7,'post')
    box(x,4,7,.14,3,.14,'post')
    for j in range(3):
        box(x*.84+j*.34-.34,3,6.65,.28,.18,.35,'lamp')
    for i in range(6):
        box(x,i,.48*i+.52,.07,.07,1.04,'bar')
        o=box(x,i,.48*i+1.04,.09,1.14,.09,'bar')
        bpy.context.object.rotation_euler.x=math.atan(.48)
box(0,4.6,7.22,12.6,3.8,.22,'post')
box(0,2.7,7.16,12.6,.15,.25,'edge')
box(0,5.48,3.36,12,.12,1.62,'wall')
for x in range(-6,7,2):
    box(x,-.58,.44,.085,.085,1.18,'bar')
box(0,-.58,1.03,12.1,.09,.09,'edge')
box(0,-.64,.35,11.9,.05,1.08,'cloth')
bpy.context.view_layer.update()
faces=[]
eye=Vector((.12,-1,.29))
for o in bpy.context.scene.objects:
    for f in o.data.polygons:
        if f.normal.dot(eye)<=0: continue
        vs=[o.matrix_world @ o.data.vertices[i].co for i in f.vertices]
        faces.append((sum(v.dot(eye) for v in vs)/4,[o['ink'],round(f.normal.z*.3+f.normal.x*.15,2),*[round(c,3) for v in vs for c in v]]))
with open(sys.argv[sys.argv.index('--')+1],'w') as stream:
    json.dump([f for _,f in sorted(faces)],stream,separators=(',',':'))
