# High Ground, the year 2380: every sound and both pieces of music made here from noise and waves. No samples, no licences. Run: python3 tools/sound/scifi.py [outdir]
import numpy as np, subprocess, os, sys
from scipy.signal import butter, sosfilt, fftconvolve
SR=44100; R=np.random.default_rng(2380); OUT=sys.argv[1] if len(sys.argv)>1 else 'sound'
n_=lambda d:int(SR*d); T=lambda d:np.arange(n_(d))/SR
bp=lambda x,a,b,o=2:sosfilt(butter(o,[a/(SR/2),min(b,SR*.49)/(SR/2)],'band',output='sos'),x)
lp=lambda x,f,o=2:sosfilt(butter(o,f/(SR/2),'low',output='sos'),x)
hp=lambda x,f,o=2:sosfilt(butter(o,f/(SR/2),'high',output='sos'),x)
nz=lambda d:R.standard_normal(n_(d)); ex=lambda d,k:np.exp(-T(d)*k)
def sweep(d,f0,f1,k=6,shape='sin'):
    t=T(d); f=f1+(f0-f1)*np.exp(-t*k); p=2*np.pi*np.cumsum(f)/SR
    if shape=='saw': return 2*((p/(2*np.pi))%1)-1
    if shape=='fm': return np.sin(p+2.2*np.exp(-t*k*.8)*np.sin(p*1.51))
    return np.sin(p)
class Mix:
    def __init__(s,d): s.x=np.zeros((n_(d),2))
    def add(s,y,t=0,g=1,pan=0):
        i=n_(t); y=np.asarray(y)
        if y.ndim==1: a=(pan+1)*np.pi/4; y=np.stack([y*np.cos(a)*1.25,y*np.sin(a)*1.25],1)
        m=min(len(y),len(s.x)-i)
        if m>0: s.x[i:i+m]+=y[:m]*g
        return s
def ir(sec,br=4200,pre=.02):
    n=n_(sec); t=np.arange(n)/SR; h=R.standard_normal((n,2))*np.exp(-t*6.2/sec)[:,None]; h=np.stack([lp(h[:,0],br),lp(h[:,1],br*.93)],1); h=np.concatenate([np.zeros((n_(pre),2)),h]); return h/np.sqrt((h**2).sum(0)).max()
FIELD=ir(1.3,2600,.035); HALL=ir(2.8,3600)
def rev(x,h,w):
    y=np.stack([fftconvolve(x[:,c],h[:,c]) for c in(0,1)],1)[:len(x)+n_(.8)]; z=np.zeros_like(y); z[:len(x)]=x; return z+y*w
def sat(x,d=1.6): p=np.abs(x).max()+1e-9; return np.tanh(x/p*d)/np.tanh(d)
def level(x):  # loudest 0.4 s, dB, the same yardstick the rest of the bank uses
    m=x.mean(1); w=n_(.4); c=np.convolve(m**2,np.ones(min(w,len(m)))/min(w,len(m)),'valid') if len(m)>8 else m**2; return 10*np.log10(c.max()+1e-12)
LV={}
SHELF=('sf_ion','sf_lance','sf_burst','sf_hover','sf_scat','sf_orb')
def save(name,x,peak=.9,fade=.05,ch=2,br='72k',loop=False):
    if x.ndim==1: x=np.stack([x,x],1)
    if name.startswith(SHELF): x=x-.45*np.stack([lp(x[:,c],110) for c in(0,1)],1)+(3.4 if 'scat' not in name and 'orb' not in name else 1.2)*np.stack([hp(x[:,c],330) for c in(0,1)],1)
    if not loop:
        e=np.abs(x).max(1); k=np.where(e>e.max()*.002)[0]; x=x[:min(len(x),k[-1]+n_(.03))]; f=min(n_(fade),len(x)); x=x.copy(); x[-f:]*=np.linspace(1,0,f)[:,None]
    x=x*peak/(np.abs(x).max()+1e-9); LV[name]=level(x)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-ac',str(ch),'-c:a','libmp3lame','-b:a',br,OUT+'/'+name+'.mp3'],input=x.astype(np.float32).tobytes())
# ---- a pulse rifle: a hard edge, a falling throat, a push underneath, the air closing behind it
def bolt(v,f=1700,heavy=0):
    d=.34+.2*heavy; m=Mix(d+.05); m.add(hp(nz(.018),2600)*ex(.018,190),0,.55); m.add(sweep(d,f*v,150*v,17-6*heavy,'fm')*ex(d,13-5*heavy),0,.60); m.add(lp(sweep(d,f*1.9*v,240,22,'saw'),3400)*ex(d,17),.002,.22); m.add(sweep(.24,170*v,48,16)*ex(.24,15),0,.85+.4*heavy); m.add(bp(nz(d),700,2400)*ex(d,16),.004,.20); m.add(bp(nz(.28),1800,5200)*ex(.28,13)*np.minimum(1,T(.28)*30),.05,.07); return m.x
for i,v in enumerate((1,.93,1.08,.87)): save(f'sf_bolt{i}',rev(sat(bolt(v),1.9),FIELD,.16),ch=1)
for i in range(2):
    m=Mix(.75)
    for k in range(5): m.add(bolt(.98+.05*R.standard_normal(),2100),.004+k*.082+R.random()*.006,.8-.05*k,(k%2*2-1)*.15)
    save(f'sf_rep{i}',rev(sat(m.x,1.8),FIELD,.14),ch=1)
for i in range(2):
    m=Mix(.7)
    for k in range(6): m.add(bolt(.72+.5*R.random(),1300,.3),R.random()*.022,.42,R.random()*1.4-.7)
    m.add(sweep(.35,130,34,11)*ex(.35,9),0,1.1); m.add(lp(nz(.4),900)*ex(.4,12),0,.4); save(f'sf_scat{i}',rev(sat(m.x,2.2),FIELD,.22))
# ---- the tank's gun, the lance and the big cannon: a breath in, then all of it at once
def ion(v,ch,d):
    m=Mix(ch+d); c=T(ch) if ch else np.zeros(0)
    if ch: m.add(np.sin(2*np.pi*np.cumsum(160*v+900*v*(c/ch)**2.4)/SR)*(c/ch)**2*.32,0,1); m.add(bp(nz(ch),900,5200)*(c/ch)**3,0,.16)
    m.add(hp(nz(.03),1800)*ex(.03,120),ch,.8); m.add(sweep(d,92*v,23,5.5)*ex(d,3.6),ch,1.25); m.add(sweep(d,980*v,60,9,'fm')*ex(d,6.5),ch,.55); m.add(lp(nz(d),640)*ex(d,5),ch,.75); m.add(bp(nz(d),1500,4200)*ex(d,6)*(1+.6*np.sin(2*np.pi*31*T(d))),ch+.02,.18)
    cr=np.zeros(n_(d)); 
    for _ in range(26): j=n_(.05+R.random()**1.5*(d-.1)); l=n_(.004+.01*R.random()); cr[j:j+l]+=R.standard_normal(l)[:max(0,len(cr)-j)]*(1-j/len(cr))
    m.add(hp(cr,2200),ch,.22); return m.x
for i,v in enumerate((1,.9,1.1)): save(f'sf_ion{i}',rev(sat(ion(v,.10,.95),2),FIELD,.3))
for i,v in enumerate((.78,.70)): save(f'sf_lance{i}',rev(sat(ion(v,.24,1.5),2.2),HALL,.22))
for i,v in enumerate((1,.88)):
    d=.6; m=Mix(d); m.add(sweep(d,95*v,420*v,-0+4,'fm')*ex(d,8),0,.5); m.add(sweep(.3,220*v,55,9)*ex(.3,9),0,1); m.add(bp(nz(d),500,2200)*ex(d,9),0,.35); save(f'sf_orb{i}',rev(sat(m.x),FIELD,.2),ch=1)
for i in range(2):
    d=.62; t=T(d); e=np.minimum(1,t*18)*np.minimum(1,(d-t)*9); m=Mix(d); m.add(bp(nz(d),420,1500)*e,0,.7); m.add(bp(nz(d),2400,6500)*e*(1+.5*np.sin(2*np.pi*46*t)),0,.30,.3); m.add(np.sin(2*np.pi*np.cumsum(118+22*np.sin(2*np.pi*27*t))/SR)*e,0,.35,-.2); save(f'sf_plas{i}',sat(m.x,1.5),ch=1)
# ---- ion and plasma going off
for i,v in enumerate((1,.88,1.1)):
    d=1.5; m=Mix(d); m.add(sweep(d,78*v,20,4)*ex(d,3),0,1.3); m.add(lp(nz(d),520)*ex(d,4),0,.9); m.add(hp(nz(.05),1500)*ex(.05,70),0,.7); m.add(sweep(d,1900*v,110,7,'fm')*ex(d,6),0,.35); m.add(bp(nz(d),2400,7000)*ex(d,4.5)*(.5+.5*np.sign(np.sin(2*np.pi*(38+20*T(d))*T(d)))),.04,.15); save(f'sf_burst{i}',rev(sat(m.x,2),FIELD,.3))
save('sf_charge',(lambda d:rev(sat((lambda m:(m.add(sum(np.sin(2*np.pi*np.cumsum(f*(.55+.75*(T(d)/d)**1.6))/SR) for f in(82,123,164,247))*np.minimum(1,T(d)*2)*np.minimum(1,(d-T(d))*2.5),0,.4),m.add(bp(nz(d),300,2600)*(T(d)/d)**2*np.minimum(1,(d-T(d))*4),0,.5),m.x)[-1])(Mix(d)),1.6),FIELD,.3))(2.3))
# ---- beds, made to join end to end
def loop(name,f,d,peak=.6):
    x=f(d+1); a=n_(1); y=x[:n_(d)].copy(); k=np.linspace(0,1,a)[:,None]; y[:a]=y[:a]*np.sqrt(k)+x[n_(d):n_(d)+a]*np.sqrt(1-k); save(name,y,peak,loop=True)
def hover(d):
    t=T(d); m=Mix(d); w=1+.006*np.sin(2*np.pi*.31*t); p=2*np.pi*np.cumsum(46*w)/SR; m.add(np.sin(p)+.6*np.sin(2*p+.4)+.35*np.sin(3.01*p)+.2*np.sin(5.02*p),0,.5); m.add(lp(nz(d),300),0,.5,-.3); m.add(bp(nz(d),500,1400)*(.7+.3*np.sin(2*np.pi*7.3*t)),0,.16,.4); return m.x
def speed(d):
    t=T(d); m=Mix(d)
    for k,(f,pn) in enumerate(((92,-.6),(108,.5),(131,.1))):
        p=2*np.pi*np.cumsum(f*(1+.05*np.sin(2*np.pi*(.23+.09*k)*t+k)))/SR; m.add(lp(2*((p/(2*np.pi))%1)-1,900)*.4+np.sin(p*4)*.10,0,.45,pn)
    m.add(bp(nz(d),700,3200)*(.6+.4*np.sin(2*np.pi*.4*t)),0,.28); return m.x
loop('sf_hover',hover,7); loop('sf_speed',speed,7)
# ---- voices of the campaign: a horn that is no horn, drums, victory
N=lambda s:440*2**((s-69)/12)
def pad(f,d,a=.4,r=.6,br=1400,det=.004):
    t=T(d); x=np.zeros((len(t),2))
    for c,s in((0,-1),(1,1)):
        for k in(-1.5,0,1.5): p=(f*(1+det*k+.0009*s)*t+R.random())%1; x[:,c]+=2*p-1
        for h in(.5,): x[:,c]+=.7*np.sin(2*np.pi*f*h*t)
    e=np.minimum(1,t/a)*np.minimum(1,(d-t)/r); return np.stack([lp(x[:,c],br) for c in(0,1)],1)*e[:,None]/4
def brass(f,d,a=.05): 
    t=T(d); e=np.minimum(1,t/a)*np.exp(-np.maximum(0,t-d*.65)*5); x=sum(np.sin(2*np.pi*f*k*t+.3*np.sin(2*np.pi*5*t)*k*.25)/k**1.15*np.minimum(1,t/(a*k*.7)) for k in range(1,9)); return x*e*.35
def tom(f=78,d=.5): return sweep(d,f*2.1,f*.62,15)*ex(d,7)+lp(nz(d),700)*ex(d,26)*.45
def hatN(d=.06): return hp(nz(d),6500)*ex(d,75)
def plus(a,b): a=a.copy(); a[:len(b)]+=b; return a
def kick(): return plus(sweep(.36,150,38,24)*ex(.36,9),hp(nz(.008),2500)*ex(.008,300)*.2)
def snare(): return plus(bp(nz(.22),900,5200)*ex(.22,17)*.8,sweep(.16,230,150,20)*ex(.16,18)*.5)
m=Mix(3.2)
for t,s,d in((0,50,1.0),(.0,57,1.0),(.72,57,2.0),(.72,62,2.0),(.72,69,2.0)): m.add(brass(N(s),d),t,.5); m.add(pad(N(s),d+.3,.05,.5,1900),t,.35)
save('horn_sf',rev(sat(m.x,1.4),HALL,.4),.8)
m=Mix(2.8)
for i in range(12): m.add(tom(70 if i%4==0 else 92),i*.19+(.0),1 if i%4==0 else .5,(-1)**i*.3)
save('drum_sf',rev(sat(m.x,1.6),HALL,.25),.85)
m=Mix(6)
for t,s,d in((0,50,1.6),(0,57,1.6),(.0,62,1.6),(1.0,53,1.4),(1.0,60,1.4),(1.0,65,1.4),(2.0,50,3.6),(2.0,57,3.6),(2.0,66,3.6),(2.0,74,3.6)): m.add(brass(N(s),d),t,.4); m.add(pad(N(s),d,.05,.8,2400),t,.4)
for t in(0,1,2,2.25,2.5): m.add(tom(66,.7),t,.9)
save('win_sf',rev(sat(m.x,1.3),HALL,.4),.85)
# ---- music. D minor. Calm: slow chords over a pulse; war: the same chords, driven
BPM=72; b=60/BPM; prog=[(50,57,62,65),(46,53,62,65),(53,57,60,69),(48,55,64,67)]
def wrap(name,x,L,peak):
    n=n_(L); y=x[:n].copy(); t=x[n:]; y[:len(t)]+=t[:n]; y=sat(y,1.15); y=np.concatenate([y,y[:n_(.7)]]); save(name,y,peak,br='96k',loop=True)
L=b*4*16; m=Mix(L+3)
for r in range(16):
    c=prog[(r//2)%4]; t=r*4*b
    if r%2==0:
        for s in c: m.add(pad(N(s),8*b+1.2,1.4,1.3,900+300*(r//4)),t,.34)
        m.add(np.sin(2*np.pi*N(c[0]-12)*T(8*b))*np.minimum(1,T(8*b)*2)*np.minimum(1,(8*b-T(8*b))*2),t,.28)
    for k in range(16):
        s=c[(k*3)%4]+12*(1+(k%5==0)); d=.5; y=np.sin(2*np.pi*N(s)*T(d)+.8*np.sin(2*np.pi*N(s)*T(d))*ex(d,9))*ex(d,7)
        if r>=4: m.add(y,t+k*b/4,.075*(1 if k%4==0 else .6),np.sin(k*1.7+r)*.7)
    if r>=8 and r%2==0: 
        for q,(s,du) in enumerate(((69,1.5),(67,.5),(65,2),(64,1),(62,3))): m.add(brass(N(s-(0 if r%4==0 else 5)),du*b,.16),t+sum((1.5,.5,2,1,3)[:q])*b,.11,.2)
    m.add(kick(),t,.22); m.add(kick(),t+2.5*b,.13)
wrap('music/calm_sf',rev(m.x,HALL,.42),L,.7); LC=L
BPM=126; b=60/BPM; L=b*4*16; m=Mix(L+3)
for r in range(16):
    c=prog[(r//2)%4]; t=r*4*b; lift=r>=8
    for s in c: m.add(pad(N(s),4*b+.3,.04,.25,1500+700*lift),t,.17)
    for k in range(16):
        g=1 if k%4==0 else .62; f=N(c[0]-12+(12 if k%8 in(3,6) else 0)); d=b/4*.95; y=lp(2*((f*T(d))%1)-1,420+900*(k%4==0)+500*lift)*np.minimum(1,(d-T(d))*60); m.add(y,t+k*b/4,.34*g)
        if k%2==0: m.add(hatN(),t+k*b/4,.10 if k%4 else .06,.3)
        s=c[(k*3+r)%4]+12; d=.24; m.add(np.sin(2*np.pi*N(s)*T(d)+1.6*np.sin(2*np.pi*N(s)*2*T(d))*ex(d,14))*ex(d,14),t+k*b/4,.10,np.sin(k*2.1)*.6)
    for k in(0,4,8,12): m.add(kick(),t+k*b/4,.75)
    for k in(4,12): m.add(snare(),t+k*b/4,.36,.1)
    if r%4==3:
        for k in range(8): m.add(tom(120-8*k,.3),t+(8+k)*b/4,.35,(k-4)/5)
    if lift and r%2==0:
        for q,(s,du) in enumerate(((74,3),(72,1),(69,2),(65,1),(67,1))): m.add(brass(N(s-(0 if r%4==0 else 5)),du*b,.03),t+sum((3,1,2,1,1)[:q])*b,.20,-.1); m.add(brass(N(s-12-(0 if r%4==0 else 5)),du*b,.03),t+sum((3,1,2,1,1)[:q])*b,.14,.2)
wrap('music/war_sf',rev(m.x,HALL,.16),L,.8)
print('LEN',round(LC,4),round(L,4)); ref=level(np.zeros((9,2))) ; print(','.join(f'{k}:{-16-v:.1f}' for k,v in LV.items() if '/' not in k))
