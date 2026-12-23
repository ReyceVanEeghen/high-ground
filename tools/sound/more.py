# more takes of the most-heard sounds (re-voiced from our existing CC0 bank) and two moving beds: horses and tank engines (own synthesis, no metal ring)
import numpy as np, subprocess, json, re
from scipy.signal import butter, sosfilt
SR=44100; r=np.random.default_rng(11)
def rd(n):
    b=subprocess.run(['ffmpeg','-v','error','-i',f'sound/{n}.mp3','-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout
    x=np.frombuffer(b,np.float32).reshape(-1,2).astype(float); e=np.abs(x).max(1); return x[max(0,np.argmax(e>.04*e.max())-60):]
def wr(n,x,ch=2,br='64k',peak=.94):
    x=x*(peak/np.abs(x).max()); f=int(.05*SR)
    if ch==2: x[-f:]*=np.linspace(1,0,f)[:,None]
    subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac',str(ch),'-i','-','-b:a',br,f'sound/{n}.mp3'],input=x.astype(np.float32).tobytes(),check=True)
def rs(x,k):
    i=np.arange(0,len(x)-1,k); return np.stack([np.interp(i,np.arange(len(x)),x[:,c]) for c in(0,1)],1)
def tilt(x,f,g): lo=sosfilt(butter(1,f/(SR/2),'low',output='sos'),x,axis=0); return lo*g+(x-lo)/g
def loud(x):
    m=(x**2).mean(1) if x.ndim==2 else x**2; w=int(.4*SR); c=np.cumsum(np.concatenate([[0],m])); return 10*np.log10(((c[w:]-c[:-w])/w).max()+1e-12) if len(m)>w else 10*np.log10(m.mean()+1e-12)
src=open('sound/hg-moments.js').read(); DB={k:float(v) for k,v in re.findall(r'(\w+):(-?\d+\.\d)',src[src.index('const DB={'):src.index('},TR=')])}
new={}
def take(name,a,b,ka,kb,mix,late,f,g,drive):
    A,B=rs(rd(a),ka),rs(rd(b),kb); d=int(late*SR); n=max(len(A),len(B)+d); y=np.zeros((n,2)); y[:len(A)]+=A/np.abs(A).max(); y[d:d+len(B)]+=mix*B[:,::-1]/np.abs(B).max()
    y=tilt(y,f,g); y=np.tanh(y/np.abs(y).max()*drive); n=min(n,int(4.0*SR)); y=y[:n]; wr(name,y); new[name]=round(np.mean([DB[k]+loud(rd(k)) for k in(a,b)])-loud(rd(name)),1)
take('rifle3','rifle0','rifle2',.90,1.12,.45,.006,900,1.18,1.3); take('rifle4','rifle1','rifle0',1.10,.84,.40,.011,1100,.90,1.4); take('rifle5','rifle2','rifle1',.95,.93,.6,.019,700,1.1,1.5)
take('volley2','volley0','volley1',.88,1.07,.75,.085,800,1.15,1.3); take('volley3','volley1','volley0',1.09,.93,.7,.14,1000,.92,1.3)
take('bow2','bow0','bow1',.90,1.1,.6,.05,900,1.1,1.2); take('bow3','bow1','bow0',1.08,.92,.7,.09,1200,.95,1.2)
take('cannon3','cannon0','boom1',.92,1.18,.42,.012,500,1.2,1.5); take('cannon4','cannon2','cannon1',1.06,.88,.5,.03,600,1.05,1.4)
take('boom3','boom0','cannon1',.9,.8,.5,.02,450,1.22,1.5); take('boom4','boom2','boom1',1.12,.92,.6,.045,700,.95,1.4)
take('clash5','clash0','shield1',.92,1.05,.7,.03,900,1.2,1.2); take('clash6','clash3','shield2',1.06,.9,.6,.05,1000,1.12,1.2)
# horses
def bp1(x,lo,hi): X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X*=1/(1+(lo/np.maximum(f,1))**4)/(1+(f/hi)**4); return np.fft.irfft(X,len(x))
D=14.4; n=int(D*SR); L=int(.24*SR); t=np.arange(L)/SR
def hoof(): 
    f=r.uniform(62,96); w=np.sin(2*np.pi*f*t*(1-.9*t))*np.exp(-t/.045); d=bp1(r.standard_normal(L),230,r.uniform(520,1000))*np.exp(-t/.03); g=bp1(r.standard_normal(L),1100,3000)*np.exp(-((t-.04)/.03)**2); return w*.30+d*r.uniform(2.2,3.6)+g*r.uniform(.3,.8)   # mostly 200-900 Hz, so small speakers carry it
H=[hoof() for _ in range(80)]; o=np.zeros(n+SR)
for h in range(16):
    p=r.uniform(.41,.47); a=r.uniform(.35,1)**1.5; q=r.uniform(0,p)
    while q<D:
        for b,k in((0,.75),(.13,.85),(.27,.8),(.42,1.0)):
            j=int((q+b*p*1.55+r.normal(0,.006))*SR)
            if 0<=j<n: o[j:j+L]+=H[r.integers(80)]*a*k*r.uniform(.8,1.1)
        q+=p*r.uniform(.97,1.03)
o=o[:n]; o/=np.sqrt((o**2).mean()); wind=bp1(r.standard_normal(n),500,1500); o+=.10*wind/np.sqrt((wind**2).mean()); o=np.tanh(o*.55); wr('bed_hooves',o,1,'64k',.6)
# tank engines: two diesels slightly out of step, exhaust rumble, tracks as soft low chatter
T=np.arange(n)/SR; o=np.zeros(n)
for f0,g in((31.,1.),(27.4,.75)):
    ph=2*np.pi*np.cumsum(f0*(1+.035*np.sin(2*np.pi*T*.21+f0)+.012*bp1(r.standard_normal(n),.5,4)/.05*0.05))/SR
    for k,a in((1,1.),(2,.8),(3,.5),(4,.55),(5,.42),(6,.42),(8,.34),(10,.26),(13,.18),(16,.12)): o+=g*a*np.sin(k*ph+k*k*.7)
    fire=np.maximum(0,np.sin(ph*1.5))**6; o+=g*5.5*bp1(r.standard_normal(n),180,900)*fire
tr=bp1(r.standard_normal(n),250,1300)*(np.maximum(0,np.sin(2*np.pi*T*8.7+.6*np.sin(T*1.3)))**3); o+=.9*tr/np.sqrt((tr**2).mean())*.55
o=o*.25+bp1(o,230,5000)*2.2; o/=np.sqrt((o**2).mean()); o=np.tanh(o*.5); wr('bed_tank',o,1,'64k',.6)
print(json.dumps(new))
