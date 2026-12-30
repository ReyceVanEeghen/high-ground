"""python3 pack.py -> visuals/art-men.js : every new man at four distances"""
import sys,json,base64,time,importlib; from lib import *
MEN={k:('rome','rome2',k,{}) for k in('archer_P','velite_P','eques_P','rcrew_P','leg_E','archer_E','velite_E','eques_E','rcrew_E')}
MEN.update({'leg_P':('rome','rome','legionary',{}),'cent_P':('rome','rome','legionary',dict(centurion=True))})
MEN.update({k:('gk','gk',f,{}) for k,f in dict(ghop_P='hoplite',gchop_P='spartan',gimm_E='immortal',garch_P='gk_archer',gcarch_P='civ_archer',gparch_E='persian_archer',gpel_P='peltast',gcpel_P='civ_peltast',graid_E='raider',geq_P='gk_rider',gceq_P='civ_rider',gpeq_E='persian_rider').items()})
MEN.update({k:('med','med',f,{}) for k,f in dict(maa='man_at_arms',knight='knight',longbow='longbowman',xbow='crossbowman',mcrew='crewman').items()})
MEN.update({k:('nap','nap',k,{}) for k in('line_P','line_E','gren_P','gren_E','skirm_P','skirm_E','hussar')}); MEN['ncrew']=('nap','nap','gunner',{})
MEN.update({'ghop_Pc':('gk','gk','captain',{}),'gchop_Pc':('gk','gk','civ_captain',{}),'mcap':('med','med','captain',{})})
BEARD={'ghop_Pc':1,'ghop_P':1,'cent_P':1,'leg_E':1,'archer_E':1,'eques_E':1,'gimm_E':1,'gparch_E':1,'gpeq_E':1,'graid_E':1,'garch_P':1,'gpel_P':1}   # who wears a beard: visuals/hg-man.js grows it
BUD=[26000,8200,2700,640]; RAYS=[40,28,20,14]
def zip_(a,t):
    """differences from point to point, one byte plane after another (see unz in visuals/hg-visuals.js)"""
    a=np.asarray(a).astype(t); a=a.reshape(len(a),-1); c=a.shape[1]; w=a.dtype.itemsize; u=a.astype(np.int64); d=np.diff(u,axis=0,prepend=0); m=(1<<(8*w))-1; h=1<<(8*w-1); d=((d+h)&m)-h; z=((d<<1)^(d>>(8*w-1)))&m; z=z.T.reshape(-1); B=z.astype(np.uint8).tobytes() if w==1 else (z&255).astype(np.uint8).tobytes()+(z>>8).astype(np.uint8).tobytes(); return dict(z=base64.b64encode(B).decode(),w=w,c=c)
def pk(d):
    b=zip_; W=d['W']; o=np.argsort(-W,1)[:,:3]; w=np.take_along_axis(W,o,1); w/=w.sum(1,keepdims=True); q=(w*255).round(); q[:,0]+=255-q.sum(1); wp=o[:,0]>=22; P=d['P']-np.where(wp[:,None],0,1)*np.array([0,1.,0]); L=d['L'].copy(); sk=L==LAY.index('skin'); U=d['U'].copy(); U[sk]=[2,0]; U[L==0]=0; L[sk]=0
    u=np.modf(U)[0]*0+U; assert np.abs(P).max()<2.7,np.abs(P).max(); C=np.clip(np.sqrt(np.clip(d['C'],0,2)/2)*255,0,255).round()
    return dict(n=len(P),p=b((P*12000).round(),np.int16),nn=b(np.clip(d['N']*127,-127,127).round(),np.int8),u=b(np.clip(U*4096,-32767,32767).round(),np.int16),c=b(np.c_[C,np.clip(d['T']*255,0,255)],np.uint8),l=b(L,np.uint8),b=b(o,np.uint8),w=b(q,np.uint8),i=b(d['I'].reshape(-1,3),np.uint16))
if __name__=='__main__':
    only=sys.argv[1].split(',') if len(sys.argv)>1 else sorted({v[0] for v in MEN.values()}); tot=0
    for era in only:   # a file for each army, fetched when its campaign is opened
        D={'lay':LAY,'men':{},'beard':{k:1 for k in BEARD if MEN[k][0]==era}}
        for k,(file,mod,fn,kw) in MEN.items():
            if file!=era: continue
            f=getattr(importlib.import_module(mod),fn); t=time.time(); L=[]
            for q in range(4): m=f(q,**kw).fit(BUD[q]); d=m.bake(RAYS[q],body=q<3); assert len(d['P'])<65536; L.append(pk(d)); print(k,q,'points',len(d['P']),'faces',len(d['I']),end=' | ')
            D['men'][k]=L; print(round(time.time()-t,1),'s')
        s='/* The men of the older armies, whole: armour, clothes, shields and weapons at four distances. Bodies: MakeHuman (CC0). Everything they wear is our own work: tools/visuals/men/ */\nif(window.HGV&&HGV.menIn)HGV.menIn('+json.dumps(era)+','+json.dumps(D,separators=(',',':'))+');\n'; open(ROOT+'/visuals/art-men-'+era+'.js','w').write(s); print(era,'bytes',len(s))
