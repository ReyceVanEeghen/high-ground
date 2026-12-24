# The samurai campaign's score and signals. Our own compositions and synthesis. python3 tools/sound/japan.py <repo/sound>
# koto and shamisen are plucked strings, shakuhachi is breath and a bending tone, taiko are struck skins, the war call is a conch.
import os, sys
src=open(os.path.join(os.path.dirname(__file__),'music.py')).read().split('# ---- Rome')[0]
ROOT=sys.argv[1]; sys.argv=['x',ROOT+'/music']; exec(src); R=np.random.default_rng(77)
def koto(m,d=2.2,v=1,bend=0):
    f=hz(m); N=int(SR/f-.5); b=np.zeros(n_(d)); ex=lp(R.standard_normal(N),6500); ex-=np.roll(ex,max(1,N//7))*.8; b[:N]=ex; a=np.zeros(N+2); a[0]=1; a[N]=-.4982; a[N+1]=-.4982; y=lfilter([1],a,b); y=y-lfilter([.02],[1,-.98],y)
    body=bp(y,180,420)*.5+bp(y,700,1500)*.35; y=y*.8+body
    if bend:      # press the string behind the bridge: the note rises after the pluck
        t=T(d); w=np.cumsum(1+(2**(bend/12)-1)*ss_(t,.16,.30)); y=np.interp(np.minimum(w,len(y)-1),np.arange(len(y)),y)
    return y/(np.abs(y).max()+1e-9)*v*env(d,.001,.25)
def ss_(t,a,b): x=np.clip((t-a)/(b-a),0,1); return x*x*(3-2*x)
def sham(m,d=.55,v=1):   # shamisen: short, skin body, the slap of the plectrum
    y=koto(m,d,1)*np.exp(-T(d)*6); s=bp(nz(d),500,2600)*np.exp(-T(d)*70)*.35+np.sin(2*np.pi*230*T(d))*np.exp(-T(d)*42)*.4; return (y+s)*v
def shaku(m,d,v=1,slide=-1.2,deep=1):
    t=T(d); vib=np.clip((t-.45)/.8,0,1); g=slide*np.exp(-t*9); f=hz(m)*2**((g+deep*.32*vib*np.sin(2*np.pi*(4.3+.5*np.sin(t*.7))*t))/12); ph=2*np.pi*np.cumsum(f)/SR; am=1+.22*vib*np.sin(2*np.pi*4.3*t+1)
    br=bp(nz(d),hz(m)*.95,min(hz(m)*2.6,9000))*(.10+.32*np.exp(-t*7)); y=np.sin(ph)+.42*np.sin(2*ph+.3)+.16*np.sin(3*ph)+.05*np.sin(4*ph); return (y*am*.5+br)*env(d,.07,min(.35,d*.4))*v
def taiko(f=58,d=1.9,v=1): 
    t=T(d); y=drum(f,d,1,.55,3.4); return (y+.5*np.sin(2*np.pi*f*.5*t)*np.exp(-t*4)+.35*lp(nz(d),520)*np.exp(-t*22))*v
def shime(v=1,f=300): d=.3; t=T(d); return (np.sin(2*np.pi*np.cumsum(f*(1+.25*np.exp(-t*60)))/SR)*np.exp(-t*24)+.5*bp(nz(d),700,3800)*np.exp(-t*60))*v
def rim(v=1): d=.16; t=T(d); return (bp(nz(d),700,2100)*np.exp(-t*70)+.5*np.sin(2*np.pi*520*t)*np.exp(-t*55))*v
def conch(d,f=233,v=1,rise=.5):
    t=T(d); g=f*2**((-3.5*np.exp(-t*8)+rise*ss_(t,d*.25,d*.7)-2.*ss_(t,d-.45,d))/12)*(1+.008*np.sin(2*np.pi*5.4*t)*np.clip(t-.5,0,1)); ph=2*np.pi*np.cumsum(g)/SR; e=env(d,.14,.4); y=0
    for k,a in((1,1),(2,.62),(3,.40),(4,.20),(5,.11),(6,.06)): y=y+a*np.sin(k*ph+k*.7)*e**(1+.3*k)
    return (y+bp(nz(d),g[0]*.8,1500)*.10*e)*v*.5
# ---- a garden at dusk: koto figures, a lone shakuhachi, one deep drum far off. In scale on D: D Eb G A Bb
def calm_jp():
    q=60/63; bar=4*q; L=14*bar; m=Mix(L+5); ch=[[38,57,62,63],[38,55,62,67],[43,58,62,67],[45,57,63,69],[38,57,62,69],[46,58,65,70],[43,55,63,67]]*2
    for b,c in enumerate(ch): m.add(strings(c[0]+12,bar*1.15,.9,1.4,650),b*bar,.34); [m.add(strings(p,bar*1.12,1.1,1.5,1150),b*bar,.13,(-.5,0,.5)[i]) for i,p in enumerate(c[1:])]
    figs=[((0,62,0),(.5,69,0),(1,70,0),(1.5,69,0),(2,67,0),(3,63,1)),((0,67,0),(.75,63,0),(1,62,0),(2.5,57,0),(2.75,58,0),(3,62,0)),((0,55,0),(.5,62,0),(1,67,0),(1.5,70,0),(1.75,69,0),(2,67,0),(3.5,63,0)),((0,69,1),(1.5,67,0),(2,63,0),(2.5,62,0),(3,58,0),(3.25,57,0))]
    for b in range(14):
        for t,p,bd in figs[b%4 if b<7 else(b+1)%4]: m.add(koto(p,2.8,R.uniform(.7,1),bd),b*bar+t*q+R.uniform(0,.012),.52,-.28)
        if b%2==0:   # a falling run of the thumb
            for i,p in enumerate((81,79,75,74,70,69,67)): m.add(koto(p,1.7,.34+.03*i),b*bar+3.35*q+i*.066,.4,.35-i*.08)
        m.add(taiko(44,2.4,.8),b*bar,.34)
        if b%4==3: m.add(taiko(44,2.2,.5),b*bar+3*q,.34); m.add(taiko(44,2.2,.65),b*bar+3.5*q,.34)
    tune=[(None,8),(74,3),(75,.5),(74,.5),(70,2),(69,2),(67,3),(None,1),(69,1),(70,1),(74,2),(79,2.5),(75,.75),(74,.75),(74,4),(None,4),(81,3),(79,1),(75,1.5),(74,.5),(70,2),(69,1),(67,1),(69,4)]; t=0
    for p,b in tune:
        if p: m.add(shaku(p,b*q*1.02,1,-1.6 if b>1.5 else -.5),t,.34,.22)
        t+=b*q
    save('calm_jp',m,L,.5,-20)
# ---- the drums of the field: big taiko, tight shime, shamisen on the off beats, the conch over the top
def war_jp():
    q=60/108; bar=4*q; L=16*bar; m=Mix(L+4); ro=[50,50,51,50,46,50,43,45]*2
    big=[((0,1),(1.5,.8),(2,.95),(3,.7),(3.5,.8)),((0,1),(.75,.6),(1.5,.85),(2.5,.9),(3,.75),(3.25,.6),(3.5,.9))]
    for b in range(16):
        for t,v in big[1 if b%4==3 else b%2*0]: m.add(taiko(50,1.6,v),b*bar+t*q,.95,-.1); m.add(taiko(76,1.,v*.7),b*bar+t*q+.012,.4,.35)
        if b%8==7:
            for i in range(16): m.add(taiko(62,.8,.35+.65*i/16),b*bar+i*q/4,.6,R.uniform(-.4,.4))
        for i in range(16):
            v=(.8,.25,.45,.3)[i%4]*(1.15 if i in(6,14) else 1); m.add(shime(v,300+R.uniform(-6,6)),b*bar+i*q/4+R.uniform(0,.004),.26,.32)
            if i%8==4: m.add(rim(.9),b*bar+i*q/4,.4,-.4)
        r=ro[b]
        for i in range(8): m.add(spic(r-12,.24,1 if i%4==0 else .6),b*bar+i*q/2,.75,-.25)
        for i,p in enumerate((0,12,7,12,1 if r==50 else 0,12,7,5)): m.add(sham(r+p,.5,1 if i%2 else .7),b*bar+i*q/2+(0 if i%2==0 else .01),.42,.22)
        if b>=8: m.add(strings(r+12,bar*1.05,.12,.4,1900),b*bar,.42,-.35); m.add(strings(r+19,bar*1.05,.12,.4,1900),b*bar,.3,.35)
    tune=[(74,3),(75,1),(74,1.5),(70,.5),(69,2),(67,1),(69,1),(70,1),(74,1),(69,4),(79,3),(75,1),(74,2),(70,1),(69,1),(67,2),(63,1),(62,1),(62,4)]; t=0
    for p,b in tune: m.add(shaku(p,b*q,1.,-1.),t,.34,.15); m.add(horns(p-12,b*q*.98,a=.05,bright=.9),t+8*bar,.40,-.1); m.add(shaku(p+(0 if p>76 else 12),b*q,.8,-1.),t+8*bar,.16,.3); t+=b*q
    for t,d in((0,3.2),(8*bar,3.4)): m.add(conch(d,233,1),t,.30,-.3)
    save('war_jp',m,L,.3,-19)
def out(name,m,wet,peak=.86,fade=.3):
    x=m.x; w=np.stack([fftconvolve(x[:,c],HALL[:,c])[:len(x)] for c in(0,1)],1); y=x+w*wet; k=n_(fade); y[-k:]*=np.linspace(1,0,k)[:,None]; y=np.tanh(y/np.abs(y).max()*1.5); y*=peak/np.abs(y).max()
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','80k',f'{ROOT}/{name}.mp3'],input=y.astype(np.float32).tobytes())
def smp(n):
    r=subprocess.run(['ffmpeg','-v','error','-i',f'{ROOT}/{n}.mp3','-f','f32le','-ar',str(SR),'-ac','1','-'],capture_output=True).stdout; return np.frombuffer(r,np.float32).astype(float)
def signals():
    m=Mix(4.6); m.add(conch(1.25,220,1,.3),0,.8,-.2); m.add(conch(2.7,247,1,.9),1.2,1,.1); m.add(conch(2.4,165,.8,.6),1.35,.5,.3); m.add(taiko(48,1.9,1),1.2,.5); out('horn_jp',m,.5)
    m=Mix(5.2); s=0; per=.52
    for i in range(14): m.add(taiko(50,1.7,.5+.5*i/14),s,.9,-.12); m.add(taiko(76,1.1,.3+.4*i/14),s+.01,.4,.3); s+=per; per=max(.10,per*.80)
    m.add(taiko(46,2.2,1.15),s+.22,1.1); m.add(taiko(50,2.,1),s+.225,.6,.2); out('drum_jp',m,.3)
    m=Mix(6.2)
    for t,v in((0,1),(.42,.7),(.63,.7),(.84,1),(1.5,1.1)): m.add(taiko(52,1.9,v),t,.8)
    for i,p in enumerate((62,67,69,74,75,79,81,86)): m.add(koto(p,2.6,.8),.84+i*.075,.5,-.4+i*.1)
    for p in(50,57,62,69): m.add(horns(p,3.4,a=.12,bright=.95),1.5,.38,(p-60)/16); m.add(strings(p,3.6,.15,1.2,2200),1.5,.4,(60-p)/16)
    for t,p,d in((0,69,.4),(.42,70,.4),(.84,74,.6),(1.5,79,.7),(2.2,81,2.6)): m.add(shaku(p,d,1,-.8),t,.34,.2); m.add(horns(p-12,d,a=.05,bright=1.),t,.34)
    c=smp('cheer0'); m.add(c,1.75,.42); out('win_jp',m,.4)
calm_jp(); war_jp(); signals(); print(json.dumps(LEN))
