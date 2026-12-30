# looks at the faces: facev.py out.jpg "a:fair,b:ruddy,..." [yaw]
import sys; from glv import *; import skin_uv as SU
z=np.load('/tmp/ppl/heads.npz'); s=np.load('/tmp/ppl/skin.npz'); LAY=['fair','ruddy','asian','dark']
_K=SU.Skin(z); _i=_K.index(z['F']); IX=(_i,np.array(_K.of)); UV=_K.uv/1024
def pad(x,v): return x
tA=array([np.dstack([np.clip(pad(s[k],.3),0,1)**(1/2.2),pad(s['thin'],0)]) for k in LAY],True); e=lambda g:np.clip(pad(g,0)*.5+.5,0,1); tN=array([np.dstack([e(s['g0']),pad(s['cav'],1)*.8,pad(s['hair'],0)]),np.dstack([e(s['g1']),pad(s['stub'],0),pad(s['hair'],0)])])
SKIN='''void main(){vec3 N=normalize(vN),wrap=vec3(.42,.17,.10);float rg=.5,mt=0.,ao=vC.a,trans=0.,f0=.028;vec3 k;float L=vKd.x,age=vKd.y,beard=vKd.z,hv=vKd.w;
if(vU.x<-5.){k=vC.rgb;rg=.55;wrap*=.4;}
else{vec4 a=texture(tA,vec3(vU,L)),q=texture(tN,vec3(vU,0.)),r=texture(tN,vec3(vU,1.));k=a.rgb;trans=a.a;float cav=q.b/.8,hr=q.a,st=r.b*beard;vec2 g=(q.xy-.5)*2.+(r.xy-.5)*2.*age;N=bump(N,g,vU);vec3 hc=mix(vec3(.022,.015,.011),vec3(.15,.095,.048),hv);k*=cav;k=mix(k,hc*(.75+.5*kn3(vO*900.)),hr*.96);k=mix(k,hc*1.4,st*.62);k=mix(k,k*vec3(.80,.86,.90),clamp(beard*.35*smoothstep(.0,.25,textureLod(tN,vec3(vU,1.),4.).b),0.,1.));
 rg=mix(.46,.56,kn3(vO*60.))+hr*.10;rg=mix(rg,.36,smoothstep(.028,.012,abs(vO.x))*smoothstep(1.64,1.72,vO.y)*step(.05,vO.z)*.6);wrap*=1.-hr;}'''
EYE='''void main(){vec3 N=normalize(vN),wrap=vec3(.12,.05,.04);float rg=.07,mt=0.,ao=.75,trans=0.,f0=.035;vec2 e=vU;float r=length(e),an=atan(e.y,e.x);vec3 ir=vKd.rgb*(.55+.75*kn3(vec3(cos(an)*9.,sin(an)*9.,r*6.)))*mix(.55,1.25,smoothstep(.20,.42,r))+.02*step(kn3(vec3(an*14.,r*3.,2.)),.35);
vec3 wh=vec3(.56,.50,.46)*(1.-.30*smoothstep(.5,1.,r));wh=mix(wh,vec3(.50,.20,.16),.35*smoothstep(.62,1.05,abs(e.x))+.12*smoothstep(.62,.8,kn3(vec3(e*vec2(9.,26.),3.)))*smoothstep(.5,.9,abs(e.x)));vec3 k=mix(ir,wh,smoothstep(.435,.485,r));k*=1.-.60*smoothstep(.37,.44,r)*(1.-smoothstep(.44,.52,r));k=mix(vec3(.004),k,smoothstep(.150,.185,r));k*=mix(.38,1.,smoothstep(.52,-.10,e.y));'''
def head(k,layer,age=0,beard=.4,hair=.2,iris=(.10,.06,.03),off=(0,0,0),yaw=0,x=None):
    P=z[k+'_P']+(0 if x is None else z[k+x]); N=z[k+'_N'].copy(); A=z[k+'_A']; pk=z[k+'_pk']; T=z['T']; I,of=IX; V=P[of]; N=N[of]; uv=UV; C=np.ones((len(V),4)); C[:,3]=np.clip(.25+.85*A[of],0,1); dark=uv[:,0]<-5; C[dark,:3]=(.05,.014,.012); tt=T[of]; C[tt,:3]=(.34,.30,.23)
    c,s_=np.cos(yaw),np.sin(yaw); Ry=np.array([[c,0,s_],[0,1,0],[-s_,0,c]]); o=np.array(off); M=lambda q:(q-[0,1.66,0])@Ry.T+[0,1.66,0]+o; it=[(vao(M(V),N@Ry.T,V,uv,C,(LAY.index(layer),age,beard,hair),I),SKIN)]; ec=z[k+'_ec'];er=float(z[k+'_er'])
    for sx in(1,-1):
        nu,nv=10,28; u,v=np.meshgrid(np.linspace(0,1.45,nu+1),np.arange(nv)/nv*2*np.pi,indexing='ij'); e=np.stack([np.sin(u)*np.cos(v),np.sin(u)*np.sin(v),np.cos(u)],-1).reshape(-1,3); e2=e.copy(); bul=np.clip(1-(u.ravel()/.46)**2,0,1)*.055; q=e*(1+bul[:,None])*er+ec*[sx,1,1]; J=[]
        for i in range(nu):
            for j in range(nv): a=i*nv+j;b=i*nv+(j+1)%nv; J+=[a,a+nv,b,b,a+nv,b+nv]
        it.append((vao(M(q),e@Ry.T,q,e[:,:2],(1,1,1,1),(*iris,0),J),EYE))
    return it
if __name__=='__main__':
    sp=[q.split(':') for q in sys.argv[2].split(',')]; yaw=float(sys.argv[3]) if len(sys.argv)>3 else .35; IR=[(.10,.055,.028),(.16,.22,.28),(.13,.15,.08),(.20,.26,.30),(.07,.035,.018)]; it=[]; n=len(sp)
    for i,q in enumerate(sp): it+=head(q[0],q[1],age=float(q[2]) if len(q)>2 else .3,beard=float(q[3]) if len(q)>3 else .4,hair=[.15,.45,.05,.02,.7][i%5],iris=IR[i%5] if q[1] in('fair','ruddy') else IR[4],off=((i-(n-1)/2)*.27,0,0),yaw=yaw)
    W=min(1800,460*n); render(sys.argv[1],it,[(0,1.67,1.1 if n<3 else 1.5,0,1.645,0,{1:20,2:22}.get(n,17))],W,720 if n>1 else 900,tA,tN,ground=None,R=.9,c0=(0,1.65,0))
