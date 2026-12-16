import sys; sys.path.insert(0,'/home/claude/work')
from glb import *
C='/home/claude/work/build/clips/'
def sample(name,fps=24,ref=None,t0=0,t1=None,loop=False):
    """per-frame global joint matrices on the reference rig `ref` (a G): clip rotations, reference bone lengths"""
    g=G(C+name+'.glb'); a=g.j['animations'][0]; N=[n.get('name','').lower() for n in g.j['nodes']]; ch={}
    for c in a['channels']:
        s=a['samplers'][c['sampler']]; ch[(N[c['target']['node']],c['target']['path'])]=(g.acc(s['input'])[:,0].astype(float),g.acc(s['output']).astype(float))
    T=max(v[0][-1] for v in ch.values()); t1=t1 or T; ts=np.arange(t0,t1-(1e-3 if loop else -1e-3),1/fps)
    rn={n.get('name','').lower():i for i,n in enumerate(ref.j['nodes'])}; src={n:i for i,n in enumerate(N)}; out=[]
    hipS=g.j['nodes'][src['pelvis']].get('translation',[0,0,0]) if 'pelvis' in src else None
    for t in ts:
        ov={}
        for n,i in rn.items():
            o={}
            if (n,'rotation') in ch:
                k,v=ch[(n,'rotation')]; j=min(max(np.searchsorted(k,t)-1,0),len(k)-2) if len(k)>1 else 0
                if len(k)>1: f=np.clip((t-k[j])/(k[j+1]-k[j]),0,1); q0,q1=v[j],v[j+1]; q1=q1 if q0@q1>=0 else -q1; q=q0*(1-f)+q1*f
                else: q=v[0]
                o['rotation']=q/np.linalg.norm(q)
            if n in('pelvis','hips','root') and (n,'translation') in ch:
                k,v=ch[(n,'translation')]; o['translation']=np.array([np.interp(t,k,v[:,d]) for d in range(3)])
            if o: ov[i]=o
        out.append(ref.globals(ov))
    return out,rn,T
