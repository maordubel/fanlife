import bpy,math
def render(out,angles=(0,40,90,180),z=1.15,scale=0.9,res=420,samples=8):
    sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=samples;sc.cycles.device='CPU';sc.cycles.use_denoising=False
    sc.render.resolution_x=res;sc.render.resolution_y=int(res*1.1);sc.render.image_settings.file_format='PNG'
    w=bpy.data.worlds.get('w') or bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True
    for n in w.node_tree.nodes:
        if n.type=='BACKGROUND':n.inputs[0].default_value=(.7,.75,.8,1);n.inputs[1].default_value=.6
    cd=bpy.data.cameras.new('c');cd.type='ORTHO';cd.ortho_scale=scale;c=bpy.data.objects.new('c',cd);sc.collection.objects.link(c);sc.camera=c
    ld=bpy.data.lights.new('l','SUN');ld.energy=3;ld.angle=.1;l=bpy.data.objects.new('l',ld);sc.collection.objects.link(l)
    for a in angles:
        r=math.radians(a);c.location=(math.sin(r)*4,-math.cos(r)*4,z);c.rotation_euler=(math.pi/2,0,r);l.rotation_euler=(math.radians(50),0,r-.7);sc.render.filepath=f'{out}-{a}.png';bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(c);bpy.data.objects.remove(l)
