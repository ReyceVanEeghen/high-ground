"""Inside a tank: the gun going off over your head, the breech dropping open, the spent case hitting the deck, the loader, and the hull's own noise.
python3 tools/sound/tank.py KENNEY WYZOWL [out]     KENNEY: folder of Kenney's Impact Sounds and RPG Audio as mp3 (CC0), WYZOWL: sounds/ of @fastmotion/sfx (CC0)
Real recordings carry the hits. What no free recording has, a 75 mm case, is worked out from its own size: a brass tube 84 mm across, 350 mm long, 1.5 mm in the wall, shut at one end."""
import numpy as np, subprocess, os, sys
from scipy.signal import butter, sosfilt, fftconvolve
SR=44100; R=np.random.default_rng(75); K,Z=sys.argv[1],sys.argv[2]; OUT=sys.argv[3] if len(sys.argv)>3 else 'sound'
N=lambda d:int(SR*d); T=lambda d:np.arange(N(d))/SR; nz=lambda d:R.standard_normal(N(d)); U=R.uniform
def rd(p):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout,np.float32).astype(float)
    a=np.abs(x); x=x[max(0,int(np.argmax(a>.05*a.max()))-40):]; x=hp(x,28); return x/np.abs(x).max()
def F(x,f,kind,o=2): return sosfilt(butter(o,np.array(f)/(SR/2),kind,output='sos'),x)
lp=lambda x,f,o=2:F(x,f,'low',o); hp=lambda x,f,o=2:F(x,f,'high',o); bp=lambda x,a,b,o=2:F(x,[a,b],'band',o)
def pit(x,r): i=np.arange(0,len(x)-1,r); return np.interp(i,np.arange(len(x)),x)
kn=lambda n,c=5,p='impact-sounds__impact':[rd(f'{K}/{p}{n}_{i:03d}.mp3') for i in range(c)]
PH,PM,PL,MH,MM,ML,TIN,SOFT=kn('Plate_heavy'),kn('Plate_medium'),kn('Plate_light'),kn('Metal_heavy'),kn('Metal_medium'),kn('Metal_light'),kn('Tin_medium'),kn('Soft_heavy')
POT=[rd(f'{K}/rpg-audio__metalPot{i}.mp3') for i in(1,2,3)]; CRK=[rd(f'{K}/rpg-audio__creak{i}.mp3') for i in(1,2,3)]
wz=lambda n:rd(f'{Z}/{n}.flac'); LOCK,LATCH,SLIDE,SHUT,SW,RAT=[wz('mechanical/mechanical-'+n+'-heavy') for n in('lock','latch','slider','shutter','switch','ratchet')]
THUD,BOOM,THUN=wz('impacts/impact-deep-hard'),wz('booms-and-bass/boom-hit-strong'),wz('cinematic-hits/cinematic-thunder-big')
def cut(x,d,f=.02):
    """a slide ends where the thing it carries stops"""
    x=x[:N(d)].copy(); k=min(N(f),len(x)); x[-k:]*=np.linspace(1,0,k); return x
any_=lambda L:L[R.integers(len(L))]
class Mix:
    def __init__(s,d): s.x=np.zeros(N(d))
    def add(s,y,t=0,g=1.):
        i=N(t); m=min(len(y),len(s.x)-i)
        if m>0: s.x[i:i+m]+=y[:m]*g
        return s
def room():
    """a steel box two metres across: the walls answer in a few thousandths of a second, and it is over in a third of one"""
    n=N(.42); t=np.arange(n)/SR; h=np.zeros(n)
    for _ in range(46): q=U(.0022,.034); h[N(q)]+=U(-1,1)*np.exp(-q*42)
    h=lp(h,5200)+.10*lp(R.standard_normal(n),3600)*np.exp(-t*19)*np.minimum(1,t/.006)
    for f,a,k in((92,.020,13),(143,.017,15),(212,.013,17),(318,.010,20),(467,.007,23)): h+=a*np.sin(2*np.pi*f*t+f)*np.exp(-t*k)
    return h/np.sqrt((h**2).sum())
ROOM=room()
def inside(x,w=.42): y=fftconvolve(x,ROOM); y[:len(x)]+=0; o=np.zeros(len(y)); o[:len(x)]=x; return o+w*y
def save(n,x,peak=.9,br='72k',fade=.06,drive=0):
    if drive: x=np.tanh(x/np.abs(x).max()*drive)
    x=x*(peak/np.abs(x).max()); e=np.abs(x); x=x[:np.where(e>.0025)[0][-1]+1].copy(); f=min(N(fade),len(x)); x[-f:]*=np.linspace(1,0,f)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a',br,f'{OUT}/{n}.mp3'],input=x.astype(np.float32).tobytes(),check=True)
# ---------- the case
def tube(D=.084,h=.0015,E=1.1e11,rho=8500,nu=.34):
    """the notes a thin tube can ring at: n waves round the rim"""
    r=D/2; c=h/r**2*np.sqrt(E/(12*rho*(1-nu*nu)))/(2*np.pi); return [c*n*(n*n-1)/np.sqrt(n*n+1) for n in range(2,8)]
RIM=tube(); AIR=343/(4*(.35+.3*.042))
def case(d=.62,hard=.6,rim=.5,var=0):
    """one knock of an empty case on steel plate. hard: how sharp the touch. rim: lip (1) or belly (0)"""
    t=T(d); y=np.zeros(len(t))
    for i,f in enumerate(RIM):
        a=(1,.95,.72,.5,.3,.18)[i]*(1 if i<2 else .45+.9*rim)*hard**(i*.55); k=6.91/((.46,.40,.27,.19,.13,.10)[i]*U(.8,1.15))
        for q,s in((1,1),(1.0065+.004*i,.7)): y+=a*s*np.sin(2*np.pi*f*q*(1+var)*t+U(0,6.3))*np.exp(-t*k)   # never quite round, so every note is two
        y+=.35*a*np.sin(2*np.pi*f*1.36*(1+var)*t+U(0,6.3))*np.exp(-t*k*1.5)                              # and a wave along its length
    y*=np.minimum(1,t/.0006)
    for m,g in((1,.95),(3,.34)): y+=g*np.sin(2*np.pi*AIR*m*t)*np.exp(-t*(26+9*m))                                # the air in it: the hollow part
    return y
def land(g,rim,var):
    """the case, the deck it lands on and what lies on the deck"""
    m=Mix(.9); h=.35+.6*g; m.add(case(.8,h,rim,var),0,.30).add(pit(any_(POT),U(.94,1.10)),0,.42*(.5+.5*h)).add(pit(any_(PL),U(.80,.98)),0,.62*g).add(lp(pit(any_(PH),U(1.0,1.25)),900),0,.60*g).add(bp(nz(.03),1800,6500)*np.exp(-T(.03)*170),0,.34*h)
    return m.x
def spent(v):
    m=Mix(2.4); var=U(-.035,.035); t=.0; g=1.
    m.add(land(1,.75,var),0,1)
    gap=U(.20,.25)
    for i in range((3,2,4,3)[v]): t+=gap; g*=U(.40,.54); gap*=U(.56,.70); m.add(land(g,U(.1,1),var+U(-.01,.01)),t,g)
    # it lies down and rolls, slower and slower, over the ribs of the deck
    d=(.75,.55,.9,.4)[v]; q=t+.07; w=.040; a=.20
    while q<t+d: m.add(land(.22,U(0,.4),var+U(-.02,.02)),q,a*U(.5,1)); q+=w*U(.82,1.2); w*=1.17; a*=.88
    e=T(d); r=bp(nz(d),350,1500)*np.minimum(1,e/.05)*np.exp(-e*4)*(.6+.4*np.sin(2*np.pi*9*e*np.exp(-e*.9))); m.add(r,t+.05,.055)
    if v in(0,2): m.add(land(.30,.9,var),t+d+.10,.17)                   # and knocks against the last one
    return inside(m.x,.40)
for v in range(4): save(f'tk_case{v}',spent(v),drive=1.25)
# ---------- the gun, heard from under it
for v in range(2):
    m=Mix(2.0); t=T(1.3)
    m.add(THUD,0,.9).add(pit(BOOM,1.02-.05*v),0,.8).add(lp(nz(1.3),420)*np.exp(-t*7.5),0,.75).add(np.sin(2*np.pi*np.cumsum(38+46*np.exp(-t*20))/SR)*np.exp(-t*6.5),0,.9)
    m.add(hp(nz(.05),1500)*np.exp(-T(.05)*120),0,.45).add(pit(PH[v],.72),.004,.75).add(pit(PH[v+2],.58),.012,.55)                        # the hull is struck like a drum
    m.add(cut(lp(pit(SLIDE,.62),1500),.07),.022,.40).add(pit(PM[v+1],.66),.085+.01*v,.55).add(pit(MH[v+1],.8),.088+.01*v,.40)                      # the gun comes back on its slide and is caught
    m.add(cut(lp(pit(SLIDE,.46),1100),.125),.145,.34).add(pit(PM[v+3],.55),.262,.36)                                                               # and runs out again
    for _ in range(9): m.add(pit(any_(ML),U(.6,1.1)),U(.06,.42),U(.012,.045))                                                            # everything loose in the turret
    save(f'tk_slap{v}',inside(m.x,.5),drive=1.9,br='80k')
# ---------- the breech
for v in range(2):
    m=Mix(1.1); d=.42; t=T(d)
    m.add(pit(LATCH,.70),0,.55).add(pit(PM[v],.80),.018,.62).add(pit(MM[v],.62),.020,.40).add(pit(PH[v+1],.95),.046,.65).add(pit(LOCK,.62),.040,.50)   # the block drops and the extractors kick
    m.add(bp(nz(d),700,4200)*np.exp(-t*11)*np.minimum(1,t/.02),.055,.17)                                                                   # gas out of the chamber
    m.add(cut(pit(SLIDE,.92+.06*v),.16,.05),.060,.42).add(case(.30,.5,.9,.01)*np.exp(-T(.30)*9),.075,.10); save(f'tk_open{v}',inside(m.x),drive=1.4)
for v in range(2):
    m=Mix(1.2)
    m.add(pit(LATCH,.86),0,.42).add(pit(TIN[v],.70),.035,.38).add(cut(bp(pit(SLIDE,.58+.05*v),240,2600),.24,.04),.09,.62).add(pit(any_(PL),.66),.30,.30)              # out of the rack
    m.add(lp(SOFT[v],500),.36,.28).add(bp(nz(.32),300,1300)*np.sin(np.pi*T(.32)/.32)**2,.14,.10).add(pit(POT[0],.62)[:N(.3)]*np.exp(-T(.3)*16),.33,.12)       # a full round does not ring: it is packed solid
    save(f'tk_rack{v}',inside(m.x,.36))
for v in range(2):
    m=Mix(1.1); m.add(pit(TIN[v+2],.62),0,.40).add(pit(PL[v],.72),.006,.32)                                                                   # the nose finds the ring
    s=cut(bp(pit(SLIDE,.78),260,3200),.235); m.add(s*np.linspace(.5,1.2,len(s)),.045,.75).add(pit(PH[v+3],.92),.27,.85).add(pit(MM[v+2],.60),.272,.50).add(lp(SOFT[v+1],700),.27,.45)
    save(f'tk_ram{v}',inside(m.x,.40),drive=1.3)
for v in range(2):
    m=Mix(1.2); m.add(pit(LATCH,.74),0,.36).add(cut(bp(pit(SLIDE,1.25),300,2600),.082),.004,.34)                                                      # the rim trips it, up it comes
    m.add(pit(PH[v],.76),.082,1.0).add(pit(PM[v+2],.70),.083,.80).add(pit(LOCK,.52),.080,.75).add(pit(MM[v+3],.50),.085,.55).add(pit(MH[v],.62),.105,.45)      # shut: two hands of steel meeting
    save(f'tk_shut{v}',inside(m.x,.48),drive=1.5)
m=Mix(.35); m.add(pit(SW,.9),0,.8).add(pit(LATCH,1.5),.006,.4); save('tk_dry',inside(m.x,.25),.8)
m=Mix(.7); m.add(pit(RAT,.55)[:N(.16)]*np.linspace(1,0,min(N(.16),len(pit(RAT,.55)))),0,.3).add(pit(PM[2],.85),.05,.7).add(pit(LOCK,.8),.052,.5); save('tk_stop',inside(m.x,.35))
# ---------- being hit, heard from within
for v in range(3):
    m=Mix(1.9); m.add(hp(nz(.02),1200)*np.exp(-T(.02)*200),0,.6).add(pit(PH[v],.62),0,1).add(pit(PM[v+1],.52),.002,.85).add(pit(MM[v],.42),.001,.60).add(THUD,0,.55)
    t=T(1.0); hull=sum(a*np.sin(2*np.pi*f*U(.97,1.03)*t+U(0,6))*np.exp(-t*k) for f,a,k in((118,.5,7),(187,.42,8),(291,.34,10),(433,.25,13),(688,.16,18),(1040,.09,26))); m.add(hull,0,.42)
    for _ in range(14): m.add(pit(any_(ML),U(.7,1.5)),.05+R.random()**2*.75,U(.01,.055))                                                  # flakes of paint and steel
    save(f'tk_hit{v}',inside(m.x,.5),drive=1.6)
for v in range(3):
    m=Mix(.6); m.add(pit(MM[v],.92+.08*v),0,.6).add(pit(PL[v+1],1.05),0,.6).add(bp(nz(.05),1500,6000)*np.exp(-T(.05)*120),0,.25); save(f'tk_ping{v}',inside(m.x,.35))
# ---------- the machine gun's own empties: thin, small, many
def small():
    d=.12; t=T(d); f=np.array([5200,7900,9800,12400])*U(.93,1.07); return sum(a*np.sin(2*np.pi*q*t+U(0,6))*np.exp(-t*k) for q,a,k in zip(f,(1,.7,.45,.25),(38,55,70,95)))
for v in range(3):
    m=Mix(.75)
    m.add(small(),0,.6)
    for _ in range(6): m.add(small(),R.random()**1.3*.42,U(.2,.7))
    for _ in range(5): m.add(pit(any_(ML),U(1.3,1.8)),U(0,.4),U(.10,.24))
    save(f'tk_brass{v}',inside(lp(m.x,9000),.3),.8)
# ---------- loops. Everything is wrapped round, so any stretch of the right length joins on to itself
def ring(x,lo,hi,s=2):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X*=1/(1+(lo/np.maximum(f,1e-3))**(2*s))/(1+(f/hi)**(2*s)); return np.fft.irfft(X,len(x))
def put(o,y,i,g=1.): j=(int(i)+np.arange(len(y)))%len(o); np.add.at(o,j,y*g)
rms=lambda x:x/np.sqrt((x**2).mean())
LEAD=.12
def loop(n,x,level=.20,drive=1.,br='64k'):
    x=np.tanh(rms(x)*.42*drive)/drive; x=rms(x)*level; p=np.abs(x).max(); x=x*min(1,.96/p); k=N(LEAD); y=np.concatenate([x[-k:],x,x[:k]])
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a',br,f'{OUT}/{n}.mp3'],input=y.astype(np.float32).tobytes(),check=True); print(n,'loop',round(len(x)/SR,4),'s')
def engine(rpm,cyc,load,mech):
    """a V8 of eighteen litres: eight fires to two turns, no two cylinders quite alike"""
    per=120/rpm; L=N(per*cyc); o=np.zeros(L); tap=np.zeros(L); amp=U(.78,1.2,8); off=U(-.03,.03,8)
    for c in range(cyc):
        for k in range(8):
            i=(c+(k+off[k]+R.normal(0,.010))/8)*per*SR; a=amp[k]*U(.88,1.1); d=.030 if load else .042; t=T(d*3)
            p=np.exp(-t/d*2.2)*np.sin(2*np.pi*(62+10*load)*t*(1-.8*t))+.75*lp(R.standard_normal(len(t)),900+900*load)*np.exp(-t/d*3.4); put(o,p*np.minimum(1,t/.0012),i,a)
            put(tap,bp(R.standard_normal(N(.010)),1100,4200)*np.exp(-T(.010)*420),i+U(.002,.006)*SR,U(.5,1)); 
    h=np.zeros(N(.12)); t=T(.12)
    for f,a,k in((78,1,34),(131,.8,40),(236,.55,55),(410,.36,75),(690,.2,110)): h+=a*np.sin(2*np.pi*f*t)*np.exp(-t*k)                       # pipe and engine room
    w=np.fft.irfft(np.fft.rfft(o)*np.fft.rfft(np.concatenate([h,np.zeros(L-len(h))])),L); fan=ring(R.standard_normal(L),220,1500)
    tt=np.arange(L)/SR; g=sum(a*np.sin(2*np.pi*round(f*L/SR)*tt*SR/L+q) for q,(f,a) in enumerate(((rpm/60*17,.5),(rpm/60*23,.35),(rpm/60*31,.2))))   # gears
    growl=ring(np.tanh(rms(w)*1.8),190,1300); return .72*rms(w)+.55*rms(growl)+.38*rms(o)+mech*rms(tap)+(.10+.16*load)*rms(fan)+.05*mech*rms(g)
loop('bed_tkidle',engine(640,30,0,.24),.20,1.3); loop('bed_tkrun',engine(1750,76,1,.22),.20,1.6)
def tracks():
    """steel links on steel wheels at four metres a second: one lands every 38 thousandths, each side in its own time"""
    L=N(5.7); o=np.zeros(L); n=5.7
    for side,cnt in((0,150),(1,147)):
        w=U(.6,1.15,cnt)
        for i in range(cnt):
            at=(i+U(-.13,.13))/cnt*L; g=w[i]*(1+.35*np.sin(i/cnt*2*np.pi*11)); y=pit(any_(PL if R.random()<.7 else PM),U(.72,1.25))[:N(.16)]; y=y*np.exp(-T(len(y)/SR)[:len(y)]*17); put(o,y,at,.55*g); put(o,lp(any_(SOFT),260)[:N(.2)],at,.30*g)
            if R.random()<.35: put(o,pit(any_(MM),U(.55,.95))[:N(.12)],at+N(.012),.20*g)
    for _ in range(5): c=pit(any_(CRK),U(.5,.85)); put(o,bp(c,350,2600),R.random()*L,U(.10,.20))                                       # a dry wheel somewhere
    grit=ring(R.standard_normal(L),500,3200)*(1+.5*np.sin(2*np.pi*np.arange(L)/L*62)); return rms(o)+.22*rms(grit)
loop('bed_tktrack',tracks(),.18,1.6)
def traverse():
    """the oil gear that swings the turret: a motor that never changes its note, a pump that works, teeth on the ring"""
    d=3.2; L=N(d); t=np.arange(L)/SR; o=np.zeros(L)
    for f,a in((118,.55),(236,.42),(354,.20),(531,.30),(1062,.15),(1593,.06)): k=round(f*d)/d; o+=a*np.sin(2*np.pi*k*t+.5*np.sin(2*np.pi*round(5.3*d)/d*t)+f)
    o=rms(o)*.60+rms(ring(R.standard_normal(L),350,2300))*.36*(1+.35*np.sin(2*np.pi*round(29*d)/d*t)); c=round(46*d); q=np.zeros(L)
    for i in range(c): y=pit(any_(MM),U(.55,.8))[:N(.05)]; put(q,y*np.exp(-np.arange(len(y))/SR*70),(i+U(-.05,.05))/c*L,U(.6,1))
    return o+.42*rms(q)
loop('bed_tktrav',traverse(),.16,1.2)
