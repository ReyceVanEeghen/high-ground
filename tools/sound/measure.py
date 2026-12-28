"""Every recorded sound measured: length, loudest 50 ms, peak, dead air before it starts, clipping, a cut-off end, and takes of one sound that do not match in level or pitch.
python3 tools/sound/measure.py            (needs ffmpeg and numpy)"""
import subprocess,glob,os,re,json,sys
import numpy as np
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../sound');SR=44100;R={}
for f in sorted(glob.glob(D+'/*.mp3')+glob.glob(D+'/music/*.mp3')):
    n=os.path.relpath(f,D)[:-4]
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2)
    m=np.abs(a).max(1);pk=float(m.max());w=2205;k=len(a)//w
    r=np.sqrt((a[:k*w].mean(1)**2).reshape(k,w).mean(1)+1e-12);top=float(r.max());db=lambda x:20*np.log10(max(x,1e-6))
    on=int(np.argmax(m>pk*.1));clip=int((m>=.999).sum());b=len(m)-1-int(np.argmax(m[::-1]>pk*.01));s=np.abs(np.fft.rfft(a[on:on+SR//2].mean(1)*np.hanning(len(a[on:on+SR//2]))))**2;fr=np.fft.rfftfreq(len(a[on:on+SR//2]),1/SR)
    R[n]=dict(sec=round(len(a)/SR,2),loud=round(db(top),1),peak=round(db(pk),1),late=round(on/SR*1000),clip=clip,end=round(db(float(m[-1100:].max()/pk)),0),bright=round(float((s*fr).sum()/s.sum())),step=round(db(float(np.abs(a[0]-a[-1]).max())),0))
if '--json' in sys.argv: print(json.dumps(R)); sys.exit()
# the game trims each clip (hg-moments.js); compare them as they are played
t=re.search(r'const DB=\{([^}]*)\}',open(D+'/hg-moments.js').read()).group(1);DB={k:float(v) for k,v in re.findall(r'(\w+):(-?[\d.]+)',t)}
SWELL={'arrows','banner','charge','cheer','rout','horn_med'}   # they rise on purpose
FADED={'hooves'}   # the game fades it out
G={}
for n in R: G.setdefault(re.sub(r'\d+$','',n) if not n.startswith('music') else 'music '+n.split('/')[1].split('_')[0],[]).append(n)
for g,ns in G.items():
    v=[dict(R[n],loud=round(R[n]['loud']+DB.get(n,0),1)) for n in ns];bad=[];bed=g.startswith(('bed','music'))
    if len(v)>1 and max(x['loud'] for x in v)-min(x['loud'] for x in v)>4: bad.append('takes differ by %.1f dB: '%(max(x['loud'] for x in v)-min(x['loud'] for x in v))+' '.join(f"{n}{R[n]['loud']+DB.get(n,0):+.0f}" for n in ns))
    for n in ns:
        x=R[n]
        if x['clip']>20: bad.append(f"{n} clips ({x['clip']} samples)")
        if x['late']>60 and not bed and g not in SWELL: bad.append(f"{n} starts {x['late']} ms late")
        if x['end']>-26 and not bed and g not in FADED: bad.append(f"{n} is cut off at the end ({x['end']:.0f} dB)")
    x=lambda k:'/'.join(str(q) for q in sorted({min(y[k] for y in v),max(y[k] for y in v)}))
    print(f"{g:14}{len(v):3}  {x('sec')} s  loud {x('loud')}  peak {x('peak')}  late {x('late')} ms  tone {x('bright')} Hz"+(''.join('\n      ! '+b for b in bad)))
