# writes visuals/art-people.js: ten heads (differences from the first), where each corner lies on the skin, the copies for the distance, four skins, one picture for hands and limbs, and their relief as height
import sys; sys.path.insert(0,'/tmp/man'); import numpy as np, cv2, json, base64, re, io
from PIL import Image; import contextlib
with contextlib.redirect_stdout(io.StringIO()): import limbs as LB; import skin_uv as SU
RT='/home/claude/ag-soldiers/visuals/'; z=np.load('/tmp/ppl/heads.npz'); s=np.load('/tmp/ppl/skin.npz'); l=np.load('/tmp/ppl/limbs.npz')
b=lambda a,t:base64.b64encode(np.asarray(a).astype(t).tobytes()).decode()
md=open(RT+'art-mdman.js').read(); MD=json.loads(md[md.index('artMd=')+6:md.rindex('}')+1]); un=lambda q,t=np.uint16:np.frombuffer(base64.b64decode(q),t)
K=SU.Skin(z); hx=[K.index(un(q).reshape(-1,3).astype(int)) for q in MD['head']]; Hd=LB.Hand(); hn=[np.array([Hd.tri(t) for t in un(q).reshape(-1,3).astype(int)]) for q in MD['hand']]; wr=[np.array([Hd.tri(t) for t in un(q).reshape(-1,3).astype(int)]) for q in MD['wrist'] if q]
uvq=lambda u:np.where(u<-100,65535,np.clip(u/1024*65000,0,65000)).round()
Pa=z['a_P']; SC=.036; heads={}; far=0
for k in 'abcdefghij':
    d=z[k+'_P']-Pa; far=max(far,np.abs(d).max()); heads[k]=dict(d=b((np.sign(d)*(np.minimum(np.abs(d)/SC,1)**(1/1.7))*127).round(),np.int8) if k!='a' else '',e=[round(float(v),5) for v in [*z[k+'_ec'],z[k+'_er']]],m=[round(float(v),4) for v in z[k+'_mo']])
print('largest difference mm',(far*1000).round(1))
def x(k): return np.clip(np.c_[z['a_x1'],z['a_x2']]/.036*127,-127,127).round()
at=K.uv/1024; o=np.array(K.of); ix=np.clip(K.uv.round().astype(int),0,1023); thin=np.where(K.uv[:,0]<-100,0,s['thin'][ix[:,1],ix[:,0]])
kind=np.zeros(len(Pa),np.uint8); kind[z['uv'][:,0]<0]=1; kind[z['nk']]=0; kind[z['T']]=2
# relief as height, in units of a texel
def H(g,cl=1.0):
    # height from its slopes, by the least squares of Fourier; only what is finer than about 24 texels matters
    gx,gy=-g[...,0],-g[...,1]; n=gx.shape[0]; f=np.fft.fftfreq(n); u,v=np.meshgrid(f,f); D=(2j*np.pi*u); E=(2j*np.pi*v); q=np.abs(D)**2+np.abs(E)**2; q[0,0]=1; G=(np.conj(D)*np.fft.fft2(gx)+np.conj(E)*np.fft.fft2(gy))/q; G*=(1-np.exp(-q/(2*np.pi/40)**2)); return np.real(np.fft.ifft2(G))
RNG=1.6; hq=lambda h:np.clip(h/RNG*.5+.5,0,1)
h0,h1,h2=H(np.clip(s['g0'],-1.2,1.2)),H(np.clip(s['g1'],-1.2,1.2)),H(np.clip(l['g'],-1.2,1.2)); print('height range',[np.percentile(np.abs(h),[50,99,99.9]).round(2).tolist() for h in(h0,h1,h2)])
sp=np.maximum(l['gl'],l['hr']); T=[hq(h0),s['hair'],s['stub'],hq(h1),hq(h2),sp]; G=np.vstack([np.hstack(T[i:i+2]) for i in(0,2,4)])
def webp(a,q,gray=False): f=io.BytesIO(); Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(f,'WEBP',quality=q,method=6); return base64.b64encode(f.getvalue()).decode()
g8=lambda c:np.clip(c,0,1)**(1/2.2)
pics=[webp(g8(s[k]),93) for k in('fair','ruddy','asian','dark')]+[webp(g8(l['col']),88)]; rl=webp(np.repeat(G[...,None],3,2),86); print('skins kB',[len(p)//1000 for p in pics],'relief',len(rl)//1000)
import os
CL={}; CT=[]
for n_ in('jacket','trousers'):
    f_=f'/tmp/ppl/b_{n_}.npz'
    if not os.path.exists(f_): continue
    c=np.load(f_); W=c['W']; o3=np.argsort(-W,1)[:,:3]; w3=np.take_along_axis(W,o3,1); w3/=w3.sum(1,keepdims=True); CL[n_]=dict(n=len(c['P']),p=b((c['P']-[0,1,0])*16000,np.int16),nn=b(np.clip(c['N']*127,-127,127).round(),np.int8),a=b(np.clip(c['A'],0,1)*255,np.uint8),uv=b(np.clip(c['uv']/1024*65000,0,65000).round(),np.uint16),b=b(o3,np.uint8),w=b((w3*255).round(),np.uint8),i=[b(c[f'i{j}'],np.uint16) for j in range(4)]); h=c['h']; CT+=[c['g'][...,0]/3.2+.5,c['g'][...,1]/3.2+.5,c['ao'],np.clip(h/4+.5,0,1)]
ct=webp(np.repeat(np.vstack([np.hstack(CT[i:i+2]) for i in range(0,len(CT),2)])[...,None],3,2),84) if CT else ''; print('cloth kB',len(ct)//1000,{k:len(json.dumps(v))//1000 for k,v in CL.items()})
O=dict(cl=CL,cloth=ct,s=16000,sc=SC,oy=1.5,n=len(Pa),p=b((Pa-[0,1.5,0])*16000,np.int16),nn=b(np.clip(z['a_N']*127,-127,127).round(),np.int8),a=b(z['a_A']*255,np.uint8),x=b(x('a'),np.int8),k=b(kind,np.uint8),b=b((z['B']*255).round(),np.uint8),of=b(o[len(Pa):],np.uint16),uv=b(uvq(K.uv),np.uint16),th=b(thin*255,np.uint8),i=[b(q,np.uint16) for q in hx],heads=heads,
 hand=dict(of=b(np.array(Hd.of)[len(LB.Hp):],np.uint16),uv=b(uvq(Hd.uv),np.uint16),i=[b(q,np.uint16) for q in hn],w=[b(q,np.uint16) for q in wr]),limb=dict(hw=LB.HW,hb=LB.HB),rng=RNG,skin=pics,relief=rl,med=[[round(float(v),4) for v in np.median(s[k][s['cov']],0)] for k in('fair','ruddy','asian','dark')]+[[round(float(v),4) for v in l['med']]])
t='/* Ten heads, their skins, and the skin of hands and limbs. Shapes: MakeHuman base mesh and targets (makehumancommunity, CC0). All colour and relief painted by tools/visuals/people/*.py, our own */\nif(window.HGV)HGV.artPpl='+json.dumps(O,separators=(',',':'))+';\n'
open(RT+'art-people.js','w').write(t); print('art-people.js kB',len(t)//1000,{k:len(json.dumps(v))//1000 for k,v in O.items() if len(json.dumps(v))>8000})
