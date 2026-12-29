import numpy as np, json, os
MH='/home/claude/dl/mh/mh/makehuman/data/'
def base():
    V=[];G={};cur=None
    for l in open(MH+'3dobjs/base.obj'):
        p=l.split()
        if not p: continue
        if p[0]=='v': V.append([float(x) for x in p[1:4]])
        elif p[0]=='g': cur=p[1]
        elif p[0]=='f': G.setdefault(cur,[]).append([int(x.split('/')[0])-1 for x in p[1:]])
    return np.array(V),G
V0,G=base()
_t={}
def tgt(n):
    if n not in _t:
        I=[];D=[]
        for l in open(MH+'targets/'+n+'.target'):
            if l[0]=='#' or not l.strip(): continue
            a=l.split(); I.append(int(a[0])); D.append([float(x) for x in a[1:4]])
        _t[n]=(np.array(I,int),np.array(D).reshape(-1,3))
    return _t[n]
def shape(d):
    V=V0.copy()
    for n,k in d.items():
        for m in ([n] if '*' not in n else [n.replace('*',s) for s in 'lr']):
            I,D=tgt(m); 
            if len(I): V[I]+=D*k
    return V*.1
def joint(V,n): return V[sorted({i for f in G['joint-'+n] for i in f})].mean(0)
W=json.load(open(MH+'rigs/default_weights.mhw'))['weights']
U='macrodetails/universal-male-young-'
MALE={'macrodetails/caucasian-male-young':1,U+'averagemuscle-averageweight':.45,U+'maxmuscle-averageweight':.35,U+'averagemuscle-minweight':.2}
def catmull(P,A,F):
    """one step of Catmull-Clark; A: anything carried by the points"""
    n=len(P); X=np.hstack([P,A]); fp=np.array([X[f].mean(0) for f in F]); E={}
    for fi,f in enumerate(F):
        for a,b in zip(f,f[1:]+f[:1]): E.setdefault((min(a,b),max(a,b)),[]).append(fi)
    ek=list(E); ei={e:i for i,e in enumerate(ek)}; ep=np.array([(X[a]+X[b]+fp[E[(a,b)]].sum(0))/4 if len(E[(a,b)])==2 else (X[a]+X[b])/2 for a,b in ek])
    vf=[[] for _ in range(n)]; ve=[[] for _ in range(n)]
    for fi,f in enumerate(F):
        for a in f: vf[a].append(fi)
    for i,(a,b) in enumerate(ek): ve[a].append(i); ve[b].append(i)
    Y=X.copy()
    for v in range(n):
        bd=[e for e in ve[v] if len(E[ek[e]])==1]
        if bd: Y[v]=X[v]*.75+sum((X[ek[e][0]]+X[ek[e][1]]-X[v]) for e in bd[:2])*.125 if len(bd)==2 else X[v]
        elif vf[v]:
            k=len(vf[v]); Fm=fp[vf[v]].mean(0); R=np.mean([(X[ek[e][0]]+X[ek[e][1]])/2 for e in ve[v]],0); Y[v]=(Fm+2*R+(k-3)*X[v])/k
    o=np.vstack([Y,ep,fp]); Q=[]
    for fi,f in enumerate(F):
        m=len(f)
        for i in range(m): a,b,c=f[i-1],f[i],f[(i+1)%m]; Q.append([b,n+ei[(min(b,c),max(b,c))],n+len(ek)+fi,n+ei[(min(a,b),max(a,b))]])
    return o[:,:3],o[:,3:],Q
