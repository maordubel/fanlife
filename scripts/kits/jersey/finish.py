import bpy,bmesh,sys,math,json,numpy as np
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)));from view import render
S=__import__('os').environ['JERSEY_WORK']
ID,NECK=sys.argv[sys.argv.index('--')+1:][:2];HI=0 if 'lite' in sys.argv else 1;SHOW='show' in sys.argv
bpy.ops.wm.open_mainfile(filepath=f'{S}/geo/sim-{ID}.blend')
sc=bpy.context.scene;sc.frame_set(1);tee=bpy.data.objects['Tee'];arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0];body=bpy.data.objects['Body'];head=bpy.data.objects['Head']
bones={b.name:arm.matrix_world@b.head_local for b in arm.data.bones};H=bones['head'].z/1.63
Z=np.load(f'{S}/geo/sim-{ID}.npz');P,F=Z['ref'],Z['rest']
def act(o):
    for x in bpy.context.selected_objects:x.select_set(False)
    o.hide_viewport=False;o.select_set(True);bpy.context.view_layer.objects.active=o
tee.modifiers.clear();tee.vertex_groups.remove(tee.vertex_groups['pin']);me=tee.data
E=np.array([e.vertices[:] for e in me.edges]);n=len(me.vertices);deg=np.bincount(E.ravel(),minlength=n)
bd=np.zeros(n,bool);bm=bmesh.new();bm.from_mesh(me);bd[[v.index for v in bm.verts if v.is_boundary]]=1;bm.free()
def smooth(X,k,w,mask=None):
    for _ in range(k):
        s=np.zeros_like(X);np.add.at(s,E[:,0],X[E[:,1]]);np.add.at(s,E[:,1],X[E[:,0]]);a=s/deg[:,None];g=np.full(n,w) if mask is None else w*mask;g=np.where(bd,0,g);X=X+(a-X)*g[:,None]
    return X
# the open edges are evened along themselves, so no corner of a cuff or a hem curls out
up=bones['upperarm_l'];BE=E[bd[E[:,0]]&bd[E[:,1]]]
def edge(X,k,w=.5):
    for _ in range(k):
        s=np.zeros_like(X);c=np.zeros(n);np.add.at(s,BE[:,0],X[BE[:,1]]);np.add.at(s,BE[:,1],X[BE[:,0]]);np.add.at(c,BE[:,0],1);np.add.at(c,BE[:,1],1);m=c==2;X=X.copy();X[m]+=(s[m]/c[m][:,None]-X[m])*w
    return X
sl=bd&(np.abs(P[:,0])>.22*H)&(P[:,2]>up.z-.32*H)
F=np.where(sl[:,None],edge(F,14),edge(F,3))
# the crumple under the arm is calmed; the open cloth keeps its folds
up=bones['upperarm_l'];pitz=up.z-.13*H
d=np.sqrt((np.abs(P[:,0])-abs(up.x))**2+(P[:,2]-(up.z-.09*H))**2)
F=smooth(F,2,.35);F=smooth(F,10,.5,np.clip(1.25-d/(.09*H),0,1));F=smooth(F,26,.5,np.clip((((np.abs(P[:,0])-.172*H)*.94+(P[:,2]-(up.z-.135*H))*.35)/H)/.02,0,1)*np.clip((np.abs(P[:,0])-abs(up.x)*.9)/(.03*H),0,1))
for sd,sg in(('l',1),('r',-1)):
    a=np.array(bones['upperarm_'+sd]);ax=np.array(bones['lowerarm_'+sd])-a;ax/=np.linalg.norm(ax);t=(P-a)@ax;end=t[sl&(P[:,0]*sg>0)].mean();k=np.clip((t-(end-.055*H))/(.055*H),0,1)*(P[:,0]*sg>.2*H)*(P[:,2]>up.z-.32*H)
    q=F-a;ft=q@ax;r=q-ft[:,None]*ax;b=(k>.5);c=r[b].mean(0);rr=np.linalg.norm(r-c,axis=1);R0=np.percentile(rr[b],80);tgt=c+(r-c)*(np.minimum(rr,R0*1.06)/np.maximum(rr,1e-6))[:,None];fe=ft[sl&(P[:,0]*sg>0)].mean()
    F=F+((tgt-r)+((np.clip(ft,None,fe+.004*H)-ft)[:,None]*ax))*k[:,None]
# nowhere does the sleeve lie closer to the arm than a finger's breadth
arms=[o for o in bpy.data.objects if o.type=='MESH' and o.name=='Body'];bb=bmesh.new();bb.from_mesh(arms[0].data);bb.transform(arms[0].matrix_world);BB=BVHTree.FromBMesh(bb);bb.free()
S3=(np.abs(P[:,0])>.17*H)&(P[:,2]>up.z-.34*H)
GR=np.zeros(n)
for sd,sg in(('l',1),('r',-1)):
    a=np.array(bones['upperarm_'+sd]);ax=np.array(bones['lowerarm_'+sd])-a;Lg=np.linalg.norm(ax);GR=np.maximum(GR,np.clip((((P-a)@ax)/Lg/Lg-.28)/.22,0,1)*(P[:,0]*sg>0))
for _ in range(4):
    push=np.zeros((n,3));hit=0
    for i in np.where(S3)[0]:
        co,no,_i,_d=BB.find_nearest(Vector(F[i]));g=(Vector(F[i])-co).dot(no)
        if g<.010*H*GR[i] and (Vector(F[i])-co).length<.05*H:push[i]=np.array(no)*max(0,.010*H*GR[i]-g);hit+=1
    F=F+push;F=np.where(S3[:,None]&~bd[:,None],smooth(F,3,.5),F)
print('arm hits left',hit)
me.vertices.foreach_set('co',F.ravel());at=me.attributes.get('ref') or me.attributes.new('ref','FLOAT_VECTOR','POINT');at.data.foreach_set('vector',P.astype(np.float32).ravel());me.update()
act(tee)
if HI:
    m=tee.modifiers.new('s','SUBSURF');m.levels=1;m.boundary_smooth='ALL';bpy.ops.object.modifier_apply(modifier='s')
# normals of the whole cloth, before it is cut into panels
nn=np.array([v.normal for v in me.vertices]);a=me.attributes.new('nrm','FLOAT_VECTOR','POINT');a.data.foreach_set('vector',nn.astype(np.float32).ravel())
bm=bmesh.new();bm.from_mesh(me);rl=bm.verts.layers.float_vector['ref'];nl=bm.verts.layers.float_vector['nrm'];rest=bm.verts.layers.float_vector.new('rest')
for v in bm.verts:v[rest]=v.co;v.co=v[rl]
old=bm.verts.layers.int.new('old');dfl=bm.verts.layers.deform.active
for v in bm.verts:v[old]=1
OV=[(v.co.copy(),v[rest].copy(),v[nl].copy(),dict(v[dfl].items())) for v in bm.verts];bmt=bm.copy();bmesh.ops.triangulate(bmt,faces=bmt.faces);bmt.verts.index_update();OT=[[v.index for v in f.verts] for f in bmt.faces];bmt.free();OB=BVHTree.FromPolygons([o[0] for o in OV],OT)
from mathutils.geometry import barycentric_transform
from mathutils.interpolate import poly_3d_calc
KEY=lambda c:(round(c.x,6),round(c.y,6),round(c.z,6))
ORIG={KEY(o[0]) for o in OV}
HEAL=[]
def heal():
    # a point made by a cut takes its fall, its normal and its bones from the triangle it was made in
    for v in bm.verts:
        if KEY(v.co) in ORIG:continue
        co,_,i,_=OB.find_nearest(v.co);t=OT[i];w=poly_3d_calc([OV[k][0] for k in t],co);HEAL.append((v[rest].copy(),v.co.copy()))
        v[rest]=sum((OV[k][1]*a for k,a in zip(t,w)),Vector());v[nl]=sum((OV[k][2]*a for k,a in zip(t,w)),Vector()).normalized()
        W={}
        for k,a in zip(t,w):
            for g,x in OV[k][3].items():W[g]=W.get(g,0)+x*a
        d=v[dfl];d.clear()
        for g,x in W.items():d[g]=x
R=np.array([v.co for v in bm.verts]);RN=np.array([v[nl] for v in bm.verts])
ycen=float(np.mean(R[np.abs(R[:,2]-(pitz-.05*H))<.01*H][:,1]))
# landmarks of the cut
und=R[(np.abs(R[:,1]-ycen)<.025*H)&(R[:,0]>.12*H)&(R[:,2]>pitz-.12*H)&(R[:,2]<up.z)]
pit=und[np.argmin(np.where(und[:,0]<up.x+.03*H,-(und[:,2]-0)*0+np.abs(und[:,0]-(up.x)),9))]
# the armpit: where the side of the trunk turns into the under-sleeve
side=R[(np.abs(R[:,1]-ycen)<.02*H)&(R[:,0]>0)];zz=np.linspace(pitz-.10*H,up.z,60);wx=[side[np.abs(side[:,2]-z)<.012*H][:,0].min() if (np.abs(side[:,2]-z)<.012*H).any() else 9 for z in zz]
trunkx=np.median([w for w in wx[:8]]);pz=next((z for z,w in zip(zz,[side[np.abs(side[:,2]-z)<.008*H][:,0].max() if (np.abs(side[:,2]-z)<.008*H).any() else 0 for z in zz]) if w>trunkx+.02*H),pitz)
ridge=R[(np.abs(R[:,0]-.11*H)<.012*H)];ry=ridge[ridge[:,2].argmax()]
pz=pitz-.006*H
print('land',dict(ycen=round(ycen,3),trunkx=round(float(trunkx),3),pit=round(float(pz),3),up=[round(x,3) for x in up],ridge=ry.round(3).tolist()))
def cut(co,no,test,clear=False):
    fs=[f for f in bm.faces if test(f.calc_center_median())];g=list({v for f in fs for v in f.verts})+list({e for f in fs for e in f.edges})+fs
    r=bmesh.ops.bisect_plane(bm,geom=g,plane_co=co,plane_no=no,clear_outer=clear,dist=.0006*H);return [e for e in r['geom_cut'] if isinstance(e,bmesh.types.BMEdge)]
chest=None
if NECK!='crew':
    # the opening at the throat, cut in the flat pattern
    fz=min((v for v in bm.verts if v.is_boundary and v.co.z>pitz+.05*H),key=lambda v:v.co.y).co.copy()
    dep,hw={'vee':(.070,.062),'polo':(.050,.040)}[NECK];ap=Vector((0,0,fz.z-dep*H))
    # what shows in the opening is his chest: the piece that is cut away, laid on him
    ch=[f for f in bm.faces if f.calc_center_median().y<ycen and abs(f.calc_center_median().x)<.085*H and f.calc_center_median().z>ap.z-.02*H]
    vs=list({v for f in ch for v in f.verts});ix={v:i for i,v in enumerate(vs)};chest=([v[rest]-v[nl]*.009*H for v in vs],[[ix[v] for v in f.verts] for f in ch],[ {k:w for k,w in v[bm.verts.layers.deform.active].items()} for v in vs])
    top=fz.z+.035*H
    lines=[]
    for sg in (1,-1):
        dv=Vector((sg*hw*H,0,top-ap.z));no=Vector((-dv.z*sg,0,hw*H)).normalized();lines.append((ap.copy(),no,sg))
    for co,no,sg in lines:cut(co,no,lambda q:q.y<ycen and abs(q.x)<.09*H and q.z>ap.z-.03*H)
    kill=[f for f in bm.faces if f.calc_center_median().y<ycen and f.calc_center_median().z>ap.z and all((f.calc_center_median()-co).dot(no)>0 for co,no,sg in lines)]
    bmesh.ops.delete(bm,geom=kill,context='FACES');bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
    bmesh.ops.remove_doubles(bm,verts=[v for v in bm.verts if v.is_boundary and v.co.z>pitz],dist=.0008*H)
heal()
# ── the collar's seam, in order
def loops():
    es=[e for e in bm.edges if e.is_boundary];adj={}
    for e in es:
        for v in e.verts:adj.setdefault(v,[]).append(e)
    out=[];seen=set()
    for e in es:
        if e in seen:continue
        L=[e.verts[0]];seen.add(e);v=e.verts[1]
        while v!=L[0]:
            L.append(v);nx=[x for x in adj[v] if x not in seen]
            if not nx:break
            seen.add(nx[0]);v=nx[0].other_vert(v)
        out.append(L)
    return out
nk=max((l for l in loops() if len(l)>20),key=lambda l:np.mean([v.co.z for v in l]))
i0=min(range(len(nk)),key=lambda i:nk[i].co.z+ (0 if nk[i].co.y<ycen else 9)) if NECK!='crew' else min(range(len(nk)),key=lambda i:abs(nk[i].co.x)+(0 if nk[i].co.y<ycen else 9))
nk=nk[i0:]+nk[:i0]
if nk[len(nk)//4].co.x<0:nk=[nk[0]]+nk[1:][::-1]   # round by his left first
SP=np.array([v[rest] for v in nk]);SN=np.array([v[nl] for v in nk]);dv=bm.verts.layers.deform.active;SW=[dict(v[dv].items()) for v in nk]
IN=[]
for v in nk:
    q=Vector((0,0,0))
    for e in v.link_edges:
        if not e.is_boundary:q+=(e.other_vert(v)[rest]-v[rest]).normalized()
    IN.append(q)
IN=np.array(IN)
cl=np.r_[SP,SP[:1]];al=np.r_[0,np.cumsum(np.linalg.norm(np.diff(cl,axis=0),axis=1))];per=al[-1];al/=per
NS=120;ss=np.linspace(0,1,NS+1)
def samp(X,closed=True):
    X=np.r_[X,X[:1]];return np.stack([np.interp(ss,al,X[:,k]) for k in range(X.shape[1])],1)
def ring(X,k,keep=0):
    for _ in range(k):
        Y=X.copy();Y[1:-1]=(X[:-2]+2*X[1:-1]+X[2:])/4
        if NECK=='crew':Y[0]=Y[-1]=(X[-2]+2*X[0]+X[1])/4
        X=Y
    return X
C=ring(samp(SP),10 if NECK=='crew' else 4);CN=ring(samp(SN),14);CN/=np.linalg.norm(CN,axis=1)[:,None]
T=np.gradient(C,axis=0)
if NECK=='crew':T[0]=T[-1]=C[1]-C[-2]
T/=np.linalg.norm(T,axis=1)[:,None];CO=np.cross(CN,T);
CO=np.where((np.einsum('ij,ij->i',CO,samp(IN))>0)[:,None],-CO,CO)      # points into the opening, away from the cloth
CO=ring(CO,6);CO/=np.linalg.norm(CO,axis=1)[:,None]
upv=np.array((bones['head']-bones['neck_01']).normalized());sm=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
near=np.minimum(ss,1-ss)
lean=np.ones(NS+1) if NECK=='crew' else sm((near-.10)/.12)   # on the chest the band lies flat; round the neck it stands
rows=[]  # each: (points, v)
bw=(.015 if NECK!='polo' else .030)*H;th=.0016*H
D=CO*(1-.2*lean)[:,None]+upv*((.42 if NECK!='polo' else .7)*lean)[:,None]+CN*.12;D/=np.linalg.norm(D,axis=1)[:,None];O=np.cross(T,D);O=np.where((np.einsum('ij,ij->i',O,CN)<0)[:,None],-O,O)
me2=None;bv=BVHTree.FromPolygons([tuple(v[rest]) for v in bm.verts],[[v.index for v in f.verts] for f in bm.faces]) if not bm.verts.index_update() else None
if NECK in('crew','vee'):
    base=C-CO*.0012*H
    prof=[(-.10,.3,0),(0,1.2,.04),(.25,1.7,.22),(.5,1.8,.42),(.75,1.7,.62),(.93,1.3,.8),(1,.2,.86),(.93,-1,.93),(.6,-1.2,1)]
    for a_,b_,v_ in prof:rows.append((base+D*(a_*bw)+O*(b_*th),v_))
    if NECK=='vee':
        for X,_ in rows:
            X[:NS//8,0]=np.maximum(X[:NS//8,0],0);X[-NS//8:,0]=np.minimum(X[-NS//8:,0],0);X[0,0]=X[-1,0]=0
else:
    # the leaf: from a third of the way up the opening its front edge runs straight to the point, and from the point its
    # free edge goes round the neck, a hand's breadth of ribbed cloth turned down over the shirt
    I0,I1=5,13;n0,n1=ss[I0],ss[I1];idx=np.minimum(np.arange(NS+1),NS-np.arange(NS+1))
    w=np.interp(near,[0,n0,n1,.3,.5],[.0065,.0065,.046,.041,.038])*H
    st=np.interp(near,[0,n0,n1,.18,.5],[.001,.0012,.009,.014,.020])*H
    EE=C-CO*w[:,None]
    for sg,i1,i0 in((1,I1,I0),(-1,NS-I1,NS-I0)):
        side=(ss<.5) if sg>0 else (ss>=.5);tip=np.array([sg*.074*H,0,C[i1][2]*0+C[NS//2*0][2]+.002*H]);co,no,_,_=bv.find_nearest(Vector((tip[0],C[i1][1],tip[2])));tip=np.array(co)
        d=tip-EE[i1];EE[side&(idx>I1)]+=(d[None]*np.exp(-((near-n1)/.07)**2)[:,None])[side&(idx>I1)];EE[i1]=tip
        for i in range(NS+1):
            if side[i] and I0<idx[i]<I1:
                k=(idx[i]-I0)/(I1-I0);EE[i]=C[i0]-CO[i0]*.0065*H*(1-k)+(tip-C[i0])*k
    inner=C-CO*.001*H
    top=C+D*st[:,None]+O*.001*H
    def lay(k):
        X=C+(EE-C)*k;Y=[]
        for x in X:
            co,no,_,_=bv.find_nearest(Vector(x));Y.append(np.array(co)+np.array(no)*(.0062*H+.0035*H*(1-k)))
        Y=np.array(Y);Z=ring(Y,6);return np.where((idx>I1+2)[:,None],Z,Y)
    L=[lay(k) for k in(.35,.7,1)]
    def mix(a,b,k):return a+(b-a)*k
    f1=mix(top,L[0],.45)+O*(st*.55)[:,None]+upv*(st*.18)[:,None]
    rows=[(inner,1.0),(mix(inner,top,.5),.96),(top-O*.0005*H,.9),(top+O*.0022*H+upv*.001*H,.84),(f1,.68),(L[0]+CN*.001*H,.5),(L[1],.25),(L[2],.05),(L[2]-CN*.002*H,.0)]
def vw(i):
    # a collar point moves as the cloth it is sewn to
    k=int(np.searchsorted(al,ss[i]))%len(SW);return SW[k]
cb=bmesh.new();uvc=cb.loops.layers.uv.new('uv');cd=cb.verts.layers.deform.verify();G=[]
for X,v_ in rows:
    r=[]
    for i in range(NS+1):
        v=cb.verts.new(X[i]);
        for k,w_ in vw(i).items():v[cd][k]=w_
        r.append(v)
    G.append((r,v_))
for (r,v0),(q,v1) in zip(G,G[1:]):
    for i in range(NS):
        f=cb.faces.new((r[i],r[i+1],q[i+1],q[i]));f.smooth=True
        for l,(u,v) in zip(f.loops,((ss[i],v0),(ss[i+1],v0),(ss[i+1],v1),(ss[i],v1))):l[uvc].uv=((.64+u*.44)/1.1,1-(.56+v*.10)/1.1)
bmesh.ops.recalc_face_normals(cb,faces=cb.faces)
fb=[f for f in cb.faces][NS*(5 if NECK=='polo' else 3)+NS//2]
if fb.normal.dot(Vector(CN[NS//2] if NECK!='polo' else CN[NS//2]))<0:bmesh.ops.reverse_faces(cb,faces=cb.faces)
# ── the panels: two sleeves, a front, a back
bm.faces.ensure_lookup_table()
arm_side=lambda q,sg:(q.x*sg-hole.x)*.94+(q.z-hole.z)*.35>0
no=Vector((math.cos(math.radians(12)),0,-math.sin(math.radians(12))));hole=Vector((float(trunkx)-.004*H,0,float(pz)))
for sg in(1,-1):cut(Vector((hole.x*sg,0,hole.z)),Vector((no.x*sg,0,no.z)),lambda q:q.x*sg>.1*H and arm_side(q,sg))
for sg in(1,-1):cut(Vector((hole.x*sg,0,hole.z)),Vector((-.94*sg,0,-.35)),lambda q:q.x*sg>.1*H and (Vector((q.x*sg,0,q.z))-hole).length<.12*H and (q-Vector((hole.x*sg,0,hole.z))).dot(Vector((no.x*sg,0,no.z)))>-.01*H)
def slv(q):return next((sg for sg in(1,-1) if (q-Vector((hole.x*sg,0,hole.z))).dot(Vector((no.x*sg,0,no.z)))>0 and arm_side(q,sg) and q.x*sg>0),0)
tag=bm.faces.layers.int.new('panel')
sp=Vector((0,ycen,pz));rg=Vector((0,float(ry[1]),float(ry[2])));sd_=(rg-sp).normalized();sn=Vector((0,-sd_.z,sd_.y)).normalized();sn=sn if sn.y<0 else -sn
ACROSS=Vector((0,-1,0))
cut(sp,Vector((0,0,1)),lambda q:slv(q)==0 and abs(q.y-ycen)<.03*H)
cut(sp,sn,lambda q:slv(q)==0 and q.z>pz);cut(sp,ACROSS,lambda q:slv(q)==0 and q.z<=pz)
ARM={}
for sg,sd in((1,'l'),(-1,'r')):
    a=bones['upperarm_'+sd];ax=(bones['lowerarm_'+sd]-a).normalized();
    V=[v for v in bm.verts if (v.co-a).dot(ax)>.12*H and v.co.x*sg>0 and slv(v.co)==sg];q=np.mean([v.co-ax*(v.co-a).dot(ax) for v in V],axis=0);a=Vector(q)
    out=(Vector((sg,0,0))-ax*ax.x*sg);out=(Vector((0,0,1))-ax*ax.z).normalized();fr=ax.cross(out);fr=fr if fr.y<0 else -fr
    end=max((v.co-a).dot(ax) for v in V);ARM[sg]=(a,ax,out,fr,end)
    cut(a,fr,lambda q:slv(q)==sg and (q-a).dot(out)<0)
for f in bm.faces:
    c=f.calc_center_median();s=slv(c);f[tag]=2 if s==1 else 3 if s==-1 else 0 if (c-sp).dot(sn if c.z>pz else ACROSS)>0 else 1
bmesh.ops.split_edges(bm,edges=[e for e in bm.edges if len(e.link_faces)==2 and (e.link_faces[0][tag]!=e.link_faces[1][tag])])
for sg in(1,-1):
    a,ax,out,fr,end=ARM[sg];bmesh.ops.split_edges(bm,edges=[e for e in bm.edges if len(e.link_faces)==2 and slv((e.verts[0].co+e.verts[1].co)/2)==sg and all((v.co-a).dot(out)<0 and abs((v.co-a).dot(fr))<.0008*H for v in e.verts)])
uvl=bm.loops.layers.uv.new('uv')
meas={};CREW=float(open(f'{S}/geo/crew-{ID}').read()) if NECK!='crew' else 0
# the front and the back are laid flat as a cutter would lay them
for pn in(0,1):
    fs=[f for f in bm.faces if f[tag]==pn];vs=list({v for f in fs for v in f.verts});ix={v:i for i,v in enumerate(vs)}
    pm=bpy.data.meshes.new('p');pm.from_pydata([v.co for v in vs],[],[[ix[v] for v in f.verts] for f in fs]);po=bpy.data.objects.new('p',pm);sc.collection.objects.link(po);act(po);pm.uv_layers.new(name='uv')
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.unwrap(method='MINIMUM_STRETCH',iterations=60,margin=0);bpy.ops.object.mode_set(mode='OBJECT')
    U=np.zeros((len(vs),2));
    for l in pm.loops:U[l.vertex_index]=pm.uv_layers[0].data[l.index].uv
    X=np.array([v.co for v in vs]);tri=np.array([p.vertices[:3] for p in pm.polygons])
    ed=np.array([e.vertices[:] for e in pm.edges]);k=np.median(np.linalg.norm(X[ed[:,0]]-X[ed[:,1]],axis=1)/np.maximum(1e-9,np.linalg.norm(U[ed[:,0]]-U[ed[:,1]],axis=1)));U*=k
    mid=np.abs(X[:,0])<.012*H;A=np.c_[X[mid][:,2],np.ones(mid.sum())];gx=np.linalg.lstsq(A,U[mid],rcond=None)[0][0];gx/=np.linalg.norm(gx);U=np.c_[U@np.array([gx[1],-gx[0]]),U@gx]
    if np.corrcoef(U[:,0],X[:,0])[0,1]<0:U[:,0]*=-1
    U[:,0]-=np.median(U[mid][:,0]);hem=U[X[:,2]<X[:,2].min()+.004*H][:,1].mean();U[:,1]-=hem
    lv=np.abs(X[:,2]-pz)<.008*H;meas[pn]=dict(half=float(np.abs(U[lv][:,0]).max()/H),pit=float(U[lv][:,1].mean()/H),neck=float(U[mid][:,1].max()/H),top=float(U[:,1].max()/H),hemhalf=float(np.abs(U[X[:,2]<X[:,2].min()+.01*H][:,0]).max()/H))
    st=np.linalg.norm(U[ed[:,0]]-U[ed[:,1]],axis=1)/np.linalg.norm(X[ed[:,0]]-X[ed[:,1]],axis=1);meas[pn]['stretch']=np.percentile(st,[2,50,98]).round(3).tolist()
    PIT,NK_=meas[pn]['pit'],meas[pn]['neck'] if NECK=='crew' or pn else CREW
    def atlas(pn,q):
        x,y=float(q[0]),float(q[1]);y=y*.375/PIT if y<PIT else .375+(y-PIT)*(((.600 if pn==0 else .655)-.375)/(NK_-PIT)) if y<NK_ else (.600 if pn==0 else .655)+(y-NK_)
        a,b=(.315+x,.715-y) if pn==0 else (.865-x*.7,.51-y*.7)
        return (a/1.1,1-b/1.1)
    for f in fs:
        for l in f.loops:l[uvl].uv=atlas(pn,U[ix[l.vert]]/H)
    bpy.data.objects.remove(po)
for pn,sg in((2,1),(3,-1)):
    DM=[0]
    a,ax,out,fr,end=ARM[sg];fs=[f for f in bm.faces if f[tag]==pn]
    for f in fs:
        c=f.calc_center_median()-a;cs=c.dot(fr)
        for l in f.loops:
            q=l.vert.co-a;t=q.dot(ax);ang=math.atan2(q.dot(fr),q.dot(out))
            if ang<-math.pi/2 and cs>0:ang+=2*math.pi
            if ang>math.pi/2 and cs<0:ang-=2*math.pi
            d=(end-t)/H;l[uvl].uv=(((.255 if pn==2 else .765)+ang/(2*math.pi)*.50)/1.1,1-(1.06-d)/1.1);DM[0]=max(DM[0],d)
    r=np.mean([ (v.co-a-ax*(v.co-a).dot(ax)).length for f in fs for v in f.verts if (v.co-a).dot(ax)>end-.03*H]);meas[pn]=dict(len=DM[0],round=float(2*math.pi*r/H))
open(f'{S}/geo/crew-{ID}','w').write(str(meas[0]['neck'])) if NECK=='crew' else 0;print('healed',len(HEAL));print('MEAS',ID,NECK,json.dumps(meas))
# back into the bind pose
heal()
for f in bm.faces:f.material_index=f[tag]
for v in bm.verts:v.co=v[rest]
nrm=[]
bm.verts.index_update();pan=[]
bm.to_mesh(me);NRM=[Vector(v[nl]) for v in bm.verts];bm.free()
me.normals_split_custom_set_from_vertices(NRM)
json.dump(meas,open(f'{S}/geo/meas-{ID}-{NECK}.json','w'))
def obj(name,bmx):
    m=bpy.data.meshes.new(name);bmx.to_mesh(m);o=bpy.data.objects.new(name,m);sc.collection.objects.link(o)
    for g in tee.vertex_groups:o.vertex_groups.new(name=g.name)
    return o
col=obj('Collar',cb)
objs=[tee,col]
if chest:
    hb=bmesh.new();dl=hb.verts.layers.deform.verify();vv=[hb.verts.new(c) for c in chest[0]]
    for v,w in zip(vv,chest[2]):
        for k,x in w.items():v[dl][k]=x
    ul=hb.loops.layers.uv.new('uv')
    # his chest takes the skin of the hollow of his throat
    hm=head.data;zlow=min(v.co.z for v in hm.vertices if abs(v.co.x)<.02*H and v.co.y<ycen);uvh=hm.uv_layers[0].data if hm.uv_layers else None
    base=(0,0)
    if uvh:
        idx=min(range(len(hm.loops)),key=lambda i:(hm.vertices[hm.loops[i].vertex_index].co-Vector((0,-.1*H,zlow+.02*H))).length);base=uvh[idx].uv[:]
    print('skin uv',base)
    for f in chest[1]:
        q=hb.faces.new([vv[i] for i in f]);q.smooth=True
        for l in q.loops:l[ul].uv=(base[0]+l.vert.co.x*.05,base[1])
    objs.append(obj('Chest',hb))
for o in objs:
    if not any(m.type=='ARMATURE' for m in o.modifiers):m=o.modifiers.new('a','ARMATURE');m.object=arm
if SHOW:
    # a cutter's grid, to judge the lay
    W=1024;y,x=np.mgrid[0:W,0:W]/W;g=((np.floor(x*40)+np.floor(y*40))%2)
    im=bpy.data.images.new('g',W,W);px=np.ones((W,W,4),np.float32);px[...,0]=.75;px[...,1]=.05+.25*g;px[...,2]=.07+.2*g
    c=np.abs((x-.5+.5)%1-.0)<.006;px[c]=(1,1,1,1);im.pixels.foreach_set(px.ravel())
    def mt(name,col,img=None):
        m=bpy.data.materials.new(name);m.use_nodes=True;b=[l for l in m.node_tree.nodes if l.type=='BSDF_PRINCIPLED'][0];b.inputs[0].default_value=(*col,1);b.inputs['Roughness'].default_value=.75
        if img:t=m.node_tree.nodes.new('ShaderNodeTexImage');t.image=img;m.node_tree.links.new(t.outputs[0],b.inputs[0])
        return m
    MI=[p.material_index for p in tee.data.polygons];tee.data.materials.clear();[tee.data.materials.append(mt('j',c,im if k<2 else None)) for k,c in enumerate([(1,0,0),(1,0,0),(.8,.8,.8),(.8,.8,.8)])];tee.data.polygons.foreach_set('material_index',MI);col.data.materials.append(mt('c',(.9,.9,.9)))
    if chest:objs[2].data.materials.append(bpy.data.materials.get('skin') or mt('s',(.7,.5,.4)))
    sc.frame_set(sc.frame_end)
    for o in bpy.data.objects:
        if o.name.startswith(('Limb','Trunk','Clothes')) or o.name=='Body':o.hide_render=True
    render(f'{S}/geo/fin-{ID}-{NECK}',z=1.28*H,scale=.8*H,res=520,samples=20)
import os
def plain(name):
    m=bpy.data.materials.get(name) or bpy.data.materials.new(name);return m
for o,nm in zip(objs,('Jersey','Collar','Chest')):
    o.name=nm;o.data.name=nm;o.data.materials.clear();o.data.materials.append(plain({'Jersey':'kit_shirt','Collar':'kit_collar','Chest':'kit_skin'}[nm]))
    for u in list(o.data.uv_layers):
        if u.name!='uv':o.data.uv_layers.remove(u)
    for a in [a.name for a in o.data.attributes if a.name in('ref','nrm','rest','old','panel')]:o.data.attributes.remove(o.data.attributes[a])
sc.frame_set(1);arm.animation_data_clear()
for pb in arm.pose.bones:pb.matrix_basis=Matrix()
for x in bpy.context.selected_objects:x.select_set(False)
for o in (*objs,arm):o.hide_viewport=False;o.select_set(True)
for o in objs:o.parent=arm
os.makedirs(f'{S}/out',exist_ok=True)
if NECK=='crew' and not HI:
    for x in bpy.context.selected_objects:x.select_set(False)
    body.hide_viewport=False;arm.select_set(True);body.select_set(True);body.data.materials.clear();body.data.materials.append(plain('kit_arms'))
    if body.data.shape_keys:body.shape_key_clear()
    bpy.ops.export_scene.gltf(filepath=f'{S}/out/{ID}-arms.glb',use_selection=True,export_animations=False,export_apply=False,export_yup=True,export_morph=False)
    body.select_set(False)
    for o in objs:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=f'{S}/out/{ID}-{NECK}{"" if HI else "-lite"}.glb',use_selection=True,export_animations=False,export_apply=False,export_materials='EXPORT',export_yup=True,export_all_influences=False)
