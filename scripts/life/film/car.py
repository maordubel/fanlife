"""LIFE · the film kit: the little blue car. An open tourer of our own drawing (no make, no badge), built as one smooth field and
dressed with chrome, leather and glass. x across (the driver sits at +x), y up, z forward; three.js axes like the rest of the kit."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import bmesh
L2=1.86; WZ=(1.14,-1.12); WX=.625; WR=.292
def smin(a,b_,k): h=np.clip(.5+.5*(b_-a)/k,0,1); return b_*(1-h)+a*h-k*h*(1-h)
def smax(a,b_,k): return -smin(-a,-b_,k)
def ell(X,Y,Z,c,r):
    p=np.sqrt(((X-c[0])/r[0])**2+((Y-c[1])/r[1])**2+((Z-c[2])/r[2])**2); q=np.sqrt(((X-c[0])/r[0]**2)**2+((Y-c[1])/r[1]**2)**2+((Z-c[2])/r[2]**2)**2)+1e-6
    return p*(p-1)/q
def rbox(X,Y,Z,c,h,r):
    a,b_,d=np.abs(X-c[0])-h[0]+r,np.abs(Y-c[1])-h[1]+r,np.abs(Z-c[2])-h[2]+r
    return np.sqrt(np.maximum(a,0)**2+np.maximum(b_,0)**2+np.maximum(d,0)**2)+np.minimum(np.maximum(a,np.maximum(b_,d)),0)-r
def curve(z,P): x,y=zip(*P); from scipy.interpolate import PchipInterpolator; return PchipInterpolator(x,y)(np.clip(z,x[0],x[-1]))
def cockpit(X,Y,Z):
    w=curve(Z,[(-1.1,.45),(-.75,.50),(-.25,.57),(0,.575),(.5,.545),(.7,.50)]); return smax(np.sqrt(np.maximum(np.abs(X)-w+.16,0)**2+np.maximum(np.abs(Z+.235)-.755+.16,0)**2)-.16+np.minimum(np.maximum(np.abs(X)-w+.16,np.abs(Z+.235)-.755+.16),0), .30-Y, .05)
def hull(X,Y,Z):
    ax=np.abs(X); top=curve(Z,[(-1.9,.50),(-1.7,.665),(-1.4,.755),(-1.0,.80),(-.4,.79),(.1,.80),(.6,.845),(1.0,.825),(1.4,.76),(1.7,.66),(1.9,.50)]); bot=curve(Z,[(-1.9,.42),(-1.6,.27),(-1.2,.225),(1.2,.225),(1.6,.27),(1.9,.40)])
    w=curve(Z,[(-1.9,.40),(-1.65,.55),(-1.1,.65),(-.3,.695),(.4,.69),(1.1,.62),(1.65,.50),(1.9,.36)]); c=(top+bot)/2; h=(top-bot)/2; n=2.9
    f=((ax/w)**n+(np.abs(Y-c)/h)**n)**(1/n); d=(f-1)*np.minimum(w,h)*.9
    d=smax(d,np.abs(Z)-L2+.10*((ax/.5)**2)+.12*((Y-.5)/.3)**2,.16)
    # the pontoon wings: a long front one that dies away in the door, a full round one over the back wheel
    F=ell(ax,Y,Z,(.575,.50,1.02),(.205,.315,.86)); d=smin(d,F,.07)
    F=ell(ax,Y,Z,(.575,.475,-1.10),(.215,.34,.70)); d=smin(d,F,.07)
    # the bonnet's spine and the two soft hollows beside it
    d=smin(d,ell(ax,Y,Z,(0,.68,1.02),(.17,.185,.80)),.10)
    return d
def body(X,Y,Z):
    d=hull(X,Y,Z); ax=np.abs(X)
    for z in WZ: d=smax(d,-np.maximum(np.sqrt((Z-z)**2+(Y-.30)**2)-.352,.535-ax),.022)
    ck=cockpit(X,Y,Z); d=smax(d,-ck,.03)
    # the mouth: a low smile between the wings
    d=smax(d,-ell(ax,Y,Z,(0,.455,1.90),(.30,.075,.22)),.02)
    return d
def field(fn,lo,hi,s):
    from skimage.measure import marching_cubes
    g=[np.arange(a,b_+s,s,dtype=np.float32) for a,b_ in zip(lo,hi)]; X,Y,Z=np.meshgrid(*g,indexing='ij'); V=fn(X,Y,Z).astype(np.float32); v,f,n,_=marching_cubes(V,0,spacing=(s,)*3); v=v+np.array(lo)
    e=s*.6; P=v.astype(np.float64)
    for _ in range(3): # onto the true surface
        q=fn(*P.T); G=np.stack([fn(*(P+np.eye(3)[i]*e).T)-fn(*(P-np.eye(3)[i]*e).T) for i in range(3)],1)/(2*e); P=P-(q/np.maximum((G**2).sum(1),.2))[:,None]*G*.8
    G/=np.linalg.norm(G,axis=1,keepdims=True)+1e-9; return P,f,G
def mesh(name,v,f,mats,mi=None,n=None,smooth=True):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(b(*p)) for p in v],[],[tuple(int(i) for i in q) for q in f]); [me.materials.append(m) for m in mats]
    if mi is not None: me.polygons.foreach_set('material_index',np.asarray(mi,np.int32))
    me.polygons.foreach_set('use_smooth',[smooth]*len(me.polygons)); me.update()
    if n is not None: me.normals_split_custom_set_from_vertices([tuple(b(*p)) for p in n])
    o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); PARTS.append(o); return o
PARTS=[]
def tube(P,r,m,closed=False,flat_=None,seg=14):
    """a bar bent along points; flat_=(a,b): an oval section, b along the surface's own normal"""
    P=np.asarray(P,float); N=len(P); T=(np.roll(P,-1,0)-np.roll(P,1,0)) if closed else np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); up=np.array([0,1.,0]) if abs(T[:,1]).mean()<.8 else np.array([0,0,1.]); v=[];rr=np.broadcast_to(r,(N,))
    for p,t,q in zip(P,T,rr):
        s=np.cross(t,up); s/=np.linalg.norm(s); w=np.cross(s,t); a,c=flat_ or (1,1)
        for k in range(seg): h=2*math.pi*k/seg; v.append(p+q*(a*math.cos(h)*w+c*math.sin(h)*s))
    f=[(i%N*seg+k,i%N*seg+(k+1)%seg,(i+1)%N*seg+(k+1)%seg,(i+1)%N*seg+k) for i in range(N if closed else N-1) for k in range(seg)]
    if not closed: f+=[tuple(range(seg))[::-1],tuple((N-1)*seg+k for k in range(seg))]
    return mesh('bar',v,f,[m])
def lathe(prof,c,axis,m,seg=64,mats=None):
    """profile (radius, along) turned about an axis"""
    a=np.array(axis,float); a/=np.linalg.norm(a); u=np.cross(a,[0,1.,0]); u=u/np.linalg.norm(u) if np.linalg.norm(u)>.1 else np.array([1.,0,0]); w=np.cross(a,u); v=[np.array(c)+a*h+r*(math.cos(t)*u+math.sin(t)*w) for r,h in prof for t in np.linspace(0,2*math.pi,seg,endpoint=False)]
    f=[(i*seg+k,i*seg+(k+1)%seg,(i+1)*seg+(k+1)%seg,(i+1)*seg+k) for i in range(len(prof)-1) for k in range(seg)]; o=mesh('turned',v,f,[m]); e=o.modifiers.new('e','EDGE_SPLIT'); e.split_angle=math.radians(40); return o
def spline(P,n=60,closed=False):
    from scipy.interpolate import CubicSpline
    P=np.array(P,float); P=np.vstack([P,P[:1]]) if closed else P; t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; return CubicSpline(t,P,bc_type='periodic' if closed else 'natural')(np.linspace(0,t[-1],n,endpoint=not closed))
def onto(P,d,fn=None,out=0.0):
    """points pushed along d onto the coachwork"""
    fn=fn or body; P=np.array(P,float); d=np.array(d,float)
    for _ in range(60): P=P+d*fn(*P.T)[:,None]*.7
    return P-d*out
def paint(color):
    m=bpy.data.materials.new('paint'); m.use_nodes=True; p=m.node_tree.nodes['Principled BSDF']; N,L=m.node_tree.nodes,m.node_tree.links
    p.inputs['Base Color'].default_value=(*color,1); p.inputs['Metallic'].default_value=.35; p.inputs['Roughness'].default_value=.33; p.inputs['Coat Weight'].default_value=1; p.inputs['Coat Roughness'].default_value=.025; p.inputs['Coat IOR'].default_value=1.6
    return m
def chrome(r=.06):
    m=flat('chrome',(.86,.87,.89),r); m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=1; return m
def leather(c):
    m=flat('leather',c,.46); N,L=m.node_tree.nodes,m.node_tree.links; p=N['Principled BSDF']; p.inputs['Coat Weight'].default_value=.15; p.inputs['Coat Roughness'].default_value=.35
    g=N.new('ShaderNodeTexCoord'); t=N.new('ShaderNodeTexVoronoi'); t.inputs['Scale'].default_value=170; L.new(g.outputs['Object'],t.inputs['Vector']); u=N.new('ShaderNodeBump'); u.inputs[0].default_value=.25; u.inputs[1].default_value=.002; L.new(t.outputs[0],u.inputs['Height']); L.new(u.outputs[0],p.inputs['Normal']); return m
def glassy(c=(1,1,1),rough=0.0,alpha=.10):
    m=bpy.data.materials.new('glass'); m.use_nodes=True; N,L=m.node_tree.nodes,m.node_tree.links; N.clear(); o=N.new('ShaderNodeOutputMaterial'); t=N.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value=(.90*c[0],.96*c[1],.95*c[2],1); g=N.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value=.02; f=N.new('ShaderNodeFresnel'); f.inputs[0].default_value=1.45; x=N.new('ShaderNodeMixShader'); L.new(f.outputs[0],x.inputs[0]); L.new(t.outputs[0],x.inputs[1]); L.new(g.outputs[0],x.inputs[2]); L.new(x.outputs[0],o.inputs[0]); return m
def words(text,size,at,m,rot=(0,0,0),depth=.003,font=None):
    c=bpy.data.curves.new('t','FONT'); c.body=text; c.size=size; c.extrude=depth; c.align_x='CENTER'; c.align_y='CENTER'
    if font: c.font=bpy.data.fonts.load(font)
    o=bpy.data.objects.new('t',c); o.data.materials.append(m); o.location=b(*at); o.rotation_euler=rot; bpy.context.scene.collection.objects.link(o); PARTS.append(o); return o

def build(color=(.008,.075,.27),fine=.010,drum=True):
    global M; PARTS.clear(); WHEELS.clear()
    M=dict(p=paint(color),c=chrome(),k=flat('rubber',(.012,.012,.013),.62),w=flat('whitewall',(.74,.72,.67),.55),l=leather((.62,.50,.35)),d=leather((.40,.29,.18)),pipe=leather((.03,.13,.30)),dk=flat('dark',(.008,.008,.009),.7),g=glassy(),am=flat('amber',(.85,.28,.02),.15),rd=flat('tail',(.45,.01,.01),.12),cream=paint((.70,.64,.52)),mat=flat('carpet',(.05,.045,.04),.95))
    ck=lambda P: cockpit(*P.T)
    v,f,n=field(body,(-.86,.16,-1.98),(.86,.94,1.98),fine); c=v[f].mean(1); inside=(ck(c)<.03)&(c[:,1]>.27); under=(c[:,1]<.262)
    well=np.zeros(len(c),bool)
    for z in WZ: well|=(np.hypot(c[:,2]-z,c[:,1]-.30)<.349)&(np.abs(c[:,0])<.80)&(np.abs(c[:,0])>.50)&(ck(c)>.02)
    mi=np.where(well|under,2,np.where(inside,1,0)); mesh('coach',v,f,[M['p'],M['d'],M['dk']],mi,n)
    # the rolled leather edge of the cockpit
    a=np.linspace(0,2*math.pi,240,endpoint=False); R=[]
    for t in a: # walk out from the middle to the opening's edge
        r=.05; dx,dz=math.sin(t),math.cos(t)
        lo,hi=.05,1.2
        for _ in range(24): m_=(lo+hi)/2; (lo,hi)=(m_,hi) if cockpit(np.array([dx*m_]),np.array([.7]),np.array([-.235+dz*m_]))[0]<0 else (lo,m_)
        R.append((dx*(hi+.012),1.1,-.235+dz*(hi+.012)))
    R=onto(R,(0,-1,0),hull); R[:,1]+=.004
    k=np.ones(17)/17; R=np.stack([np.convolve(np.r_[R[-8:,i],R[:,i],R[:8,i]],k,'valid') for i in range(3)],1); tube(R,.021,M['l'],True,(.8,1.15))
    # chrome along the side, the sill, the lines of the door, the bonnet and the boot
    zz=np.linspace(1.70,-1.70,150); 
    for s in (-1,1):
        P=[(s*1.0,float(curve(z,[(-1.7,.60),(-1.45,.655),(-1.1,.69),(-.5,.625),(0,.60),(.6,.635),(1.14,.70),(1.5,.67),(1.7,.63)])),z) for z in zz]; tube(onto(P,(-s,0,0),hull,.001),.0085,M['c'],flat_=(1.15,.8))
        P=[(s*1.0,.285,z) for z in np.linspace(.74,-.72,60)]; tube(onto(P,(-s,0,0),hull,.001),.012,M['c'],flat_=(1.3,.7))
        for z0,bend in ((.47,.05),(-.47,-.10)):
            P=[(s*1.0,y,z0+bend*(.78-y)) for y in np.linspace(.775,.30,40)]; tube(onto(P,(-s,0,0),hull),.0032,M['dk'])
        P=[(s*1.0,.30,z) for z in np.linspace(.47+.05*.48,-.47-.10*.48,40)]; tube(onto(P,(-s,0,0),hull),.003,M['dk'])
        # the handle
        q=onto([(s*1.0,.70,-.30),(s*1.0,.70,-.16)],(-s,0,0),hull); h=spline([q[0],q[0]+[s*.026,.0,.02],q[1]+[s*.028,0,-.02],q[1]],18); tube(h,.0075,M['c'],flat_=(1.2,.8))
        # the mirror on its stalk
        q=onto([(s*.60,1.1,.50)],(0,-1,0),hull)[0]; tube(spline([q,q+[s*.03,.07,0],q+[s*.075,.115,-.01]],16),.006,M['c']); e=q+[s*.085,.125,-.01]; lathe([(0,.045),(.03,.040),(.052,.018),(.057,-.004),(.055,-.008),(.050,-.006),(0,-.006)],e,(0,0,1),M['c'],40)
    P=[(x,1.2,z) for x,z in spline([(-.42,.66),(-.40,1.0),(-.31,1.45),(-.16,1.66),(0,1.70),(.16,1.66),(.31,1.45),(.40,1.0),(.42,.66)],120)]; tube(onto(P,(0,-1,0),hull),.003,M['dk'])
    P=[(x,1.2,z) for x,z in spline([(-.40,-1.10),(-.38,-1.35),(-.27,-1.62),(0,-1.70),(.27,-1.62),(.38,-1.35),(.40,-1.10)],100)]; tube(onto(P,(0,-1,0),hull),.003,M['dk'])
    P=[(0,1.2,z) for z in np.linspace(.70,1.66,60)]; tube(onto(P,(0,-1,0),hull,.002),np.linspace(.0065,.010,60),M['c'],flat_=(.8,1.1))
    # lamps: a deep chrome ring, a lens, an amber eye below
    for s in (-1,1):
        q=onto([(s*.565,.60,2.3)],(0,0,-1),hull)[0]; c0=q+np.array([0,0,.012]); ax=(s*.05,.03,1)
        lathe([(.080,-.12),(.112,.0),(.113,.030),(.106,.044),(.096,.040),(.092,.026)],c0,ax,M['c']); lathe([(.092,.018),(.06,.0),(.02,-.012),(0,-.014)],c0,ax,M['c']); lathe([(.094,.030),(.082,.044),(.056,.058),(.026,.065),(0,.067)],c0,ax,LENS()); lathe([(.016,.01),(.014,.026),(0,.03)],c0,ax,BULB())
        q=onto([(s*.52,.435,2.3)],(0,0,-1),hull)[0]; lathe([(.040,-.02),(.041,.006),(.036,.011)],q,(s*.12,0,1),M['c'],36); lathe([(.036,.008),(.024,.020),(0,.025)],q,(s*.12,0,1),M['am'],36)
        q=onto([(s*.575,.56,-2.3)],(0,0,1),hull)[0]
        for dy,m in ((.052,'rd'),(-.034,'am')): lathe([(.044,-.03),(.046,.006),(.040,.014)],q+[0,dy,.008],(s*.12,.05,-1),M['c'],40); lathe([(.040,.010),(.028,.026),(0,.034)],q+[0,dy,.008],(s*.12,.05,-1),M[m],40)
    # the smile: five slim bars and a chrome lip
    for i,y in enumerate(np.linspace(-.045,.045,4)): w=.285*math.sqrt(max(0,1-(y/.072)**2)); tube([(x,.455+y,1.79-.10*(x/.3)**2) for x in np.linspace(-w,w,24)],.0055,M['c'])
    t=np.linspace(0,2*math.pi,120,endpoint=False); P=[(.305*math.cos(q),.455+.079*math.sin(q),2.3) for q in t]; tube(onto(P,(0,0,-1),hull),.0085,M['c'],True)
    # bumpers with their overriders
    for sg,z in ((1,1.885),(-1,-1.885)):
        P=spline([(-.74,.365,sg*(abs(z)-.36)),(-.66,.365,sg*(abs(z)-.10)),(-.40,.365,z),(0,.365,z+sg*.03),(.40,.365,z),(.66,.365,sg*(abs(z)-.10)),(.74,.365,sg*(abs(z)-.36))],90); tube(P,.034,M['c'],flat_=(1.25,.5),seg=20)
        for s in (-1,1): lathe([(0,.10),(.018,.094),(.027,.07),(.029,0),(.027,-.05),(.016,-.066),(0,-.07)],(s*.27,.365,z+sg*.035),(0,1,0),M['c'],28)
    # number plates of our own
    PL=flat('plate',(.80,.79,.75),.4); IK=flat('ink',(.02,.03,.06),.5)
    for z,rot in ((1.945,(math.pi/2,0,0)),(-1.945,(math.pi/2,0,math.pi))):
        s_=1 if z>0 else -1; o=box(-.20,.20,.315,.405,z-.004,z+.004,PL); PARTS.append(o); words('LIFE·78',.082,(0,.36,z+s_*.005),IK,rot)
    # the screen: a bent chrome frame, the glass, two wipers
    base=onto([(x,1.2,.60-.15*(x/.56)**2) for x in np.linspace(-.565,.565,40)],(0,-1,0),hull); top_=np.array([(p[0]*.92,p[1]+.255-.03*(p[0]/.56)**2,p[2]-.17) for p in base]); fr=np.vstack([base,np.array([base[-1]*(1-t)+top_[-1]*t for t in np.linspace(.1,.9,12)]),top_[::-1],np.array([top_[0]*(1-t)+base[0]*t for t in np.linspace(.1,.9,12)])]); tube(fr,.0115,M['c'],True)
    v=[p*(1-t)+q*t for t in np.linspace(0,1,8) for p,q in zip(base,top_)]; mesh('screen',v,[(j*40+i,j*40+i+1,(j+1)*40+i+1,(j+1)*40+i) for j in range(7) for i in range(39)],[M['g']])
    for x in (-.30,.14):
        i=int((x+.565)/1.13*39); p=base[i]+[0,.004,.012]; q=base[min(39,i+11)]*.86+top_[min(39,i+11)]*.14+[0,0,.012]; tube([p,p*.5+q*.5+[0,.006,.01],q],.0035,M['c']); lathe([(.010,0),(.010,.014),(0,.016)],p,(0,1,0),M['c'],20)
    # inside: carpet, dash, dials, wheel, stick
    PARTS.append(box(-.56,.56,.285,.312,-.98,.50,M['mat']))
    def dash(X,Y,Z): return smin(rbox(X,Y,Z,(0,.70,.44),(.545,.085,.055),.05),ell(np.abs(X-.36),Y,Z,(0,.775,.40),(.19,.055,.09)),.03)
    v,f,n=field(dash,(-.6,.56,.26),(.6,.86,.56),.012); mesh('dash',v,f,[M['p']],None,n); tube([(x,.795,.385) for x in np.linspace(-.54,.10,30)],.010,M['l'])
    dial=flat('dial',(.015,.016,.018),.3)
    for x,r in ((.44,.040),(.33,.040),(.20,.026),(.10,.026)):
        z=.386; lathe([(r+.006,.01),(r+.007,-.006),(r,-.010),(r-.002,-.004)],(x,.715,z),(0,.15,1),M['c'],40); lathe([(r,-.003),(0,-.003)],(x,.715,z-.004),(0,.15,1),dial,40)
    PARTS.append(box(-.13,.03,.685,.745,.375,.39,M['c'])); PARTS.append(box(-.115,.015,.70,.73,.370,.376,dial)) # the wireless
    for x in (-.15,.05): lathe([(.012,.0),(.012,-.018),(0,-.02)],(x,.715,.385),(0,0,1),M['c'],20)
    WH=np.array([.36,.835,.205]); ax=np.array([0,.50,-.866]); u=np.array([1.,0,0]); w=np.cross(ax,u); global STEER; n0=len(PARTS)
    tube([WH+.185*(math.cos(t)*u+math.sin(t)*w) for t in np.linspace(0,2*math.pi,80,endpoint=False)],.0125,M['l'],True); tube([WH-ax*.02+.115*(math.cos(t)*u+math.sin(t)*w) for t in np.linspace(math.pi,2*math.pi,40)],.005,M['c'])
    for t in (0,math.pi,1.5*math.pi): e=WH+.178*(math.cos(t)*u+math.sin(t)*w); tube([WH-ax*.03,e],.007,M['c'],flat_=(1.4,.6))
    lathe([(0,.0),(.03,-.004),(.036,-.016),(.03,-.03)],WH+ax*.0,ax,M['c'],36); STEER=(PARTS[n0:],WH,ax); tube([WH-ax*.03,WH-ax*.30],.016,M['dk'])
    tube(spline([(0,.30,.20),(.0,.48,.16),(.01,.56,.13)],20),.007,M['c']); lathe([(0,.024),(.016,.016),(.02,0),(.014,-.014),(0,-.02)],(.01,.575,.125),(0,1,.1),M['l'],24)
    # the seats: pleated leather with a blue piping, two in front, a bench behind
    def seat(cx,cz,hw,tall,n_):
        def cush(X,Y,Z): p=.007*np.cos((X-cx)*math.pi*2*n_/(2*hw)); return rbox(X,Y,Z,(cx,.415,cz+.02),(hw,.085,.25),.065)-p*(Y>.44)
        def back(X,Y,Z): zz=Z-(cz-.235)+(Y-.50)*.20; p=.007*np.cos((X-cx)*math.pi*2*n_/(2*hw)); return rbox(X,Y,zz,(cx,.46+tall/2,0),(hw,tall/2,.062),.058)-p*(zz>0)
        for fn,lo,hi in ((cush,(cx-hw-.03,.31,cz-.27),(cx+hw+.03,.53,cz+.30)),(back,(cx-hw-.03,.42,cz-.43),(cx+hw+.03,.50+tall+.03,cz-.12))): v,f,n=field(fn,lo,hi,.0095); mesh('seat',v,f,[M['l']],None,n)
        P=[]; H=.46+tall
        for t in np.linspace(0,1,60): a_=math.pi*t; q=1/((abs(math.cos(a_))**5+abs(math.sin(a_))**5)**.2); y=.50+(H-.50-.004)*math.sin(a_)*q; P.append((cx-(hw-.002)*math.cos(a_)*q,y,cz-.235-(y-.50)*.20+.034))
        tube(P,.0065,M['pipe'])
    seat(.33,-.20,.225,.44,6); seat(-.33,-.20,.225,.44,6); seat(0,-.76,.43,.33,10)
    # wheels
    for z in WZ:
        for s in (-1,1):
            c0=(s*WX,WR,z); a_=(s,0,0); n0=len(PARTS); q=WR
            lathe([(q-.095,-.07),(q-.03,-.078),(q-.008,-.066),(q,-.045),(q,.045),(q-.008,.066),(q-.026,.077),(q-.034,.079)],c0,a_,M['k'],96); lathe([(q-.034,.0795),(q-.060,.0815),(q-.082,.079)],c0,a_,M['w'],96); lathe([(q-.082,.0785),(q-.094,.074),(q-.098,.062)],c0,a_,M['k'],96)
            lathe([(q-.094,.066),(q-.100,.074),(q-.108,.070),(q-.116,.050),(q-.128,.044)],c0,a_,M['c'],96); lathe([(q-.126,.046),(q-.150,.056),(q-.168,.052)],c0,a_,M['p'],96); lathe([(q-.166,.050),(.100,.072),(.075,.088),(.045,.095),(.030,.094),(.026,.104),(0,.108)],c0,a_,M['c'],96)
            for k in range(28):
                t=2*math.pi*k/28; PARTS.append
            WHEELS.append((PARTS[n0:],c0))
    # exhaust
    tube([(-.36,.235,-1.3),(-.36,.235,-1.93)],.021,M['c']); lathe([(.017,0),(0,-.0)],(-.36,.235,-1.90),(0,0,-1),M['dk'],24)
    return PARTS
WHEELS=[]; STEER=None
def LENS(): return glassy((1,1,.97))
def BULB(): return flat('bulb',(1,.86,.62),.2,glow=6)
if __name__=='__main__':
    import time; t=time.time(); s=reset(1440,810,samples=48); build(fine=float(os.environ.get('FINE','.012'))); print('built',round(time.time()-t,1),len(PARTS))
    gr=flat('floor',(.32,.31,.30),.45); box(-30,30,-.05,0,-30,30,gr); N,L=s.world.node_tree.nodes,s.world.node_tree.links; sk=N.new('ShaderNodeTexSky'); print([x.identifier for x in sk.bl_rna.properties['sky_type'].enum_items]); sk.sun_elevation=math.radians(14); sk.sun_rotation=math.radians(130); L.new(sk.outputs[0],N['Background'].inputs[0]); N['Background'].inputs[1].default_value=.12 if 0 else .25
    V=[((2.7,1.25,3.5),(0,.45,.1),50),((-3.0,1.5,-3.3),(0,.45,-.1),50),((4.6,.9,0),(0,.5,0),50),((.0,1.75,-2.1),(.05,.6,.6),28)]
    for i in [int(x) for x in os.environ.get('V','0123')]: p,l,f=V[i]; camera(p,l,f); s.render.filepath=f'{os.getcwd()}/car{i}.png'; bpy.ops.render.render(write_still=True); print(i,round(time.time()-t,1))
