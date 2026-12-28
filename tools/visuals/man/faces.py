import sys; sys.path.insert(0,'/tmp/man'); from mh import *; from rend import *
AS='macrodetails/asian-male-young'; CA='macrodetails/caucasian-male-young'; OLD='macrodetails/caucasian-male-old'
X='expression/units/caucasian/'
GRIM={X+'eyebrows-left-down':.35,X+'eyebrows-right-down':.35,X+'eye-left-opened-up':.10,X+'eye-right-opened-up':.10,X+'mouth-compression':.25}
FACES={
 'a':{**MALE,**GRIM,'head/head-square':.35,'chin/chin-width-incr':.3,'cheek/*-cheek-bones-incr':.4,'eyebrows/eyebrows-trans-down':.3,'nose/nose-hump-incr':.2,'eyes/*-eye-eyefold-angle-down':.2},
 'b':{**MALE,**GRIM,'head/head-rectangular':.6,'cheek/*-cheek-volume-decr':.6,'chin/chin-jaw-drop-incr':.2,'nose/nose-scale-vert-incr':.3,'nose/nose-hump-incr':.4,'eyebrows/eyebrows-trans-forward':.4,'eyebrows/eyebrows-trans-down':.4,'eyes/*-eye-bag-incr':.4},
 'c':{**MALE,**GRIM,CA:.75,OLD:.0,'head/head-age-incr':.45,'head/head-square':.5,'nose/nose-width2-incr':.4,'nose/nose-hump-incr':.5,'cheek/*-cheek-inner-decr':.4,'eyebrows/eyebrows-trans-down':.5,'mouth/mouth-scale-horiz-incr':.2},
 'd':{**MALE,**GRIM,CA:0,AS:1,'head/head-square':.3,'cheek/*-cheek-bones-incr':.5,'eyebrows/eyebrows-trans-down':.3,'chin/chin-width-incr':.2},
 'e':{**MALE,**GRIM,'head/head-oval':.5,'nose/nose-point-up':.2,'cheek/*-cheek-volume-decr':.2,'mouth/mouth-scale-horiz-incr':.15},
}
def head(d,cut=.60):
    V=shape(d); F=[f for f in G['body'] if V[f][:,1].mean()>cut and abs(V[f][:,0].mean())<.2]; ey=[f for g in('helper-l-eye','helper-r-eye') for f in G[g]]
    def sub(F):
        ids=sorted({i for f in F for i in f}); mp={v:i for i,v in enumerate(ids)}; return V[ids],[[mp[i] for i in f] for f in F]
    return V,sub(F),sub(ey)
if __name__=='__main__':
    scene(1500,520,20)
    for i,(k,d) in enumerate(FACES.items()):
        V,(P,F),(E,FE)=head(d); print(k,len(P),len(F)); P,_,F=catmull(P,np.zeros((len(P),0)),F)
        for j,rz in enumerate((.35,)): mesh(P,F,None,(i*.26-.52,0,0),rz=rz); mesh(E,FE,(.8,.8,.78),(i*.26-.52,0,0),.2,rz=rz)
    shoot('/tmp/man/faces.jpg',(0,.82,1.9),(0,.80,0),50)
