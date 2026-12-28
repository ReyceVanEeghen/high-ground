# more moves for men already packed in visuals/art-*.js (Mesh2Motion library, CC0): getting up again, a kick, a crouched run; running legs whose feet stay put at the speeds men run here.
# Meshes are left alone; unused moves are dropped. Run ragdoll/bake.mjs afterwards, it adds the falls again.   python3 add_moves.py [look|write]
import json,base64,sys
V='/home/claude/reycevaneeghen/high-ground/visuals/'
src=open('/home/claude/reycevaneeghen/high-ground/tools/visuals/units_era.py').read()
head=src[:src.index("def bodyset(")]; mid=src[src.index("# ---- clips ----"):src.index("# shared firearms")]
exec(compile(head,'head','exec')); exec(compile(mid,'mid','exec'))
ARMB=[RN[b] for b in RN if any(b.startswith(x) for x in('clavicle','upperarm','lowerarm','hand','index','middle','ring','pinky','thumb'))]
def graft(L,U,js=ARMB,at='spine_03'):
    o=[]
    for i,M in enumerate(L):
        M=dict(M); u=U[int(i/len(L)*len(U))%len(U)]; X=M[RN[at]]@np.linalg.inv(u[RN[at]])
        for j in js: M[j]=X@u[j]
        o.append(M)
    return o
hip=lambda F:[round(float(M[RN['pelvis']][1,3]),2) for M in F]
if 'look' in sys.argv:
    for n in('laytoidle','burpee','kick-front','kick-breach','run-stealth','zombie-rise','idle-hurt'):
        F=smp(n,10,loop=False); print(n,'hip',hip(F),'\n   head',[round(float(M[RN['head']][1,3]),2) for M in F],'\n   headz',[round(float(M[RN['head']][2,3]),2) for M in F],'\n   footR z',[round(float(M[RN['foot_r']][2,3]),2) for M in F])
    sys.exit()
put('getup',smp('laytoidle',24,.0,1.52,False),'sword',24); put('getupf',smp('burpee',24,0,1.40,False),'sword',24)
put('skick',graft(smp('kick-breach',24,.28,1.62,False),smp('idle-shield',24)),'sword',24)
put('crun',graft(smp('run-stealth',30),smp('rifle-run',30)),'hands',30)
A=np.stack(fr_)[:,:,:3,:].reshape(len(fr_),-1,4).astype(np.float64)      # frames, bones*3, 4
def rd(f): s=open(V+f).read(); i,j=s.index('{'),s.rindex(')'); return s[:i],json.loads(s[i:j]),s[j:]
M4=lambda B,b:np.vstack([B[b*3:b*3+3].astype(np.float64),[0,0,0,1]])
def arr(an): return np.frombuffer(base64.b64decode(an['d']),np.float16).reshape(an['frames'],an['bones']*3,4).astype(np.float64)
def legs(old,run,phOld,phRun,nb):
    """the running man of `run` from the hips down, the chest and arms of `old` in step with him"""
    q=[]; N=len(run)
    for i in range(N):
        f=((i/N-phRun+phOld)%1)*len(old); a=int(f)%len(old); b=(a+1)%len(old); O=old[a]*(1-f%1)+old[b]*(f%1); R=run[i].copy(); X=M4(R,1)@np.linalg.inv(M4(O,1))
        Y=np.zeros((nb*3,4)); Y[:]=O[:nb*3]
        for k in [0]+list(range(14,22)): Y[k*3:k*3+3]=R[k*3:k*3+3]
        for k in list(range(1,14))+list(range(22,nb)):
            if np.linalg.norm(O[k*3:k*3+3,:3])>.5: Y[k*3:k*3+3]=(X@M4(O,k))[:3]
        q.append(Y)
    return np.stack(q)
UN=['die0','die2','slash','cheer4']; U,E,J=rd('art-units.js'),rd('art-eras.js'),rd('art-jp.js'); XE=arr(E[1]['anim']); ce=E[1]['anim']['clips']; run=XE[ce['run'][0]:ce['run'][0]+ce['run'][1]]
def pack(f,T,new,ww,drop):
    a,d,z=T; an=d['anim']; nb=an['bones']; X=arr(an); c={k:v[:3] for k,v in an['clips'].items() if v[0]<an.get('rag',an['frames']) and k not in drop}
    parts={k:(X[v[0]:v[0]+v[1]],v[2]) for k,v in c.items()}; D0=X[an['clips']['aim'][0]] if ww else None
    for k in new:
        s,m,fps=clips[k]; Y=A[s:s+m].copy()
        if ww:
            Y=Y[:,:nb*3]
            if k!='crun':
                H=BONES.index('hand_r'); W=nb-1; G0=np.linalg.inv(M4(D0,H))@M4(D0,W)
                for i in range(m): Y[i,W*3:W*3+3]=(M4(Y[i],H)@G0)[:3]
        parts[k]=(Y,fps)
    for k,ph in(('srun',.887),('jrun',.887),('brun',.887),('krun',.887),('prun',.887)):
        if k in parts and len(parts[k][0])==28: parts[k]=(legs(parts[k][0],run,ph,.926,nb),24); print(f,k,'gets the legs of the run')
    n=0; c={}; q=[]
    for k,(Y,fps) in parts.items(): c[k]=[n,len(Y),fps]; n+=len(Y); q.append(Y.astype(np.float16))
    an.update(d=base64.b64encode(np.concatenate(q).tobytes()).decode(),frames=n,clips=c); an.pop('rag',None); an.pop('base',None); print(f,'frames',n)
    if 'write' in sys.argv: open(V+f,'w').write(a+json.dumps(d,separators=(',',':'))+z)
pack('art-units.js',U,['getup','getupf','crun'],True,['die0','die2']); pack('art-eras.js',E,['getup','getupf','skick','crun'],False,['die0','die2']); pack('art-jp.js',J,[],False,[])
