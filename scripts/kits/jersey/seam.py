import json,struct,numpy as np,sys
def rd(f):
    b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);bb=b[28+n:]
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t={5126:'f4',5125:'u4',5123:'u2',5121:'u1'}[a['componentType']];c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];return np.frombuffer(bb,t,a['count']*c,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c)
    return j,acc
for f in sys.argv[1:]:
    j,acc=rd(f);m=[m for m in j['meshes'] if m['name'].startswith('Jersey')][0]['primitives'][0];uv=acc(m['attributes']['TEXCOORD_0'])*1.1;I=acc(m['indices']).reshape(-1,3)
    k=np.round(uv,5);_,inv=np.unique(k,axis=0,return_inverse=True);inv=inv.ravel();T=inv[I];E=np.sort(np.r_[T[:,:2],T[:,1:],T[:,[2,0]]],1);u,c=np.unique(E,axis=0,return_counts=True);b=np.unique(u[c==1]);first=np.zeros(inv.max()+1,int);first[inv]=np.arange(len(inv));q=uv[first[b]]
    def P(cx,hy,s,sel):
        r=np.c_[(q[:,0]-cx)/s,(hy-q[:,1])/s];return r[sel]
    A=P(.315,.715,1,(q[:,0]<.63)&(q[:,1]<.74));B=P(.865,.51,.7,(q[:,0]>.63)&(q[:,1]<.53))
    print(f.split('/')[-1])
    for n,Q in(('front',A),('back',B)):
        r=Q[Q[:,0]>0] if n=='front' else np.c_[-Q[:,0],Q[:,1]][Q[:,0]<0]
        o=r[r[:,1]>.33];o=o[np.argsort(np.arctan2(o[:,1]-.45,o[:,0]))];print(n,'outline',o[::max(1,len(o)//16)].round(3).tolist());lo=r[(r[:,1]<.37)&(r[:,0]>.15)];lo=lo[np.argsort(lo[:,1])];print(' side',lo[::max(1,len(lo)//6)].round(3).tolist())
    for n,cx in(('left',.255),('right',.765)):
        s=(q[:,1]>.8)&(np.abs(q[:,0]-cx)<.255);r=np.c_[q[s,0]-cx,1.06-q[s,1]];o=r[np.argsort(np.arctan2(r[:,1]-.08,r[:,0]))];print(n,o[::max(1,len(o)//14)].round(3).tolist())
