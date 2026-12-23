# makes sound/bed_march.mp3: a few hundred boots on dirt, loosely in step. Our own synthesis, no samples. No metal on purpose.
import numpy as np, subprocess, sys
sr=44100; D=15.3; n=int(sr*D); r=np.random.default_rng(7); out=np.zeros(n+sr)
def bp(x,lo,hi):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/sr); X*=1/(1+(lo/np.maximum(f,1))**4)/(1+(f/hi)**4); return np.fft.irfft(X,len(x))
L=int(.22*sr); t=np.arange(L)/sr
def foot():
    a=r.uniform(.6,1); w=bp(r.standard_normal(L),r.uniform(70,130),r.uniform(260,620))*np.exp(-t/r.uniform(.028,.055))*(1-np.exp(-t/.004))
    g=bp(r.standard_normal(L),1300,r.uniform(2600,4600))*np.exp(-((t-r.uniform(.02,.05))/.03)**2)      # grit under the sole
    return a*(w*2.6+g*r.uniform(.10,.34))
feet=[foot() for _ in range(90)]; step=1/1.86; k=0
while k*step<D:
    drift=.012*np.sin(k*.37)
    for i in range(46):                                             # near ranks in step, far ones late
        d=r.uniform(0,1); at=k*step+drift+r.normal(0,.035+.05*d)+d*.09
        j=int(at*sr)
        if 0<=j<n: out[j:j+L]+=feet[r.integers(90)]*(1-.72*d)*(.92 if k%2 else 1.05)
    k+=1
out=out[:n]; T=np.arange(n)/sr
rust=bp(r.standard_normal(n),700,2100)*(.5+.5*np.cos(2*np.pi*T/step*1-.9))**2*(.8+.2*np.sin(T*.9))
out=out/np.sqrt(np.mean(out**2)); out=out+.16*rust/np.sqrt(np.mean(rust**2)); out=np.tanh(out*.75); out*=.5/np.max(np.abs(out))
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-ac','1','-b:a','72k','sound/bed_march.mp3'],input=out.astype(np.float32).tobytes(),check=True)
print('rms dB',10*np.log10(np.mean(out**2)))
