# Real voices. Sources, all CC0 1.0: Warfork player voices (Team Forbidden), "80 CC0 creature SFX" 1 and 2 (rubberduck, human takes),
# Kenney "Voiceover Pack" male war lines (voice: Jeffrey M. Smith). Re-pitched so one actor becomes a company, and put outdoors.
import numpy as np,subprocess,sys
from scipy.signal import butter,sosfilt,fftconvolve
SR=44100; r=np.random.default_rng(23); D='/home/claude/dl/snd/sfx/sounds/lavender-cc0-sounds/'
W=D+'warfork-cc0/sounds/players/male/'; H=D+'80-CC0-creature-sfx-2/'; K=D+'kenney_voiceoverpack/Male/'
def rd(f):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f+'.ogg','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(float); a=np.abs(x); q=np.where(a>.03*a.max())[0]; return x[max(0,q[0]-200):q[-1]+800]/a.max()
def rs(x,k): i=np.arange(0,len(x)-1,k); return np.interp(i,np.arange(len(x)),x)
def stretch(x,k,tempo):      # pitch by k, length by tempo, independently
    o=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-af',f'asetrate={int(SR*k)},aresample={SR},atempo={max(.5,min(2,tempo/k)):.4f}','-f','f32le','-'],input=x.astype(np.float32).tobytes(),capture_output=True).stdout; return np.frombuffer(o,np.float32).astype(float)
def F(x,t,f): return sosfilt(butter(2,np.array(f)/(SR/2),t,output='sos'),x)
def ir(sec,bright):
    n=int(sec*SR); t=np.arange(n)/SR; h=np.stack([F(r.standard_normal(n)*np.exp(-t*6.5/sec),'low',bright) for _ in(0,1)],1); h/=np.sqrt((h**2).sum(0)).max()
    for tm,a in((.031,.30),(.058,.22),(.097,.14)): h[int(tm*SR),0]+=a; h[int(tm*1.17*SR),1]+=a
    return h
OUT=ir(.9,2600)
def field(x,wet=.33,lo=170,hi=6500,drive=1.5):
    x=F(F(x,'high',lo),'low',hi); x=np.tanh(x/np.abs(x).max()*drive); y=np.zeros((len(x)+int(.55*SR),2)); y[:len(x)]=x[:,None]
    for c in(0,1): y[:,c]+=wet*fftconvolve(x,OUT[:,c])[:len(y)]*1.0
    f=int(.25*SR); y[-f:]*=np.linspace(1,0,f)[:,None]**2; return y
def loud(x): m=(x**2).mean(1); w=int(.4*SR); m=np.pad(m,(0,max(0,w+1-len(m)))); c=np.cumsum(np.r_[0,m]); return 10*np.log10(((c[w:]-c[:-w])/w).max()+1e-12)
db={}
def wr(n,x,br='56k'):
    x=x*(.92/np.abs(x).max()); subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-b:a',br,f'sound/{n}.mp3'],input=x.astype(np.float32).tobytes(),check=True); db[n]=round(loud(x),1); return x
# --- men hurt or straining: sixteen takes from ten recordings, pitched down out of the "game yelp" range
G=[(W+'pain25',.74),(W+'pain50',.66),(W+'pain75',.70),(W+'pain100',.78),(W+'wj_1',.76),(W+'dash_2',.92),(H+'human_01',.74),(H+'human_02',.80),(H+'human_03',.84),(H+'human_05',.86),(H+'human_06',.90),(H+'human_07',.82),(W+'pain100',.66),(H+'human_06',.76)]
for i,(f,k) in enumerate(G): wr(f'man{i}',field(rs(rd(f),k)))
# --- men falling
for i,(f,k,t) in enumerate([(W+'death',.66,.85),(W+'falldeath',.92,1.15),(W+'fall_2',.68,.9),(W+'death',.78,1.0),(W+'falldeath',.80,1.3)]): wr(f'fallen{i}',field(stretch(rd(f),k,t),.4))
# --- soldiers calling out
for n,f in dict(go='war_go_go_go',cover='war_cover_me',reload='war_reloading',look='war_look_out',down='war_get_down',medic='war_medic',sniper='war_sniper',supp='war_suppressing_fire',done='war_target_destroyed',engage='war_target_engaged',back='war_watch_my_back',help='war_call_for_backup',hold='hold').items(): wr('say_'+n,field(stretch(rd(K+f),.93,.98),.36,260,5200,2.0))
# --- a crowd made of men: each voice is a recording at its own pitch, length, place and moment, laid over the roar we had
def old(n):
    x=np.frombuffer(subprocess.run(['git','show',f'HEAD:sound/{n}.mp3'],capture_output=True).stdout and subprocess.run(f'git show HEAD:sound/{n}.mp3 | ffmpeg -v error -i - -ac 2 -ar {SR} -f f32le -',shell=True,capture_output=True).stdout,np.float32).reshape(-1,2).astype(float); return x
SRC=[rd(W+'falldeath'),rd(W+'death'),rd(W+'fall_2'),rd(W+'pain100'),rd(H+'human_03'),rd(H+'human_07'),rd(H+'human_02'),rd(H+'human_05')]
def crowd(n,name,N,peakat,spread,lo,hi):
    b=old(n); L=len(b); y=np.zeros((L+SR,2))
    for i in range(N):
        s=SRC[int(r.choice(len(SRC),p=[.26,.2,.12,.1,.08,.08,.08,.08]))]; v=stretch(s,r.uniform(lo,hi),r.uniform(.55,.95)); a=min(len(v)//3,int(r.uniform(.04,.12)*SR)); v=v.copy(); v[:a]*=np.linspace(0,1,a); z=int(len(v)*.35); v[-z:]*=np.linspace(1,0,z)
        t=int(np.clip(r.normal(peakat,spread),0,L/SR-.3)*SR); p=(r.uniform(-.95,.95)+1)*np.pi/4; g=r.uniform(.35,1)**1.5/np.sqrt((v**2).mean()+1e-9); d=F(v,'low',r.uniform(1800,5200)); m=min(len(d),len(y)-t); y[t:t+m,0]+=d[:m]*g*np.cos(p); y[t:t+m,1]+=d[:m]*g*np.sin(p)
    for c in(0,1): y[:,c]=F(y[:,c],'high',180)+.35*fftconvolve(y[:,c],OUT[:,c])[:len(y)]
    y=y[:L]; e=np.sqrt((b**2).mean(1)); w=int(.08*SR); e=np.convolve(e,np.ones(w)/w,'same'); e/=e.max(); y*=(.25+.75*np.minimum(1,e*1.4))[:,None]
    y/=np.sqrt((y**2).mean()); q=b/np.sqrt((b**2).mean()); o=np.tanh((q*.62+y*.78)*.30); f=int(.2*SR); o[-f:]*=np.linspace(1,0,f)[:,None]; wr(name,o,'72k')
crowd('charge0','charge0',46,.75,.45,.60,.92); crowd('charge1','charge1',46,.7,.4,.62,.98); crowd('cheer0','cheer0',52,1.0,.6,.68,1.05); crowd('cheer1','cheer1',40,.6,.4,.70,1.08)
print(db)
