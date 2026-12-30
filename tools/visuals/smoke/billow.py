"""Eight puffs of smoke for hg-fx.js, worked out as solid clouds and lit from six sides. Own work, no outside art.
Left half of the picture: red = light from the right minus from the left, green = from above minus from below, blue = mean light that finds its way in. Right half: how much of the view it hides.
Cells 0-3 boil (oil, burst, steam), cells 4-7 are thin and torn (dust, old smoke). python3 billow.py out"""
import sys,numpy as np
from numba import njit
from PIL import Image
from scipy.ndimage import gaussian_filter,map_coordinates
C=256;S=176;D=132 # drawn at 176, 132 deep, and enlarged
@njit(cache=True)
def worley(P,n,pts):
    o=np.empty(P.shape[0],np.float32)
    for q in range(P.shape[0]):
        x,y,z=P[q];i,j,k=int(np.floor(x)),int(np.floor(y)),int(np.floor(z));b=9.
        for a in range(-1,2):
            for c in range(-1,2):
                for d in range(-1,2):
                    p=pts[(i+a)%n,(j+c)%n,(k+d)%n];dx=i+a+p[0]-x;dy=j+c+p[1]-y;dz=k+d+p[2]-z;r=dx*dx+dy*dy+dz*dz
                    if r<b:b=r
        o[q]=np.sqrt(b)
    return o
def value(P,r,f):
    n=r.random((32,32,32)).astype(np.float32);return map_coordinates(n,(P.T*f)%32,order=1,mode='grid-wrap').astype(np.float32)
def cloud(seed,thin):
    r=np.random.default_rng(seed);g=np.stack(np.meshgrid(np.linspace(-1,1,S),np.linspace(-1,1,S),np.linspace(-.75,.75,D),indexing='ij'),-1).reshape(-1,3).astype(np.float32)*(1.19 if not thin else 1.12) # y,x,z
    w=np.stack([value(g+3.1*i+9,r,2.6)-.5 for i in range(3)],-1);w2=np.stack([value(g+1.7*i+5,r,7.)-.5 for i in range(3)],-1);G=g+w*(.34 if not thin else .95)+w2*(.07 if not thin else .34)
    # a few big lobes, on them smaller ones, on those smaller ones again: that is what boiling smoke is
    d=np.full(len(g),9.,np.float32)
    for i in range(7 if not thin else 6):
        c=r.normal(0,.225 if not thin else .34,3)*np.array([1,1,.7]);R=r.uniform(.30,.46) if not thin else r.uniform(.22,.40);q=np.sqrt(((G-c)**2).sum(1))-R;d=np.minimum(d,q) if i==0 else -.09*np.log(np.exp(-np.clip(d,-1,3)/.09)+np.exp(-np.clip(q,-1,3)/.09)+1e-30)
    A=(.20,.095,.034) if not thin else (.16,.12,.08)
    for f,a in zip((3.1,6.7,14.),A):pts=r.random((8*int(f/3+1),)*3+(3,)).astype(np.float32);d=d-a*(1.-1.35*worley((G+20.)*f,pts.shape[0],pts))*(1.6 if not thin else 1.3)
    e=.085 if not thin else .40;rho=np.clip(-d/e,0,1);rho=rho*rho*(3-2*rho)
    if thin:n=value(G+7,r,5.)*.5+value(G+2,r,11.)*.3+value(G+4,r,23.)*.2;rho=rho*np.clip((n-.36)*3.2,0,1.3)
    ed=np.sqrt(g[:,0]**2+g[:,1]**2)/(1.19 if not thin else 1.12);rho=rho*np.clip((.985-ed)/.16,0,1)
    return rho.reshape(S,S,D)
@njit(cache=True)
def run(rho,ax,rev):
    # what stands between each spot and the light on one side
    o=np.zeros_like(rho);n=rho.shape
    for a in range(n[(ax+1)%3]):
        for b in range(n[(ax+2)%3]):
            s=0.
            for t in range(n[ax]):
                k=n[ax]-1-t if rev else t
                i=[0,0,0];i[ax]=k;i[(ax+1)%3]=a;i[(ax+2)%3]=b;s+=rho[i[0],i[1],i[2]];o[i[0],i[1],i[2]]=s
    return o
def cell(seed,thin):
    rho=cloud(seed,thin);k=(.20 if not thin else .075);kl=.085 if not thin else .035
    # light spreads as it goes in: three softer copies of the same shadow stand for the light that has bounced
    def lit(ax,rev):
        t=run(rho,ax,rev);s=[5,5,5];s[ax]=1;u=gaussian_filter(t,s);return .62*np.exp(-t*kl)+.26*np.exp(-u*kl*.35)+.12*np.exp(-u*kl*.10)
    L=[lit(1,True),lit(1,False),lit(0,False),lit(0,True),lit(2,True)] # right, left, above (row 0 on top), below, front
    a=1-np.exp(-rho*k);tr=np.cumprod(1-a[:,:,::-1],2);tr=np.concatenate([np.ones((S,S,1)),tr[:,:,:-1]],2);w=tr*a[:,:,::-1];W=w.sum(2);see=[(w*l[:,:,::-1]).sum(2)/np.maximum(W,1e-3) for l in L]
    gap=np.clip(W*12,0,1)
    R,Lf,U,B,F=[s*gap+gaussian_filter(s*gap,6)/np.maximum(gaussian_filter(gap,6),1e-3)*(1-gap) for s in see]
    return np.stack([.5+.62*(R-Lf),.5+.62*(U-B),.25*(R+Lf+U+B)*.75+.25*F,W],-1)
def big(a):return np.stack([np.asarray(Image.fromarray(a[...,i].astype(np.float32)).resize((C,C),Image.BICUBIC)) for i in range(4)],-1)
if __name__=='__main__':
    out=sys.argv[1];o=np.zeros((2*C,4*C,4),np.float32)
    for i in range(8):c=big(cell(11+i*7,i>3));o[(i//4)*C:(i//4+1)*C,(i%4)*C:(i%4+1)*C]=c;print(i,'hides',c[...,3].mean().round(3),'x',np.ptp(c[...,0]).round(2),'mean light',(c[...,2]*c[...,3]).sum()/c[...,3].sum(),flush=True)
    np.save(out+'.npy',o.astype(np.float16));o=np.clip(o*255+.5,0,255).astype(np.uint8);p=np.zeros((2*C,8*C,3),np.uint8);p[:,:4*C]=o[...,:3];p[:,4*C:]=o[...,3:4];im=Image.fromarray(p);im.save(out+'.png');im.save(out+'.webp',quality=86,method=6);import os;print(os.path.getsize(out+'.webp'))
