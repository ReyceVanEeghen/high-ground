# High Ground sound bank. Offline layering of CC0 samples (Wyzowl SFX Kit, CC0 1.0) and our own synthesis. No bells, no clinks.
import numpy as np, subprocess, os, sys
from scipy.signal import butter, sosfilt, fftconvolve, sosfiltfilt
SR=44100; R=np.random.default_rng(7); S='a/package/sounds/'
def n_(d): return int(SR*d)
def T(d): return np.arange(n_(d))/SR
def smp(p):
    raw=subprocess.run(['ffmpeg','-v','error','-i',S+p+'.flac','-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout
    x=np.frombuffer(raw,np.float32).astype(float); return x/(np.abs(x).max()+1e-9)
def bp(x,a,b,o=2): return sosfilt(butter(o,[a/(SR/2),min(b,SR*.49)/(SR/2)],'band',output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,f/(SR/2),'low',output='sos'),x)
def hp(x,f,o=2): return sosfilt(butter(o,f/(SR/2),'high',output='sos'),x)
def nz(d): return R.standard_normal(n_(d))
def ex(d,k): return np.exp(-T(d)*k)
def pitch(x,r):
    i=np.arange(0,len(x)-1,r); return np.interp(i,np.arange(len(x)),x)
class Mix:
    def __init__(s,d): s.x=np.zeros((n_(d),2))
    def add(s,y,t=0,g=1,pan=0):
        i=n_(t); y=np.asarray(y)
        if y.ndim==1: a=(pan+1)*np.pi/4; y=np.stack([y*np.cos(a)*1.25,y*np.sin(a)*1.25],1)
        m=min(len(y),len(s.x)-i)
        if m>0: s.x[i:i+m]+=y[:m]*g
        return s
def ir(sec,bright=5200,pre=.012):
    n=n_(sec); t=np.arange(n)/SR; h=R.standard_normal((n,2))*np.exp(-t*6.2/sec)[:,None]; h=np.stack([lp(h[:,0],bright),lp(h[:,1],bright*.93)],1)
    for tm,a in((.013,.8),(.029,.6),(.047,.5),(.071,.35)): h[n_(tm),0]+=a*8; h[n_(tm*1.13),1]+=a*8
    h=np.concatenate([np.zeros((n_(pre),2)),h]); return h/np.sqrt((h**2).sum(0)).max()
HALL=ir(2.4); FIELD=ir(1.5,3000,.03)
def rev(x,h,w):
    y=np.stack([fftconvolve(x[:,c],h[:,c]) for c in(0,1)],1)[:len(x)+n_(.9)]; z=np.zeros_like(y); z[:len(x)]=x; return z+y*w
def punch(x,dr=1.6):  # gentle saturation then peak normalise
    p=np.abs(x).max()+1e-9; return np.tanh(x/p*dr)/np.tanh(dr)
def save(name,x,peak=.9,fade=.06,ch=2,br='72k'):
    if x.ndim==1: x=np.stack([x,x],1)
    e=np.abs(x).max(1); k=np.where(e>e.max()*.0016)[0]; x=x[:min(len(x),k[-1]+n_(.03))] if len(k) else x
    f=min(n_(fade),len(x)); x=x.copy(); x[-f:]*=np.linspace(1,0,f)[:,None]; x*=peak/(np.abs(x).max()+1e-9)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-ac',str(ch),'-c:a','libmp3lame','-b:a',br,'out/'+name+'.mp3'],input=x.astype(np.float32).tobytes())
# ---- voices
def voice(d,f0,f1,form,br=.12,rasp=.25,vib=5.5,att=.06,rel=.2):
    t=T(d); p=np.linspace(0,1,len(t)); f=f0+(f1-f0)*p; f=f*(1+.012*np.sin(2*np.pi*vib*t+R.random()*6)+.02*lp(nz(d),9)*9)
    ph=np.cumsum(f)/SR*2*np.pi; g=(((ph/(2*np.pi))%1)-.5)*2; g=lp(g,2600)+rasp*g*(R.standard_normal(len(t))*.5); g+=br*nz(d)
    y=sum(a*bp(g,c*.88,c*1.13) for c,a in form); e=np.minimum(1,t/att)*np.minimum(1,(d-t)/rel); return y*np.clip(e,0,1)
A=[(760,1),(1180,.7),(2550,.28),(3400,.12)];O=[(500,1),(880,.75),(2500,.2),(3300,.08)];E=[(560,1),(1750,.6),(2500,.35),(3500,.14)]
def crowd(d,n,f=(105,190),form=A,rise=.12,spread=.35,fall=.85,att=.12):
    m=Mix(d+.1)
    for i in range(n):
        s=R.random()*spread; dd=(d-s)*R.uniform(.55,1); b=R.uniform(*f); k=R.uniform(.92,1.12); fm=[(c*k,a) for c,a in form]
        m.add(voice(dd,b*(1-rise),b*R.uniform(fall,1.05),fm,att=att*R.uniform(.6,1.6),rel=dd*.35,rasp=R.uniform(.2,.6)),s,R.uniform(.3,1)/np.sqrt(n),R.uniform(-.95,.95))
    return m.x
# ---- brass: bright when loud, slow lip slide into the note
def brass(d,f,amp=1,bright=1.,att=.07,vib=.004,slide=.05,n=14):
    t=T(d); e=np.minimum(1,t/att)*np.minimum(1,np.maximum(0,(d-t))/.12); e=e*(.82+.18*np.exp(-t*5)); fr=f*(1-slide*np.exp(-t*28))*(1+vib*np.sin(2*np.pi*5.2*t)*np.minimum(1,t/.5)); ph=2*np.pi*np.cumsum(fr)/SR; y=np.zeros(len(t))
    for k in range(1,n+1):
        if f*k>9000: break
        y+=np.sin(k*ph+R.random())*e**(1+.32*(k-1)/bright)*k**(-.75/bright)*(1.25 if 300<f*k<1500 else 1)
    return (y+.03*bp(nz(d),f*2,min(f*8,9000))*e)*amp
def section(d,f,n=3,det=.004,**k):
    m=Mix(d+.05)
    for i in range(n): m.add(brass(d,f*(1+R.uniform(-det,det)),**k),R.random()*.018,1/n,(i/(max(1,n-1))*2-1)*.5)
    return m.x
# ---- drums
def drum(f=62,d=1.1,hit=1.,skin=.5,dec=5.5):
    t=T(d); fr=f*(1+.9*np.exp(-t*38)); y=np.sin(2*np.pi*np.cumsum(fr)/SR)*np.exp(-t*dec)
    for r,a,k in((1.59,.42,9),(2.14,.28,13),(2.65,.16,18),(3.5,.1,24)): y+=a*np.sin(2*np.pi*f*r*t+r)*np.exp(-t*k)
    return y+skin*lp(nz(d),1900)*np.exp(-t*60)*hit+.18*skin*bp(nz(d),250,900)*np.exp(-t*16)
def snare(v=1,d=.22): return (.75*bp(nz(d),900,6500)*ex(d,26)+.8*np.sin(2*np.pi*188*T(d))*ex(d,34)+.4*np.sin(2*np.pi*278*T(d))*ex(d,42)+.4*hp(nz(d),3500)*ex(d,70))*v
cd,cdb=smp('cinematic-hits/cinematic-drum-massive'),smp('cinematic-hits/cinematic-drum-big'); sm=smp('cinematic-hits/cinematic-slam-massive'); th=smp('cinematic-hits/cinematic-thunder-massive'); thb=smp('cinematic-hits/cinematic-thunder-big')
bh=smp('booms-and-bass/boom-hit-strong'); bm=smp('booms-and-bass/boom-hit-medium'); ihd=smp('impacts/impact-deep-hard'); ihh=smp('impacts/impact-heavy-hard'); ihf=smp('impacts/impact-heavy-firm'); imh=smp('impacts/impact-medium-hard'); imf=smp('impacts/impact-medium-firm'); ild=smp('impacts/impact-light-hard'); rum=smp('booms-and-bass/bass-rumble-long'); sub=smp('booms-and-bass/bass-sub-drop-medium')
wh,wm,ws=smp('whooshes/whoosh-slow-hard'),smp('whooshes/whoosh-medium-medium'),smp('whooshes/whoosh-fast-soft'); rw=smp('reverse-whooshes/reverse-whoosh-medium-strong')
def crackle(d,n,lo=700,hi=3800,k=70):
    m=np.zeros(n_(d)+n_(.1))
    for i in range(n):
        q=.015+R.random()*.05; y=bp(nz(q),lo+R.random()*lo,hi)*ex(q,k); s=n_(R.random()**1.5*d); m[s:s+len(y)]+=y*R.uniform(.2,1)
    return m
def shot(d=.9,body=150,br=1.,tail=.5):
    t=T(d); return 1.1*hp(nz(d),1800*br)*np.exp(-t*150)+.9*bp(nz(d),500,3200*br)*np.exp(-t*42)+.9*np.sin(2*np.pi*np.cumsum(body*(1+1.4*np.exp(-t*60)))/SR)*np.exp(-t*22)+tail*lp(nz(d),700)*np.exp(-t*7)
def blast(kind,v):
    m=Mix(3.4); d=3.0; t=T(d)
    m.add(shot(1.2,90,.8,.9),0,1.0); m.add(pitch(bh,1-.07*v),0,1.1); m.add(pitch(th,1.05+.08*v),.02,.55 if kind!='far' else .9); m.add(pitch(sm,.9+.06*v),0,.6 if kind=='boom' else .25)
    m.add(lp(nz(d),260)*np.exp(-t*2.6),0,.9); m.add(bp(nz(d),300,1400)*np.exp(-t*8),0,.6)
    if kind=='boom':
        for p in(-.6,.6,0): m.add(crackle(1.8,26),.18,.35,p)
    return m.x
out={}
def job(f): out[f.__name__]=f; return f
@job
def volley():
    for v in range(2):
        m=Mix(2.6)
        for i in range(26): m.add(shot(.8,R.uniform(120,170),R.uniform(.7,1.2),.35),R.random()**1.5*.42,R.uniform(.25,.8),R.uniform(-.9,.9))
        m.add(thb,.05,.4).add(lp(nz(2),240)*ex(2,2.5),0,.5); save(f'volley{v}',punch(rev(m.x,FIELD,.5),2.2))
@job
def rifle():
    for v in range(3):
        m=Mix(1.2); m.add(shot(.9,165+v*12,1.25,.25),0,1,R.uniform(-.3,.3)).add(hp(nz(.02),3000)*ex(.02,200),0,.8); m.add(lp(nz(.7),1100)*ex(.7,9),.09,.22); save(f'rifle{v}',punch(rev(m.x,FIELD,.35),2),br='64k')
@job
def mg():
    for v in range(2):
        m=Mix(1.5)
        for i in range(7+v*2): m.add(shot(.35,150,1.1,.3),i*.082+R.random()*.006,.9+.1*R.random(),.1)
        save(f'mg{v}',punch(rev(m.x,FIELD,.3),2.2),br='64k')
@job
def cannon():
    for v in range(3): save(f'cannon{v}',punch(rev(blast('cannon',v),FIELD,.4),2.4))
@job
def boom():
    for v in range(3): save(f'boom{v}',punch(rev(blast('boom',v-1),FIELD,.35),2.6))
    save('far',punch(rev(np.stack([lp(blast('far',0)[:,c],420) for c in(0,1)],1),HALL,.6),1.6))
@job
def clash():   # blades and shields: heavy, damped, mid pitched. no ring
    for v in range(5):
        m=Mix(.9); d=.5; t=T(d)
        for h in range(2+v%2):
            s=h*R.uniform(.09,.17); f=R.uniform(310,520); y=sum(a*np.sin(2*np.pi*f*r*(1+R.uniform(-.01,.01))*t+R.random()*6)*np.exp(-t*k) for r,a,k in((1,.6,34),(1.83,.5,46),(2.71,.4,60),(3.9,.22,80))); y+=1.1*bp(nz(d),900,3600)*np.exp(-t*48)+.5*bp(nz(d),1600,5200)*np.exp(-np.maximum(0,t-.02)*26)*np.minimum(1,t/.02)
            m.add(y,s,R.uniform(.6,1),R.uniform(-.5,.5)); m.add(pitch(imf,R.uniform(.9,1.2)),s,.75)
        save(f'clash{v}',punch(rev(m.x,FIELD,.28),2),br='64k')
@job
def shield():
    for v in range(3):
        m=Mix(1.2); m.add(pitch(ihh,1+.1*v),0,1).add(drum(95+8*v,.6,1,.9,12),0,.8).add(crackle(.35,9,400,1800),.02,.5); save(f'shield{v}',punch(rev(m.x,FIELD,.3),2),br='64k')
@job
def hit():
    for v in range(3):
        m=Mix(.9); m.add(pitch(ihd,1.1+.12*v),0,1).add(lp(nz(.2),900)*ex(.2,30),0,.7); save(f'hit{v}',punch(m.x,2),br='64k')
@job
def grunt():
    for v in range(5):
        b=R.uniform(105,165); y=voice(R.uniform(.32,.55),b*1.25,b*.72,[(c*R.uniform(.93,1.08),a) for c,a in (A,O,E)[v%3]],rasp=.7,br=.3,att=.02,rel=.22); m=Mix(.9); m.add(lp(y,3200),0,1); save(f'grunt{v}',rev(m.x,FIELD,.5),.8,br='56k',ch=1)
@job
def bow():
    for v in range(2):
        m=Mix(1.0)
        for i in range(8):
            s=R.random()*.16; p=R.uniform(-.8,.8); m.add(bp(nz(.16),700,3600)*np.exp(-((T(.16)-.05)/.035)**2),s,.5,p); m.add(np.sin(2*np.pi*R.uniform(120,170)*T(.12))*ex(.12,32),s,.6,p)
        m.add(ws,.04,.35); save(f'bow{v}',rev(m.x,FIELD,.3),br='64k')
@job
def arrows():
    for v in range(2):
        m=Mix(2.2); d=1.5; t=T(d)
        for i in range(14):
            f=R.uniform(1300,2600); y=bp(nz(d),f*.8,f*1.35)*np.exp(-((t-R.uniform(.45,.9))/.22)**2); m.add(y,0,.5,R.uniform(-1,1))
        m.add(wm,.2,.6); save(f'arrows{v}',rev(m.x,FIELD,.25),br='64k')
@job
def thunk():
    for v in range(2):
        m=Mix(1.0)
        for i in range(9): s=R.random()**1.3*.4; p=R.uniform(-.8,.8); m.add(pitch(ild,R.uniform(.8,1.3)),s,.6,p).add(drum(R.uniform(150,220),.16,1,.6,40),s,.5,p)
        save(f'thunk{v}',punch(m.x,1.6),br='64k')
@job
def engine():
    m=Mix(2.2); d=.5; t=T(d); cr=np.sin(2*np.pi*np.cumsum(60+60*t)/SR); cr=bp(np.sign(cr)*np.abs(cr)**.3*(1+.5*nz(d)),200,1500)*np.minimum(1,t/.1); m.add(cr,0,.4); m.add(ihh,.5,1).add(drum(70,.9,1,.8,7),.5,1).add(pitch(wh,1.15),.46,.8); save('engine',punch(rev(m.x,FIELD,.3),2))
@job
def hooves():
    m=Mix(3.4)
    for h in range(9):
        o=R.random()*.3; p=R.uniform(-.9,.9); per=R.uniform(.36,.42)
        for i in range(8):
            for j,(q,a) in enumerate(((0,.8),(.085,.7),(.17,1))): m.add(pitch(imf if j<2 else ihf,R.uniform(.85,1.25)),o+i*per+q+R.random()*.012,a*.32*min(1,(i+1)/2.5),p)
    m.add(lp(nz(3.2),160)*np.sin(np.pi*T(3.2)/3.2),0,.9); save('hooves',punch(m.x,1.8))
def sv(name,x,w=.45,h=HALL,**k): save(name,punch(rev(x,h,w),1.5),fade=.3,**k)
@job
def horns():
    m=Mix(4.2)   # Roman cornu: bare fifths, hard attack
    for s,d,f in((0,.34,146.8),(.36,.34,146.8),(.72,.5,220),(1.2,1.9,293.7)): m.add(section(d,f,3,bright=1.35,att=.03),s,.8); m.add(section(d,f/2,2,bright=1),s,.5)
    m.add(cd,1.2,.8); sv('horn_rome',m.x)
    m=Mix(5)     # Knights: long bull horn swelling over a low one
    m.add(section(2.0,98,3,.006,bright=.8,att=.35,slide=.12),0,.9).add(section(2.6,130.8,3,.006,bright=1.0,att=.3,slide=.16),1.5,1).add(section(2.6,65.4,2,bright=.8,att=.5),1.5,.7).add(cd,1.5,.7); sv('horn_med',m.x,.55)
    m=Mix(3.6)   # French cavalry style call of our own
    for s,d,f in((0,.13,392),(.15,.13,392),(.3,.13,392),(.45,.3,523.3),(.78,.13,392),(.93,.13,523.3),(1.08,.13,659.3),(1.23,1.2,784)): m.add(section(d+.04,f,2,.003,bright=1.25,att=.018,slide=.02),s,.8)
    sv('horn_nap',m.x,.35)
    m=Mix(3.4); d=1.25; t=T(d); f=2350+120*np.sign(np.sin(2*np.pi*34*t)); w=np.sin(2*np.pi*np.cumsum(f)/SR)+.4*bp(nz(d),1800,3000); w*=np.minimum(1,t/.03)*np.minimum(1,(d-t)/.1); m.add(lp(w,3800),0,.22).add(lp(w,3800)[:n_(.5)],1.45,.2); m.add(crowd(1.8,26,(120,200),A),.5,.9); m.add(cd,0,.5); sv('horn_ww',m.x,.3)
@job
def drums():
    def pat(name,bars,f,tail=1.2,sn=0,w=.35):
        L=max(p[0] for p in bars); m=Mix(L+tail)
        for s,v,k in bars:
            if k=='b': m.add(pitch(cdb,1.0),s,.8*v).add(drum(f,1.1,1,.7),s,.9*v,-.2)
            elif k=='t': m.add(drum(f*1.7,.6,1,.9,9),s,.6*v,.35)
            else: m.add(snare(v),s,.75,R.uniform(-.25,.25))
        sv(name,m.x,w,FIELD)
    q=.46; pat('drum_rome',[(i*q,1 if i%4==0 else .7,'b') for i in range(8)]+[(i*q+q/2,.6,'t') for i in(1,3,5,6,7)],58)
    q=.5; pat('drum_med',[(i*q,1,'b') for i in(0,1.5,2,4,5.5,6,7)]+[(i*q,.8,'t') for i in(.5,1,2.5,3,3.5,4.5,5,6.5,7.5,7.75)],50)
    q=.25; pat('drum_nap',[(i*q+j*q/3,.9 if j==0 else .35+.2*(i%4==3),'s') for i in range(15) for j in range(3 if i%2 else 1)]+[(0,.8,'b'),(1,.6,'b'),(2,.8,'b'),(3,.7,'b'),(3.5,.9,'b')],70)
    q=.21; pat('drum_ww',[(i*q+j*q/4,.95 if j==0 else .38,'s') for i in range(16) for j in range(4 if i%4>1 else 1)]+[(i*q*4,1,'b') for i in range(4)],54)
@job
def cries():
    sv('cheer0',crowd(3.2,60,(130,240),A,-.05,.8,.8,.2),.3); sv('cheer1',Mix(3.6).add(crowd(1.0,50,(120,200),A,.1,.12),0,1).add(crowd(1.0,50,(120,200),A,.1,.12),1.05,1.05).add(crowd(1.4,55,(130,230),A,.1,.14),2.1,1.15).x,.3)
    for v in range(2): sv(f'charge{v}',Mix(3.3).add(crowd(2.9,56,(120,210),[A,E][v],.22,.5,.9,.3),0,1).x,.3)
    sv('rout',crowd(2.2,26,(150,260),O,-.2,1.0,.6,.1),.35)
@job
def collapse():
    m=Mix(5); m.add(sm,0,1.1).add(cd,0,.8).add(th,.05,.9).add(bh,0,1).add(rum,.1,.6).add(sub,.05,.6)
    for p in(-.7,0,.7): m.add(crackle(3,60,200,1800,40),.15,.9,p).add(crackle(2.4,30,700,3800),.3,.35,-p)
    for i in range(9): m.add(pitch(ihh,R.uniform(.7,1.1)),.3+R.random()*2,.45,R.uniform(-.8,.8))
    save('collapse',punch(rev(m.x,FIELD,.4),2.2),fade=.5)
@job
def banner():
    def flap(d,n):
        m=Mix(d)
        for i in range(n): s=i*R.uniform(.1,.15); m.add(bp(nz(.16),180,2200)*np.exp(-((T(.16)-.045)/.028)**2),s,R.uniform(.5,1)*(1-.5*i/n),R.uniform(-.5,.5))
        return m.x
    m=Mix(6.2); m.add(rw,0,.55).add(wh,.35,.9).add(flap(2.6,17),.62,1.1).add(ihh,.6,.9).add(cd,.62,1).add(crowd(3.6,60,(125,230),A,.05,.6,.85,.25),1.05,.95)
    for f,g in((73.4,.5),(110,.5),(146.8,.6),(220,.5),(293.7,.45)): m.add(section(3.1,f,2,.005,bright=.95,att=.55,slide=.03),.62,g*.75)
    m.add(section(1.7,440,2,bright=1.1,att=.2),2.0,.28).add(cdb,2.0,.7); sv('banner',m.x,.45)
def fan(name,seq,ch,drums,L):
    m=Mix(L)
    for s,d,f in seq: m.add(section(d,f,3,.004,bright=1.2,att=.025,slide=.02),s,.62); m.add(section(d,f/2,2,bright=1),s,.3)
    for s,d,fs in ch:
        for f in fs: m.add(section(d,f,2,.005,bright=.9,att=.09,slide=.015),s,.3)
    for s,g in drums: m.add(cd if g>.8 else cdb,s,g).add(drum(55,1.2),s,.5*g)
    return m
@job
def stings():
    D3,F3,A3,Bb3,C4,D4,E4,Fs4,G4,A4,B4,C5,D5=146.8,174.6,220,233.1,261.6,293.7,329.6,370,392,440,493.9,523.3,587.3; G3=196
    m=fan('r',[(0,.22,D4),(.24,.22,D4),(.48,.6,A4),(1.1,.22,G4),(1.34,.22,A4),(1.58,2.2,D5)],[(0,1,(D3,A3)),(1.1,.46,(C4/2,G3)),(1.58,2.4,(D3,A3,D4,Fs4))],[(0,.9),(.48,.6),(1.1,.6),(1.58,1)],5); m.add(crowd(2.6,50,(130,230),A,0,.5,.85,.2),1.7,.6); sv('win_rome',m.x)
    m=fan('m',[(0,.5,D4),(.5,.25,E4),(.75,.5,Fs4),(1.25,.25,G4),(1.5,.7,A4),(2.2,2.2,D5)],[(0,1.2,(D3,A3,D4)),(1.25,.9,(G3,B4/2,D4)),(2.2,2.4,(D3,A3,D4,Fs4))],[(0,.9),(.75,.6),(1.5,.7),(2.2,1)],5.4); m.add(crowd(2.6,50,(130,230),A,0,.5,.85,.2),2.3,.6); sv('win_med',m.x)
    m=fan('n',[(0,.14,G4),(.16,.14,G4),(.32,.3,C5),(.64,.14,G4),(.8,.14,C5),(.96,.5,E4*2),(1.5,2,G4*2)],[(.32,.6,(C4,E4,G4)),(.96,.5,(C4,E4,G4)),(1.5,2.2,(C4/2,G3,C4,E4))],[(.32,.7),(.96,.7),(1.5,1)],4.6)
    for i in range(22): m.add(snare(.3+.6*i/22),i*.068,.4)
    m.add(crowd(2.4,45,(130,230),A,0,.5,.85,.2),1.6,.55); sv('win_nap',m.x)
    m=fan('w',[(0,.5,C4),(.5,.25,F3*2),(.75,.8,A4),(1.55,.25,G4),(1.8,2.4,C5)],[(0,.75,(F3,A3,C4)),(.75,.8,(D3,A3,D4)),(1.55,.25,(G3,Bb3,D4)),(1.8,2.6,(F3,A3,C4,A4))],[(0,.9),(.75,.7),(1.8,1)],5)
    for i in range(24): m.add(snare(.25+.5*i/24),i*.075,.35)
    sv('win_ww',m.x)
    m=fan('l',[(0,.9,D4),(.9,.9,C4),(1.8,2.4,A3)],[(0,.9,(D3,F3,A3)),(.9,.9,(C4/2,G3,E4/2)),(1.8,2.6,(A3/2,E4/2,A3))],[(0,.8),(1.8,.9)],5); m.add(rum,1.8,.4); sv('lose',m.x,.6)
@job
def ui():
    c=smp('interface/click-button-firm'); s=smp('interface/click-snap-medium'); l=smp('interface/click-latch-medium'); tg=smp('interface/click-tap-firm'); hv=smp('interface/click-hover-soft')
    save('ui_tap',Mix(.4).add(tg,0,1).add(drum(160,.12,1,.4,45),0,.35).x,.8,br='48k',ch=1); save('ui_go',Mix(1.3).add(l,0,.9).add(pitch(cdb,1.25),.01,.8).add(wm,0,.4).x,.9,br='56k'); save('ui_back',Mix(.4).add(pitch(s,.8),0,1).x,.7,br='48k',ch=1)
    for v in range(3): save(f'place{v}',punch(Mix(.6).add(pitch(imf,1.0+.1*v),0,1).add(bp(nz(.2),200,1400)*ex(.2,22),.01,.4).add(s,0,.25).x,1.6),.8,br='48k',ch=1)
    m=Mix(1.0); m.add(drum(196,.5,1,.3,14),0,.7).add(drum(262,.6,1,.3,12),.13,.8).add(tg,0,.4); save('ui_star',rev(m.x,FIELD,.3),.8,br='56k')
    m=Mix(.9); m.add(drum(110,.6,1,.6,9),0,.9).add(drum(110,.6,1,.6,9),.2,.9); save('alert',rev(m.x,FIELD,.25),.8,br='56k')
@job
def beds():
    def loop(x,f=1.0): k=n_(f); a=x[:-k].copy(); w=np.linspace(0,1,k)[:,None]; a[:k]=a[:k]*np.sqrt(w)+x[-k:]*np.sqrt(1-w); return a
    d=11; t=T(d); m=Mix(d)
    for i in range(34): m.add(voice(R.uniform(.5,1.4),R.uniform(110,190),R.uniform(100,200),[A,O,E][i%3],rasp=.5),R.random()*(d-1.5),.12,R.uniform(-1,1))
    for i in range(46): s=R.random()*(d-.6); m.add(pitch(imf,R.uniform(.8,1.3)),s,.22,R.uniform(-1,1)).add(bp(nz(.2),700,2600)*ex(.2,40),s,.16,R.uniform(-1,1))
    m.add(lp(nz(d),240),0,.6).add(bp(nz(d),350,1100)*(1+.4*np.sin(t*1.7)),0,.12); x=np.stack([lp(m.x[:,c],2400) for c in(0,1)],1); y=loop(rev(x,FIELD,.6)[:n_(d)]); e=.6
    subprocess.run(['true']); y*=.8/np.abs(y).max(); raw('bed_fight',y)
    d=13; t=T(d); m=Mix(d); m.add(bp(nz(d),180,700)*(1+.6*np.sin(t*.55)),0,.35,-.4).add(bp(nz(d),160,620)*(1+.6*np.sin(t*.43+2)),0,.35,.4)
    for b in range(15):
        s=R.random()*(d-1.6); f=R.uniform(2300,3900); p=R.uniform(-.9,.9); g=R.uniform(.02,.06)
        for k in range(R.integers(2,6)): q=R.uniform(.05,.1); tt=T(q); m.add(np.sin(2*np.pi*np.cumsum(f*(1+R.uniform(-.2,.2)*tt/q))/SR)*np.sin(np.pi*tt/q)**2,s+k*R.uniform(.11,.16),g,p)
    raw('bed_field',loop(m.x)*.8/np.abs(m.x).max())
    d=13; t=T(d); m=Mix(d)
    for p,o in((-.6,0),(.6,1.7)): m.add(bp(nz(d),220,900)*(1+.75*np.sin(t*.48+o))**2,0,.4,p).add(bp(nz(d),900,1500)*(1+.8*np.sin(t*.9+o))**2,0,.06,p)
    raw('bed_wind',loop(m.x)*.8/np.abs(m.x).max())
    d=13; t=T(d); m=Mix(d)
    for i,o in enumerate((0,4.2,8.1)): w=np.clip(np.sin((t-o)*2*np.pi/6.5),0,1)**2; m.add(bp(nz(d),200,2200)*w,0,.5,(-.5,.5,0)[i])
    m.add(lp(nz(d),300),0,.3); raw('bed_sea',loop(m.x)*.8/np.abs(m.x).max())
def raw(name,x): subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','64k','out/'+name+'.mp3'],input=x.astype(np.float32).tobytes())
for k in(sys.argv[1:] or out): out[k](); print(k,flush=True)
