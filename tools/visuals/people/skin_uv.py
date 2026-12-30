# where every corner of a head lies on the skin picture. Two pieces: the head's own unwrapped island, and a strip wound round the neck. Corners on a seam are there once for each piece
import numpy as np
S=1024;HH=780;CV=.4828;NY0=1.450;NY1=1.612
def at(q):
    a=(q[:,1]-CV)/.345; a=a*1.9/(1+.9*np.abs(a)); t=(q[:,0]-.64)/.36; t=np.where(t<.31,t*.5,.155+(t-.31)*.845/.69); return np.c_[(a*.5+.5)*S,t*HH]
def neckuv(P,back):   # back: +1 or -1, which end of the strip a point right behind belongs to
    a=np.arctan2(P[0],P[2]+.040); 
    if abs(a)>2.9: a=abs(a)*back
    return np.array([(a/np.pi*.5+.5)*(S-8)+4,HH+6+(NY1-P[1])/(NY1-NY0)*(S-HH-12)])
def side(z):
    P=z['a_P'];uv=z['uv'];s=set(z['sv'].tolist()); q=[v for v in range(len(P)) if uv[v,0]>0 and v not in s and abs(P[v][0])>.03]; return np.sign(np.corrcoef(P[q][:,0],uv[q][:,1])[0,1])
class Skin:
    """hands out corners: get(v,piece) -> new number. of: old corner of each new one, uv: its place on the picture"""
    def __init__(s,z):
        s.z=z; s.P=z['a_P']; s.h=z['uv']; s.nk=z['nk']; s.sv={int(v):i for i,v in enumerate(z['sv'])}; s.su=z['su']; s.SG=side(z); n=len(s.P); s.of=list(range(n)); s.uv=np.full((n,2),-9.*S); s.key={}
        ok=s.h[:,0]>0; s.uv[ok]=at(s.h[ok])
        for v in range(n): s.key[(v,'h' if ok[v] and v not in s.sv else 'x')]=v
        for v,i in s.sv.items(): s.uv[v]=at(s.su[i:i+1,:2])[0]; s.key[(v,'h1')]=v; del s.key[(v,'x')]
    def get(s,v,k):
        if (v,k) in s.key: return s.key[(v,k)]
        if k[0]=='h': u=at(s.su[s.sv[v]][None,2:])[0]
        else: u=neckuv(s.P[v],1 if k=='n1' else -1)
        i=len(s.of); s.of.append(v); s.uv=np.concatenate([s.uv,u[None]]); s.key[(v,k)]=i; return i
    def tri(s,t):
        t=[int(v) for v in t]; c=s.P[t].mean(0)
        if all(s.h[v,0]>0 for v in t):
            sd='h1' if c[0]*s.SG>0 else 'h2'; return [s.get(v,sd) if v in s.sv else v for v in t]
        if all(s.nk[v] or s.h[v,0]>0 for v in t) or (c[1]<1.56 and not any(s.z['T'][v] for v in t)):
            b='n1' if c[0]>0 else 'n2'; return [s.get(v,b) for v in t]
        return t
    def index(s,F): 
        T=[]
        for f in F:
            for t in ([f[:3]] if len(f)==3 or f[2]==f[3] else [f[:3],[f[0],f[2],f[3]]]): T.append(s.tri(t))
        return np.array(T)
