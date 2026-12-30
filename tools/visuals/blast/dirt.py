"""Earth thrown by a shell, worked out grain by grain and drawn as a strip of pictures (6 x 6). Own work, no outside art.
Red: how much light reaches each spot from the right, green: from above, blue: from the left, alpha: how much of the view it hides.
Every picture is framed to the size the burst has at that moment (table S), so the pictures stay sharp from the first instant to the last.
python3 dirt.py out.png [cell]"""
import sys,numpy as np,json
from numba import njit
from PIL import Image
rng=np.random.default_rng(11);CELL=int(sys.argv[2]) if len(sys.argv)>2 else 256;SS=256;NZ=112;G=2.2;N=36
T=np.array([.012+2.75*(i/(N-1))**1.75 for i in range(N)])
P=[];V=[];K=[];M=[];F=[]
def add(n,th,ph,v,k,m,fine,r0=.05):
    V.append(np.stack([np.sin(th)*np.cos(ph)*v,np.cos(th)*v,np.sin(th)*np.sin(ph)*v],1));K.append(np.broadcast_to(k,(n,)).copy());M.append(np.broadcast_to(m,(n,)).copy());F.append(np.broadcast_to(fine,(n,)).copy())
    a=rng.random(n)*6.283;q=r0*np.sqrt(rng.random(n));P.append(np.stack([np.cos(a)*q,np.zeros(n),np.sin(a)*q],1))
J=124
for j in range(J):
    th=min(1.22,abs(rng.normal(0,.60))+.02);ph=j*2.39996+rng.normal(0,.35);v0=(3.6+9.4*rng.random()**1.9)*(1-.34*th/1.2);n=int(8200*(.35+1.3*rng.random()))
    c=rng.random(18)**.8;ci=rng.integers(0,18,n);w=.012+.05*rng.random(18);s=np.where(rng.random(n)<.62,c[ci]+rng.normal(0,1,n)*w[ci],rng.random(n)**1.25);s=np.clip(s,.03,1.08)
    jit=.014+.052*rng.random()**1.5;# how tightly the finger holds together
    tt=th+rng.normal(0,jit,n)*(1.25-.5*s);pp=ph+rng.normal(0,jit,n)*(1.25-.5*s)/max(.25,np.sin(th));k=(1.35+rng.random()*.8)*np.exp(rng.normal(0,.22,n))
    fine=(rng.random(n)<.36);k=np.where(fine,k*3.2,k);add(n,tt,pp,v0*s*np.where(fine,1.7,1.),k,np.where(fine,.62,1.),fine)
n=230000;add(n,np.abs(rng.normal(0,.62,n)),rng.random(n)*6.283,(.2+4.9*rng.random(n)**1.5),3.4*np.exp(rng.normal(0,.35,n)),.85,rng.random(n)<.75,.05)
n=130000;add(n,1.12+.43*rng.random(n),rng.random(n)*6.283,(.4+5.4*rng.random(n)),4.4*np.exp(rng.normal(0,.3,n)),.6,True,.04)
P,V,K,M,F=map(np.concatenate,(P,V,K,M,F));print(len(P),'grains')
def noise(p,sc,seed):
    r=np.random.default_rng(seed);o=np.zeros_like(p)
    for i in range(7):
        f=r.normal(0,1,3);f*=sc*(1.55**i)/np.linalg.norm(f);a=r.normal(0,1,3);a-=f*(a@f)/(f@f);a*=1.35**-i/np.linalg.norm(a);o+=np.sin(p@f+r.random()*6.283)[:,None]*a
    return o
def at(t):
    e=(1-np.exp(-K*t))/K;g=np.where(F,G*.16,G);x=P+V*e[:,None];x[:,1]-=g*(t-e)/K
    amp=np.where(F,.30,.045)*min(1.6,t*1.1)*np.minimum(1.,np.linalg.norm(x,axis=1)*.9+.1)
    return x+noise(x*1.,2.6,5)*amp[:,None]
@njit(cache=True)
def splat(D,x,m,S,nz):
    h,w=D.shape[1],D.shape[2]
    for i in range(len(x)):
        X=(x[i,0]/S*.5+.5)*w-.5;Y=x[i,1]/(2*S)*h-.5;Z=(x[i,2]/S*.5+.5)*nz-.5
        if x[i,1]<0 or X<1 or Y<0 or Z<1 or X>=w-2 or Y>=h-2 or Z>=nz-2:continue
        a=int(X);b=int(Y);c=int(Z);u=X-a;v=Y-b;c=int(Z+.5)
        D[c,b,a]+=m[i]*(1-u)*(1-v);D[c,b,a+1]+=m[i]*u*(1-v);D[c,b+1,a]+=m[i]*(1-u)*v;D[c,b+1,a+1]+=m[i]*u*v
@njit(cache=True)
def shade(D,kz,kl):
    nz,h,w=D.shape;R=np.zeros_like(D);U=np.zeros_like(D);L=np.zeros_like(D)
    for z in range(nz):
        for y in range(h):
            s=0.
            for x in range(w-1,-1,-1):s+=D[z,y,x];R[z,y,x]=s
            s=0.
            for x in range(w):s+=D[z,y,x];L[z,y,x]=s
        for x in range(w):
            s=0.
            for y in range(h-1,-1,-1):s+=D[z,y,x];U[z,y,x]=s
    O=np.zeros((h,w,4),np.float32)
    for y in range(h):
        for x in range(w):
            t=1.;r=0.;u=0.;l=0.
            for z in range(nz-1,-1,-1):
                d=D[z,y,x]
                if d<=0:continue
                a=1-np.exp(-d*kz);q=t*a
                f=lambda v:.72*np.exp(-v*kl)+.28*np.exp(-v*kl*.22)
                r+=q*f(R[z,y,x]);u+=q*f(U[z,y,x]);l+=q*f(L[z,y,x]);t*=1-a
                if t<.004:break
            A=1-t
            if A>1e-4:O[y,x,0]=r/A;O[y,x,1]=u/A;O[y,x,2]=l/A
            O[y,x,3]=A
    return O
S=[];sheet=np.zeros((6*CELL,6*CELL,4),np.float32)
for i,t in enumerate(T):
    x=at(t);ok=x[:,1]>0;q=max(np.quantile(np.abs(x[ok,0]),.9985),np.quantile(x[ok,1],.9985)/2);S.append(float(max(.30,q*1.03)))
S=np.maximum.accumulate(np.array(S));S=np.minimum(S,2.55)
for i,t in enumerate(T):
    x=at(t);D=np.zeros((NZ,SS,SS),np.float32);cell=2*S[i]/SS;splat(D,x,M*float(np.clip(1.1-t*.05,.5,1)),S[i],NZ);tau=3.4e-5/cell**2
    im=shade(D,tau,tau*NZ/SS*1.2)[::-1];r,c=divmod(i,6)
    if CELL!=SS:
        a=im[...,3:];p=np.concatenate([im[...,:3]*a,a],2).reshape(CELL,SS//CELL,CELL,SS//CELL,4).mean((1,3));im=np.concatenate([p[...,:3]/np.maximum(p[...,3:],1e-4),p[...,3:]],2)
    sheet[r*CELL:(r+1)*CELL,c*CELL:(c+1)*CELL]=im
np.save(sys.argv[1]+'.npy',sheet);json.dump({'T':[round(float(v),4) for v in T],'S':[round(float(v),3) for v in S]},open(sys.argv[1]+'.json','w'));print(open(sys.argv[1]+'.json').read())
a=sheet[...,3:];bg=np.array([.42,.45,.48]);col=np.array([.17,.13,.09]);L=(sheet[...,0:1]*1.3*np.array([1.,.93,.8])+sheet[...,1:2]*.7*np.array([.8,.9,1.])+.12);Image.fromarray((np.clip(bg*(1-a)+col*2.2*L*a,0,1)**(1/2.2)*255).astype(np.uint8)).save(sys.argv[1]+'.jpg',quality=88)
