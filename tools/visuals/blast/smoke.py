"""Burning gas and the smoke it turns into: a small fluid simulation, drawn as a strip of pictures (6 x 6). Own work, no outside art.
Red: light from the right, green: light from above, blue: how hot, alpha: how much of the view it hides. Framed to the size the cloud has at that moment (S, in simulation widths).
python3 smoke.py out"""
import sys,numpy as np,json
from numba import njit
from PIL import Image
NX,NY,NZ=144,168,96;N=36;CELL=192;rng=np.random.default_rng(4)
@njit(cache=True,fastmath=True)
def adv(q,u,v,w,dt):
    ny,nz,nx=q.shape;o=np.empty_like(q)
    for y in range(ny):
        for z in range(nz):
            for x in range(nx):
                X=min(max(x-u[y,z,x]*dt,0.),nx-1.001);Y=min(max(y-v[y,z,x]*dt,0.),ny-1.001);Z=min(max(z-w[y,z,x]*dt,0.),nz-1.001)
                i=int(X);j=int(Y);k=int(Z);a=X-i;b=Y-j;c=Z-k
                o[y,z,x]=((q[j,k,i]*(1-a)+q[j,k,i+1]*a)*(1-c)+(q[j,k+1,i]*(1-a)+q[j,k+1,i+1]*a)*c)*(1-b)+((q[j+1,k,i]*(1-a)+q[j+1,k,i+1]*a)*(1-c)+(q[j+1,k+1,i]*(1-a)+q[j+1,k+1,i+1]*a)*c)*b
    return o
def mac(q,u,v,w,dt):
    a=adv(q,u,v,w,dt);b=adv(a,u,v,w,-dt);r=a+.5*(q-b);lo=np.minimum(a*.6,a*1.4);hi=np.maximum(a*.6,a*1.4);return np.clip(r,lo,hi).astype(np.float32)
ky=np.fft.fftfreq(NY)[:,None,None]*6.2832;kz=np.fft.fftfreq(NZ)[None,:,None]*6.2832;kx=np.fft.rfftfreq(NX)[None,None,:]*6.2832;k2=kx**2+ky**2+kz**2;k2[0,0,0]=1
from scipy import fft as F
def project(u,v,w,div=None):
    U,V,W=(F.rfftn(a,workers=1) for a in(u,v,w));d=(1j*kx*U+1j*ky*V+1j*kz*W)
    if div is not None:d=d-F.rfftn(div,workers=1)
    d=d/k2;U=U+1j*kx*d;V=V+1j*ky*d;W=W+1j*kz*d;s=(NY,NZ,NX);return tuple(F.irfftn(a,s,workers=1).astype(np.float32) for a in(U,V,W))
def fbm(seed,sc):
    r=np.random.default_rng(seed);a=np.zeros((NY,NZ,NX),np.float32)
    for o in range(4):
        n=r.random((int(sc*2**o)+2,)*3).astype(np.float32);from scipy.ndimage import zoom,map_coordinates
        g=np.meshgrid(np.linspace(0,n.shape[0]-1.01,NY),np.linspace(0,n.shape[1]-1.01,NZ),np.linspace(0,n.shape[2]-1.01,NX),indexing='ij');a+=map_coordinates(n,g,order=1).astype(np.float32)*.5**o
    return a/1.875
Y,Z,X=np.meshgrid(np.arange(NY),np.arange(NZ),np.arange(NX),indexing='ij');cx,cz=NX/2,NZ/2;n1=fbm(1,6);n2=fbm(2,10)
r=np.sqrt((X-cx)**2+((Y-2)*1.05)**2+(Z-cz)**2);R0=21.;ball=np.clip((R0*(.10+1.65*n1+.35*n2)-r)/2.5,0,1).astype(np.float32)
for bx,by,bz,br in((-13,5,4,12),(12,3,-6,13),(3,16,3,10),(-4,7,-13,12),(17,9,6,7)):ball=np.maximum(ball,np.clip((br*(.2+1.6*n2)-np.sqrt((X-cx-bx)**2+(Y-by)**2+(Z-cz-bz)**2))/2.5,0,1).astype(np.float32))
n3=fbm(7,26);D=ball*(.35+1.5*n3);H=ball*np.clip(.15+1.9*n2*n3*2.2,0,1.6);u=np.zeros_like(D);v=np.zeros_like(D);w=np.zeros_like(D);u+=(n2-n2.mean())*5*ball;w+=(n3-n3.mean())*5*ball;v+=(fbm(9,18)-.5)*5*ball
solid=np.clip((Y-1)/2.,0,1).astype(np.float32)
@njit(cache=True)
def shade(D,H,kz,kl):
    ny,nz,nx=D.shape;R=np.zeros_like(D);U=np.zeros_like(D)
    for y in range(ny):
        for z in range(nz):
            s=0.
            for x in range(nx-1,-1,-1):s+=D[y,z,x];R[y,z,x]=s
    for z in range(nz):
        for x in range(nx):
            s=0.
            for y in range(ny-1,-1,-1):s+=D[y,z,x];U[y,z,x]=s
    O=np.zeros((ny,nx,4),np.float32)
    for y in range(ny):
        for x in range(nx):
            t=1.;r=0.;u=0.;h=0.
            for z in range(nz-1,-1,-1):
                d=D[y,z,x]
                if d<=1e-4:continue
                a=1-np.exp(-d*kz);q=t*a;r+=q*(.7*np.exp(-R[y,z,x]*kl)+.3*np.exp(-R[y,z,x]*kl*.2));u+=q*(.7*np.exp(-U[y,z,x]*kl)+.3*np.exp(-U[y,z,x]*kl*.2));h+=q*H[y,z,x];t*=1-a
                if t<.003:break
            A=1-t
            if A>1e-4:O[y,x,0]=r/A;O[y,x,1]=u/A;O[y,x,2]=h/A
            O[y,x,3]=A
    return O
STEPS=190;T=[4+(STEPS-4)*(i/(N-1))**1.45 for i in range(N)];shots=[];S=[];nx=0;dt=1.
for st in range(STEPS+1):
    ex=2.2*np.exp(-st/3.5);# the first instants: it swells
    div=(ball*0+np.clip(H,0,1.2))*ex*.16
    v+=dt*(.115*H-.010*D)*(1 if st>2 else .3)
    # keep the curls alive
    wx=np.gradient(w,axis=0)-np.gradient(v,axis=1);wy=np.gradient(u,axis=1)-np.gradient(w,axis=2);wz=np.gradient(v,axis=2)-np.gradient(u,axis=0);m=np.sqrt(wx*wx+wy*wy+wz*wz);gy,gz,gx=np.gradient(m);L=np.sqrt(gx*gx+gy*gy+gz*gz)+1e-4;gx/=L;gy/=L;gz/=L;e=.34
    u+=e*(gy*wz-gz*wy);v+=e*(gz*wx-gx*wz);w+=e*(gx*wy-gy*wx);v*=solid
    u,v,w=project(u,v,w,div);v*=solid
    D=mac(D,u,v,w,dt)*(.9985);H=mac(H,u,v,w,dt);H=np.maximum(0,H-(.0035+.028*H**2*.5+.012*H)).astype(np.float32);u,v,w=(adv(a,u,v,w,dt)*.997 for a in(u,v,w))
    edge=np.clip(np.minimum(np.minimum(X,NX-1-X),np.minimum(Z,NZ-1-Z))/8.,0,1)*np.clip((NY-1-Y)/10.,0,1)*np.where(Y<2,.80,1.);D=(D*edge).astype(np.float32);H=(H*np.where(Y<3,.70,1.)).astype(np.float32)
    while nx<N and st>=int(round(T[nx]))-0:
        col=D.sum(1);tot=col.sum();xs=col.sum(0);ys=col.sum(1);c=np.cumsum(xs)/tot;lo=np.searchsorted(c,.003);hi=np.searchsorted(c,.997);top=np.searchsorted(np.cumsum(ys)/tot,.997)
        s=max(18.,max(abs(lo-cx),abs(hi-cx))*1.12,top/2*1.08);s=min(s,NX/2);S.append(float(s));im=shade(D,np.clip(H,0,1.5),.30,.085);shots.append((im,s));print(nx,st,round(s,1),round(float(H.max()),2),round(float(D.max()),2),flush=True);nx+=1
S=np.maximum.accumulate(np.array(S));from scipy.ndimage import map_coordinates
sheet=np.zeros((6*CELL,6*CELL,4),np.float32)
for i,(im,_) in enumerate(shots):
    s=S[i];g=(np.arange(CELL)+.5)/CELL;yy,xx=np.meshgrid((1-g)*2*s,cx+(g*2-1)*s,indexing='ij');a=im[...,3:];p=np.concatenate([im[...,:3]*a,a],2);q=np.stack([map_coordinates(p[...,k],[yy,xx],order=1 if k<3 else 1,mode='constant') for k in range(4)],2);q[...,:3]/=np.maximum(q[...,3:],1e-4);r,c=divmod(i,6);sheet[r*CELL:(r+1)*CELL,c*CELL:(c+1)*CELL]=q
np.save(sys.argv[1]+'.npy',sheet);json.dump({'S':[round(float(v)/S[-1],3) for v in S]},open(sys.argv[1]+'.json','w'));print(open(sys.argv[1]+'.json').read())
a=sheet[...,3:];bg=np.array([.42,.45,.48]);L=(sheet[...,0:1]*1.3*np.array([1.,.93,.8])+sheet[...,1:2]*.7*np.array([.8,.9,1.])+.10);h=np.clip(sheet[...,2:3],0,1.4);fire=np.concatenate([h*5,np.clip(h-.25,0,9)*3.4,np.clip(h-.6,0,9)*2],2);Image.fromarray((np.clip(bg*(1-a)+(np.array([.10,.09,.08])*2.2*L+fire)*a,0,1)**(1/2.2)*255).astype(np.uint8)).save(sys.argv[1]+'.jpg',quality=88)
