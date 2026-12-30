# small offscreen viewer on software GL: takes meshes as arrays and draws them with the same kind of light as the game
import os,ctypes; os.environ['PYOPENGL_PLATFORM']='egl'; os.environ['LIBGL_ALWAYS_SOFTWARE']='1'; os.environ.setdefault('LP_NUM_THREADS','2')
from OpenGL import EGL as E; from OpenGL.EGL.EXT.platform_base import eglGetPlatformDisplayEXT; import numpy as np; from PIL import Image
d=eglGetPlatformDisplayEXT(0x31DD,None,None);a=ctypes.c_int();b=ctypes.c_int();E.eglInitialize(d,a,b);E.eglBindAPI(E.EGL_OPENGL_API);n=ctypes.c_int();cf=(E.EGLConfig*1)();E.eglChooseConfig(d,(E.EGLint*3)(E.EGL_SURFACE_TYPE,0,E.EGL_NONE),cf,1,n)
cx=E.eglCreateContext(d,cf[0],E.EGL_NO_CONTEXT,(E.EGLint*7)(0x3098,4,0x30FB,5,0x30FD,1,E.EGL_NONE));E.eglMakeCurrent(d,E.EGL_NO_SURFACE,E.EGL_NO_SURFACE,cx)
from OpenGL.GL import *
PRE='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;precision highp sampler2DArray;\n'
VS=PRE+'''layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec3 o;layout(location=3) in vec2 u;layout(location=4) in vec4 c;layout(location=5) in vec4 k;
uniform mat4 V,P;out vec3 vO,vN,vP,wP,wN;out vec2 vU;out vec4 vC,vKd;void main(){vec4 v=V*vec4(p,1.);vP=-v.xyz;vN=mat3(V)*n;vO=o;vU=u;vC=c;vKd=k;wP=p;wN=n;gl_Position=P*v;}'''
HEAD=PRE+'''in vec3 vO,vN,vP,wP,wN;in vec2 vU;in vec4 vC,vKd;uniform mat4 V,S;uniform sampler2DShadow sh;uniform sampler2DArray tA,tN;uniform vec3 sunD,sunC,skyC,gndC;out vec4 oC;
float kh3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float kn3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(kh3(i),kh3(i+vec3(1,0,0)),f.x),mix(kh3(i+vec3(0,1,0)),kh3(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh3(i+vec3(0,0,1)),kh3(i+vec3(1,0,1)),f.x),mix(kh3(i+vec3(0,1,1)),kh3(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 bump(vec3 N,vec2 g,vec2 uv){vec3 X=dFdx(-vP),Y=dFdy(-vP);vec2 a=dFdx(uv),b=dFdy(uv);vec3 p=cross(Y,N),q=cross(N,X),T=p*a.x+q*b.x,B=p*a.y+q*b.y;float m=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20));return normalize(N+(T*m)*g.x+(B*m)*g.y);}
'''
TAIL='''vec3 v=normalize(vP),l=normalize(mat3(V)*sunD),h=normalize(v+l);float nv=max(.02,abs(dot(N,v))),nh=max(0.,dot(N,h)),vh=max(0.,dot(v,h)),nl0=dot(N,l),nl=max(0.,nl0);vec4 sp=S*vec4(wP+normalize(wN)*.0035,1.);vec3 q=sp.xyz/sp.w*.5+.5;float s=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++)s+=texture(sh,vec3(q.xy+vec2(i,j)*1.1/2048.,q.z-.0005));s/=25.;
vec3 w=wrap,df=clamp((vec3(nl0)+w)/(1.+w),0.,1.);df=mix(vec3(nl),df*df,step(.001,w.x));float a2=pow(rg,4.),dd=nh*nh*(a2-1.)+1.,DD=a2/(3.1416*dd*dd),k1=pow(rg+1.,2.)/8.,G=1./(4.*(nl*(1.-k1)+k1)*(nv*(1.-k1)+k1));vec3 F0=mix(vec3(f0),k,mt),F=F0+(1.-F0)*pow(1.-vh,5.);vec3 kd=k*(1.-mt);
vec3 nW=normalize(transpose(mat3(V))*N),rW=reflect(-normalize(transpose(mat3(V))*v),nW);vec3 amb=mix(gndC,skyC,nW.y*.5+.5)*ao,rf=mix(gndC,skyC*1.3,smoothstep(-.3,.5,rW.y))*ao;vec3 FE=F0+(max(vec3(1.-rg),F0)-F0)*pow(1.-nv,5.);
vec3 c=kd/3.1416*sunC*df*mix(vec3(s),clamp(vec3(s)*vec3(1.05,1.,1.)+w*.25*s*(1.-s),0.,1.),1.)+DD*G*F*sunC*nl*s+kd*amb+rf*FE*mix(1.,.35,rg);c+=trans*vec3(.85,.16,.08)*sunC*pow(max(0.,dot(v,-normalize(l+N*.35))),3.)*.55+trans*kd*vec3(.30,.05,.03)*sunC*max(0.,-nl0)*.5;c*=EXPO;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);oC=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);}'''
def sh_(t,s):
    o=glCreateShader(t);glShaderSource(o,s);glCompileShader(o)
    if not glGetShaderiv(o,GL_COMPILE_STATUS): L=s.split('\n'); print(glGetShaderInfoLog(o).decode()[:1500]); raise SystemExit
    return o
def prog(v,f):
    p=glCreateProgram();glAttachShader(p,sh_(GL_VERTEX_SHADER,v));glAttachShader(p,sh_(GL_FRAGMENT_SHADER,f));glLinkProgram(p); assert glGetProgramiv(p,GL_LINK_STATUS),glGetProgramInfoLog(p); return p
def array(L,srgb=False):
    """list of HxWx4 float or uint8 pictures of one size"""
    t=glGenTextures(1);glBindTexture(GL_TEXTURE_2D_ARRAY,t);h,w=L[0].shape[:2];q=np.stack([(np.clip(x,0,1)*255+.5).astype(np.uint8) if x.dtype!=np.uint8 else x for x in L]);glTexImage3D(GL_TEXTURE_2D_ARRAY,0,GL_SRGB8_ALPHA8 if srgb else GL_RGBA8,w,h,len(L),0,GL_RGBA,GL_UNSIGNED_BYTE,q);glGenerateMipmap(GL_TEXTURE_2D_ARRAY)
    for k,v in((GL_TEXTURE_MIN_FILTER,GL_LINEAR_MIPMAP_LINEAR),(GL_TEXTURE_MAG_FILTER,GL_LINEAR),(GL_TEXTURE_WRAP_S,GL_CLAMP_TO_EDGE),(GL_TEXTURE_WRAP_T,GL_CLAMP_TO_EDGE)):glTexParameteri(GL_TEXTURE_2D_ARRAY,k,v)
    glTexParameterf(GL_TEXTURE_2D_ARRAY,0x84FE,8.); return t
def lookat(e,t):
    e=np.array(e,float);f=np.array(t,float)-e;f/=np.linalg.norm(f);s=np.cross(f,[0,1,0]);s/=np.linalg.norm(s);u=np.cross(s,f);m=np.eye(4);m[0,:3]=s;m[1,:3]=u;m[2,:3]=-f;m[:3,3]=-m[:3,:3]@e;return m.astype(np.float32)
def persp(f,a,n=.03,r=60):
    t=1/np.tan(np.radians(f)/2);m=np.zeros((4,4),np.float32);m[0,0]=t/a;m[1,1]=t;m[2,2]=(r+n)/(n-r);m[2,3]=2*r*n/(n-r);m[3,2]=-1;return m
def vao(P,N,O,U,C,K,I):
    n=len(P);v=np.concatenate([np.broadcast_to(np.asarray(x,np.float32),(n,k)) for x,k in((P,3),(N,3),(O,3),(U,2),(C,4),(K,4))],1).astype(np.float32).copy();I=np.asarray(I,np.uint32).ravel();a=glGenVertexArrays(1);glBindVertexArray(a);b=glGenBuffers(2);glBindBuffer(GL_ARRAY_BUFFER,b[0]);glBufferData(GL_ARRAY_BUFFER,v.nbytes,v,GL_STATIC_DRAW);glBindBuffer(GL_ELEMENT_ARRAY_BUFFER,b[1]);glBufferData(GL_ELEMENT_ARRAY_BUFFER,I.nbytes,I,GL_STATIC_DRAW);o=0
    for k,s in enumerate([3,3,3,2,4,4]):glEnableVertexAttribArray(k);glVertexAttribPointer(k,s,GL_FLOAT,False,76,ctypes.c_void_p(o*4));o+=s
    return a,len(I)
DP=prog(PRE+'layout(location=0) in vec3 p;uniform mat4 S;void main(){gl_Position=S*vec4(p,1.);}',PRE+'void main(){}')
GROUND='void main(){vec3 k=vC.rgb*(.88+.16*kn3(wP*9.)+.10*kn3(wP*70.)),N=normalize(vN),wrap=vec3(0.);float rg=.95,mt=0.,ao=1.,trans=0.,f0=.04;'
def render(out,items,cams,W=1600,H=1000,tA=None,tN=None,sun=(-.62,.62,.62),sunC=(3.0,2.75,2.45),sky=(.50,.56,.66),gnd=(.30,.29,.28),bg=(.50,.58,.63),expo=.80,ground=(.50,.48,.47),R=1.6,c0=(0,1.0,0),ss=2,uni=None):
    """items: (vao, fragment body that sets k,N,rg,mt,ao,wrap,trans,f0)"""
    pr={};sun=np.array(sun)/np.linalg.norm(sun);L=lookat(sun*12+np.array(c0),c0);o=np.eye(4,dtype=np.float32);o[0,0]=o[1,1]=1/R;o[2,2]=-2/22;o[2,3]=-24/22;SM=o@L
    its=list(items)
    if ground is not None:
        g=np.array([(-30,0,-30),(30,0,-30),(-30,0,30),(30,0,30)],float);its.append((vao(g,(0,1,0),g,(0,0),(*ground,1),(0,0,0,0),[0,2,1,1,2,3]),GROUND))
    st=glGenTextures(1);glBindTexture(GL_TEXTURE_2D,st);glTexImage2D(GL_TEXTURE_2D,0,GL_DEPTH_COMPONENT32F,2048,2048,0,GL_DEPTH_COMPONENT,GL_FLOAT,None)
    for k,v in((GL_TEXTURE_MIN_FILTER,GL_LINEAR),(GL_TEXTURE_MAG_FILTER,GL_LINEAR),(GL_TEXTURE_COMPARE_MODE,GL_COMPARE_REF_TO_TEXTURE)):glTexParameteri(GL_TEXTURE_2D,k,v)
    sf=glGenFramebuffers(1);glBindFramebuffer(GL_FRAMEBUFFER,sf);glFramebufferTexture2D(GL_FRAMEBUFFER,GL_DEPTH_ATTACHMENT,GL_TEXTURE_2D,st,0);glDrawBuffer(GL_NONE);glViewport(0,0,2048,2048);glClear(GL_DEPTH_BUFFER_BIT);glEnable(GL_DEPTH_TEST);glUseProgram(DP);glUniformMatrix4fv(glGetUniformLocation(DP,'S'),1,True,SM)
    for (a,n),_ in items:glBindVertexArray(a);glDrawElements(GL_TRIANGLES,n,GL_UNSIGNED_INT,None)
    w,h=W*ss,H*ss;fb=glGenFramebuffers(1);glBindFramebuffer(GL_FRAMEBUFFER,fb);rb=glGenRenderbuffers(2)
    for r,f,at in((rb[0],GL_RGBA8,GL_COLOR_ATTACHMENT0),(rb[1],GL_DEPTH_COMPONENT24,GL_DEPTH_ATTACHMENT)):glBindRenderbuffer(GL_RENDERBUFFER,r);glRenderbufferStorage(GL_RENDERBUFFER,f,w,h);glFramebufferRenderbuffer(GL_FRAMEBUFFER,at,GL_RENDERBUFFER,r)
    glViewport(0,0,w,h);glEnable(GL_CULL_FACE);im=[]
    for c in cams:
        glClearColor(*bg,1);glClear(GL_COLOR_BUFFER_BIT|GL_DEPTH_BUFFER_BIT);V=lookat(c[:3],c[3:6]);Pm=persp(c[6],W/H)
        for (a,n),f in its:
            if f not in pr:pr[f]=prog(VS,HEAD+f+TAIL.replace('EXPO',str(expo)))
            p=pr[f];glUseProgram(p);u=lambda k:glGetUniformLocation(p,k)
            for k,m in(('V',V),('P',Pm),('S',SM)):glUniformMatrix4fv(u(k),1,True,m)
            for k,x in(('sunD',sun),('sunC',sunC),('skyC',sky),('gndC',gnd)):glUniform3f(u(k),*x)
            for i,(k,t) in enumerate((('sh',st),('tA',tA),('tN',tN))):
                glActiveTexture(GL_TEXTURE0+i);glUniform1i(u(k),i)
                if t:glBindTexture(GL_TEXTURE_2D if i==0 else GL_TEXTURE_2D_ARRAY,t)
            glBindVertexArray(a);glDrawElements(GL_TRIANGLES,n,GL_UNSIGNED_INT,None)
        px=np.frombuffer(glReadPixels(0,0,w,h,GL_RGB,GL_UNSIGNED_BYTE),np.uint8).reshape(h,w,3)[::-1];im.append(Image.fromarray(px).resize((W,H),Image.LANCZOS))
    G=Image.new('RGB',(W*len(im),H));[G.paste(m,(W*i,0)) for i,m in enumerate(im)];G.save(out,quality=93)
