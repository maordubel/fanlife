import json, numpy as np, soundfile as sf, sys
sys.path.insert(0,'.')
from ep2 import SCENES
from kokoro_onnx import Kokoro
k=Kokoro('/root/models/kokoro-v1.0.onnx','/root/models/voices-v1.0.bin')
SAY={'Fossa dei Leoni':'Fossa day Leoni','DIGOS':'Deegos','Mentalità':'Mentalita','Doppia Curva':'Doppia Koorva','Curva':'Koorva','curve':'curve','capo':'kahpo','San Siro':'San Seero','Juventus':'Yuventus'}
out=[];t=0.0;sc=[];sr=24000
for sid,lines in SCENES:
    t0=t;ls=[]
    for i,l in enumerate(lines):
        s=l
        for a,b in SAY.items(): s=s.replace(a,b)
        a,sr=k.create(s,voice='bm_george',speed=1.08,lang='en-gb')
        ls.append({'t':round(t,2),'d':round(len(a)/sr,2),'text':l})
        gap=0.35
        if i==len(lines)-1: gap=0.75
        if sid in ('open_why','never','digos'): gap+=0.5
        if sid.startswith('ch'): gap=0.6
        out.append(a);out.append(np.zeros(int(sr*gap),dtype=a.dtype));t+=len(a)/sr+gap
    sc.append({'id':sid,'t':round(t0,2),'end':round(t,2),'lines':ls})
sf.write('vo_ep2.wav',np.concatenate(out),sr);json.dump(sc,open('ep2_cues.json','w'),indent=1)
print(round(t,1))
for s in sc: print(s['id'],s['t'],round(s['end']-s['t'],1))
