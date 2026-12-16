import json,sys,numpy as np
for era in sys.argv[1:]:
    d=[r for r in json.load(open(f'/tmp/val_{era}.json')) if 'sp' in r and r['tot']]; ty=sorted({t for r in d for t in r['sp']}); lv=sorted({r['lv'] for r in d}); y=np.array([r['y'] for r in d]); X=np.array([[r['sp'].get(t,0)/r['tot'] for t in ty] for r in d]); use=[i for i,t in enumerate(ty) if (X[:,i]>0).sum()>25]; X=X[:,use]; ty=[ty[i] for i in use]
    for l in lv:
        m=np.array([r['lv']==l for r in d]); y[m]-=y[m].mean(); X[m]-=X[m].mean(0)
    A=X.T@X+np.eye(len(ty))*.6; b=np.linalg.solve(A,X.T@y); e=y-X@b; se=np.sqrt(np.diag(np.linalg.inv(A))*e.var()); w=np.array([np.mean([r['sp'].get(t,0)/r['tot'] for r in d]) for t in ty]); b=b-(b*w).sum()/w.sum()
    print(era,' '.join(f'{t}:{v:+.2f}±{s:.2f}({100*q:.0f}%)' for v,t,s,q in sorted(zip(b,ty,se,w),reverse=True)))
