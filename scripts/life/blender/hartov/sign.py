"""LIFE · the board of Har-Tov, taken off the works' own photograph (rule life-hartov-front): every letter is the painter's.
sign_rect.jpg is the board straightened out of the photograph; here its letters are refilled with clean paint, the wire that hangs
before it is taken away, and the band stays an amber no Hapoel screen reads as yellow (lib/isYellow.ts).
  python -I sign.py DIR   (writes DIR/sign-old.png)"""
import cv2,sys,os,numpy as np
r=cv2.imread(os.path.join(os.path.dirname(os.path.abspath(__file__)),'sign_rect.jpg')); os.chdir(sys.argv[1]); H,W=r.shape[:2]
# the wire that hangs in front of the board is not the board's
m=np.zeros((H,W),np.uint8); cv2.polylines(m,[np.array([(0,150),(560,132),(1215,111),(2048,84)])],False,255,9)
r=cv2.inpaint(r,m,5,cv2.INPAINT_NS)
f=r.astype(np.float32); B,G,R=f[...,0],f[...,1],f[...,2]
S=2; up=lambda a:cv2.resize(a,(W*S,H*S),interpolation=cv2.INTER_CUBIC)
def mask(v,lo,hi,blur,roi):
    a=np.clip((v-lo)/(hi-lo),0,1); k=np.zeros_like(a); y0,y1,x0,x1=roi; k[y0:y1,x0:x1]=a[y0:y1,x0:x1]
    k=cv2.GaussianBlur(up(k),(0,0),blur); return np.clip((k-.5)*2.2+.5,0,1)
blue=mask(B-R,-5,75,3.2,(20,530,15,2010)); soft=cv2.bilateralFilter(B-R,9,30,3)
blue=np.maximum(mask(soft,-4,48,3.0,(20,362,15,2010)),mask(soft,-5,75,3.0,(362,530,320,2010)))
thin=mask(soft,-10,34,1.5,(366,476,50,302)); star=np.zeros((H*S,W*S),np.uint8)
pts=np.array([[(792-0+34*k*np.cos(t))*S,(433+34*k*np.sin(t))*S] for i in range(10) for t in[np.radians(-68+36*i)] for k in[(1 if i%2==0 else .42)]]).astype(int)
cv2.polylines(star,[pts],True,255,7,cv2.LINE_AA); thin=np.maximum(thin,star/255.); blue[362*S:476*S,740*S:836*S]=0
blue=np.maximum(blue,thin)
band=(R-B)
red=mask(R-G,55,120,2.2,(542,650,1490,1558))
dark=mask(215-(R+G)/2*1.0,18,62,2.6,(556,646,1562,2016)); addr=mask(215-(R+G)/2,18,62,2.6,(565,634,25,345))
ink=np.maximum(dark,addr)*(1-red)
rng=np.random.default_rng(14)
def noise(s,a):
    n=rng.normal(0,1,(max(2,H*S//s),max(2,W*S//s))).astype(np.float32); n=cv2.resize(n,(W*S,H*S),interpolation=cv2.INTER_CUBIC); return n*a
C=lambda h:np.array([int(h[i:i+2],16) for i in(5,3,1)],np.float32)
yy=np.arange(H*S)[:,None]; bandm=np.clip((yy-547*S)/3+.5,0,1)*np.ones((1,W*S)); 
o=C('#e9e8e0')[None,None]*(1-bandm[...,None])+C('#eeaa55')[None,None]*bandm[...,None]
lay=lambda o,c,a:o*(1-a[...,None])+C(c)[None,None]*a[...,None]
o=lay(o,'#2d5fa3',blue); o=lay(o,'#a85f4c',ink); o=lay(o,'#e2361d',red)
o=o*(1+noise(90,.012)+noise(16,.006))[...,None]
# rain and dust, as on the real board: the right edge and the top are the dirtiest; screws along both edges
xx=np.arange(W*S)[None,:]; g=np.exp(-(W*S-xx)/70.)*.34+np.exp(-xx/40.)*.12+np.exp(-yy/22.)*.12+np.exp(-(H*S-yy)/16.)*.10; g=np.clip(g*(1+noise(24,.5)),0,.6)
o=o*(1-g[...,None])+C('#77726a')[None,None]*g[...,None]
for x in range(60,W*S,int(W*S/14)):
    for y in(14,H*S-14): cv2.circle(o,(x,y),5,(82,84,90),-1,cv2.LINE_AA)
o=np.clip(o,0,255).astype(np.uint8); cv2.imwrite('sign-old.png',cv2.resize(o,(2048,664),interpolation=cv2.INTER_AREA))
h=o.reshape(-1,3)[::97].astype(float); mx=h.max(1);mn=h.min(1);d=mx-mn
hue=60*(((h[:,1]-h[:,0])/np.maximum(d,1))%6); y=(h[:,2]==mx)&(d/np.maximum(mx,1)>=.35)&(mx>89)&(hue>=38)&(hue<=70); print('yellow share',y.mean())
