# python cut2.py [--sheet|--from a b out]  a steady cut: no camera shake, no grain, every cut on the beat
import sys,glob,subprocess,cv2,numpy as np
from multiprocessing import Pool
S='/tmp/claude-0/s/733936661375/scratchpad/'; W,H=1080,1920; BEAT=.5486*30; cv2.setNumThreads(1)
ease=lambda x:(lambda u:u*u*(3-2*u))(max(0,min(1,x)))
R=lambda s,a,n,b=0:dict(k='r',s=s,a=a,n=n,b=b)   # frames a..  b: blend between frames
def P(f,x,y,w0,w1,dim=1): return dict(k='p',f=f,x=x,y=y,w0=w0,w1=w1,dim=dim)
CARD=dict(k='c')
Hall_dark=[('hall',i) for i in range(126,60,-1)]   # the ball in the dark, then lamp after lamp comes on
# (beats, picture, [(type, from frame)])
def age(p): return [(p+'y',0),(p+'1',10),(p+'2',34)]
def card(c): return [(c+'a',0),(c+'c',0),(c+'b',8),(c+'d',18),(c+'e',28)]
SL=lambda s,k,o=0: dict(k='list',l=[('../slow/'+s,i) for i in range(1+o,k+1)])
L=[(4,P('1331',560,860,930,880),[('open1',0),('open2',12)]),
(2,P('1330',1000,560,520,505,.42),[('again',0)]),
(4,CARD,card('c1')),(4,R('h1994',14,0),age('p1')),
(4,CARD,card('c2')),(4,SL('h2010s',98,8),age('p2')),
(4,CARD,card('c3')),(4,R('h2026',4,0),age('p3')),
(4,P('1329',1000,440,500,475,.72),[('gen1',2),('gen2',20)]),
(4,SL('airoldz',66),[('life',2),('life1',8),('life2',16)]),
(2,dict(k='seq',s='chase',a=10),[('g1',0)]),(2,dict(k='seq',s='capo',a=8),[('g2',0)]),
(2,dict(k='seq',s='rgoal',a=6),[('g3',0)]),
(4,dict(k='list',l=[('hall',i) for i in range(126,60,-1)]),[]),(4,R('hall',0,60,1),[('u1',2)]),
(6,P('1333',540,790,860,800),[('q',2,46),('life',50),('url',56)])]
st=[0]
for b,*_ in L: st.append(st[-1]+b)
st=[round(b*BEAT) for b in st]; N=st[-1]
_c={}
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
    hot=np.clip((im.max(2,keepdims=True)-.75)/.25,0,1)*im; im=1-(1-im)*(1-.22*np.clip(blur(hot,26),0,1)); im=im*.75+.25*(im*im*(3-2*im))
    return np.clip(im*VIG*s.get('dim',1),0,1)
def put(im,p,t):
    if t<0: return im
    q=rd(S+f'type2/{p}.png',cv2.IMREAD_UNCHANGED); e=ease((t+1)/9); d=int(round((1-e)*26))
    if d: q=np.roll(q,d,0)
    al=q[...,3:].astype(np.float32)/255*e
    if p[0]!='c': im=im*(1-.5*np.clip(blur(np.repeat(al,3,2),44)[...,:1]*1.8,0,1))
    return im*(1-al)+q[...,:3].astype(np.float32)/255*al
def frame(k):
    j=int(np.searchsorted(st,k,'right')-1); n=st[j+1]-st[j]; i=k-st[j]; im=pic(L[j][1],i,n)
    for p,a,*o in L[j][2]: im=put(im,p,min(i-a,o[0]-i) if o else i-a)
    if k>N-14: im=im*max(0,(N-1-k)/13)
    r=np.random.default_rng(1); return (np.clip(im+(r.random((H,W,1),np.float32)-.5)/255,0,1)*255+.5).astype(np.uint8)
if __name__=='__main__':
    if '--sheet' in sys.argv:
        with Pool(4) as p: fs=p.map(frame,[st[j+1]-6 for j in range(len(L))])
        o=np.zeros((3*640,6*360,3),np.uint8)
        for q,f in enumerate(fs): o[q//6*640:q//6*640+640,q%6*360:q%6*360+360]=cv2.resize(f,(360,640),interpolation=cv2.INTER_AREA)
        cv2.imwrite(S+'sheets.png',o); print(N,N/30,[round(x/30,2) for x in st]); sys.exit()
    ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','30','-i','-','-c:v','libx264','-preset','medium','-crf','15','-pix_fmt','yuv420p','-vf','scale=out_color_matrix=bt709','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',S+'s2.mp4'],stdin=subprocess.PIPE)
    with Pool(4) as p:
        for f in p.imap(frame,range(N),chunksize=8): ff.stdin.write(f.tobytes())
    ff.stdin.close(); ff.wait(); print('done',N/30)
