"""LIFE · the film kit: a street in Athens for the car. The storeys, the balconies with their tents, the shops, the bitter orange trees."""
from kit import *
import random
R=random.Random(41)
def mat(name,c,rough=.85,big=.6,amt=.22,fine=.0,metal=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; N,L=m.node_tree.nodes,m.node_tree.links; p=N['Principled BSDF']; p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal
    g=N.new('ShaderNodeNewGeometry'); t=N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=big; t.inputs['Detail'].default_value=9; t.inputs['Roughness'].default_value=.62; L.new(g.outputs['Position'],t.inputs['Vector'])
    r=N.new('ShaderNodeMapRange'); r.inputs[1].default_value=.3; r.inputs[2].default_value=.7; r.inputs[3].default_value=1-amt; r.inputs[4].default_value=1+amt*.35; L.new(t.outputs[0],r.inputs[0]); q=N.new('ShaderNodeMix'); q.data_type='RGBA'; q.blend_type='MULTIPLY'; q.inputs[0].default_value=1; q.inputs[6].default_value=(*c,1); L.new(r.outputs[0],q.inputs[7]); L.new(q.outputs[2],p.inputs['Base Color'])
    if fine: f=N.new('ShaderNodeTexNoise'); f.inputs['Scale'].default_value=fine; f.inputs['Detail'].default_value=4; L.new(g.outputs['Position'],f.inputs['Vector']); u=N.new('ShaderNodeBump'); u.inputs[0].default_value=.5; u.inputs[1].default_value=.006; L.new(f.outputs[0],u.inputs['Height']); L.new(u.outputs[0],p.inputs['Normal'])
    return m
class Batch:
    def __init__(s): s.v=[];s.f=[];s.m=[];s.mi=[]
    def quad(s,P,m):
        n=len(s.v); s.v+=[tuple(b(*p)) for p in P]; s.f.append(tuple(range(n,n+len(P)))); s.k(m)
    def k(s,m):
        if m not in s.m: s.m.append(m)
        s.mi.append(s.m.index(m))
    def box(s,x0,x1,y0,y1,z0,z1,m):
        n=len(s.v); s.v+=[tuple(b(x,y,z)) for x in (x0,x1) for y in (y0,y1) for z in (z0,z1)]
        for q in ((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)): s.f.append(tuple(n+i for i in q)); s.k(m)
    def done(s,name):
        me=bpy.data.meshes.new(name); me.from_pydata(s.v,[],s.f); [me.materials.append(m) for m in s.m]; me.polygons.foreach_set('material_index',s.mi); me.update(); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); return o
def tent(c1,c2,n=9):
    m=bpy.data.materials.new('tent'); m.use_nodes=True; N,L=m.node_tree.nodes,m.node_tree.links; p=N['Principled BSDF']; p.inputs['Roughness'].default_value=.9; p.inputs['Transmission Weight'].default_value=0; g=N.new('ShaderNodeNewGeometry'); sp=N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'],sp.inputs[0]); a=N.new('ShaderNodeMath'); a.operation='MULTIPLY'; a.inputs[1].default_value=4.2; L.new(sp.outputs[1],a.inputs[0]); f=N.new('ShaderNodeMath'); f.operation='FRACT'; L.new(a.outputs[0],f.inputs[0]); h=N.new('ShaderNodeMath'); h.operation='GREATER_THAN'; h.inputs[1].default_value=.55; L.new(f.outputs[0],h.inputs[0]); q=N.new('ShaderNodeMix'); q.data_type='RGBA'; L.new(h.outputs[0],q.inputs[0]); q.inputs[6].default_value=(*c1,1); q.inputs[7].default_value=(*c2,1); L.new(q.outputs[2],p.inputs['Base Color'])
    e=N.new('ShaderNodeBsdfTranslucent'); L.new(q.outputs[2],e.inputs[0]); x=N.new('ShaderNodeMixShader'); x.inputs[0].default_value=.35; o=next(i for i in N if i.type=='OUTPUT_MATERIAL'); L.new(p.outputs[0],x.inputs[1]); L.new(e.outputs[0],x.inputs[2]); L.new(x.outputs[0],o.inputs[0]); return m
FONT='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def sign(text,at,size,m,facing):
    c=bpy.data.curves.new('t','FONT'); c.body=text; c.size=size; c.extrude=.012; c.align_x=c.align_y='CENTER'
    if os.path.exists(FONT): c.font=bpy.data.fonts.load(FONT,check_existing=True)
    c.materials.append(m); o=bpy.data.objects.new('t',c); o.location=b(*at); o.rotation_euler=(math.pi/2,0,math.pi/2 if facing>0 else -math.pi/2); bpy.context.scene.collection.objects.link(o)
def street(near=-4.3,far=9.4,z0=-95,z1=95):
    P=[mat('plaster%d'%i,c,.9,.35,.3,60) for i,c in enumerate([(.66,.58,.46),(.72,.68,.60),(.60,.47,.34),(.70,.55,.40),(.56,.55,.51),(.74,.64,.50)])]
    slab=mat('slab',(.70,.67,.61),.85,.8,.25,50); rail=flat('rail',(.03,.032,.035),.45); white=mat('white',(.75,.73,.68),.6,1.5,.15); glass=flat('pane',(.02,.026,.034),.06); shut=[mat('shut%d'%i,c,.6,2,.15) for i,c in enumerate([(.16,.24,.20),(.38,.27,.17),(.62,.58,.50),(.20,.28,.36)])]; roll=mat('roll',(.36,.37,.37),.5,3,.3,0,.3); warm=flat('warm',(1,.62,.28),.8,glow=2.2)
    T=[tent((.05,.22,.12),(.70,.66,.55)),tent((.62,.30,.08),(.70,.64,.50)),tent((.55,.50,.40),(.40,.36,.28)),tent((.06,.17,.34),(.70,.68,.62))]; leaf=flat('leaf',(.045,.11,.028),.55); pot=mat('pot',(.42,.19,.09),.8)
    SIGNS=['ΚΑΦΕΝΕΙΟ','ΑΡΤΟΠΟΙΕΙΟ','ΦΑΡΜΑΚΕΙΟ','ΨΙΛΙΚΑ','ΚΟΥΡΕΙΟ','ΣΙΔΗΡΙΚΑ','ΖΑΧΑΡΟΠΛΑΣΤΕΙΟ','ΟΠΩΡΟΠΩΛΕΙΟ']; gold=flat('letters',(.82,.78,.68),.4); board=[mat('board%d'%i,c,.5,1,.1) for i,c in enumerate([(.03,.10,.07),(.16,.05,.03),(.03,.06,.12)])]
    import car; pane=car.glassy(); wall=mat('wall',(.62,.55,.42),.8,1,.2); lamp=flat('lamp',(1,.78,.50),.8,glow=9); wood=mat('shelf',(.22,.12,.06),.5,5,.3); goods=[flat('good%d'%i,c,.4) for i,c in enumerate([(.36,.09,.05),(.52,.38,.14),(.10,.20,.11),(.60,.56,.48),(.08,.13,.22),(.34,.19,.09),(.45,.30,.26),(.55,.50,.38)])]
    n=0
    for side,X,s in ((-1,near,1),(1,far,-1)): # s: which way the street lies
        z=z0
        while z<z1:
            B=Batch(); w=R.uniform(9.5,15); fl=R.choice([5,5,6,6,7]); H0=3.7; H=3.05; p=P[n%len(P)]; back=X-s*11; dep=R.uniform(1.0,1.35); gap=.0; za,zb=z+gap,z+w; top=H0+fl*H
            x=lambda d: X+s*d
            def bx(d0,d1,y0,y1,a,c,m): q=sorted((x(d0),x(d1))); B.box(q[0],q[1],y0,y1,a,c,m)
            bx(-11,0,H0,top,za,zb,p); bx(-11,-3.0,0,H0,za,zb,p); bx(-3.0,-.3,0,.05,za,zb,slab); bx(-3.0,-.3,H0-.5,H0-.35,za,zb,white); bx(-.3,.05,H0-.35,H0,za,zb,slab); bx(-.25,.12,top,top+.55,za,zb,p)
            # the shops
            k=max(2,round(w/4)); u=w/k
            for i in range(k):
                a,c=za+i*u,za+(i+1)*u; bx(-3.0,0,0,H0,a-.14,a+.14,slab); kind=R.random()
                if kind<.30: bx(-.35,-.28,.05,H0-.9,a+.14,c-.14,roll); [bx(-.28,-.255,y,y+.045,a+.14,c-.14,roll) for y in np.arange(.15,H0-.95,.13)]
                else:
                    bx(-.72,-.715,.45,H0-.9,a+.2,c-.2,pane); bx(-.8,-.6,0,.45,a+.14,c-.14,slab); [bx(-.74,-.68,.4,H0-.9,q-.025,q+.025,rail) for q in np.linspace(a+.2,c-.2,4)]; bx(-2.95,-2.9,.05,H0-.5,a+.14,c-.14,wall)
                    for q in np.linspace(a+.7,c-.7,3): bx(-1.9,-1.5,H0-.56,H0-.52,q-.35,q+.35,lamp)
                    for y in (.7,1.15,1.6,2.05): # what it sells, on its shelves
                        bx(-2.9,-2.55,y-.03,y,a+.3,c-.3,wood); q=a+.35
                        while q<c-.45: l=R.uniform(.07,.2); h_=R.uniform(.12,.36); bx(-2.85,-2.6,y,y+h_,q,q+l,R.choice(goods)); q+=l+R.uniform(.01,.12)
                    bx(-2.0,-1.5,.05,1.0,a+.5,c-1.2,wood)
                if kind>.30:
                    m=R.choice(board); bx(-.05,.10,H0-.92,H0-.38,a+.1,c-.1,m); sign(R.choice(SIGNS),(x(.112),H0-.65,(a+c)/2),.36,gold,s)
                if kind>.62: # its tent over the pavement
                    t=R.choice(T); y=H0-.95; B.quad([(x(.05),y,a+.1),(x(.05),y,c-.1),(x(1.5),y-.55,c-.1),(x(1.5),y-.55,a+.1)],t); B.quad([(x(1.5),y-.55,a+.1),(x(1.5),y-.55,c-.1),(x(1.5),y-.78,c-.1),(x(1.5),y-.78,a+.1)],t)
            # the floors
            solid=R.random()<.35; sc=R.choice(shut); inset=R.choice([0,.6,1.2])
            for f in range(fl):
                y=H0+f*H; a,c=za+.25+inset,zb-.25-inset; bx(0,dep,y-.16,y,a,c,slab)
                if solid: bx(dep-.1,dep,y,y+.82,a,c,p); bx(dep-.12,dep+.02,y+.82,y+.88,a,c,slab)
                else:
                    for q in (.12,1.0): bx(dep-.05,dep-.015,y+q,y+q+.03,a,c,rail)
                    [bx(dep-.04,dep-.022,y+.12,y+1.0,q,q+.016,rail) for q in np.arange(a,c,.125)]
                for q in (a,c-.03): bx(0,dep,y,y+1.0,q,q+.03,rail) if not solid else bx(0,dep,y,y+.82,q-.0,q+.08,p)
                d=max(2,round((c-a)/3.0)); g=(c-a)/d
                for i in range(d):
                    m0=a+(i+.5)*g; ww=R.choice([.75,.95]); bx(-.05,.02,y+.03,y+2.35,m0-ww,m0+ww,glass if R.random()>.12 else warm); bx(-.02,.05,y+2.35,y+2.45,m0-ww-.05,m0+ww+.05,white)
                    op=R.random()
                    if op<.4: bx(.0,.05,y+.03,y+2.35,m0-ww,m0+ww,sc); [bx(.05,.065,y+h_,y+h_+.03,m0-ww+.05,m0+ww-.05,sc) for h_ in np.arange(.15,2.3,.09)]
                    else: bx(.02,.07,y+.03,y+2.35,m0-ww-.42,m0-ww,sc); bx(.02,.07,y+.03,y+2.35,m0+ww,m0+ww+.42,sc)
                    if R.random()<.35: bx(.02,.34,y+2.0,y+2.55,m0+g*.36,m0+g*.36+.75,white); bx(.335,.35,y+2.05,y+2.5,m0+g*.36+.1,m0+g*.36+.62,rail)
                    if R.random()<.5:
                        q=m0+R.uniform(-g*.3,g*.3); bx(dep-.42,dep-.14,y,y+.28,q-.15,q+.15,pot)
                        for _ in range(34): h_=R.random()**.6*.75; e=.05+.16*R.random(); t_=R.random()*6.28; cx,cz=dep-.28+math.cos(t_)*e*(1.2),q+math.sin(t_)*e*1.6; l=.07; B.quad([(x(cx-l),y+.3+h_,cz),(x(cx),y+.36+h_,cz+l),(x(cx+l),y+.3+h_+.04,cz),(x(cx),y+.26+h_,cz-l)],leaf)
                    if R.random()<.12: # washing
                        for j in range(5): q=m0-g*.3+j*.32; bx(dep+.04,dep+.05,y+.25+R.random()*.2,y+.95,q,q+.26,R.choice(P+[white,white]))
                if R.random()<.42:
                    t=R.choice(T) if f%2 else T[n%4]; q0,q1=(a,c) if R.random()<.5 else (a,(a+c)/2); yy=y+H-.25; dr=R.choice([.7,1.2,1.7]); B.quad([(x(.05),yy,q0),(x(.05),yy,q1),(x(dep+.25),yy-dr,q1),(x(dep+.25),yy-dr,q0)],t); B.quad([(x(dep+.25),yy-dr,q0),(x(dep+.25),yy-dr,q1),(x(dep+.25),yy-dr-.2,q1),(x(dep+.25),yy-dr-.2,q0)],t)
            for _ in range(5): q=R.uniform(za+1,zb-1); bx(-R.uniform(1,3),-.95,top+.5,top+.55,q,q+.03,rail); bx(-1.0,-.97,top,top+R.uniform(1.8,3),q,q+.03,rail)
            B.done('house%d'%n); z=zb; n+=1
    # the street ends in other streets: rows across it, and the hill behind them
    H_=[o for o in bpy.data.objects if o.name.startswith('house')]
    for e,(zz,ro) in enumerate(((z1+22,math.pi/2),(z0-22,-math.pi/2))):
        for i,o in enumerate(H_[2+e:8+e]):
            c=sum((Vector(v) for v in o.bound_box),Vector())/8; d=bpy.data.objects.new('across',o.data); d.matrix_world=Matrix.Translation(b(-30+i*13,0,zz))@Matrix.Rotation(ro if c.x<0 else ro+math.pi,4,'Z')@Matrix.Translation(-Vector((c.x,c.y,0))); bpy.context.scene.collection.objects.link(d)
    hill=mat('hill',(.16,.17,.13),.95,.02,.5); g=np.linspace(-1,1,60); X_,Y_=np.meshgrid(g,g); r_=np.hypot(X_,Y_); Z_=np.maximum(0,(1-r_**1.3))**1.25*105+3*np.sin(X_*17+1)*np.cos(Y_*13)*(r_<.9); V_=[(40+x*230,-430+y*230,z_-2) for x,y,z_ in zip(X_.ravel(),Y_.ravel(),Z_.ravel())]; me=bpy.data.meshes.new('hill'); me.from_pydata(V_,[],[(i*60+j,i*60+j+1,(i+1)*60+j+1,(i+1)*60+j) for i in range(59) for j in range(59)]); me.materials.append(hill); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); bpy.context.scene.collection.objects.link(bpy.data.objects.new('hill',me))
    # the ground: asphalt, kerbs, the pavement in its squares
    G=Batch(); asphalt=mat('asphalt',(.075,.074,.073),.72,.8,.35,240); pave=mat('pave',(.42,.39,.34),.8,.9,.3,90); joint=flat('joint',(.12,.11,.10),.95); kerb=mat('kerb',(.50,.48,.44),.8,1.2,.25)
    kn,kf=near+3.12,far-2.9; G.box(kn-.5,kf+.5,-.2,0,z0-30,z1+30,asphalt); G.box(-60,60,-.25,-.004,z1,z1+30,asphalt); G.box(-60,60,-.25,-.004,z0-30,z0,asphalt)
    for a,c in ((near-1,kn-.16),(kf+.16,far+1)): G.box(a,c,-.2,.14,z0,z1,joint); [G.box(q,min(q+.392,c),.139,.146,w_,w_+.392,pave) for q in np.arange(a+.9 if a<0 else a,c-.05,.4) for w_ in np.arange(-26,26,.4)]; G.box(a,c,.139,.145,z0,-26,pave); G.box(a,c,.139,.145,26,z1,pave)
    for a in (kn-.16,kf): [G.box(a,a+.16,-.1,.15,w_,w_+.985,kerb) for w_ in np.arange(-60,60,1.0)]
    paint_=mat('line',(.62,.60,.55),.7,6,.5); [G.box((kn+kf)/2+.9-.06,(kn+kf)/2+.9+.06,0,.004,w_,w_+2,paint_) for w_ in np.arange(-60,60,5)]
    G.done('ground')
    # bitter oranges along both kerbs
    bark=mat('bark',(.12,.085,.06),.9,6,.3,30); leaf2=flat('leaf2',(.05,.125,.03),.42); fruit=flat('fruit',(.80,.27,.02),.45); M=[]
    for i in range(3):
        B=Batch(); B.box(-.07,.07,0,1.9,-.07,.07,bark); B.box(-.03,.3,1.5,1.9,-.03,.03,bark)
        for _ in range(9):
            c=(R.uniform(-.75,.75),R.uniform(2.1,3.3),R.uniform(-.75,.75)); q=R.uniform(.5,.75)
            for _ in range(330):
                d=Vector((R.gauss(0,1),R.gauss(0,1),R.gauss(0,1))).normalized()*q*(.65+.35*R.random()); u=Vector((R.gauss(0,1),R.gauss(0,1),R.gauss(0,1))).normalized(); w=u.cross(Vector((R.gauss(0,1),R.gauss(0,1),R.gauss(0,1)))).normalized(); l,k=.055,.026; o=Vector(c)+d; B.quad([tuple(o-u*l),tuple(o+w*k),tuple(o+u*l),tuple(o-w*k)],leaf2)
            for _ in range(5): d=Vector((R.gauss(0,1),R.gauss(0,1)*.7-.3,R.gauss(0,1))).normalized()*q; o=Vector(c)+d; r=.038; [B.quad([tuple(o+Vector(p)*r) for p in t],fruit) for t in [((1,0,0),(0,1,0),(0,0,1)),((0,1,0),(-1,0,0),(0,0,1)),((-1,0,0),(0,-1,0),(0,0,1)),((0,-1,0),(1,0,0),(0,0,1)),((0,1,0),(1,0,0),(0,0,-1)),((-1,0,0),(0,1,0),(0,0,-1)),((0,-1,0),(-1,0,0),(0,0,-1)),((1,0,0),(0,-1,0),(0,0,-1))]]
        o=B.done('orange%d'%i); M.append(o.data); bpy.data.objects.remove(o)
    for a in (kn-.75,kf+.75):
        for w_ in np.arange(-80,80,7.0):
            if a<0 and -5<w_<4.5: continue
            o=bpy.data.objects.new('tree',R.choice(M)); o.location=b(a,.14,w_+R.uniform(-.6,.6)); o.rotation_euler=(0,0,R.random()*6.28); k=R.uniform(.9,1.25); o.scale=(k,k,k); bpy.context.scene.collection.objects.link(o)
    return kn,kf
def light(sun=(math.radians(29),math.radians(168)),power=4.2,air=.55):
    s=bpy.context.scene; N,L=s.world.node_tree.nodes,s.world.node_tree.links; k=N.new('ShaderNodeTexSky'); k.sky_type='MULTIPLE_SCATTERING'; k.sun_disc=False; k.sun_elevation=sun[0]; k.sun_rotation=sun[1]; k.air_density=1.2; k.aerosol_density=2.0; L.new(k.outputs[0],N['Background'].inputs[0]); N['Background'].inputs[1].default_value=air
    l=bpy.data.lights.new('sun','SUN'); l.energy=power; l.color=(1,.70,.44); l.angle=math.radians(1.2); o=bpy.data.objects.new('sun',l); bpy.context.scene.collection.objects.link(o); d=Vector((math.sin(sun[1])*math.cos(sun[0]),math.cos(sun[1])*math.cos(sun[0]),math.sin(sun[0]))); o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); return o
