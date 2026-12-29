# a tunic: loose, belted, to just above the knee. One piece of cloth, two lengths of sleeve
from cloth import *
scene(1500,900,16)
def nn(P,F):
    N=np.zeros_like(P)
    for f in F:
        q=P[f]; N[f]+=np.cross(q[1]-q[0],q[2]-q[0])
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
arms=['clavicle_l','upperarm_l','lowerarm_l','clavicle_r','upperarm_r','lowerarm_r','spine_01','spine_02','spine_03','pelvis','hand_l','hand_r','thigh_l','thigh_r']
P,F=cut(PB,BF,lambda c:(c[:,1]>.90)&(c[:,1]<1.56)&(np.abs(c[:,0])<.72)); P=P+nn(P,F)*np.interp(np.abs(P[:,0]),[0,.2,.27,.5,.66],[.018,.020,.032,.026,.014])[:,None]
k=56; an=np.arange(k)/k*2*np.pi; ring=lambda y,rx,rz,cz:np.c_[np.sin(an)*rx,np.full(k,y),np.cos(an)*rz+cz]
R=[ring(1.12,.150,.105,-.045),ring(1.0,.170,.124,-.045),ring(.92,.196,.156,-.040),ring(.78,.226,.196,-.032),ring(.52,.262,.240,-.026)]; EP=np.concatenate(R); EF=[[i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j] for i in range(4) for j in range(k)]+[list(range(k))[::-1],list(range(4*k,5*k))]
P,F=vox(P,F,.0138,(EP,EF),8); P,F=cut(P,F,lambda c:(np.abs(c[:,0])<.655)&(c[:,1]>.600)&~((np.hypot(c[:,0],(c[:,2]+.050)*.95)<.088)&(c[:,1]>1.474))); P,_=edge(P,F); W_=weights(P,arms,F=F,smooth=16)
# below the belt the cloth hangs from the hips and is pushed by the thighs, more the lower it is
x=np.abs(P[:,0]); sk=np.clip((.99-P[:,1])/.30,0,1)*(x<.3); belt=np.exp(-((P[:,1]-1.005)/.016)**4)*(x<.25); neck=(np.hypot(P[:,0],P[:,2]+.05)<.105)&(P[:,1]>1.45); cuff=x>.630
s=np.clip(P[:,0]/.14+.5,0,1); s=s*s*(3-2*s); bk=np.where(P[:,2]<-.06,.62,.88); WS=np.zeros_like(W_); a=np.clip(sk*1.5,0,1)*bk; WS[:,0]=1-a; WS[:,BI['thigh_l']]=a*s; WS[:,BI['thigh_r']]=a*(1-s); m=np.clip(sk*5,0,1)[:,None]; W_=W_*(1-m)+WS*m; W_/=W_.sum(1,keepdims=True)
pin=np.maximum.reduce([belt*.9,neck*1.,cuff*1.,np.full(len(P),.05)*(1-sk),.20*np.exp(-((x-.20)/.05)**2)*(P[:,1]>1.2)])
c=np.array([0,0,-.045]); d=P-c; d[:,1]=0; P=P-d*(belt*.07)[:,None]
RS=P.copy(); RS[:,1]=1.005+(P[:,1]-1.005)*np.where(P[:,1]>1.005,1.09,1.0); xx=np.abs(P[:,0]); RS[:,0]=np.sign(P[:,0])*(xx+np.clip(xx-.20,0,1)*.13)*np.where(P[:,1]<.95,1.05,1); print('tunic',len(P),len(F))
Q,R0=hang(P,F,W_,pin,dict(shrink=-.02,bend=1.3,ten=18,com=10,rest=RS))
D=R0-P; L=np.where(P[:,0]>.14)[0]; tr=cKDTree(P[L]); rr=np.where(P[:,0]<-.15)[0]; dd,i=tr.query(P[rr]*[-1,1,1],k=4); q=1/(dd+.001)**2; q/=q.sum(1,keepdims=True); DM=(D[L][i]*q[:,:,None]).sum(1)*[-1,1,1]; b=np.clip((np.abs(P[rr,0])-.16)/.07,0,1)[:,None]*(P[rr,1]>1.2)[:,None]; D[rr]=D[rr]*(1-b)+DM*b; R0=lap(P+D,F,1); Q=skin(R0,W_,MP)[0]
np.savez('/tmp/man/tunic.npz',P=R0,F=np.array([f if len(f)==4 else f+[f[2]] for f in F]),W=W_,Q=Q)
BQ,_=skin(PB,WB,MP); X2,C2=anims(); a0,n0=C2['run'][:2]; M2=X2[a0+5]
for i,rz in enumerate((.3,-1.2,3.3)): o=(-.75+i*.75,0,0); mesh(BQ,BF,None,o,rz=rz); mesh(Q,F,(.30,.26,.19),o,.9,rz=rz)
q2,_=skin(R0,W_,M2); b2,_=skin(PB,WB,M2); mesh(q2,F,(.30,.26,.19),(1.5,0,0),.9,rz=1.0); mesh(b2,BF,None,(1.5,0,0),rz=1.0)
shoot('/tmp/man/tunic.jpg',(.35,1.0,4.3),(.35,.92,0),48)
