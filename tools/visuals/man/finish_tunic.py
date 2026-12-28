from finish import *
def bump_tunic(P,F):
    N=nn(P,F); x=np.abs(P[:,0]); s=np.sign(P[:,0]); y=P[:,1]; z=P[:,2]; d=np.zeros(len(P)); arm=ss(.19,.25,x)*(y>1.2); to=1-arm; a=np.arctan2(z+.068,y-1.455); fr=.5+.5*np.sin(a); av=a*.055
    d+=arm*fold(x+av*.35*s,av,.052,61,P)*.0150*np.exp(-((x-.440)/.070)**2)*(.30+.70*fr); d+=arm*fold(x-av*.25*s,av,.044,63,P)*.0120*np.exp(-((x-.600)/.055)**2); d+=arm*fold(av+(x-.2)*.8,x,.055,65,P)*.0100*np.exp(-((x-.285)/.085)**2)
    th=np.arctan2(P[:,0],z+.045)*.17; d+=to*fold(th,y*1.4,.050,67,P,.8)*np.exp(-np.clip(y-1.015,0,1)/.085)*(y>1.0)*.0140; d+=to*ss(1.0,.95,y)*fold(th,y*.45,.058,69,P,.45,1.15)*np.interp(y,[.6,.95],[.0135,.0100])
    d+=to*fold(x*.62+(1.42-y)*.78,x*.78-(1.42-y)*.62,.070,71,P,.9)*.0110*ss(.04,.12,x)*ss(1.04,1.15,y)*ss(1.47,1.36,y); d+=to*(.0190*np.exp(-((y-1.062)/.036)**2)-.0060*np.exp(-((y-1.004)/.013)**2))
    return P+N*(d-.0012)[:,None]
def reweigh(P,W_):
    """the skirt lies on the thigh and goes with it; between the legs it is shared"""
    x=P[:,0]; ax=np.abs(x); y=P[:,1]; m=np.clip((.985-y)/.075,0,1)*(ax<.33)*(y<1.1); m=m*m*(3-2*m); s=np.clip(x/.12+.5,0,1); s=s*s*(3-2*s); bk=np.interp(P[:,2],[-.12,-.03],[.70,.97]); W2=np.zeros_like(W_); W2[:,0]=1-bk; W2[:,BI['thigh_l']]=bk*s; W2[:,BI['thigh_r']]=bk*(1-s); return W_*(1-m[:,None])+W2*m[:,None]
def sub(P,F,W_,k): Q,G_=cut(P,F,k); i=cKDTree(P).query(Q)[1]; return Q,G_,W_[i]
if __name__=='__main__':
    scene(1500,900,16); P,F,W_=load('tunic'); P=clear(P,np.where(np.abs(P[:,0])>.6,.004,.010)*(P[:,1]>.62)); P=lap(P,F,2); P=bump_tunic(P,F); P,_=edge(P,F,it=22); W_=reweigh(P,W_)
    b=((P[:,1]<.66)&(np.abs(P[:,0])<.3)).astype(float); P=lap(P,F,3,.4,b)
    turn=lambda c:np.array([-np.sign(c[0]),0,0]) if abs(c[0])>.15 else np.array([0,1.,0]) if c[1]<1. else np.array([0,-1.,0])
    G3={}; G3['long']=hem(P,F,W_,turn)
    for nm,x0 in(('short',.372),('vest',.212)): Q,f,w=sub(P,F,W_,lambda c:np.abs(c[:,0])<x0+.012*np.sin(c[:,2]*60)*0); Q,_=edge(Q,f,it=14); G3[nm]=hem(Q,f,w,turn)
    # bare legs
    Q,f=cut(PB,BF,lambda c:(c[:,1]<.655)&(c[:,1]>.055)); i=cKDTree(PB).query(Q)[1]; G3['legs']=(Q,f,WB[i])
    b64=lambda a,t:base64.b64encode(np.ascontiguousarray(np.asarray(a).astype(t)).tobytes()).decode(); S_=16000; D={}
    def pk(P,F,W_,A):
        N=nn(P,[list(f) for f in F]); o=np.argsort(-W_,1)[:,:3]; w=np.take_along_axis(W_,o,1); w/=w.sum(1,keepdims=True); T=[t for f in F for t in ([[f[0],f[1],f[2]]] if len(f)==3 else [[f[0],f[1],f[2]],[f[0],f[2],f[3]]])]
        return dict(n=len(P),p=b64((P-[0,1.,0])*S_,np.int16),nn=b64(np.clip(N*127,-127,127).round(),np.int8),a=b64(np.clip(A*255,0,255),np.uint8),b=b64(o,np.uint8),w=b64((w*255).round(),np.uint8),i=b64(T,np.uint16))
    out={}
    for k,(P,F,W_) in G3.items():
        tr=[BVHTree.FromPolygons([Vector(p) for p in P],F)]+([BT] if k!='legs' else []); A=aoc(P,F,tr) if k!='legs' else np.ones(len(P)); out[k]=(P,F,W_,A)
        hi,lo=dict(long=(9500,1250),short=(8200,1050),vest=(7000,900),legs=(5200,420))[k]; D[k]=[pk(*(thin(*out[k],n) if n<sum(len(f)-2 for f in F) else out[k])) for n in(hi,lo)]; print(k,len(P),'ao',A.mean().round(2))
    t='/* The tunic of the older armies, with long sleeves, short ones or none, and bare legs. Cut on an anatomical body (MakeHuman, CC0) and hung as real cloth: tools/visuals/man/tunic.py, finish_tunic.py */\nif(window.HGV&&HGV.artCoat)HGV.artCoat.t='+json.dumps(D,separators=(',',':'))+';\n'; open('/home/claude/reycevaneeghen/high-ground/visuals/art-tunic.js','w').write(t); print('bytes',len(t))
    X2,C2=anims(); BQ,_=skin(PB,WB,MP); a0,n0=C2['run'][:2]; M2=X2[a0+5]
    for i,(rz,k,M) in enumerate(((.3,'short',MP),(-1.2,'long',MP),(3.3,'short',MP),(1.0,'short',M2))):
        o=(-.75+i*.75,0,0); 
        for q,c in((k,(.30,.26,.19)),('legs',(.45,.27,.18))): P,F,W_,A=out[q]; mesh(skin(P,W_,M)[0],F,np.array(c)*(.30+.70*np.clip(A*1.25,0,1)[:,None]),o,.9,rz=rz)
    shoot('/tmp/man/tunic2.jpg',(.35,1.0,4.3),(.35,.92,0),48)
