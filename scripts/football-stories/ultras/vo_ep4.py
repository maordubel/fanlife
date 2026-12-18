import json, numpy as np, soundfile as sf, sys
sys.path.insert(0,'.')
from ep4 import SCENES
from kokoro_onnx import Kokoro
k=Kokoro('/root/models/kokoro-v1.0.onnx','/root/models/voices-v1.0.bin')
SAY={'Çarşı': 'Charshuh', 'Beşiktaş': 'Beshiktash', 'Fenerbahçe': 'Fenerbahcheh', 'Galatasaray': 'Galatasaray', 'Ahlawy': 'Ahlawi', 'Zamalek': 'Zamalek', 'Gezi': 'Gezee', 'Taksim': 'Taksim', 'Masry': 'Masri'}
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
        if sid in ('open_stop','final','bookend','open_q'): gap+=0.5
        if sid=='open_clock': gap=max(0.05,(1.0 if 4==3 or i>0 else 1.2)-len(a)/sr) if i<len(lines)-1 else 1.4
        if sid.startswith('ch'): gap=0.6
        out.append(a);out.append(np.zeros(int(sr*gap),dtype=a.dtype));t+=len(a)/sr+gap
    sc.append({'id':sid,'t':round(t0,2),'end':round(t,2),'lines':ls})
sf.write('vo_ep4.wav',np.concatenate(out),sr);json.dump(sc,open('ep4_cues.json','w'),indent=1)
print(round(t,1))
for s in sc: print(s['id'],s['t'],round(s['end']-s['t'],1))
