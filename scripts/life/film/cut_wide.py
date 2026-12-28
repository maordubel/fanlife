# python cut2.py [--sheet|--from a b out]  a steady cut: no camera shake, no grain, every cut on the beat
import sys,glob,subprocess,cv2,numpy as np
from multiprocessing import Pool
S='/tmp/claude-0/s/733936661375/scratchpad/'; W,H=1920,1080; BEAT=.5486*30; cv2.setNumThreads(1)
ease=lambda x:(lambda u:u*u*(3-2*u))(max(0,min(1,x)))
R=lambda s,a,n,b=0:dict(k='r',s=s,a=a,n=n,b=b)   # frames a..  b: blend between frames
def P(f,x,y,w0,w1,dim=1): return dict(k='p',f=f,x=x,y=y,w0=w0,w1=w1,dim=dim)
CARD=dict(k='c')
Hall_dark=[('hall',i) for i in range(126,60,-1)]   # the ball in the dark, then lamp after lamp comes on
# (beats, picture, [(type, from frame)])
def age(p): return [(p+'y',0),(p+'1',10),(p+'2',34)]
def card(c): return [(c+'a',0),(c+'c',0),(c+'b',8),(c+'d',18),(c+'e',28)]
Hall_dark=[('hallw',i) for i in range(126,60,-1)]
SL=lambda s,k,o=0: dict(k='list',l=[('../slow/'+s,i) for i in range(1+o,k+1)])
F=lambda s,a: dict(k='phone',s=s,a=a)
def J(*k): # the three derbies thrown together, a cut on every beat, then on every half
    out=[]
    for q,(s,o,n) in enumerate(k): out+= [(s,o+i) for i in range(n)]
    return dict(k='list',l=out,jump=1)
B1,B2=16,8
def N(s): # nearer to him and to his people: they stand on the left, the words on the right
    s['near']=1; return s
L=[(4,P('1331',577,430,1150,1060),[('open1',0),('open2',12)]),
(2,P('1330',1024,576,2040,1990,.6),[('again',0)]),
(4,CARD,card('c1')),(4,N(R('h1994w',16,0)),age('p1')),
(4,CARD,card('c2')),(4,N(SL('h2010ws',98)),age('p2')),
(4,CARD,card('c3')),(4,N(R('h2026w',4,0)),age('p3')),
(1,N(R('h1994w',50,0)),[('m',-9)]),(1,N(SL('h2010ws',98,40)),[('m',-9)]),(1,N(R('h2026w',40,0)),[('m',-9)]),
(.5,N(R('h1994w',84,0)),[('m',-9)]),(.5,P('1329',1100,600,900,880),[('m',-9)]),(.5,N(SL('h2010ws',98,66)),[('m',-9)]),(.5,P('1330',1024,520,900,880),[('m',-9)]),(.5,N(R('h2026w',80,0)),[('m',-9)]),(.5,P('1331',695,455,700,680),[]),
(4,P('1329',1100,560,1880,1800,.6),[('gen1',0),('gen2',16)]),
(4,dict(k='list',l=Hall_dark),[]),(4,R('hallw',0,60,1),[('u1',2)]),
(6,SL('airoldws',98),[('life',2),('life1',14),('life2',24)]),
(4,F('chase',0),[('g1',0)]),(4,F('capo',0),[('g2',0)]),
(1,F('rpick',14),[('g3',0)]),(3,F('rgoal',6),[('g3',-20)]),
(4,P('1330',1024,520,1500,1400),[('q',2)]),
(8,SL('airnewws',131),[('life',4),('url',14)])]
Lh=next(x[1] for x in L if x[1].get('l') is Hall_dark)
st=[0]
for b,*_ in L: st.append(st[-1]+b)
st=[round(b*BEAT) for b in st]; N=st[-1]
_c={}; MK={}
def rd(p,f=cv2.IMREAD_COLOR):
    if p not in _c:
        if len(_c)>30:_c.pop(next(iter(_c)))
        _c[p]=cv2.imread(p,f)
        if _c[p] is None: _c[p]=np.zeros((H,W,3),np.uint8)
    return _c[p]
yy,xx=np.mgrid[0:H,0:W].astype(np.float32); VIG=(1-.26*np.clip(((xx/W-.5)**2*1.5+(yy/H-.5)**2*1.1)*1.6,0,1)**1.4)[...,None]
def blur(x,s): y=cv2.resize(x,(W//8,H//8),interpolation=cv2.INTER_AREA); return cv2.resize(cv2.GaussianBlur(y,(0,0),s/8),(W,H),interpolation=cv2.INTER_LINEAR)
PAP=None
def paper():
    global PAP
    if PAP is None:
        r=np.random.default_rng(4); n=cv2.GaussianBlur(r.normal(0,1,(H,W)).astype(np.float32),(0,0),1); f=cv2.resize(cv2.GaussianBlur(r.normal(0,1,(H//16,W//16)).astype(np.float32),(0,0),3),(W,H)); PAP=np.clip((np.array([.80,.88,.925],np.float32)+n[...,None]*.03+f[...,None]*.12)*(.5+.5*VIG),0,1)
        cv2.rectangle(PAP,(48,64),(W-48,H-64),(.12,.10,.62),6); cv2.rectangle(PAP,(64,80),(W-64,H-80),(.12,.10,.62),2)
    return PAP.copy()
def pic(s,i,n):
    k=s['k']; u=i/max(1,n-1)
    if k=='c': return paper()
    if k=='phone': # the game on a phone, beside its line
        f=sorted(glob.glob(S+f"rec/{s['s']}/*.[pj][np]g")); g=rd(f[min(len(f)-1,s['a']+i)]).astype(np.float32)/255
        bg=cv2.resize(g[600:1207],(W,H)); bg=blur(bg,20)*.62; bg=bg*.72+np.array([.05,.035,.26],np.float32)*.28
        h=980; w=round(h*9/16); x0,y0=250,50; sc=cv2.resize(g,(w,h),interpolation=cv2.INTER_AREA)
        def rr(x,y,ww,hh,r,sh=0):
            m=np.zeros((H,W),np.float32); cv2.rectangle(m,(x+r,y),(x+ww-r,y+hh),1,-1,cv2.LINE_AA); cv2.rectangle(m,(x,y+r),(x+ww,y+hh-r),1,-1,cv2.LINE_AA)
            for a_,b_ in((x+r,y+r),(x+ww-r,y+r),(x+r,y+hh-r),(x+ww-r,y+hh-r)): cv2.circle(m,(a_,b_),r,1,-1,cv2.LINE_AA)
            return (cv2.GaussianBlur(m,(0,0),sh) if sh else m)[...,None]
        if s['s'] not in MK: MK[s['s']]=(rr(x0-16,y0+10,w+32,h+20,56,34),rr(x0-14,y0-14,w+28,h+28,54),rr(x0,y0,w,h,42))
        a,b_,c_=MK[s['s']]; bg=bg*(1-.7*a); bg=bg*(1-b_)+np.array([.075,.07,.07],np.float32)*b_; full=np.zeros((H,W,3),np.float32); full[y0:y0+h,x0:x0+w]=sc
        return bg*(1-c_)+full*c_
    if k in('p','still'):
        if k=='p': src=rd(S+f"photos/{s['f']}.jpg"); w=s['w0']+(s['w1']-s['w0'])*u; cx,cy=s['x'],s['y']
        else: src=rd(S+f"out/{s['s']}-{s['i']:04d}.png"); w=src.shape[1]*(1-s['z']*u); cx,cy=src.shape[1]/2,src.shape[0]/2
        g=W/w; hh=H/g; cy=min(max(cy,hh/2),src.shape[0]-hh/2) if hh<=src.shape[0] else src.shape[0]/2; cx=min(max(cx,w/2),src.shape[1]-w/2)
        im=cv2.warpAffine(src.astype(np.float32),np.array([[g,0,W/2-g*cx],[0,g,H/2-g*cy]]),(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)/255; im=np.clip(im,0,1)
    elif k=='list': a,b=s['l'][min(i,len(s['l'])-1)]; im=rd(S+f'out/{a}-{b:04d}.png').astype(np.float32)/255
    elif k=='seq': f=sorted(glob.glob(S+f"rec/{s['s']}/*.[pj][np]g")); im=rd(f[min(len(f)-1,s['a']+i)]).astype(np.float32)/255; return cv2.resize(im,(W,H),interpolation=cv2.INTER_CUBIC) if im.shape[1]!=W else im
    else:
        q=s['a']+(i*(s['n']-1)/(n-1) if s['b'] else i); a=int(q); f=q-a; im=rd(S+f"out/{s['s']}-{a:04d}.png").astype(np.float32)/255
        if f>.01: im=im*(1-f)+rd(S+f"out/{s['s']}-{a+1:04d}.png").astype(np.float32)/255*f
    if s.get('near'):
        w=1400; h=w*9/16; x0,y0=1920-w-8,215; g=W/w; im=np.clip(cv2.warpAffine(im,np.array([[g,0,-g*x0],[0,g,-g*y0]]),(W,H),flags=cv2.INTER_CUBIC),0,1); im=np.clip(im+.35*(im-cv2.GaussianBlur(im,(0,0),1.6)),0,1)
    hot=np.clip((im.max(2,keepdims=True)-.75)/.25,0,1)*im; im=1-(1-im)*(1-.22*np.clip(blur(hot,26),0,1)); im=im*.75+.25*(im*im*(3-2*im))
    return np.clip(im*VIG*s.get('dim',1),0,1)
def put(im,p,t):
    if t<0: return im
    q=rd(S+f'typew/{p}.png',cv2.IMREAD_UNCHANGED); e=ease((t+1)/9); d=int(round((1-e)*26))
    if d: q=np.roll(q,d,0)
    al=q[...,3:].astype(np.float32)/255*e
    if p[0]!='c': im=im*(1-.5*np.clip(blur(np.repeat(al,3,2),44)[...,:1]*1.8,0,1))
    return im*(1-al)+q[...,:3].astype(np.float32)/255*al
def frame(k):
    j=int(np.searchsorted(st,k,'right')-1); n=st[j+1]-st[j]; i=k-st[j]; im=pic(L[j][1],i,n)
    if L[j][1]['k'] in('r','list','p') and L[j][1] is not Lh and i<10:
        z=1+.07*(1-ease((i+1)/10)); im=cv2.warpAffine(im.astype(np.float32),np.array([[z,0,W/2*(1-z)],[0,z,H/2*(1-z)]]),(W,H),flags=cv2.INTER_LINEAR)
    for p,a,*o in L[j][2]: im=put(im,p,min(i-a,o[0]-i) if o else i-a)
    if k>N-14: im=im*max(0,(N-1-k)/13)
    r=np.random.default_rng(1); return (np.clip(im+(r.random((H,W,1),np.float32)-.5)/255,0,1)*255+.5).astype(np.uint8)
if __name__=='__main__':
    if '--sheet' in sys.argv:
        with Pool(4) as p: fs=p.map(frame,[st[j+1]-6 for j in range(len(L))])
        o=np.zeros((5*304,4*540,3),np.uint8)
        for q,f in enumerate(fs): o[q//4*304:q//4*304+304,q%4*540:q%4*540+540]=cv2.resize(f,(540,304),interpolation=cv2.INTER_AREA)
        cv2.imwrite(S+'sheetw.png',o); print(N,N/30,[round(x/30,2) for x in st]); sys.exit()
    ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','30','-i','-','-c:v','libx264','-preset','medium','-crf','15','-pix_fmt','yuv420p','-vf','scale=out_color_matrix=bt709','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',S+'w2.mp4'],stdin=subprocess.PIPE)
    with Pool(4) as p:
        for f in p.imap(frame,range(N),chunksize=8): ff.stdin.write(f.tobytes())
    ff.stdin.close(); ff.wait(); print('done',N/30)
