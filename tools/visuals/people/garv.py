# looks at the fine cloth itself
import sys; from glv import *; 
n=sys.argv[1]; d=np.load(f'/tmp/ppl/g_{n}.npz'); P=d['P'];F=d['F']; T=np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]]); T=T[(T[:,1]!=T[:,2])]; fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); N=np.zeros_like(P); [np.add.at(N,T[:,k],fn) for k in range(3)]; N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12
C='void main(){vec3 N=normalize(vN),wrap=vec3(0.);float rg=.95,mt=0.,ao=1.,trans=0.,f0=.03;vec3 k=vec3(.085,.075,.043);'
y=1.22 if n!='trousers' else .64; render(sys.argv[2],[(vao(P,N,P,(0,0),(1,1,1,1),(0,0,0,0),T),C)],[(.5,y+.1,2.3,0,y,-.04,38),(-.3,y+.2,-2.4,0,y,-.04,38)],900,760,ground=None,c0=(0,y,0),R=.9)
