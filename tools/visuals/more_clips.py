# adds extra moves (Mesh2Motion library, CC0) to the soldiers already packed in visuals/art-eras.js and art-units.js. Meshes are left alone.
import re,json,base64,sys
V='/home/claude/reycevaneeghen/high-ground/visuals/'
src=open('/home/claude/reycevaneeghen/high-ground/tools/visuals/units_era.py').read()
head=src[:src.index("def bodyset(")]; mid=src[src.index("# ---- clips ----"):src.index("# shared firearms")]
exec(compile(head,'head','exec')); exec(compile(mid,'mid','exec'))
def bod(low,up,side,fps,**k): return mixed(low,up,side,fps,loop=False,**k)
L='idle-shield'
put('sca',bod('sword-regular-a',L,'l',24)+bod('sword-regular-a-rec',L,'l',24),'sword',24); put('scb',bod('sword-regular-b',L,'l',24)+bod('sword-regular-b-rec',L,'l',24),'sword',24); put('scc',bod('sword-regular-c',L,'l',24),'sword',24)
put('sbash',smp('shield-oneshot',24,loop=False),'sword',24); put('sblock',smp('sword-block',20,loop=False),'sword',20); put('sguard',smp('defend',20,loop=False),'sword',20)
put('shit',bod('hit-chest',L,'l',24),'sword',24); put('shit2',bod('hit-head',L,'l',24),'sword',24); put('sknock',smp('hit-knockback',24,loop=False),'sword',24)
put('ghit',bod('hit-chest','rifle-idle','lr',24),'hands',24); put('ghit2',bod('hit-head','rifle-idle','lr',24),'hands',24); put('bhit',smp('hit-chest',24,loop=False),'bow',24); put('jhit',bod('hit-chest',L,'l',24),'jav',24)
put('gidle',mixed('idle-subtle','rifle-idle','lr',12),'hands',12); put('stab2',smp('spear-thrust',24,0,.95,False),'hands',24)
put('die4',smp('death-spin-rm',16,0,3.6,False),'sword',16); put('cheer2',smp('cheer-two-arms',16),'sword',16); put('cheer3',smp('victory-fist-pump',16),'sword',16)
# riders: hips, legs and rein hand stay in the saddle, the body from the waist up does the fighting
UPB=[RN[b] for b in RN if any(b.startswith(x) for x in('spine_02','spine_03','neck','head','clavicle_r','upperarm_r','lowerarm_r','hand_r')) or (b.endswith('_r') and b.startswith(('index','middle','ring','pinky','thumb')))]
LAR=[RN[b] for b in RN if b.endswith('_l') and b.startswith(ARMS)]
def rider(F,fps):
    S=smp('mount-idle',fps); o=[]
    for i,U in enumerate(F):
        M=dict(S[i%len(S)]) if isinstance(S[0],dict) else {j:m for j,m in enumerate(S[i%len(S)])}; X=M[RN['spine_01']]@np.linalg.inv(U[RN['spine_01']]); s3=M[RN['spine_03']]; new={j:X@U[j] for j in UPB}; Y=new[RN['spine_03']]@np.linalg.inv(s3)
        for j in LAR: new[j]=Y@M[j]
        M.update(new); o.append(M)
    return o
put('rcut1',rider(smp('one-hand-slash-combo',20,0,1.2,False),20),'sword',20); put('rcut2',rider(smp('sword-regular-a',24,loop=False)+smp('sword-regular-a-rec',24,loop=False),24),'sword',24); put('rcut3',rider(smp('sword-regular-c',24,loop=False),24),'sword',24)
A=np.stack(fr_)[:,:,:3,:].reshape(len(fr_),-1,4).astype(np.float16)      # frames, bones*3, 4
def rd(f): s=open(V+f).read(); i,j=s.index('{'),s.rindex(')'); return s[:i],json.loads(s[i:j]),s[j:]
def merge(f,keys,cut):
    a,d,z=rd(f); an=d['anim']; nb=an['bones']; X=np.frombuffer(base64.b64decode(an['d']),np.float16).reshape(an['frames'],nb*3,4); base=an.get('base',an['frames']); X=X[:base]; c={k:v for k,v in an['clips'].items() if v[0]<base}
    q=[X]; n=base
    for k in keys:
        s,m,fps=clips[k]; Y=A[s:s+m].astype(np.float64)
        if cut:   # the WWII men have no bowstring bones, and hold their weapon by their own grip
            Y=Y[:,:nb*3].copy()
            if k in('die4','cheer2','cheer3','rcut1','rcut2','rcut3'):
                H=BONES.index('hand_r'); W=nb-1; o=c['die0'][0]; M4=lambda B,b:np.vstack([B[b*3:b*3+3].astype(np.float64),[0,0,0,1]]); G0=np.linalg.inv(M4(X[o],H))@M4(X[o],W)
                for i in range(m): Y[i,W*3:W*3+3]=(M4(Y[i],H)@G0)[:3]
        q.append(Y.astype(np.float16)); c[k]=[n,m,fps]; n+=m
    an.update(d=base64.b64encode(np.concatenate(q).tobytes()).decode(),frames=n,clips=c,base=base); open(V+f,'w').write(a+json.dumps(d,separators=(',',':'))+z); print(f,'frames',n,'bones',nb)
merge('art-eras.js',list(clips),False); merge('art-units.js',['ghit','ghit2','gidle','die4','cheer2','cheer3','rcut1','rcut2','rcut3'],True)

# horses: grazing, a toss of the head, a kick
hs=full[full.index("HG=G('/home"):full.index("pal=image(HG,0)")]; exec(compile(hs,'h','exec')); sp=up('spine_2'); IBH=np.stack([np.linalg.inv(HR[HN[b]]) for b in HB])
a,d,z=rd('art-units.js'); h=d['hanim']; nb=h['bones']; base=h.get('base',h['frames']); X=np.frombuffer(base64.b64decode(h['d']),np.float16).reshape(h['frames'],nb*3,4)[:base]; sad=h['saddle'][:base*12]; c={k:v for k,v in h['clips'].items() if v[0]<base}; q=[X]; n=base
for k,f,fps,t1 in(('graze','hx-eating',12,None),('toss','hx-headbut',24,None),('kick','hx-kick',24,None)):
    F,_,_=sample(f,fps,HG,0,t1,False); c[k]=[n,len(F),fps]; n+=len(F)
    q.append(np.stack([np.stack([M[HN[b]] for b in HB])@IBH for M in F])[:,:,:3,:].reshape(len(F),-1,4).astype(np.float16))
    for M in F: sad+=[round(float(v),4) for v in (M[HN[sp]]@np.linalg.inv(HR[HN[sp]]))[:3].reshape(-1)]
h.update(d=base64.b64encode(np.concatenate(q).tobytes()).decode(),frames=n,clips=c,saddle=sad,base=base); open(V+'art-units.js','w').write(a+json.dumps(d,separators=(',',':'))+z); print('horse',c)
