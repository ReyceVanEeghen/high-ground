# pieces cut out of longer recordings, bent to the time the game needs: seg.json
# name: (take, frames, [(part of the clip, second in the recording) ...], options). loop: seconds over which the end leans over to the start; mir: his left does what his right did;
# look: the moment (part of the clip) at which he looks along +z; at: the moment at which his hips are over the origin, or 'all' for the mean
from rt import *
from scipy.interpolate import PchipInterpolator
S=dict(
 stA=('77_02',40,[(0,1.3),(1,7.6)],dict(loop=.8,at='all',look='all')),
 stB=('77_02',40,[(0,2.6),(1,7.7)],dict(mir=1,loop=.8,at='all',look='all')),
 stC=('82_08',40,[(0,.6),(1,8.0)],dict(loop=.6,at='all',look='all')),
 rdA=('77_03',40,[(0,2.2),(1,8.0)],dict(loop=.7,at='all',look='all')),
 rdB=('140_07',40,[(0,.4),(1,9.8)],dict(loop=.8,at='all',look='all')),
 throw=('grenade-throw',39,[(0,0),(1,1.88)],dict(look=0,at=0)),
 lungeL=('144_12',32,[(0,5.50),(.29,6.12),(.42,6.26),(1,7.0)],dict(look=0,at=0)),
 lungeR=('144_17',24,[(0,1.55),(.36,2.15),(.52,2.36),(1,3.05)],dict(look=0,at=0)),
 shove=('144_12',20,[(0,3.45),(.35,4.05),(.55,4.22),(1,4.9)],dict(look=0,at=0)),
 kick=('kick-breach',25,[(0,.22),(.40,.74),(.55,.94),(.8,1.25),(1,1.6)],dict(look=0,at=0)),
 block=('144_07',22,[(0,2.62),(.30,3.02),(.55,3.15),(1,3.72)],dict(look=0,at=0)),
 upB=('140_09',37,[(0,.95),(1,4.75)],dict(look=1,at=1)),
 upF=('77_16',34,[(0,1.95),(1,3.95)],dict(look=1,at=1)),
 land=('jump-land',18,[(0,0),(.12,.16),(1,1.20)],dict(look=1,at=1)),
 air=('jump-2',6,[(0,.10),(1,.36)],dict(look=0,at=0)),
 cower=('77_09',26,[(0,5.55),(1,6.85)],dict(loop=.4,at='all',look='all')),
)
SW=[0,1,2,3,4,5,10,11,12,13,6,7,8,9,18,19,20,21,14,15,16,17];MX=np.diag([-1.,1,1])
def cut(c,n,K,o):
    if '_' in c:s=Bvh('bvh/%s.bvh'%c);rest=None;f0=1
    else:s=M2m(c);rest=M2m('rest-pose').pose(0);f0=0
    k=np.array(K,float);loop='loop' in o;u=np.arange(n)/(n if loop else n-1);t=(PchipInterpolator(k[:,0],k[:,1])(u) if len(k)>2 else np.interp(u,k[:,0],k[:,1]))
    # the recording is softened a little against noise: three moments round each
    def at(t):
        x=[min(max(t*s.fps+f0+j*(s.fps/60),f0),len(s.D)-1) for j in(-1,0,1)];
        A=[]
        for v in x:
            i=int(v);A.append(i)
        F=retarget(s,A,rest);return [orth(sum(f[0][b] for f in F)) for b in range(22)],sum(f[1] for f in F)/3
    G=[at(v) for v in t]
    if loop:
        T=k[-1,1]-k[0,1];w=o['loop'];H=at(k[-1,1]);d=(H[1]-G[0][1])*[1,0,1]
        out=[]
        for i,(R,h) in enumerate(G):
            q=(t[i]-(k[-1,1]-w))/w
            if q>0:
                q=q*q*(3-2*q);R1,h1=at(k[0,1]-(k[-1,1]-t[i]) if k[0,1]>=w else k[0,1]);R=[orth(a*(1-q)+b*q) for a,b in zip(R,R1)];h=h*(1-q)+(h1+d*0)*q
            out.append((R,h))
        G=out
    a=np.arctan2(np.mean([np.sin(face(R)) for R,h in G]),np.mean([np.cos(face(R)) for R,h in G])) if o['look']=='all' else face(G[int(round(o['look']*(n-1)))][0])
    Q=ry(-a);p=np.mean([h for R,h in G],axis=0) if o['at']=='all' else G[int(round(o['at']*(n-1)))][1];p=p*[1,0,1]
    G=[([Q@r for r in R],Q@(h-p)) for R,h in G]
    if o.get('mir'):G=[([MX@R[SW[b]]@MX for b in range(22)],h*[-1,1,1]) for R,h in G]
    return G
def flat(F):return [[float('%.5f'%v) for b in range(22) for i in range(3) for v in (*R[b][i],float((fk(R,h)[b]-R[b]@PV[b])[i]))] for R,h in F]
if __name__=='__main__':
    p='seg.json';J=json.load(open(p)) if __import__('os').path.exists(p) and len(sys.argv)>1 else {}
    for k in (sys.argv[1:] or S):
        G=cut(*S[k]);J[k]=flat(G);print(k,len(G),'hips %.2f..%.2f'%(min(h[1] for R,h in G),max(h[1] for R,h in G)))
    json.dump(J,open(p,'w'))
