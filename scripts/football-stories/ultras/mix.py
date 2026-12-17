import json,subprocess,sys
cues=json.load(open(sys.argv[1])); vo=sys.argv[2]; out=sys.argv[3]; plan=json.loads(sys.argv[4]); total=float(sys.argv[5])
st={c['id']:c['t'] for c in cues}
D='/home/claude/bi/m1/drive/'
ins=['-i',vo]; parts=[]
segs=[]
for i,(sid,track,off) in enumerate(plan):
    a=st[sid]; b=st[plan[i+1][0]] if i+1<len(plan) else total
    segs.append((a,b,track,off))
for i,(a,b,track,off) in enumerate(segs):
    ins+=['-i',D+track]
    dur=b-a+2
    parts.append(f"[{i+1}:a]atrim={off}:{off+dur},asetpts=PTS-STARTPTS,afade=t=in:d=1.5,afade=t=out:st={dur-2}:d=2,volume=0.30,adelay={int(a*1000)}|{int(a*1000)}[m{i}]")
n=len(segs)
fc=';'.join(parts)+';'+''.join(f'[m{i}]' for i in range(n))+f'amix=inputs={n}:normalize=0,apad=whole_dur={total}[bed];[0:a]aresample=48000,apad=whole_dur={total},asplit=2[v1][v2];[bed]aresample=48000[bed2];[bed2][v1]sidechaincompress=threshold=0.02:ratio=6:attack=20:release=400[duck];[duck][v2]amix=inputs=2:normalize=0,loudnorm=I=-15:TP=-1.5:LRA=11[out]'
subprocess.run(['ffmpeg','-loglevel','error','-y',*ins,'-filter_complex',fc,'-map','[out]','-t',str(total),'-ar','48000','-c:a','aac','-b:a','192k',out],check=True)
print('ok')
