# two elephant trumpets and a heavy footfall, built from nothing. Own work, CC0.
import numpy as np, subprocess, wave, os
SR=44100; out=os.path.join(os.path.dirname(__file__),'..','..','sound'); r=np.random.RandomState(7)
def save(n,x,peak=.8):
    x=x/np.abs(x).max()*peak; w=wave.open('/tmp/_e.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype('<i2').tobytes()); w.close()
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i','/tmp/_e.wav','-ac','1','-ar','32000','-b:a','64k',f'{out}/{n}.mp3'],check=True)
def reson(x,f,bw):
    from scipy.signal import lfilter
    R=np.exp(-np.pi*bw/SR); return lfilter([1-R],[1,-2*R*np.cos(2*np.pi*f/SR),R*R],x)
def trumpet(T,pts,seed,rough):
    r=np.random.RandomState(seed); n=int(T*SR); t=np.arange(n)/SR; f=np.interp(t,[p[0] for p in pts],[p[1] for p in pts]); k=np.ones(2000)/2000; f=np.convolve(np.pad(f,1000,mode='edge'),k,'same')[1000:-1000]
    j=np.convolve(r.randn(n),np.ones(500)/500,'same'); j/=np.abs(j).max(); f=f*(1+.05*j+.012*np.sin(2*np.pi*27*t)); ph=np.cumsum(f)/SR
    # lips slapping: a sharp pulse train, every other pulse weaker (gives the split, rasping note), plus breath
    saw=2*(ph%1)-1; pul=np.exp(-((ph%1)*7)); sub=1+rough*np.sign(np.sin(np.pi*ph)); x=(.55*pul*2-.3+.45*saw)*sub; x=np.tanh(x*2.2)
    x+=.35*r.randn(n)*(.4+.6*pul); y=0
    for fr,bw,g in((430,160,1.0),(900,180,1.25),(1500,260,1.1),(2350,380,.8),(3300,520,.5),(5200,900,.22)): y=y+g*reson(x,fr,bw)*np.sqrt(fr/400)*3
    e=np.interp(t,[0,.05,.16,T*.55,T*.8,T],[0,.55,1,.95,.5,0])**1.2; e*=1+.18*np.interp(t,np.arange(0,T+.1,.05),r.rand(len(np.arange(0,T+.1,.05)))-.5); y=np.tanh(y/np.abs(y).max()*2.4)*e
    # the open field answers
    z=y.copy()
    for d,g in((.031,.22),(.067,.17),(.113,.12),(.19,.08)): q=int(d*SR); z[q:]+=g*y[:-q]
    return np.concatenate([z,np.zeros(3000)])
save('ele0',trumpet(1.55,[(0,310),(.12,560),(.35,690),(.75,640),(1.1,720),(1.35,520),(1.55,360)],3,.34))
save('ele1',trumpet(1.15,[(0,260),(.10,470),(.3,540),(.7,600),(.95,430),(1.15,280)],9,.5))
n=int(.55*SR); t=np.arange(n)/SR; f=78*np.exp(-t*7)+34; b=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*9); s=np.convolve(r.randn(n),np.ones(60)/60,'same')*np.exp(-t*16)*2.2; save('ethud',np.tanh((b+s*.5)*1.6),.85)
