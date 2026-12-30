# GL server: takes WebGL2 calls from node over two pipes, runs them on Mesa's software GL
import os,sys,json,struct,ctypes
os.environ['PYOPENGL_PLATFORM']='egl';os.environ['LIBGL_ALWAYS_SOFTWARE']='1';os.environ.setdefault('LP_NUM_THREADS','2')
import OpenGL;OpenGL.ERROR_CHECKING=False;OpenGL.ERROR_LOGGING=False
from OpenGL import EGL as E
from OpenGL.EGL.EXT.platform_base import eglGetPlatformDisplayEXT
import OpenGL.GL as G, numpy as np
from PIL import Image
d=eglGetPlatformDisplayEXT(0x31DD,None,None);a=ctypes.c_int();b=ctypes.c_int();E.eglInitialize(d,a,b);E.eglBindAPI(E.EGL_OPENGL_API)
n=ctypes.c_int();cf=(E.EGLConfig*1)();E.eglChooseConfig(d,(E.EGLint*3)(E.EGL_SURFACE_TYPE,0,E.EGL_NONE),cf,1,n)
cx=E.eglCreateContext(d,cf[0],E.EGL_NO_CONTEXT,(E.EGLint*7)(0x3098,4,0x30FB,5,0x30FD,1,E.EGL_NONE));E.eglMakeCurrent(d,E.EGL_NO_SURFACE,E.EGL_NO_SURFACE,cx)
W,H=int(sys.argv[3]),int(sys.argv[4]);inp=open(sys.argv[1],'rb');out=open(sys.argv[2],'wb')
G.glEnable(G.GL_TEXTURE_CUBE_MAP_SEAMLESS)
fb=G.glGenFramebuffers(1);G.glBindFramebuffer(G.GL_FRAMEBUFFER,fb);ct=G.glGenTextures(1);G.glBindTexture(G.GL_TEXTURE_2D,ct);G.glTexStorage2D(G.GL_TEXTURE_2D,1,G.GL_RGBA8,W,H);G.glFramebufferTexture2D(G.GL_FRAMEBUFFER,G.GL_COLOR_ATTACHMENT0,G.GL_TEXTURE_2D,ct,0)
rb=G.glGenRenderbuffers(1);G.glBindRenderbuffer(G.GL_RENDERBUFFER,rb);G.glRenderbufferStorage(G.GL_RENDERBUFFER,G.GL_DEPTH24_STENCIL8,W,H);G.glFramebufferRenderbuffer(G.GL_FRAMEBUFFER,G.GL_DEPTH_STENCIL_ATTACHMENT,G.GL_RENDERBUFFER,rb)
V0=G.glGenVertexArrays(1);G.glBindVertexArray(V0);O={0:0};LOC={};flip=[False];premul=[False]
gen={'Texture':lambda:G.glGenTextures(1),'Buffer':lambda:G.glGenBuffers(1),'Framebuffer':lambda:G.glGenFramebuffers(1),'Renderbuffer':lambda:G.glGenRenderbuffers(1),'VertexArray':lambda:G.glGenVertexArrays(1),'Program':lambda:G.glCreateProgram()}
def rep(o):out.write((json.dumps(o)+'\n').encode());out.flush()
def P(b):return None if b is None else ctypes.c_char_p(b)
CH={G.GL_RGBA:4,G.GL_RGB:3,G.GL_RG:2,G.GL_RED:1,G.GL_LUMINANCE:1,G.GL_ALPHA:1}
def tex(name,args,bl):
    t=args
    if name=='texImage2D' and len(t)>=9:
        x=bl if t[8] is not None else None
        if x is not None and flip[0]:
            h=t[4];r=len(x)//h;x=b''.join(x[(h-1-i)*r:(h-i)*r] for i in range(h))
        G.glTexImage2D(t[0],t[1],t[2],t[3],t[4],0,t[6],t[7],P(x))
    elif name=='texSubImage2D':G.glTexSubImage2D(t[0],t[1],t[2],t[3],t[4],t[5],t[6],t[7],P(bl))
    elif name in('texImage3D',):G.glTexImage3D(t[0],t[1],t[2],t[3],t[4],t[5],0,t[7],t[8],P(bl))
while True:
    l=inp.readline()
    if not l:break
    if os.environ.get('GLDBG'):
        e=G.glGetError()
        if e:print('ERR',hex(e),'after',str(last)[:160],file=sys.stderr)
    m=json.loads(l);last=m;f=m[0];t=m[1:-1];nb=m[-1];bl=inp.read(nb) if nb else None
    if f=='create':
        O[t[1]]=int(gen[t[0]]());continue
    if f=='createShader':O[t[1]]=G.glCreateShader(t[0]);continue
    if f=='bind':# ['bind',fn,target,id]
        fn,tg,i=t
        if fn=='bindFramebuffer':G.glBindFramebuffer(tg,O[i] if i else fb)
        elif fn=='bindVertexArray':G.glBindVertexArray(O[i] if i else V0)
        else:getattr(G,'gl'+fn[0].upper()+fn[1:])(tg,O[i])
        continue
    if f=='shaderSource':
        s=t[1] if '#version' in t[1] else '#version 100\n'+t[1];G.glShaderSource(O[t[0]],s);continue
    if f=='compileShader':
        G.glCompileShader(O[t[0]])
        if not G.glGetShaderiv(O[t[0]],G.GL_COMPILE_STATUS):print('SHADER',G.glGetShaderInfoLog(O[t[0]]).decode()[:1500],file=sys.stderr)
        continue
    if f=='attachShader':G.glAttachShader(O[t[0]],O[t[1]]);continue
    if f=='bindAttribLocation':G.glBindAttribLocation(O[t[0]],t[1],t[2]);continue
    if f=='linkProgram':
        G.glLinkProgram(O[t[0]])
        if not G.glGetProgramiv(O[t[0]],G.GL_LINK_STATUS):print('LINK',G.glGetProgramInfoLog(O[t[0]]).decode()[:1500],file=sys.stderr)
        continue
    if f=='useProgram':G.glUseProgram(O[t[0]]);continue
    if f=='introspect':
        p=O[t[0]];u=[];at=[]
        for i in range(G.glGetProgramiv(p,G.GL_ACTIVE_UNIFORMS)):
            nm,sz,ty=G.glGetActiveUniform(p,i);nm=nm.decode() if isinstance(nm,bytes) else nm;u.append([nm,int(sz),int(ty)])
        for i in range(G.glGetProgramiv(p,G.GL_ACTIVE_ATTRIBUTES)):
            L=ctypes.c_int();S=ctypes.c_int();Y=ctypes.c_uint();B=ctypes.create_string_buffer(128);G.glGetActiveAttrib(p,i,128,L,S,Y,B);at.append([B.value.decode(),S.value,Y.value,int(G.glGetAttribLocation(p,B.value.decode()))])
        rep([u,at]);continue
    if f=='uni':# ['uni',fn,loc id,prog,name,vals]
        fn,li,pr,nm,v=t
        if li not in LOC:LOC[li]=G.glGetUniformLocation(O[pr],nm)
        lo=LOC[li];k=fn[7:]
        if k.startswith('Matrix'):
            q=int(k[6]);A=np.frombuffer(bl,np.float32);getattr(G,'glUniformMatrix%dfv'%q)(lo,len(A)//(q*q),False,A)
        elif k.endswith('v'):
            q=int(k[0]);A=np.frombuffer(bl,np.float32 if 'f' in k else np.int32);getattr(G,'glUniform'+k)(lo,len(A)//q,A)
        else:getattr(G,'glUniform'+k)(lo,*v)
        continue
    if f in('texImage2D','texSubImage2D','texImage3D'):tex(f,t,bl);continue
    if f=='bufferData':G.glBufferData(t[0],nb if nb else t[1],P(bl),t[2]);continue
    if f=='bufferSubData':G.glBufferSubData(t[0],t[1],nb,P(bl));continue
    if f=='vertexAttribPointer':G.glVertexAttribPointer(t[0],t[1],t[2],bool(t[3]),t[4],ctypes.c_void_p(t[5]));continue
    if f=='drawElements':G.glDrawElements(t[0],t[1],t[2],ctypes.c_void_p(t[3]));continue
    if f=='drawElementsInstanced':G.glDrawElementsInstanced(t[0],t[1],t[2],ctypes.c_void_p(t[3]),t[4]);continue
    if f=='framebufferTexture2D':G.glFramebufferTexture2D(t[0],t[1],t[2],O[t[3]] if t[3] else 0,t[4]);continue
    if f=='framebufferRenderbuffer':G.glFramebufferRenderbuffer(t[0],t[1],t[2],O[t[3]]);continue
    if f=='pixelStorei':
        if t[0]==0x9240:flip[0]=bool(t[1])
        elif t[0]==0x0CF5:G.glPixelStorei(G.GL_UNPACK_ALIGNMENT,t[1])
        continue
    if f=='depthRange':G.glDepthRange(t[0],t[1]);continue
    if f=='clearDepth':G.glClearDepth(t[0]);continue
    if f=='drawBuffers':
        q=[(G.GL_COLOR_ATTACHMENT0 if x==G.GL_BACK else x) for x in t[0]];G.glDrawBuffers(len(q),q);continue
    if f=='sync':G.glFinish();e=G.glGetError();rep(int(e));continue
    if f=='shot':
        G.glBindFramebuffer(G.GL_FRAMEBUFFER,fb);A=G.glReadPixels(0,0,W,H,G.GL_RGBA,G.GL_UNSIGNED_BYTE);I=Image.frombytes('RGBA',(W,H),A).transpose(Image.FLIP_TOP_BOTTOM);k=t[1]
        I=I.resize((W//k,H//k),Image.BOX) if k>1 else I
        I.save(t[0]);rep(1);continue
    try:getattr(G,'gl'+f[0].upper()+f[1:])(*t)
    except Exception as e:print('?',f,t,str(e)[:200],file=sys.stderr)
