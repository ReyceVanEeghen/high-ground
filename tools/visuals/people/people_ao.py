import numpy as np; from mathutils import Vector
def ao(P,N,bt,dist,n=28):
    i=np.arange(n)+.5; ph=np.arccos(1-i/n); th=np.pi*(1+5**.5)*i; D=np.c_[np.cos(th)*np.sin(ph),np.sin(th)*np.sin(ph),np.cos(ph)]; out=np.zeros(len(P))
    for v in range(len(P)):
        z=N[v]; x=np.cross(z,[0,1,0] if abs(z[1])<.9 else [1,0,0]); x/=np.linalg.norm(x)+1e-12; y=np.cross(z,x); d=D[:,:1]*x+D[:,1:2]*y+D[:,2:]*z; o=Vector(P[v]+z*.0012); out[v]=1-sum(bt.ray_cast(o,Vector(q),dist)[0] is not None for q in d)/n
    return out
