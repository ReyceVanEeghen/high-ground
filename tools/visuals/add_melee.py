# close-quarters moves for men with rifles (Mesh2Motion library, CC0): the butt brought round, a shove with the rifle held across, a parry, a boot in the stomach.
# The rifle lies through both fists, so when the right fist goes forward and the left comes back the butt leads: that is a butt stroke.
# python3 add_melee.py [write]   then JOLT=... node ragdoll/bake.mjs write (it adds the falls again)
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

def ortho(M):
    M=M.copy(); u,_,v=np.linalg.svd(M[:3,:3]); M[:3,:3]=u@v; return M
def between(a,b,w): return {j:ortho(a[j]*(1-w)+b[j]*w) for j in a}
put('butt',smp('punch-cross',24,.02,1.0,False),'hands',24)
wb=smp('weapon-block',24,.10,.98,False); put('parry',wb,'hands',24)
G0_=wb[0]; P0_=smp('push',24,.3,.4,False)[0]; W_=[0,.0,.08,.30,.62,.88,1,1,.98,.92,.82,.70,.56,.42,.30,.20,.12,.06,.02,0]
put('shove',[between(G0_,P0_,w) for w in W_],'hands',24)
put('bkick',smp('kick-front',24,.05,1.08,False),'hands',24)
A=np.stack(fr_)[:,:,:3,:].reshape(len(fr_),-1,4).astype(np.float64)      # frames, bones*3, 4
def rd(f): s=open(V+f).read(); i,j=s.index('{'),s.rindex(')'); return s[:i],json.loads(s[i:j]),s[j:]
M4=lambda B,b:np.vstack([B[b*3:b*3+3].astype(np.float64),[0,0,0,1]])
def arr(an): return np.frombuffer(base64.b64decode(an['d']),np.float16).reshape(an['frames'],an['bones']*3,4).astype(np.float64)
U,E=rd('art-units.js'),rd('art-eras.js')
def pack(f,T,new,ww):
    a,d,z=T; an=d['anim']; nb=an['bones']; X=arr(an); c={k:v[:3] for k,v in an['clips'].items() if v[0]<an.get('rag',an['frames']) and k not in new}
    parts={k:(X[v[0]:v[0]+v[1]],v[2]) for k,v in c.items()}
    for k in new:
        s,m,fps=clips[k]; Y=A[s:s+m].copy(); parts[k]=(Y[:,:nb*3] if ww else Y,fps)
    n=0; c={}; q=[]
    for k,(Y,fps) in parts.items(): c[k]=[n,len(Y),fps]; n+=len(Y); q.append(Y.astype(np.float16))
    an.update(d=base64.b64encode(np.concatenate(q).tobytes()).decode(),frames=n,clips=c); an.pop('rag',None); an.pop('base',None); print(f,'frames',n)
    if 'write' in sys.argv: open(V+f,'w').write(a+json.dumps(d,separators=(',',':'))+z)
N_=['butt','parry','shove','bkick']; pack('art-units.js',U,N_,True); pack('art-eras.js',E,N_,False)
