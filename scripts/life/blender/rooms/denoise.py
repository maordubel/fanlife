"""The grain a path tracer leaves in a baked light map (64 samples) read as grey dirt on every wall of the home and the
shops. An edge-kept mean inside each island cleans it: the gutter between islands never bleeds in, a contact shadow keeps
its edge. `denoise.py IN OUT`; shop_pack.py runs it on every light map it packs."""
import sys, numpy as np
from PIL import Image
def den(a, R=6, ss=3.2, sr=22., it=2):
    g=np.where(True,a.astype(np.float32),0)
    # the gutter: flat grey between the islands
    v=np.bincount(a.ravel(),minlength=256).argmax(); m=(np.abs(a.astype(int)-int(v))<=1)
    # a gutter pixel has flat neighbours
    k=np.ones_like(g)
    f=np.zeros_like(g)
    for dy in (-1,0,1):
        for dx in (-1,0,1): f+=np.roll(m,(dy,dx),(0,1))
    mask=(f<8).astype(np.float32)
    out=g
    for n in range(it):
        # the range is judged on a small mean, not on the noisy pixel itself
        s=np.zeros_like(g); w=np.zeros_like(g)
        for dy in range(-2,3):
            for dx in range(-2,3):
                s+=np.roll(out*mask,(dy,dx),(0,1)); w+=np.roll(mask,(dy,dx),(0,1))
        ref=s/np.maximum(w,1)
        S=np.zeros_like(g); W=np.zeros_like(g)
        for dy in range(-R,R+1):
            for dx in range(-R,R+1):
                q=np.exp(-(dx*dx+dy*dy)/(2*ss*ss)); r2=np.roll(ref,(dy,dx),(0,1)); mm=np.roll(mask,(dy,dx),(0,1))
                ww=q*mm*np.exp(-((r2-ref)**2)/(2*sr*sr)); S+=ww*np.roll(out,(dy,dx),(0,1)); W+=ww
        out=np.where((mask>0)&(W>1e-6),S/np.maximum(W,1e-6),out)
    return np.clip(out+.5,0,255).astype(np.uint8),v
if __name__=='__main__':
    src,dst=sys.argv[1:3]; im=Image.open(src); a=np.asarray(im.convert('L')); o,v=den(a); print(im.mode,a.shape,v); Image.fromarray(o).save(dst)
