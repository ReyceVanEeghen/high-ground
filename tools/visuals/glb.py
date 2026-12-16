# minimal glTF/GLB reader (numpy) used by the bake scripts
import json,struct,numpy as np,base64,os
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class G:
    def __init__(s,p):
        b=open(p,'rb').read(); s.dir=os.path.dirname(p)
        if b[:4]==b'glTF':
            n=struct.unpack('<I',b[12:16])[0]; s.j=json.loads(b[20:20+n]); o=20+n; s.bufs=[]
            if o<len(b): m=struct.unpack('<I',b[o:o+4])[0]; s.bufs=[b[o+8:o+8+m]]
        else:
            s.j=json.loads(b); s.bufs=[]
            for q in s.j['buffers']:
                u=q['uri']; s.bufs.append(base64.b64decode(u.split(',')[1]) if u.startswith('data:') else open(os.path.join(s.dir,u),'rb').read())
    def acc(s,i):
        a=s.j['accessors'][i]; v=s.j['bufferViews'][a['bufferView']]; t=CT[a['componentType']]; n=NC[a['type']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride',0); sz=np.dtype(t).itemsize*n; B=s.bufs[v['buffer']]
        if st and st!=sz: r=np.stack([np.frombuffer(B,t,n,o+k*st) for k in range(a['count'])])
        else: r=np.frombuffer(B,t,a['count']*n,o).reshape(a['count'],n)
        if a.get('normalized'): r=r.astype(np.float32)/np.iinfo(t).max; r=np.maximum(r,-1)
        return r
    def local(s,i,over=None):
        n=s.j['nodes'][i]; 
        if 'matrix' in n and not over: return np.array(n['matrix']).reshape(4,4).T
        o=over or {}; t=o.get('translation',n.get('translation',[0,0,0])); r=o.get('rotation',n.get('rotation',[0,0,0,1])); c=o.get('scale',n.get('scale',[1,1,1]))
        return trs(t,r,c)
    def parents(s):
        p={}
        for i,n in enumerate(s.j['nodes']):
            for c in n.get('children',[]): p[c]=i
        return p
    def globals(s,over={}):
        P=s.parents(); M={}
        def g(i):
            if i in M: return M[i]
            L=s.local(i,over.get(i)); M[i]=g(P[i])@L if i in P else L; return M[i]
        for i in range(len(s.j['nodes'])): g(i)
        return M
def q2m(q):
    x,y,z,w=q/np.linalg.norm(q); return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def trs(t,r,c):
    M=np.eye(4); M[:3,:3]=q2m(np.array(r,float))*np.array(c,float)[None,:]; M[:3,3]=t; return M
