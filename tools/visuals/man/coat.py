from cloth import *
scene(1500,900,16); bpy.context.scene.unit_settings.system='NONE'
arms=['clavicle_l','upperarm_l','lowerarm_l','clavicle_r','upperarm_r','lowerarm_r','spine_01','spine_02','spine_03','pelvis','hand_l','hand_r','thigh_l','thigh_r']
# --- coat
P,F=cut(PB,BF,lambda c:(c[:,1]>.90)&(c[:,1]<1.56)&(np.abs(c[:,0])<.72)); N=normals_=None
import numpy as np
def nn(P,F):
    N=np.zeros_like(P)
    for f in F:
        q=P[f]; N[f]+=np.cross(q[1]-q[0],q[2]-q[0])
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
P=P+nn(P,F)*np.interp(np.abs(P[:,0]),[0,.2,.25,.5,.66],[.016,.018,.022,.020,.012])[:,None]
k=48; an=np.arange(k)/k*2*np.pi; ring=lambda y,rx,rz,cz:np.c_[np.sin(an)*rx,np.full(k,y),np.cos(an)*rz+cz]
R=[ring(1.12,.150,.105,-.045),ring(1.0,.168,.122,-.045),ring(.90,.190,.150,-.040),ring(.74,.215,.185,-.035)]; EP=np.concatenate(R); EF=[[i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j] for i in range(3) for j in range(k)]+[list(range(k))[::-1],list(range(3*k,4*k))]
P,F=vox(P,F,.0125,(EP,EF),8); print('coat solid',len(P),P.min(0).round(2),P.max(0).round(2))
P,F=cut(P,F,lambda c:(np.abs(c[:,0])<.664)&(c[:,1]>.815)&~((np.hypot(c[:,0],(c[:,2]+.050)*.95)<.082)&(c[:,1]>1.478)))
P,_=edge(P,F); W_=weights(P,arms,F=F,smooth=14)
x=np.abs(P[:,0]); belt=np.exp(-((P[:,1]-1.005)/.016)**4)*(x<.25); neck=(np.hypot(P[:,0],P[:,2]+.05)<.098)&(P[:,1]>1.45); cuff=x>.640; yoke=np.clip((P[:,1]-1.44)/.04,0,1)*(x<.17)*.25
pin=np.maximum.reduce([belt*.9,neck*1.,cuff*1.,yoke,np.full(len(P),.10),.22*np.exp(-((x-.20)/.05)**2)*(P[:,1]>1.2)]); 
# drawn in at the belt
c=np.array([0,0,-.045]); d=P-c; d[:,1]=0; P=P-d*(belt*.085)[:,None]
RS=P.copy(); RS[:,1]=1.005+(P[:,1]-1.005)*np.where(P[:,1]>1.005,1.085,1.02); xx=np.abs(P[:,0]); RS[:,0]=np.sign(P[:,0])*(xx+np.clip(xx-.20,0,1)*.12); print('coat',len(P),len(F)); Q,R0=hang(P,F,W_,pin,dict(shrink=-.02,bend=1.6,ten=20,com=12,rest=RS))
# the right sleeve hung against his chest and caught there: it takes the folds of the left one
D=R0-P; L=np.where(P[:,0]>.14)[0]; tr=cKDTree(P[L]); rr=np.where(P[:,0]<-.15)[0]; d,i=tr.query(P[rr]*[-1,1,1],k=4); q=1/(d+.001)**2; q/=q.sum(1,keepdims=True); DM=(D[L][i]*q[:,:,None]).sum(1)*[-1,1,1]; b=np.clip((np.abs(P[rr,0])-.16)/.07,0,1)[:,None]; D[rr]=D[rr]*(1-b)+DM*b; R0=lap(P+D,F,1); Q=skin(R0,W_,MP)[0]
np.savez('/tmp/man/coat.npz',P=R0,F=np.array([f if len(f)==4 else f+[f[2]] for f in F]),W=W_,Q=Q)
# --- trousers
legs=['pelvis','thigh_l','calf_l','thigh_r','calf_r','spine_01','foot_l','foot_r']
P,F=cut(PB,BF,lambda c:(c[:,1]<1.10)&(c[:,1]>.12)&(np.abs(c[:,0])<.3)); P=P+nn(P,F)*np.interp(P[:,1],[.2,.5,.8,1.],[.018,.022,.018,.010])[:,None]
P,F=vox(P,F,.0125,None,6); P,F=cut(P,F,lambda c:(c[:,1]<1.045)&(c[:,1]>.245)); P,_=edge(P,F); W_=weights(P,legs,F=F,smooth=12)
pin=np.maximum.reduce([np.full(len(P),.07),np.clip((P[:,1]-.99)/.03,0,1),np.clip((.285-P[:,1])/.02,0,1)]); cx=np.where(P[:,0]>0,.091,-.091); g=np.clip((.30-P[:,1])/.04,0,1); P[:,0]+=(cx-P[:,0])*g*.16; P[:,2]+=(-.055-P[:,2])*g*.16
RS=P.copy(); RS[:,1]=.99+(P[:,1]-.99)*1.09; print('trousers',len(P),len(F)); Q2,R2=hang(P,F,W_,pin,dict(shrink=-.02,bend=1.6,ten=20,com=12,rest=RS)); np.savez('/tmp/man/trou.npz',P=R2,F=np.array([f if len(f)==4 else f+[f[2]] for f in F]),W=W_,Q=Q2)
