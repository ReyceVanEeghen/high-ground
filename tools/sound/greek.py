# War cries of the Greek campaign, all our own synthesis: a hundred throats, spear shafts on bronze, a long war hymn and a trumpet.
# python3 tools/sound/greek.py   writes sound/gk_*.mp3
import numpy as np,subprocess,os
from scipy.signal import lfilter,butter,sosfilt,fftconvolve
SR=44100; OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','sound'); rs=np.random.RandomState(480)
def bp(x,lo,hi,o=2): return sosfilt(butter(o,[lo,hi],'bandpass',fs=SR,output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,f,'lowpass',fs=SR,output='sos'),x)
def hp(x,f,o=2): return sosfilt(butter(o,f,'highpass',fs=SR,output='sos'),x)
VOW={'u':(330,780,2250,3200),'o':(470,860,2450,3300),'a':(740,1180,2520,3400),'e':(500,1780,2500,3400),'i':(320,2150,2850,3500)}
def reson(x,f,bw):
    r=np.exp(-np.pi*bw/SR);return lfilter([1-r],[1,-2*r*np.cos(2*np.pi*f/SR),r*r],x)
def voice(path,dur,f0,glide,rough,breath,size):
    """one man. path: [(time 0..1, vowel)], f0 in hertz, glide: [(time, factor)]"""
    n=int(dur*SR);t=np.arange(n)/n;g=np.interp(t,*zip(*glide));w=np.cumsum(rs.randn(n));w=lp(w-np.linspace(w[0],w[-1],n),9);w/=np.abs(w).max()+1e-9
    f=f0*g*(1+.022*w+.012*np.sin(2*np.pi*(5+rs.rand())*t*dur+rs.rand()*6));ph=np.cumsum(f)/SR
    # a shouted glottis: a sharp closing pulse, every other one weaker when the voice is torn
    saw=ph%1;src=np.where(saw<.62,np.sin(np.pi*saw/.62)**2,0)*1.;src=np.diff(src,prepend=0)*18;alt=1-rough*.55*((np.floor(ph)%2));src*=alt*(1+rough*.5*lp(rs.randn(n),120)*6)
    nz=rs.randn(n)*breath;src=src+nz*(.35+.65*np.where(saw<.5,1,.2))
    ts=[p[0] for p in path];out=np.zeros(n);B=int(.012*SR)
    for k in range(4):
        fr=np.interp(t,ts,[VOW[p[1]][k] for p in path])*size
        # the mouth moves slowly: block filters, overlapped
        y=np.zeros(n+4*B);H=np.hanning(4*B)
        for i in range(0,n-1,2*B):
            j=min(n-1,i+B);seg=src[max(0,i-1500):min(n,i+4*B)];z=reson(seg,fr[j],[95,120,190,260][k]*(1+rough*.5))[min(i,1500):];m=min(len(z),4*B);y[i:i+m]+=z[:m]*H[:m]
        out+=y[:n]*[1,1.55,1.9,1.5][k]
    return out/(np.abs(out).max()+1e-9)
def env(n,a,d,s=1.):
    t=np.arange(n)/SR;e=np.minimum(1,t/a)*np.minimum(1,(n/SR-t)/d);return np.clip(e,0,1)**s
IR=None
def field(x,wet=.30,tail=1.1):
    """open ground: one slap back off the hills and a short dark tail, each side its own"""
    n=int(tail*SR);t=np.arange(n)/SR;o=[]
    for s in(0,1):
        r=rs.randn(n)*np.exp(-t*5.2);r=lp(r,2600);r[:int(.018*SR)]=0
        for d,g in((.061+.013*s,.5),(.118+.021*s,.34),(.21+.03*s,.22)): r[int(d*SR)]+=g*9
        r/=np.sqrt((r**2).sum());y=fftconvolve(x[s],r);z=np.zeros(len(y));z[:x.shape[1]]=x[s];o.append(z*(1-wet*.4)+y*wet)
    return np.array(o)
def crowd(N,path,dur,spread,f0=(98,165),glide=((0,.90),(.14,1.10),(.6,1.0),(1,.78)),rough=(.2,.9),breath=.10,near=.25,a=.03,d=.22,tail=.5):
    L=int((dur*1.25+spread*2+tail)*SR);x=np.zeros((2,L))
    for k in range(N):
        du=dur*(.82+.36*rs.rand());v=voice(path,du,f0[0]+(f0[1]-f0[0])*rs.rand()**1.3,[(p,q*(1+.06*rs.randn())) for p,q in glide],rough[0]+(rough[1]-rough[0])*rs.rand(),breath*(.5+rs.rand()),.90+.20*rs.rand())
        v*=env(len(v),a*(.6+rs.rand()),d*du*(.8+.6*rs.rand()));dist=rs.rand()**(.5 if k>N*near else 2.2);v=lp(v,7200*(1-.72*dist)+900,1);g=(1-.80*dist)*(.7+.6*rs.rand());i=int(abs(rs.randn())*spread*SR*.6+dist*.05*SR);p=rs.rand()
        i=min(i,L-len(v)-1);x[0,i:i+len(v)]+=v*g*np.cos(p*np.pi/2);x[1,i:i+len(v)]+=v*g*np.sin(p*np.pi/2)
    return x
MEN=None
def real(N,dur,spread,rate=(.72,.95)):
    """the bank's own CC0 shouts (man0 to man13), many at once, so that there are real throats in the crowd"""
    global MEN
    if MEN is None: MEN=[np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',os.path.join(OUT,f'man{i}.mp3'),'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout,np.float32) for i in range(14)]
    L=int((dur*1.4+spread*3+.4)*SR);x=np.zeros((2,L))
    for k in range(N):
        m=MEN[rs.randint(14)];q=rate[0]+(rate[1]-rate[0])*rs.rand();v=np.interp(np.arange(0,len(m)-1,q),np.arange(len(m)),m)[:int(dur*1.25*SR)];v=v*env(len(v),.012,min(.2,dur*.4));dist=rs.rand()**.7;v=lp(v,8000*(1-.7*dist)+900,1)*(1-.75*dist);i=int(abs(rs.randn())*spread*SR*.7);p=rs.rand();i=min(i,L-len(v)-1)
        x[0,i:i+len(v)]+=v*np.cos(p*np.pi/2);x[1,i:i+len(v)]+=v*np.sin(p*np.pi/2)
    return x
def clank(N,spread,dur=.7):
    """spear shafts struck on bronze shields, all but together"""
    L=int((dur+spread*2)*SR);x=np.zeros((2,L))
    for k in range(N):
        n=int(dur*SR);t=np.arange(n)/SR;b=np.zeros(n);f=210+130*rs.rand()
        for m,q in((1,1.),(1.59,.7),(2.14,.55),(2.92,.4),(3.6,.28),(4.7,.18)): b+=q*np.sin(2*np.pi*f*m*(1+.004*rs.randn())*t+rs.rand()*6)*np.exp(-t*(13+m*6)*(1+.4*rs.rand()))
        w=bp(rs.randn(n),300,2400)*np.exp(-t*70)*2.2;th=np.sin(2*np.pi*(92+20*rs.rand())*t*(1-.18*t))*np.exp(-t*19)*1.5;v=(b*.5+w+th);dist=rs.rand()**.7;v=lp(v,6500*(1-.75*dist)+700,1)*(1-.8*dist);i=int(abs(rs.randn())*spread*SR*.7);p=rs.rand();i=min(i,L-n-1)
        x[0,i:i+n]+=v*np.cos(p*np.pi/2);x[1,i:i+n]+=v*np.sin(p*np.pi/2)
    return x
def mix(L,*A):
    o=np.zeros((2,int(L*SR)))
    for at,x,g in A:
        i=int(at*SR);m=min(x.shape[1],o.shape[1]-i);o[:,i:i+m]+=x[:,:m]*g
    return o
def norm(x): return x/(np.sqrt((x**2).mean())*5+1e-9)
def save(n,x,db=-3.,wet=.30,low=420,pres=2.6):
    x=field(x,wet);x=np.array([hp(hp(c,low,1),110,2)+pres*bp(c,750,2700,1) for c in x]);x/=np.abs(x).max();x=np.tanh(x*1.9)/np.tanh(1.9);e=np.maximum(np.abs(x).max(0),1e-6);k=np.nonzero(e>.004)[0];x=x[:,:k[-1]+1];f=min(2200,x.shape[1]);x[:,-f:]*=np.linspace(1,0,f);x=x/np.abs(x).max()*10**(db/20)
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-codec:a','libmp3lame','-b:a','64k',os.path.join(OUT,n+'.mp3')],stdin=subprocess.PIPE);p.communicate(x.T.astype(np.float32).tobytes());print(n,round(x.shape[1]/SR,2),'s rms',round(20*np.log10(np.sqrt((x**2).mean())),1),'dB')
HU=[(0,'u'),(.35,'o'),(1,'u')];HA=[(0,'a'),(.5,'a'),(1,'o')]
if __name__=='__main__':
    # one great shout, three ways
    for i,(p,du) in enumerate(((HU,.42),(HA,.40),(HU,.46))): save(f'gk_hoo{i}',mix(1.5,(0,norm(crowd(64,p,du,.045,rough=(.35,1.))),1.),(0,norm(real(34,du,.035)),.80),(.0,norm(clank(26,.035)),.70)))
    # the answer to the general: three shouts with the shields beaten under them, each a little louder
    B=.74;save('gk_cry',mix(4.2,*[(k*B,norm(crowd(70,HU if k<2 else HA,.40 if k<2 else .95,.05,rough=(.35,1.),d=.22 if k<2 else .45)),.80+.16*k) for k in range(3)],*[(k*B,norm(real(36,.42 if k<2 else .85,.04)),.62+.12*k) for k in range(3)],*[(k*B,norm(clank(30,.04)),.58) for k in range(3)]))
    # the war cry on the run: a long rising roar that breaks into a howl
    save('gk_roar',mix(4.6,(0,norm(crowd(90,[(0,'a'),(.25,'a'),(.6,'a'),(1,'e')],3.0,.32,glide=((0,.82),(.18,1.12),(.7,1.18),(1,.8)),rough=(.5,1.),breath=.16,a=.22,d=.35)),1.),*[(q,norm(real(24,.9,.22)),.42) for q in (.15,.75,1.4,2.0)]),wet=.36)
    # alala: tongue and throat, over and over
    al=[];[al.extend([(k/12,'a'),((k+.5)/12,'i' if k%3==2 else 'e')]) for k in range(12)];al.append((1,'a'));save('gk_alala',mix(3.6,(0,norm(crowd(60,al,2.3,.16,f0=(120,190),glide=((0,1.),(.2,1.2),(.75,1.28),(1,.9)),rough=(.2,.8),a=.06,d=.25)),1.)),wet=.34)
    # the hymn they march to: two slow lines, low, in step, shields on the beat
    S=.62;N=[(0,1.),(1,1.),(2,1.122),(3,1.),(4,.891),(5,1.),(6,.891),(7,.749)];save('gk_hymn',mix(8*S+1.6,*[(k*S,norm(crowd(34,[(0,'o'),(.5,'a' if k%2 else 'o'),(1,'u')],S*1.12,.035,f0=(104*q,107*q),glide=((0,.97),(.2,1.),(1,.99)),rough=(.05,.35),breath=.07,a=.05,d=.25)),.85) for k,q in N],*[(k*S,norm(clank(16,.03)),.34) for k in range(0,8,2)]),wet=.40,low=240,pres=1.6)
    # the other side: lower, looser, many tongues
    save('gk_horde',mix(4.4,(0,norm(crowd(80,[(0,'o'),(.3,'u'),(.55,'o'),(.8,'a'),(1,'o')],2.7,.42,f0=(84,140),glide=((0,.9),(.3,1.04),(.6,.95),(1,.85)),rough=(.5,1.),breath=.2,a=.3,d=.4)),1.),*[(q,norm(real(16,.9,.3,(.60,.78))),.34) for q in (.3,1.1,1.8)]),wet=.44)
    # shields and spears alone
    save('gk_beat',mix(1.1,(0,norm(clank(44,.03)),1.)),low=160,pres=1.)
