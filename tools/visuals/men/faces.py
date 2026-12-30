# whose head the helmets are fitted to
U='macrodetails/universal-male-young-'
MALE={'macrodetails/caucasian-male-young':1,U+'averagemuscle-averageweight':.45,U+'maxmuscle-averageweight':.35,U+'averagemuscle-minweight':.2}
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
