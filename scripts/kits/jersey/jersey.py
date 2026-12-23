import bpy,bmesh,sys,math,numpy as np
from mathutils import Vector,Matrix,Quaternion
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)));from view import render
S=__import__('os').environ['JERSEY_WORK']
SL={};NK=1.02
args=sys.argv[sys.argv.index('--')+1:]
ID=args[0];LEVEL=int(args[1]) if len(args)>1 else 2;FR=int(args[2]) if len(args)>2 else 70
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=f'{S}/geo/{ID}.glb')
sc=bpy.context.scene
O={o.name.split('.')[0]:o for o in bpy.data.objects}
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
for o in list(bpy.data.objects):
    if o.name.startswith('Ico'):bpy.data.objects.remove(o)
body,cl=O['Body'],O['Clothes']
# every body is dressed at one size, so the same cloth falls the same way on a boy and on a man (the game fits it back by the bones)
K=1.63/(arm.matrix_world@arm.data.bones['head'].head_local).z
for x in bpy.data.objects:x.select_set(x.type in('MESH','ARMATURE'))
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
for x in bpy.data.objects:x.scale=[c*K for c in x.scale];x.location=[c*K for c in x.location]
bpy.context.view_layer.update();bpy.context.view_layer.objects.active=arm;bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
for o in (body,cl,O['Head']):
    o.parent=arm
def act(o):
    for x in bpy.context.selected_objects:x.select_set(False)
    o.select_set(True);bpy.context.view_layer.objects.active=o
bones={b.name:arm.matrix_world@b.head_local for b in arm.data.bones}
H=bones['head'].z/1.63 # size against the grown body
def dup(o,keep,name):
    n=o.copy();n.data=o.data.copy();n.name=name;sc.collection.objects.link(n)
    bm=bmesh.new();bm.from_mesh(n.data);bmesh.ops.delete(bm,geom=[f for f in bm.faces if not keep(o.data.materials[f.material_index].name)],context='FACES')
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0004*H);bm.to_mesh(n.data);bm.free();n.data.materials.clear();return n
tee=dup(cl,lambda m:m.startswith('tint_'),'Tee')
pants=dup(cl,lambda m:not m.startswith('tint_'),'Pants')
# ── the pattern: longer, fuller sleeves and a longer hem than the tee it is cut from
bm=bmesh.new();bm.from_mesh(tee.data);dl=bm.verts.layers.deform.verify();gi={g.name:g.index for g in tee.vertex_groups}
def loops(bm):
    es=[e for e in bm.edges if e.is_boundary];out=[];seen=set()
    adj={}
    for e in es:
        for v in e.verts:adj.setdefault(v,[]).append(e)
    for e in es:
        if e in seen:continue
        L=[];st=[e]
        while st:
            x=st.pop()
            if x in seen:continue
            seen.add(x);L.append(x)
            for v in x.verts:st+=[y for y in adj[v] if y not in seen]
        out.append(L)
    return out
LS=loops(bm);print('loops',[(len(l),[round(x,2) for x in np.mean([v.co for e in l for v in e.verts],axis=0)]) for l in LS])
def cen(l):return Vector(np.mean([v.co for e in l for v in e.verts],axis=0))
big=sorted([l for l in LS if len(l)>10],key=lambda l:cen(l).z)
hem=big[0];neck=big[-1];slv=sorted(big[1:-1],key=lambda l:cen(l).x)
hz=cen(hem).z;nkc=cen(neck);NL=np.array([v.co for e in neck for v in e.verts]);nf=Vector(NL[NL[:,1].argmin()]);nb=Vector(NL[NL[:,1].argmax()])
src=tee.copy();src.data=tee.data.copy();src.name='Src';sc.collection.objects.link(src)
# a closed solid of the tee, the longer sleeves and the longer trunk; cut open again by clean planes
for l in LS:
    if l[0].is_valid:
        c=bm.verts.new(cen(l));[bm.faces.new((e.verts[0],e.verts[1],c)) for e in l]
bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
def tube(rings):
    prev=None;first=None
    for c,u,w,ru,rw in rings:
        r=[bm.verts.new(c+u*math.cos(t)*ru+w*math.sin(t)*rw) for t in np.linspace(0,2*math.pi,40,endpoint=False)]
        if prev:[bm.faces.new((prev[i],prev[(i+1)%40],r[(i+1)%40],r[i])) for i in range(40)]
        else:first=r
        prev=r
    bm.faces.new(first);bm.faces.new(prev)
for l,sd in zip(slv,('r','l')):
    a=bones['upperarm_'+sd];b=bones['lowerarm_'+sd];ax=(b-a).normalized();T=(b-a).length*.80;SL[sd]=(a,ax,T)
    R=[];c=cen(l);t0=(c-a).dot(ax);w=Vector((0,-1,0));w=(w-ax*w.dot(ax)).normalized();u=ax.cross(w)
    D=np.array([v.co for e in l for v in e.verts])-np.array(c);ru=np.abs(D@np.array(u)).max();rw=np.abs(D@np.array(w)).max();off=(c-a)-ax*t0
    for t in np.linspace(t0-.03*H,T+.05*H,8):
        q=(t-t0)/(T-t0);R.append((a+ax*t+off*max(0,1-q*.6),u,w,ru*(1+.18*q),rw*(1+.20*q)))
    tube(R)
D=np.array([v.co for e in hem for v in e.verts]);hc=cen(hem);hx=np.abs(D[:,0]).max();hy=(D[:,1].max()-D[:,1].min())/2;hcy=(D[:,1].max()+D[:,1].min())/2
tube([(Vector((0,hcy,z)),Vector((1,0,0)),Vector((0,1,0)),hx*(1+.02*i),hy*(1+.02*i)) for i,z in enumerate((hz+.06*H,hz,hz-.05*H,hz-.12*H))])
bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(tee.data);bm.free()
act(tee);tee.data.remesh_voxel_size=.007*H;tee.data.remesh_voxel_adaptivity=0
for m in list(tee.modifiers):tee.modifiers.remove(m)
bpy.ops.object.voxel_remesh()
bm=bmesh.new();bm.from_mesh(tee.data)
for _ in range(14):bmesh.ops.smooth_vert(bm,verts=bm.verts,factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
def cut(co,no,test):
    fs=[f for f in bm.faces if test(f.calc_center_median())];g=list({v for f in fs for v in f.verts})+list({e for f in fs for e in f.edges})+fs
    bmesh.ops.bisect_plane(bm,geom=g,plane_co=co,plane_no=no,clear_outer=True,dist=1e-5)
for sd in 'lr':
    a,ax,T=SL[sd];sg=1 if sd=='l' else -1
    cut(a+ax*T,ax,lambda q:q.x*sg>abs(a.x)+.02*H)
HEM=hz-.045*H
cut(Vector((0,0,HEM)),Vector((0,0,-1)),lambda q:True)
# the collar seam: the column of the neck, an ellipse a little wider than the tee's own
rx=(NL[:,0].max()-NL[:,0].min())/2*NK;ry=(NL[:,1].max()-NL[:,1].min())/2*NK;cy=(NL[:,1].max()+NL[:,1].min())/2
el=lambda q:math.hypot(q.x/rx,(q.y-cy)/ry)
bmesh.ops.delete(bm,geom=[f for f in bm.faces if el(f.calc_center_median())<1 and f.calc_center_median().z>NL[:,2].min()-.06*H],context='FACES')
bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
lp=max(loops(bm),key=lambda l:cen(l).z);V=list({v for e in lp for v in e.verts})
for v in V:
    k=1/el(v.co);v.co.x*=k;v.co.y=cy+(v.co.y-cy)*k
for _ in range(6):bmesh.ops.smooth_vert(bm,verts=V,factor=.4,use_axis_x=False,use_axis_y=False,use_axis_z=True)
bmesh.ops.triangulate(bm,faces=bm.faces);bmesh.ops.dissolve_degenerate(bm,edges=bm.edges,dist=.0012*H);bmesh.ops.triangulate(bm,faces=bm.faces)
print('solid',len(bm.verts),[len(l) for l in loops(bm)]);bm.to_mesh(tee.data);bm.free()
r=bpy.ops.object.quadriflow_remesh(target_faces=[2600,5600,12000][LEVEL],use_mesh_symmetry=False,use_preserve_boundary=True,smooth_normals=False,mode='FACES')
bmx=bmesh.new();bmx.from_mesh(tee.data);print('quad',r,len(bmx.verts),[len(l) for l in loops(bmx)]);bmx.free()
tee.vertex_groups.clear();act(tee)
dt=tee.modifiers.new('d','DATA_TRANSFER');dt.object=src;dt.use_vert_data=True;dt.data_types_verts={'VGROUP_WEIGHTS'};dt.vert_mapping='POLYINTERP_NEAREST'
bpy.ops.object.datalayout_transfer(modifier='d');bpy.ops.object.modifier_apply(modifier='d')
bpy.data.objects.remove(src)
for sd in 'lr':
    a,ax,T=SL[sd];sg=1 if sd=='l' else -1;g=tee.vertex_groups.get('upperarm_'+sd) or tee.vertex_groups.new(name='upperarm_'+sd)
    for v in tee.data.vertices:
        t=(v.co-a).dot(ax)
        g2=((v.co.x*sg-.172*H)*.94+(v.co.z-(a.z-.135*H))*.35)/H
        if v.co.x*sg>abs(a.x)-.03*H and t>.03*H and g2>0:
            k=min(1,(t-.03*H)/(.07*H),g2/.03);k=k*k*(3-2*k)
            for q in v.groups:q.weight*=1-k
            g.add([v.index],k,'ADD')
me=tee.data;n=len(me.vertices);print('cloth verts',n)
ref=np.array([v.co for v in me.vertices]);nor=np.array([v.normal for v in me.vertices])
arz=bones['upperarm_l'].z;pit=arz-.13*H
ycen=float(np.mean(ref[np.abs(ref[:,2]-(pit-.05*H))<.02*H][:,1]))
arms=np.zeros(n)
for sd in 'lr':
    a,ax,T=SL[sd];d=ref-np.array(a);t=d@np.array(ax);arms=np.maximum(arms,np.clip((t-.02*H)/(.09*H),0,1)*(np.sign(ref[:,0])==(1 if sd=='l' else -1)))
k=np.clip((pit+.06*H-ref[:,2])/(.2*H),0,1)*(1-arms)
P=ref.copy();P[:,0]*=1+.10*k;P[:,1]=ycen+(P[:,1]-ycen)*(1+.13*k);P+=nor*(.005*H+.004*H*arms)[:,None]
me.vertices.foreach_set('co',P.ravel());me.update()
at=me.attributes.new('ref','FLOAT_VECTOR','POINT');at.data.foreach_set('vector',P.astype(np.float32).ravel())
# pins: the collar seam holds, the shoulders are held a little
neckz=np.array([v.co for v in me.vertices])
bmm=bmesh.new();bmm.from_mesh(me);lp=loops(bmm);nk=max([l for l in lp if len(l)>10],key=lambda l:cen(l).z);NV={v.index for e in nk for v in e.verts};
from mathutils.kdtree import KDTree
kd=KDTree(len(NV));[kd.insert(P[i],i) for i in NV];kd.balance()
pin=tee.vertex_groups.new(name='pin')
for i in range(n):
    d=kd.find(P[i])[2];w=max(0,1-d/(.035*H))
    if w>0:pin.add([i],w,'REPLACE')
bmm.free()
# ── what it hangs on: his trunk (the tee drawn in), his arms, his trousers
trunk=dup(cl,lambda m:m.startswith('tint_'),'Trunk')
tm=trunk.data;Q=np.array([v.co for v in tm.vertices]);N=np.array([v.normal for v in tm.vertices]);Q-=N*.012*H;tm.vertices.foreach_set('co',Q.ravel());tm.update()
bm=bmesh.new();bm.from_mesh(tm);bmesh.ops.delete(bm,geom=[f for f in bm.faces if (f.calc_center_median().z>pit+.06*H and el(f.calc_center_median())<1.18) or any((f.calc_center_median()-SL[sd][0]).dot(SL[sd][1])>.05*H and abs(f.calc_center_median().x)>abs(SL[sd][0].x)-.01*H and f.calc_center_median().x*(1 if sd=='l' else -1)>0 for sd in 'lr')],context='FACES');bm.to_mesh(tm);bm.free()
def limb(sd):
    a,ax,T=SL[sd];L=(bones['lowerarm_'+sd]-a).length;Q=np.array([v.co for v in body.data.vertices])-np.array(a);t=Q@np.array(ax);sg=1 if sd=='l' else -1
    ok=(t>.6*L)&(t<.75*L)&(Q[:,0]*sg>0);R=Q[ok]-np.outer(t[ok],np.array(ax));off=Vector(R.mean(0));rad=np.linalg.norm(R-R.mean(0),axis=1).mean();print('arm',rad)
    bm=bmesh.new();u=ax.orthogonal().normalized();w=ax.cross(u);prev=None
    for t,r in ((-.01*H,rad*.5),(.02*H,rad*1.0),(.06*H,rad*1.2),(.3*L,rad*1.25),(.6*L,rad*1.18),(.85*L,rad*1.15),(1.15*L,rad*1.1)):
        R=[bm.verts.new(a+ax*t+off*min(1,max(0,t/(.3*L)))+(u*math.cos(k)+w*math.sin(k))*r) for k in np.linspace(0,2*math.pi,24,endpoint=False)]
        if prev:[bm.faces.new((prev[i],prev[(i+1)%24],R[(i+1)%24],R[i])) for i in range(24)]
        else:bm.faces.new(R[::-1])
        prev=R
    bm.faces.new(prev);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);m=bpy.data.meshes.new('Limb');bm.to_mesh(m);bm.free();o=bpy.data.objects.new('Limb_'+sd,m);sc.collection.objects.link(o)
    o.vertex_groups.new(name='upperarm_'+sd).add(range(len(m.vertices)),1,'REPLACE');o.hide_render=True;return o
limbs=[limb(sd) for sd in 'lr']
def ar(o):
    for m in list(o.modifiers):o.modifiers.remove(m)
    o.parent=None;o.matrix_world=Matrix();m=o.modifiers.new('a','ARMATURE');m.object=arm
arms_o=body.copy();arms_o.data=body.data.copy();arms_o.name='Arms';sc.collection.objects.link(arms_o)
bm=bmesh.new();bm.from_mesh(arms_o.data);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0003);bm.to_mesh(arms_o.data);bm.free()
for o in (trunk,arms_o,pants,tee,*limbs):ar(o)
for o in (trunk,pants,*limbs):
    c=o.modifiers.new('c','COLLISION');o.collision.thickness_outer=.003*H;o.collision.thickness_inner=.02*H;o.collision.cloth_friction=8
# ── the arms come down as he stands
sc.frame_start=1;sc.frame_end=FR
act(arm);bpy.ops.object.mode_set(mode='POSE')
W=arm.matrix_world.to_3x3()
for sd in 'lr':
    a,ax,T=SL[sd];s=1 if sd=='l' else -1
    to=Vector((s*math.sin(math.radians(22)),-.03,-math.cos(math.radians(22)))).normalized()
    q=ax.rotation_difference(to)
    pb=arm.pose.bones['upperarm_'+sd];pb.rotation_mode='QUATERNION'
    rest=(arm.matrix_world@pb.bone.matrix_local).to_quaternion()
    pb.rotation_quaternion=Quaternion();pb.keyframe_insert('rotation_quaternion',frame=1)
    pb.rotation_quaternion=rest.inverted()@q@rest;pb.keyframe_insert('rotation_quaternion',frame=28)
bpy.ops.object.mode_set(mode='OBJECT')
act(tee)
c=tee.modifiers.new('cloth','CLOTH');s=c.settings
s.quality=7;s.mass=.12;s.air_damping=2.5;s.tension_stiffness=22;s.compression_stiffness=22;s.shear_stiffness=8;s.bending_stiffness=1.4;s.tension_damping=8;s.compression_damping=8;s.shear_damping=8;s.bending_damping=.6
s.vertex_group_mass='pin';s.pin_stiffness=1;s.time_scale=1
cs=c.collision_settings;cs.use_collision=True;cs.distance_min=.003*H;cs.collision_quality=3;cs.use_self_collision=False;cs.self_distance_min=.003*H;cs.self_friction=5
c.point_cache.frame_start=1;c.point_cache.frame_end=FR
import time;t0=time.time()
for f in range(1,FR+1):sc.frame_set(f)
print('sim',round(time.time()-t0,1))
dg=bpy.context.evaluated_depsgraph_get();ev=tee.evaluated_get(dg).to_mesh();D=np.array([v.co for v in ev.vertices])
# ── back into the bind pose: the inverse of what each point's own bones did
names=[g.name for g in tee.vertex_groups];M={}
for pb in arm.pose.bones:M[pb.name]=np.array(arm.matrix_world@pb.matrix@pb.bone.matrix_local.inverted()@arm.matrix_world.inverted())
out=np.zeros((n,3))
for v in me.vertices:
    m=np.zeros((4,4));tw=0
    for g in v.groups:
        nm=names[g.group]
        if nm in M:m+=g.weight*M[nm];tw+=g.weight
    m/=tw;out[v.index]=(np.linalg.inv(m)@np.append(D[v.index],1))[:3]
np.savez(f'{S}/geo/sim-{ID}.npz',ref=P,posed=D,rest=out)
for o in (trunk,):o.hide_render=True
for o in bpy.data.objects:
    if o in (body,cl):o.hide_render=True
def mt(o,c):
    m=bpy.data.materials.new('m');m.use_nodes=True;b=[l for l in m.node_tree.nodes if l.type=='BSDF_PRINCIPLED'][0];b.inputs[0].default_value=(*c,1);b.inputs['Roughness'].default_value=.75;o.data.materials.clear();o.data.materials.append(m)
mt(tee,(.75,.03,.04));mt(pants,(.1,.15,.3));mt(arms_o,(.7,.45,.35))
for p in tee.data.polygons:p.use_smooth=True
render(f'{S}/geo/sim-{ID}',z=1.22*H,scale=.95*H,res=520,samples=24)
bpy.ops.wm.save_as_mainfile(filepath=f'{S}/geo/sim-{ID}.blend')
