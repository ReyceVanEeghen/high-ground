from rt import *
U1='/home/claude/dl/Dallolz__moorfall-assets/animations/UAL1.glb'
def ual(p,c):
    s=Glb(p,c);t=Glb(p,'A_TPose');return retarget(s,s.D,t.pose(0))
o={'walk':ual(U1,'Walk_Loop')[:-1]}
for k,c in dict(climb='ledge-climb-up',crun='run-stealth',caut='walk-cautious',kneel='kneel',rrun='rifle-run',rwalk='rifle-walk').items():
    F,s=m2m(c,60 if k=='crun' else 30);o[k]=F if k in('climb','kneel') else F[:-1]
J={}
for k,F in o.items():
    J[k]=[[[*(R[b][i]),float((fk(R,h)[b]-R[b]@PV[b])[i])] for b in range(22) for i in range(3)] for R,h in F]
    J[k]=[[float('%.5f'%v) for row in f for v in row] for f in J[k]];print(k,len(F))
json.dump(J,open('raw.json','w'))
