# High Ground score. Our own compositions and our own synthesis: no samples, nothing borrowed. python3 tools/sound/music.py <outdir>
# Two loops per era: calm_<era> for the map and deployment, war_<era> under the fighting. Each file is one loop plus its first 0.7 s again,
# so the player can cross-fade exactly on the beat. Lengths in seconds are printed; hg-moments.js needs them.
import numpy as np, subprocess, sys, json, os
from scipy.signal import butter, sosfilt, fftconvolve, lfilter
SR=44100; R=np.random.default_rng(11); OUT=sys.argv[1]
n_=lambda d:int(SR*d); T=lambda d:np.arange(n_(d))/SR; hz=lambda m:440*2**((m-69)/12); nz=lambda d:R.standard_normal(n_(d))
def filt(x,f,k,o=2): return sosfilt(butter(o,np.array(f)/(SR/2),k,output='sos'),x)
lp=lambda x,f:filt(x,f,'low'); hp=lambda x,f:filt(x,f,'high'); bp=lambda x,a,b:filt(x,[a,min(b,SR*.49)],'band')
class Mix:
    def __init__(s,d): s.x=np.zeros((n_(d),2))
    def add(s,y,t,g=1,pan=0):
        i=n_(t); a=(pan+1)*np.pi/4; m=min(len(y),len(s.x)-i)
        if m>0: s.x[i:i+m,0]+=y[:m]*np.cos(a)*1.3*g; s.x[i:i+m,1]+=y[:m]*np.sin(a)*1.3*g
def ir(sec,b):
    n=n_(sec); t=np.arange(n)/SR; h=np.stack([lp(R.standard_normal(n)*np.exp(-t*6/sec)*np.minimum(1,t/.02),b) for _ in(0,1)],1); return h/np.sqrt((h**2).sum(0)).max()
HALL=ir(3.2,4200)
def env(d,a,r): t=T(d); return np.clip(np.minimum(1,t/a)*np.minimum(1,(d-t)/r),0,1)
def strings(m,d,a=.5,r=.9,bright=1700,n=6):   # a section: detuned bowed saws, each with its own vibrato
    t=T(d); y=np.zeros(len(t)); f=hz(m)
    for i in range(n):
        ph=2*np.pi*np.cumsum(f*(1+R.uniform(-.0035,.0035))*(1+.003*np.sin(2*np.pi*R.uniform(4.6,5.8)*t+R.random()*6)*np.minimum(1,t/.6)))/SR+R.random()*6
        for k in range(1,int(min(18,5200/f))+1): y+=np.sin(k*ph)/k**1.15
    y=lp(y,bright)+.02*bp(nz(d),f*2,min(f*9,9000)); return y*env(d,a,r)/n
def spic(m,d=.22,v=1): t=T(d); return strings(m,d,.008,.1,2600,3)*np.exp(-t*7)*v
def brass(m,d,a=.09,bright=1.,v=1):
    t=T(d); e=env(d,a,.25)*(.85+.15*np.exp(-t*4)); f=hz(m); ph=2*np.pi*np.cumsum(f*(1-.03*np.exp(-t*24))*(1+.003*np.sin(2*np.pi*5*t)*np.minimum(1,t/.7)))/SR; y=0
    for k in range(1,13):
        if f*k<8000: y=y+np.sin(k*ph+k)*e**(1+.35*(k-1)/bright)*k**(-.95/bright)
    return y*v*.5
def horns(m,d,**k): return sum(brass(m+R.uniform(-.06,.06),d,**k) for _ in range(3))/3
def flute(m,d,v=1):
    t=T(d); f=hz(m)*(1+.005*np.sin(2*np.pi*5.1*t)*np.clip((t-.18)/.4,0,1)); ph=2*np.pi*np.cumsum(f)/SR; return (np.sin(ph)+.32*np.sin(2*ph)+.12*np.sin(3*ph)+.05*bp(nz(d),hz(m)*.9,min(hz(m)*3,9000)))*env(d,.045,.09)*v*.55
def lute(m,d=1.6,v=1):   # plucked gut string
    f=hz(m); N=int(SR/f-.5); b=np.zeros(n_(d)); b[:N]=lp(R.standard_normal(N),3800); a=np.zeros(N+2); a[0]=1; a[N]=-.4975; a[N+1]=-.4975; y=lfilter([1],a,b); y=y-lfilter([.02],[1,-.98],y); return y/(np.abs(y).max()+1e-9)*v*env(d,.001,.2)
def choir(m,d,a=.9):
    t=T(d); y=np.zeros(len(t))
    for i in range(7):
        f=hz(m+R.uniform(-.12,.12))*(1+.006*np.sin(2*np.pi*R.uniform(4.8,5.9)*t+R.random()*6)); ph=np.cumsum(f)/SR+R.random(); y+=lp(((ph%1)-.5)*2,3000)
    y=sum(g*bp(y,c*.86,c*1.16) for c,g in((430,1),(820,.75),(2500,.16),(3300,.07))); return y*env(d,a,1.)/4
def drum(f=62,d=1.1,v=1,skin=.5,dec=5.5):
    t=T(d); y=np.sin(2*np.pi*np.cumsum(f*(1+.9*np.exp(-t*38)))/SR)*np.exp(-t*dec)
    for r,a,k in((1.59,.42,9),(2.14,.28,13),(2.65,.16,18)): y+=a*np.sin(2*np.pi*f*r*t+r)*np.exp(-t*k)
    return (y+skin*lp(nz(d),1700)*np.exp(-t*55)+.15*skin*bp(nz(d),250,900)*np.exp(-t*15))*v
def snare(v=1,d=.2): t=T(d); return (.7*bp(nz(d),900,6000)*np.exp(-t*27)+.7*np.sin(2*np.pi*190*t)*np.exp(-t*36)+.3*hp(nz(d),3500)*np.exp(-t*70))*v
def save(name,m,L,wet,lufs):
    x=m.x; w=np.stack([fftconvolve(x[:,c],HALL[:,c]) for c in(0,1)],1); y=np.zeros_like(w); y[:len(x)]=x; y+=w*wet; n=n_(L)
    while len(y)>n: k=min(n,len(y)-n); y[:k]+=y[n:n+k]; y=np.concatenate([y[:n],y[2*n:]]) if len(y)>2*n else y[:n]   # the tail rings on into the next pass
    y=np.stack([hp(y[:,c],32) for c in(0,1)],1); y=np.stack([y[:,c]+1.1*hp(y[:,c],1800)-.3*lp(y[:,c],120) for c in(0,1)],1)   # air on top, less mud underneath
    y=np.concatenate([y,y[:n_(.7)]]); y=np.tanh(y/np.abs(y).max()*1.5)/np.tanh(1.5)*.85
    raw=y.astype(np.float32).tobytes(); fm=['-f','f32le','-ar',str(SR),'-ac','2','-i','-']
    t=subprocess.run(['ffmpeg','-hide_banner','-nostats',*fm,'-af','loudnorm=print_format=json','-f','null','-'],input=raw,capture_output=True).stderr.decode(); g=min(lufs-float(t.split('input_i" : "')[1].split('"')[0]),-1.5-20*np.log10(np.abs(y).max()))   # one fixed gain, so the seam stays seamless
    subprocess.run(['ffmpeg','-v','error','-y',*fm,'-af',f'volume={g:.2f}dB','-c:a','libmp3lame','-b:a','80k',f'{OUT}/{name}.mp3'],input=raw); LEN[name]=round(L,4)
LEN={}
def pads(m,ch,bar,g=.5,low=True,**k):
    for i,c in enumerate(ch):
        for j,q in enumerate(c): m.add(strings(q,bar*1.12,**k),i*bar,g*(.8 if j else 1),(-.5+j*.34))
        if low: m.add(strings(c[0]-12,bar*1.12,bright=700),i*bar,g*.8,0)
def line(m,f,notes,q,g,pan=0,t0=0,over=1.02):   # (midi or None, beats)
    t=t0
    for p,b in notes:
        if p: m.add(f(p,b*q*over),t,g,pan)
        t+=b*q
want=sys.argv[2].split(',') if len(sys.argv)>2 else None
def go(name,f):
    if not want or name in want: f()
# ---- Rome: slow, bare fifths, frame drums, a lone horn over the camp
def calm_rome():
    q=60/66; bar=4*q; ch=[[50,57,62],[50,57,65],[48,55,64],[50,57,62],[46,53,62],[48,55,64],[45,52,64],[50,57,62]]*2; L=16*bar; m=Mix(L+4); pads(m,ch,bar,.42,a=.8,r=1.2,bright=1300)
    tune=[(None,4),(62,2),(65,1),(64,1),(60,3),(None,1),(62,4),(None,1),(65,1),(67,1),(69,1),(67,2),(64,2),(61,1.5),(64,.5),(69,2),(62,4)]; line(m,lambda p,d:horns(p,d,a=.16,bright=.7),tune,q,.3,.25)
    tune2=[(None,4),(69,2),(70,1),(69,1),(67,2),(64,2),(65,3),(None,1),(65,1),(62,1),(70,2),(72,1),(67,3),(64,2),(61,2),(62,4)]; line(m,lambda p,d:strings(p,d,.25,.4,2200),tune2,q,.36,-.25,8*bar)
    for b in range(16):
        m.add(drum(52,1.4,.8,.4),b*bar,.5); m.add(drum(52,1.2,.5,.4),b*bar+2.5*q,.45)
        if b%2: [m.add(drum(118,.5,v,.8,11),b*bar+t*q,.3,.4) for t,v in((3,.6),(3.5,.45),(3.75,.7))]
    save('calm_rome',m,L,.42,-20)
def war_rome():
    q=60/100; bar=4*q; L=16*bar; m=Mix(L+4); o=[50,50,53,50,51,50,48,50]
    for b in range(16):
        s=0 if b%8<4 else(3 if b%8<6 else -2)
        for i in range(8): v=1 if i%4==0 else .7; m.add(spic(o[i]-12+s,.26,v),b*bar+i*q/2,.9,-.3); m.add(spic(o[i]+s,.22,v),b*bar+i*q/2,.6,.3)
        for t,v in((0,1),(.75,.6),(1.5,.8),(2,.95),(3,.8),(3.5,.7)): m.add(drum(56,1.1,v,.7),b*bar+t*q,.8,-.15)
        for t,v in((1,.7),(2.5,.6),(2.75,.5),(3.25,.55),(3.75,.7)): m.add(drum(104,.6,v,.9,10),b*bar+t*q,.55,.4)
    for b,n,d in((0,(50,57),3),(3,(48,55),1),(4,(53,60),3),(7,(51,58),1),(8,(50,57,62),3),(11,(48,55,60),1),(12,(53,60,65),2),(14,(51,58,63),1),(15,(45,57,61),1)): [m.add(horns(p,d*bar*.95,a=.07,bright=1.05),b*bar,.34,(p-56)/20) for p in n]
    save('war_rome',m,L,.3,-19)
# ---- Knights: lute in six-eight, monks behind it
def calm_med():
    q=60/138; bar=6*q; ch=[[50,57,62,65],[48,55,60,64],[50,57,62,65],[45,52,57,60],[53,60,65,69],[48,55,60,64],[43,55,59,62],[50,57,62,65]]*2; L=16*bar; m=Mix(L+4)
    for b,c in enumerate(ch):
        for i,k in enumerate((0,2,3,1,3,2)): m.add(lute(c[k]+(12 if i in(2,4) and b%2 else 0),1.9,.9 if i==0 else .6),b*bar+i*q+R.uniform(0,.008),.5,-.25)
        for p in c[:3]: m.add(choir(p,bar*1.15),b*bar,.34 if b>3 else .2,(p-57)/16)
        m.add(strings(c[0]-12,bar*1.1,bright=600),b*bar,.35)
    t=[(None,6),(69,3),(67,2),(64,1),(65,3),(62,3),(64,2),(60,1),(57,3),(65,2),(67,1),(69,3),(67,3),(64,3),(62,2),(59,1),(62,3),(62,6)]; line(m,flute,t,q,.3,.3,4*bar); 
    for b in range(4,16): m.add(drum(74,.9,.5,.5,8),b*bar,.4,.1); m.add(drum(110,.5,.35,.8,12),b*bar+3*q,.35,.35)
    save('calm_med',m,L,.45,-20)
def war_med():
    q=60/220; bar=6*q; L=24*bar; m=Mix(L+4); roots=[50,50,53,48,50,50,46,45]*3
    for b,r in enumerate(roots):
        for i in range(6): v=1 if i in(0,3) else .6; m.add(spic(r-12+(7 if i==2 or i==5 else 0),.24,v),b*bar+i*q,.9,-.25); m.add(spic(r+(12 if i==4 else 0),.2,v),b*bar+i*q,.55,.3)
        for t,v in((0,1),(2,.5),(3,.85),(5,.65)): m.add(drum(50,1.1,v,.7),b*bar+t*q,.85)
        for t,v in((1,.4),(2.5,.5),(4,.55),(5.5,.6)): m.add(drum(112,.5,v,.9,11),b*bar+t*q,.45,.4)
        if b>=8: [m.add(choir(p,bar*1.1,.15),b*bar,.6,(p-60)/18) for p in(r,r+7,r+12)]
    for b,p,d in((8,62,2),(10,65,1),(11,64,1),(12,62,2),(14,58,1),(15,61,1),(16,69,2),(18,72,1),(19,67,1),(20,69,2),(22,65,1),(23,64,1)): m.add(horns(p,d*bar*.96,a=.06,bright=1.),b*bar,.42,.15)
    save('war_med',m,L,.34,-19)
# ---- Napoleonic: fife, field drum, warm strings
def calm_nap():
    q=60/84; bar=4*q; ch=[[43,59,62,67],[42,57,62,66],[40,55,59,67],[48,55,60,64],[43,59,62,67],[45,57,60,64],[50,57,62,66],[43,59,62,67]]*2; L=16*bar; m=Mix(L+4); pads(m,[c[1:] for c in ch],bar,.36,False,a=.45,r=.9,bright=2000)
    for b,c in enumerate(ch): m.add(strings(c[0],bar*1.05,bright=800),b*bar,.5); m.add(lute(c[0]+12,1.2,.5),b*bar,.25); [m.add(lute(p+12,1,.4),b*bar+(1+i)*q,.24,.3) for i,p in enumerate(c[1:])]
    t=[(74,1.5),(76,.5),(79,2),(78,1),(76,1),(74,2),(71,1),(74,1),(76,1.5),(74,.5),(72,3),(None,1),(71,1.5),(72,.5),(74,2),(76,1),(72,1),(69,2),(74,1),(72,1),(71,1),(69,1),(67,4)]; line(m,flute,t,q,.26,.2); line(m,lambda p,d:horns(p,d,a=.1,bright=.75),[(p-12 if p else p,b) for p,b in t],q,.3,-.2,8*bar); line(m,flute,[(p+4 if p in(67,71) else p,b) for p,b in t],q,.13,.4,8*bar)
    for b in range(8,16):
        for i,v in enumerate((.6,0,.3,.3,.5,0,.3,.4,.6,.25,.3,.3,.5,.3,.45,.5)):
            if v: m.add(snare(v*.8),b*bar+i*q/4,.22,.15)
        m.add(drum(68,.8,.7,.5,8),b*bar,.35); m.add(drum(68,.8,.5,.5,8),b*bar+2*q,.35)
    save('calm_nap',m,L,.36,-20)
def war_nap():
    q=60/112; bar=4*q; L=16*bar; m=Mix(L+4); r=[43,43,39,41,43,46,41,38]*2
    for b in range(16):
        for i in range(8): v=1 if i%2==0 else .65; m.add(spic(r[b]+(0 if i%4<3 else 7),.24,v),b*bar+i*q/2,.9,-.25); m.add(spic(r[b]+12+(3 if i%4==1 and r[b]!=38 else 0),.2,v),b*bar+i*q/2,.5,.3)
        pat=(1,.2,.35,.35,.8,.2,.35,.5,1,.2,.35,.35,.8,.45,.6,.7) if b%4<3 else(1,.5,.5,.5,.8,.5,.5,.5,1,.6,.6,.6,.9,.7,.8,.9)
        for i,v in enumerate(pat): m.add(snare(v),b*bar+i*q/4+R.uniform(0,.004),.5,.1)
        for t,v in((0,1),(1,.55),(2,.9),(3,.6)): m.add(drum(64,.9,v,.6,7),b*bar+t*q,.7)
    t=[(67,1.5),(67,.5),(70,2),(67,1),(74,3),(75,1.5),(74,.5),(70,2),(72,1),(69,3),(67,1.5),(67,.5),(74,2),(77,1.5),(74,.5),(70,2),(72,2),(69,1),(65,1),(66,4)]; line(m,lambda p,d:horns(p-12,d,a=.04,bright=1.05),t,q,.5,-.1); line(m,lambda p,d:horns(p,d,a=.04,bright=1.1),t,q,.34,.2,8*bar); line(m,lambda p,d:flute(p+12,d),t,q,.16,.4,8*bar)
    save('war_nap',m,L,.28,-19)
# ---- Valdren: low strings, a far horn, a drum you feel more than hear
def calm_ww():
    q=60/70; bar=4*q; ch=[[48,55,60,63],[44,56,60,63],[51,58,63,67],[46,58,62,65],[48,55,60,63],[44,56,60,63],[41,56,60,65],[43,55,59,62]]*2; L=16*bar; m=Mix(L+4); pads(m,ch,bar,.36,True,a=1.,r=1.4,bright=1500)
    t=[(None,4),(67,3),(65,1),(63,3),(58,1),(62,4),(None,1),(63,1),(65,1),(67,1),(68,3),(67,1),(65,2),(60,2),(62,4)]; line(m,lambda p,d:horns(p,d,a=.2,bright=.65),t,q,.34,.2); line(m,lambda p,d:strings(p+12,d,.3,.5,2600),t,q,.34,-.3,8*bar)
    for b in range(16):
        m.add(drum(44,1.8,.8,.25,3.6),b*bar,.55)
        if b>7:
            for i in range(8): m.add(spic(ch[b][0]-(0 if i%4 else 12),.22,.8 if i%4==0 else .5),b*bar+i*q/2,.35,-.2)
            if b%2: [m.add(snare(.12+.05*i),b*bar+(3+i/6)*q,.4,.2) for i in range(6)]
    save('calm_ww',m,L,.45,-20)
def war_ww():
    q=60/126; bar=4*q; L=16*bar; m=Mix(L+4); r=[48,48,44,46,48,51,44,43]*2
    for b in range(16):
        for i in range(16): v=(1,.45,.6,.45)[i%4]; m.add(spic(r[b]+(0,0,12,0,0,7,12,7)[i%8]-(12 if i%4==0 else 0),.17,v),b*bar+i*q/4,.75,-.3 if i%2 else .1)
        for t,v in((0,1),(1.5,.6),(2,.8),(3.5,.7)): m.add(drum(48,1.2,v,.6,5),b*bar+t*q,.9)
        for i,v in enumerate((0,0,.3,.3,.9,.2,.3,.3,0,.3,.3,.3,.9,.3,.5,.6)): v and m.add(snare(v),b*bar+i*q/4,.4,.15)
    for b,n,d in((0,(48,55,60),2),(2,(44,56,60),1),(3,(46,58,62),1),(4,(48,55,63),1),(5,(51,58,67),1),(6,(44,56,63),1),(7,(43,55,62),1),(8,(60,63,67),2),(10,(56,60,68),1),(11,(58,62,70),1),(12,(60,63,72),1),(13,(58,63,75),1),(14,(56,60,72),1),(15,(55,59,71),1)): [m.add(horns(p,d*bar*.97,a=.12,bright=1.),b*bar,.32,(p-60)/22) for p in n]
    save('war_ww',m,L,.3,-19)
for k,f in list(globals().items()):
    if k.startswith(('calm_','war_')): go(k,f)
print(json.dumps(LEN))
