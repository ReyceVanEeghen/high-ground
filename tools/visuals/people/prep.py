# finds, for every corner of the heads, hands and arms the game already has (art-man.js), the corner of the MakeHuman base mesh it came from, and gives it that mesh's own skin coordinates
import sys,re,json,base64,os; sys.path.insert(0,'/tmp/man'); import numpy as np; from scipy.spatial import cKDTree
from mh import *
import fit
from faces import FACES
RT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../')
s=open(RT+'visuals/art-man.js').read(); D=json.loads(s[s.index('artMan=')+7:s.rindex(';')]); un=lambda q,t:np.frombuffer(base64.b64decode(q),t)
def one(d):
    V=shape(d); eye=(joint(V,'l-eye')+joint(V,'r-eye'))/2; ec=V[sorted({i for f in G['helper-l-eye'] for i in f})]; return V+np.array([0,1.697,.0805])-np.array([0,eye[1],ec[:,2].max()])
# faces with their uv corners
VT=[];FU={};cur=None
for l in open(MH+'3dobjs/base.obj'):
    p=l.split()
    if not p: continue
    if p[0]=='vt': VT.append([float(x) for x in p[1:3]])
    elif p[0]=='g': cur=p[1]
    elif p[0]=='f': FU.setdefault(cur,[]).append([tuple(int(y)-1 for y in x.split('/')[:2]) for x in p[1:]])
VT=np.array(VT)
if __name__=='__main__':
    P=un(D['heads']['a']['p'],np.int16).reshape(-1,3)/D['s']+[0,D['oy'],0]; B=one(FACES['a']); d,i=cKDTree(B).query(P); print('head corners',len(P),'worst match mm',d.max()*1000,'order kept',bool((np.diff(i)>0).all()))
    import hand as HN; o,_=HN.posed(); H=un(D['hand']['p'],np.int16).reshape(-1,3)/D['s']+[0,D['oy'],0]; use=sorted({v for f in G['body'] for v in f}); far=o[use][:,0]>.40; use=np.array(use)[far]; dh,ih=cKDTree(o[use]).query(H); j=use[ih]; print('hand corners',len(H),'match mm',np.percentile(dh,[50,90,100])*1000,'order kept',bool((np.diff(j)>0).all()))
    np.savez('/tmp/ppl/ids.npz',head=i,hand=j); print('head tris',len(D['i'])*3//4//6)
