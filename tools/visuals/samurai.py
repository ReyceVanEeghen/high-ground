# Samurai, ashigaru, archers, matchlock men, shinobi, riders and gunners. Same CC0 body and base clips as the other eras; every piece of kit and the sword and spear moves are made here.
# writes visuals/art-jp.js. usage: samurai.py [k=sam_P,...] [noclips]
import sys,json,base64,math
V='/home/claude/reycevaneeghen/high-ground/visuals/'; TV='/home/claude/reycevaneeghen/high-ground/tools/visuals/'
ARGJ=sys.argv[1:]; sys.argv=sys.argv[:1]
rs=open(TV+'remesh.py').read(); exec(compile(rs[:rs.index("if __name__=='__main__'")],'remesh','exec'))
GOLD=0xc99a3c; INK=0x1d1f24; LAC=0xd9d9d9; CREAM=0xe6dcc2; STEELC=0xc4cacd
A_=np.array
def ribbon(pts,ws,th,lay,col,bone,team=0,nrm=(0,0,1)):
    """a flat bar that follows a path: widths across, thickness along nrm"""
    p=A_(pts,float); nrm=A_(nrm,float); P=[];I=[]; n=len(p)
    for i in range(n):
        d=p[min(i+1,n-1)]-p[max(i-1,0)]; s=np.cross(nrm,d); s/=np.linalg.norm(s)+1e-9
        for a,b in((-1,-1),(1,-1),(1,1),(-1,1)): P.append(p[i]+s*a*ws[i]/2+nrm*b*th/2)
    for i in range(n-1):
        for k in range(4): a=i*4+k; b=i*4+(k+1)%4; I+=[a,b,a+4,b,b+4,a+4]
    I+=[0,2,1,0,3,2]; e=(n-1)*4; I+=[e,e+1,e+2,e,e+2,e+3]
    q=prim(P,I,lay,col,bone,team,1.6,False); T=q['I'].reshape(-1,3); fn=np.cross(q['P'][T[:,1]]-q['P'][T[:,0]],q['P'][T[:,2]]-q['P'][T[:,0]]); return q
def hang(P):
    """weights for anything that hangs from the waist over the thighs"""
    t=np.clip((.985-P[:,1])/.22,0,1)*.90; s=np.clip(P[:,0]/.13+.5,0,1); s=s*s*(3-2*s); B=np.zeros((len(P),len(BONES))); B[:,BI['pelvis']]=1-t; B[:,BI['thigh_l']]=t*s; B[:,BI['thigh_r']]=t*(1-s); return B
def do(y0=1.0,y1=1.46,n=6,col=LAC,team=1,lace=CREAM,r=.190):
    q=cuirass(y0,y1,n,'paint',col,team,r); h=(y1-y0)/n
    for i in range(1,n):
        y=y0+i*h; f=1+.05*math.sin((y-1.0)/.45*3.1); q.append(lathe([(r*f+.004,y+.008),(r*f+.0105,y+.003),(r*f+.0105,y-.003),(r*f+.004,y-.008)],(0,0,ZC(min(y,1.36))),1,.78,'cloth',lace,'spine_02' if y<1.2 else 'spine_03',0,16))
    return q
def kusa(rows=4,col=LAC,team=1,lace=CREAM,n=8,y0=.985,rowh=.062,r0=.196,fl=.034):
    """skirt of hanging plates, laced in rows"""
    q=[]
    for k in range(n):
        a=(k+.5)/n*2*PI
        for i in range(rows):
            y=y0-rowh*(i+.5); r=r0+fl*(i+.6); w=2*PI*r/n*.90; c=(math.sin(a)*r,y,ZC(1.0)+math.cos(a)*r*.82)
            b=box(w,rowh*.94,.013,c,'paint',col,'pelvis',team,(-.36*math.cos(a)*0,a,0),.18); 
            q.append(b); m=box(w*.98,.011,.018,(c[0],y-rowh*.44,c[2]),'cloth',lace,'pelvis',0,(0,a,0),.2); q.append(m)
    for x in q: x['B']=hang(x['P'])
    return q
def sode(rows=5,col=LAC,team=1,lace=CREAM,w=.27,x0=.205,st=.052):
    """big shoulder plates. The arms are level in the rest pose, so the plates lie along the top of the arm"""
    q=[]
    for s in(-1,1):
        bn='upperarm_l' if s>0 else 'upperarm_r'
        for k in range(rows):
            x=x0+st*k; y=1.455+.098-.004*k; q.append(two(box(st*.96,.013,w-.008*k,(s*x,y,-.066),'paint',col,'clavicle_l',team,(0,0,-s*.07),.18),s,.92,.12,.20)); q.append(two(box(.010,.017,(w-.008*k)*.98,(s*(x+st*.46),y+.001,-.066),'cloth',lace,'clavicle_l',0,(0,0,-s*.07),.2),s,.92,.12,.20))
        q.append(two(box(.022,.020,w+.012,(s*(x0-.034),1.558,-.066),'paint',INK,'clavicle_l'),s,.92,.12,.20))
    return q
def kote(col=INK):
    q=[]
    for s in(-1,1):
        b='lowerarm_l' if s>0 else 'lowerarm_r'
        for k in(-1,0,1): q.append(rod((s*.455,1.455+.046*math.cos(k*.8),-.068+.046*math.sin(k*.8)),(s*.635,1.455+.040*math.cos(k*.8),-.068+.040*math.sin(k*.8)),.0115,.0095,'paint',col,b,0,6))
        q.append(box(.075,.014,.082,(s*.700,1.492,-.062),'paint',col,'hand_l' if s>0 else 'hand_r',0,(0,0,-s*.05),.3))
    return q
def hakama(col,team=0,y1=.47,lay='cloth',puff=.122):
    q=[]
    for s in(-1,1):
        b='thigh_l' if s>0 else 'thigh_r'; j=REST[RN[b]][:3,3]; k=REST[RN['calf_l' if s>0 else 'calf_r']][:3,3]; x=s*abs(j[0]); xk=s*abs(k[0])
        p=lathe([(.100,.90),(puff,.78),(puff*1.05,.64),(puff*.98,y1+.05),(.070,y1),(.066,y1-.012)],(0,0,0),1,1.06,lay,col,b,team,14); f=np.clip((.90-p['P'][:,1])/(.90-y1),0,1); p['P'][:,0]+=x*(1-f)+xk*f; p['P'][:,2]+=(j[2])*(1-f)+k[2]*f
        a=np.arctan2(p['P'][:,0]-x,p['P'][:,2]-j[2]); w=.006*np.sin(a*7)*np.sin(np.clip(f,0,1)*PI); p['P'][:,0]+=np.sin(a)*w; p['P'][:,2]+=np.cos(a)*w
        B=np.zeros((len(f),len(BONES))); g=np.clip((f-.72)/.28,0,1)*.6; h=np.clip((.12-f)/.12,0,1)*.5; B[:,BI[b]]=1-g-h; B[:,BI['calf_l' if s>0 else 'calf_r']]=g; B[:,BI['pelvis']]=h; p['B']=B; q.append(p)
    return q
def obi(col=0x2a2624,team=0): return [lathe([(.188,1.035),(.196,1.012),(.196,.985),(.188,.965)],(0,0,ZC(1.0)),1,.79,'cloth',col,'pelvis',team,16),box(.07,.05,.03,(.03,.995,fr(1.0)+.040),'cloth',col,'pelvis',team,(0,0,.5))]
def saya(L=.68,col=0x16171a,tsuka=False,x=.185):
    a=A_([x,.985,.10]); d=A_([.10,-.30,-.95]); d/=np.linalg.norm(d); q=[rod(a+d*(L*i/4)+A_([0,.020*(i/4)**2*1.6,0]),a+d*(L*(i+1)/4)+A_([0,.020*((i+1)/4)**2*1.6,0]),.0165-.001*i,.0155-.001*i,'paint',col,'pelvis',0,7) for i in range(4)]
    if tsuka: q+=[rod(a-d*.20,a-d*.02,.0135,.0145,'hessian',CREAM,'pelvis',0,6),lathe([(.002,.006),(.032,.004),(.032,-.004),(.002,-.006)],(0,0,0),1,1,'paint',GOLD,'pelvis',0,10)]; q[-1]['P']+=a-d*.012
    return q
def katana(L=.74,tl=.27):
    """blade along +z, edge towards -x (the knuckles), so the curve sweeps back to +x"""
    n=8; z=np.linspace(.03,L,n); x=lambda t:.052*(t/L)**2; w=[.031]*(n-1)+[.012]; pts=[(x(a)+.004,0,a) for a in z]
    return wep([ribbon(pts,w,.0075,'paint',STEELC,'weapon',0,(0,1,0)),rod((0,0,-tl+.03),(0,0,.016),.0150,.0145,'hessian',0x23242a,'weapon',0,7)]+[box(.032,.032,.010,(0,0,-tl+.06+.045*k),'cloth',CREAM,'weapon',0,(0,0,.78),.2) for k in range(5)]+[lathe2((0,0,.022),.040,.009,GOLD),rod((0,0,-tl+.012),(0,0,-tl+.034),.0165,.0165,'paint',GOLD,'weapon',0,7)])
def lathe2(c,r,h,col,bone='weapon'):
    q=lathe([(.002,h/2),(r,h/2),(r,-h/2),(.002,-h/2)],(0,0,0),1,1,'paint',col,bone,0,12); q['P']=q['P'][:,[0,2,1]]+A_(c); q['N']=q['N'][:,[0,2,1]]; q['I']=q['I'].reshape(-1,3)[:,::-1].reshape(-1); return q
def yari(L=3.5,back=1.15,shaft=0x2a1c16,r=.0135):
    h=L-back; return wep([rod((0,0,-back),(0,0,h),r*1.05,r,'paint',shaft,'weapon',0,7),rod((0,0,h-.30),(0,0,h-.02),r*1.18,r*1.12,'hessian',CREAM,'weapon',0,7),rod((0,0,h-.02),(0,0,h+.05),r*1.5,r*.9,'paint',GOLD,'weapon',0,7),ribbon([(0,0,h+.04),(0,0,h+.10),(0,0,h+.26),(0,0,h+.34)],[.020,.034,.026,.003],.013,'paint',STEELC,'weapon',0,(0,1,0)),rod((0,0,-back-.03),(0,0,-back+.03),r*1.4,r*1.3,'paint',GOLD,'weapon',0,7)])
def yumi(up=1.28,dn=.74,col=0x2a1d18):
    """the great bow: held a third of the way up, so the top limb is far longer"""
    q=[]; U_=[(0,0,.02),(0,up*.24,.045),(0,up*.50,.030),(0,up*.76,-.045),(0,up*.92,-.110),(0,up,-.150)]; D_=[(0,0,.02),(0,-dn*.30,.040),(0,-dn*.62,.0),(0,-dn*.88,-.09),(0,-dn,-.150)]
    for pts in(U_,D_):
        n=len(pts)-1
        for k in range(n): q.append(rod(pts[k],pts[k+1],.0165-.0045*k/n,.0165-.0045*(k+1)/n,'paint',col,'weapon',0,7))
        for k in range(1,n): c=A_(pts[k]); q.append(rod(c-A_([0,.016,0]),c+A_([0,.016,0]),.0185,.0185,'cloth',0xb8432e,'weapon',0,7))
        e=A_(pts[-1]); r=rod(tuple(e),(0,0,0),.0032,.0032,'none',0xe9e2cf,'weapon',0,3); top=np.abs(r['P'][:,1])>abs(e[1])*.5; B=np.zeros((len(top),len(BONES))); B[top,BI['weapon']]=1; B[~top,BI['string']]=1; r['B']=B; q.append(r)
    q+=[rod((0,-.06,.02),(0,.07,.022),.021,.020,'hessian',0x3a2a20,'weapon',0,7)]
    return q+[rod((0,0,0),(0,0,.80),.0058,.0058,'planks',0xd8bd8a,'arrow',0,4),rod((0,0,.80),(0,0,.87),.011,.002,'paint',0x9aa0a4,'arrow',0,4),box(.040,.003,.13,(0,0,.08),'cloth',0x3a2c22,'arrow'),box(.003,.040,.13,(0,0,.08),'cloth',0xe9e2cf,'arrow')]
def ebira():
    """quiver on the right hip, a spray of dark and white feathers behind the shoulder"""
    z=bk(1.2)-.085; q=[box(.13,.16,.075,(-.10,1.05,z),'paint',INK,'spine_02',0,(0,0,-.22),.2)]; r=np.random.default_rng(3); d=A_([-.30,.95,-.08]); d/=np.linalg.norm(d)
    for k in range(8): o=A_([-.10+r.uniform(-.045,.045),1.06,z+r.uniform(-.025,.025)]); e=o+d*(.56+.05*r.random()); q+=[rod(o,e,.0048,.0048,'planks',0xd8bd8a,'spine_03',n=3),box(.034,.12,.004,tuple(e-d*.06),'cloth',[0x3a2c22,0xe9e2cf][k%2],'spine_03',0,(0,k,-.30)),box(.004,.12,.034,tuple(e-d*.06),'cloth',[0x3a2c22,0xe9e2cf][k%2],'spine_03',0,(0,k,-.30))]
    return q
def teppo():
    return wep([box(.040,.062,.15,(0,-.045,-.12),'planks',0x9a5f3a,'weapon',0,(-.42,0,0)),box(.040,.050,.26,(0,-.004,.03),'planks',0x9a5f3a,'weapon',0,(-.06,0,0)),rod((0,.006,.12),(0,.012,.90),.0195,.0155,'planks',0x9a5f3a,'weapon',0,7),rod((0,.036,.04),(0,.036,1.03),.0165,.0135,'paint',0x33363a,'weapon',0,8),rod((0,.036,.985),(0,.036,1.035),.020,.021,'paint',0x33363a,'weapon',0,8),box(.012,.030,.12,(-.024,.02,.03),'paint',GOLD,'weapon'),rod((-.026,.05,-.02),(-.026,.085,.05),.0045,.0045,'paint',GOLD,'weapon',0,4),box(.030,.012,.05,(-.03,.030,.075),'paint',GOLD,'weapon'),rod((-.03,.085,.05),(-.055,-.05,.02),.005,.005,'hessian',CREAM,'weapon',0,4)]+[rod((0,.020,z),(0,.020,z+.022),.0225,.0225,'paint',GOLD,'weapon',0,8) for z in(.36,.66)])
def jingasa(team=0,col=0x1b1c20,mon=True,w=2.12):
    q=[lathe([(.03,.170),(.35,.140),(.85,.090),(1.45,.036),(w,-.022),(w*1.005,-.030),(1.45,.016),(1.0,.010)],(0,ty-.075,cz-.004),hx*1.12,hz*1.02,'paint',col,'head',team,22,None,-.05),lathe([(w*.985,-.016),(w*1.012,-.024),(w*.985,-.033)],(0,ty-.075,cz-.004),hx*1.12,hz*1.02,'paint',GOLD if not team else INK,'head',0,22,None,-.05),arcp([(hx*.98,-.01),(hx*1.10,-.055),(hx*1.22,-.13),(hx*1.26,-.20)],PI*.42,PI*1.58,16,(0,ty-.085,cz-.018),(hz/hx)*.98,'cloth',0xb9b09a,'head',0,.006)]
    if mon: c=A_([0,ty+.004,cz+hz*1.18]); m=lathe([(.002,.006),(.030,.004),(.030,-.004)],(0,0,0),1,1,'paint',GOLD,'head',0,12); a=1.02; P=m['P'].copy(); m['P']=np.stack([P[:,0],P[:,1]*math.cos(a)-P[:,2]*math.sin(a),P[:,2]*math.cos(a)+P[:,1]*math.sin(a)],1)+c; N=m['N'].copy(); m['N']=np.stack([N[:,0],N[:,1]*math.cos(a)-N[:,2]*math.sin(a),N[:,2]*math.cos(a)+N[:,1]*math.sin(a)],1); q.append(m)
    return q+[rod((s*hx*1.0,ty-.10,cz+.02),(0,ty-.272,cz+hz*.72),.0055,.0055,'cloth',0xc8bfa8,'head',n=4) for s in(-1,1)]
def kabuto(crest='horns',col=0x23252b,rk=4,bowl=True):
    y=ty-.085; e,z=hx*1.20,hz*1.20; ez=hz/hx
    q=[lathe([(.03,.150),(.12,.150),(.32,.141),(.56,.122),(.78,.092),(.93,.052),(1.0,.010),(1.03,-.018),(1.0,-.024)],(0,y,cz-.004),e,z,'paint',col,'head',0,24,None,-.03),lathe([(.002,.020),(.022,.016),(.030,.0)],(0,y+.142,cz-.008),1,1,'paint',GOLD,'head',0,10),
       arcp([(hx*1.22,.016),(hx*1.42,-.004),(hx*1.60,-.026)],-PI*.36,PI*.36,12,(0,y,cz-.006),ez*.97,'paint',col,'head',0,.007),arcp([(hx*1.225,.030),(hx*1.235,.018),(hx*1.225,.004)],-PI*.42,PI*.42,12,(0,y,cz-.004),ez,'paint',GOLD,'head')]
    for k in range(8):
        a=(k+.5)/8*2*PI; q.append(ribbon([(math.sin(a)*e*r,y+h,cz-.004+math.cos(a)*z*r) for r,h in((.20,.149),(.58,.123),(.86,.076),(1.0,.014))],[.007]*4,.006,'paint',GOLD if k%2 else col,'head',0,(math.sin(a)*.8,.6,math.cos(a)*.8)))
    for k in range(rk):       # neck guard: overlapping rows that flare out over the shoulders
        r=1.24+.17*k; q.append(arcp([(hx*r,-.012-.036*k),(hx*(r+.10),-.034-.036*k),(hx*(r+.15),-.056-.036*k)],PI*.40,PI*1.60,18,(0,y,cz-.010),ez*.97,'paint',LAC,'head',1,.006)); q.append(arcp([(hx*(r+.150),-.049-.036*k),(hx*(r+.165),-.055-.036*k),(hx*(r+.150),-.062-.036*k)],PI*.405,PI*1.595,18,(0,y,cz-.010),ez*.97,'cloth',CREAM,'head',0,.004))
    for s in(-1,1):
        q+=[box(.010,.062,.052,(s*hx*1.50,y-.020,cz+hz*.50),'paint',LAC,'head',1,(0,s*.55,s*.12),.25),box(.012,.022,.022,(s*hx*1.545,y-.018,cz+hz*.515),'paint',GOLD,'head',0,(.7,s*.55,s*.12),.25)]
    fz=cz+hz*1.33; fy=y+.030
    if crest=='horns':
        for s in(-1,1): q.append(ribbon([(s*(.012+.085*t+.045*math.sin(t*PI)),fy+.215*t**1.05,fz-.02+.035*t) for t in np.linspace(0,1,8)],[.014,.022,.026,.028,.031,.036,.042,.020],.006,'paint',GOLD,'head',0,(0,-.12,1)))
        q.append(lathe2((0,fy+.006,fz-.004),.021,.012,GOLD,'head'))
    elif crest=='moon':
        q.append(ribbon([(math.sin(a)*.115,fy+.112-math.cos(a)*.098,fz-.005+.02*(1-math.cos(a))) for a in np.linspace(-2.25,2.25,17)],[.004+.040*max(0,math.cos(a/2.25*PI/2))**.7 for a in np.linspace(-2.25,2.25,17)],.006,'paint',GOLD,'head',0,(0,-.12,1)))
    elif crest=='sun':
        q.append(lathe2((0,fy+.085,fz-.004),.062,.007,GOLD,'head')); q.append(ribbon([(0,fy,fz-.012),(0,fy+.05,fz-.008)],[.016,.012],.006,'paint',GOLD,'head',0,(0,0,1)))
    # face guard with a bristling moustache
    q+=[arcp([(hx*1.03,-.165),(hx*1.10,-.190),(hx*1.10,-.222),(hx*1.00,-.252),(hx*.78,-.268)],-PI*.44,PI*.44,12,(0,ty,cz+.004),ez*1.02,'paint',0x4a1713,'head',0,.006),arcp([(hx*1.02,-.262),(hx*1.10,-.290),(hx*1.16,-.320)],-PI*.5,PI*.5,12,(0,ty,cz-.004),ez*.98,'paint',LAC,'neck_01',1,.005),box(.030,.030,.030,(0,ty-.168,cz+hz*1.10),'paint',0x4a1713,'head',0,(.25,0,0),.35)]+[ribbon([(s*.006,ty-.192,cz+hz*1.13),(s*.030,ty-.194,cz+hz*1.09),(s*.052,ty-.208,cz+hz*.98)],[.012,.014,.004],.008,'thatch',0xd8d2c4,'head',0,(0,0,1)) for s in(-1,1)]
    q+=[rod((s*hx*1.10,ty-.12,cz+.03),(s*.012,ty-.283,cz+hz*.92),.006,.006,'cloth',0xb8432e,'head',n=5) for s in(-1,1)]; return q
def nobori(w=.30,h=.74,y0=1.30,y1=2.62,team=1):
    """the banner worn on the back"""
    z=bk(1.3)-.055; q=[rod((0,1.04,z),(0,y1,z-.055),.0105,.0085,'paint',INK,'spine_03',0,6),box(.055,.05,.045,(0,1.36,z+.01),'paint',INK,'spine_03'),rod((-.012,y1-.012,z-.055),(w+.01,y1-.012,z-.055),.006,.006,'paint',INK,'spine_03',0,5)]; n=6; m=4
    for side in(0,1):
        P=[];I=[]
        for i in range(n+1):
            for j in range(m+1): t=i/n; u=j/m; P.append((.012+u*w,y1-.018-t*h,z-.053+.006*(1 if side else -1)*0+.024*math.sin(t*4.2+u*2.4)*u+.012*t))
        for i in range(n):
            for j in range(m): a=i*(m+1)+j; t_=[a,a+1,a+m+1,a+1,a+m+2,a+m+1]; I+=t_ if side else t_[::-1]
        f=prim(P,I,'cloth',0xe4e4e4,'spine_03',team); nz=f['N'][:,2].mean(); 
        if (nz>0)!=(side==1): f['N']=-f['N']
        f['P'][:,2]+=.0025*(1 if side else -1); V_=f['P']; 
        q.append(f)
    # crest: a plain disc and two bars, stitched on both faces
    for sd in(-1,1):
        zc=z-.053; q.append(dict(lathe2((.012+w/2,y1-.018-h*.30,zc+.012+sd*.010),w*.27,.004,0xf2ead8,'spine_03'),L=LAY['cloth'])); q+=[box(w*.86,.045,.004,(.012+w/2,y1-.018-h*k,zc+.016+sd*.012),'cloth',0xf2ead8,'spine_03') for k in(.66,.78)]
    return q
def eboshi(): return [lathe([(.03,.250),(.45,.246),(.72,.215),(.90,.130),(1.0,.045),(1.03,-.004),(.99,-.012)],(0,ty-.085,cz-.012),hx*1.12,hz*1.13,'cloth',0x191a1e,'head',0,18,lambda a,i,r:-.05*max(0,math.cos(a)) if i<4 else 0,-.16),lathe([(1.055,.028),(1.075,.006),(1.055,-.016)],(0,ty-.085,cz-.010),hx*1.08,hz*1.10,'cloth',0xe6dfcf,'head',1,18,None,-.10)]
def shroud(): return [lathe([(.03,.128),(.30,.124),(.55,.113),(.80,.086),(.98,.042),(1.04,.002),(1.02,-.022)],(0,ty-.085,cz-.012),hx*1.10,hz*1.11,'cloth',0x23262c,'head',0,20,None,-.05),arcp([(hx*1.07,-.158),(hx*1.13,-.190),(hx*1.10,-.235),(hx*.92,-.272),(hx*.80,-.30)],-PI*.75,PI*.75,18,(0,ty,cz-.002),hz/hx*1.03,'cloth',0x23262c,'head',0,.008),arcp([(hx*1.10,.0),(hx*1.16,-.07),(hx*1.14,-.16),(hx*1.12,-.22)],PI*.36,PI*1.64,16,(0,ty-.085,cz-.010),hz/hx,'cloth',0x23262c,'head',0,.010),lathe([(.80,.03),(1.05,-.01),(1.45,-.045),(1.95,-.075),(1.90,-.090)],(0,ty-.215,cz-.045),hx*1.0,hz*.88,'cloth',0x2a2d34,'neck_01',0,18),box(.10,.026,.012,(0,ty-.058,cz+hz*1.10),'paint',0x5a5f66,'head',0,(-.16,0,0),.2)]
def tie(col=0xe4e4e4,team=1): 
    z=bk(1.0)-.03; return [ribbon([(-.03,.99,z),(-.06,.84,z-.03),(-.05,.68,z-.045)],[.05,.055,.05],.008,'cloth',col,'pelvis',team),ribbon([(.02,.99,z),(.05,.86,z-.03),(.07,.72,z-.04)],[.05,.055,.05],.008,'cloth',col,'pelvis',team)]
def lapels(col,team=0): return [strip([(s*.115,1.49,-.03),(s*.075,1.40,fr(1.40)+.012),(s*.02,1.27,fr(1.27)+.014),(-s*.05,1.10,fr(1.10)+.012)],.050,'cloth',col,['spine_03','spine_03','spine_02','spine_01']) for s in(1,-1)]
SKJ=0xc99a78; TABI=(0x4a4640,0x9a9280,0x6a5638)
def sbody(kim=0x34363f,km=0,leg=0x2b2d35,lm=0,slv=None,sm=None,feet=TABI,ll='cloth'): return bodyset(kim,km,leg=leg,lm=lm,ll=ll,feet=feet,slv=slv,sm=sm,skin=SKJ,tl='cloth')
def samurai(crest,sash=True,big=1.0,mask=True): return sbody(0x2c2e36,0,0x2a2c33,0,0x33353e,0)+hakama(0x33363f)+greaves('paint',INK)+do()+kusa()+sode()+kote()+obi(0xe6dcc2)+kabuto(crest)+(nobori() if sash else [])
def ashi(slv,sm,team=1,rows=3,y1=.52): return sbody(0x3b414f,0,0x8d8168,0,slv,sm,(0x6f6550,0x5a4a34,0x4a3a26))+hakama(0x3b414f,0,y1,'cloth',.112)+do(1.0,1.44,5,LAC,team,CREAM,.186)+kusa(rows,LAC,team,CREAM,7,.985,.062,.192,.032)
JDEF={
 'sam_P':(lambda:samurai('horns')+saya(),lambda:katana()),
 'sam_E':(lambda:samurai('moon')+saya(),lambda:katana()),
 'yari_P':(lambda:ashi(0x3b414f,0)+obi(0xd8d2c2)+jingasa()+saya(.52),lambda:yari()),
 'yari_E':(lambda:ashi(0x4a3f36,0)+obi(0x8a7a5a)+jingasa(0,0x5a3a26,True,1.9)+saya(.52),lambda:yari()),
 'yumi_P':(lambda:sbody(LAC,1,0x5b5f6a,0,LAC,1)+hakama(0x4a4e5a)+greaves('paint',INK)+do(1.0,1.44,5,INK,0,CREAM,.184)+kusa(3,INK,0,CREAM,7,.985,.060,.190,.030)+kote()+obi(0xe6dcc2)+eboshi()+ebira()+saya(.60),lambda:yumi()),
 'yumi_E':(lambda:sbody(LAC,1,0x5a5248,0,LAC,1)+hakama(0x514a42)+greaves('paint',INK)+do(1.0,1.44,5,0x4a2e22,0,CREAM,.184)+kusa(3,0x4a2e22,0,CREAM,7,.985,.060,.190,.030)+kote()+obi(0x8a7a5a)+jingasa(0,0x2a2320,True,1.75)+ebira()+saya(.60),lambda:yumi(1.28,.74,0x4a2c1c)),
 'teppo_P':(lambda:ashi(LAC,1)+obi(0xd8d2c2)+jingasa(1,LAC,True,1.85)+[box(.12,.10,.05,(-.16,.98,.08),'leather',0x4a3222,'pelvis',0,(0,-.8,0)),rod((.12,1.44,fr(1.4)+.02),(-.12,1.02,fr(1.0)+.04),.009,.009,'hessian',CREAM,'spine_02',0,5)]+saya(.50),lambda:teppo()),
 'teppo_E':(lambda:ashi(LAC,1,1,2)+obi(0x8a7a5a)+jingasa(0,0x3a2a20,True,1.95)+[box(.12,.10,.05,(-.16,.98,.08),'leather',0x4a3222,'pelvis',0,(0,-.8,0)),rod((.12,1.44,fr(1.4)+.02),(-.12,1.02,fr(1.0)+.04),.009,.009,'hessian',CREAM,'spine_02',0,5)],lambda:teppo()),
 'nin':(lambda:sbody(0x2b2e36,0,0x24272d,0,0x2b2e36,0,(0x24272d,0x24272d,0x1c1d20))+hakama(0x262930,0,.45,'cloth',.108)+lapels(0x1c1e23)+[lathe([(.190,1.055),(.199,1.02),(.199,.985),(.190,.955)],(0,0,ZC(1.0)),1,.79,'cloth',0xe4e4e4,'pelvis',1,16)]+tie()+shroud()+[rod((-.17,1.50,bk(1.4)-.05),(.16,1.02,bk(1.1)-.06),.016,.014,'paint',INK,'spine_03',0,7),box(.10,.13,.05,(-.17,.94,-.03),'cloth',0x33363e,'pelvis',0,(0,.9,0))]+[lathe([(.052,.06),(.056,.0),(.050,-.12),(.046,-.17)],(s*abs(REST[RN['calf_l']][0,3]),REST[RN['calf_l']][1,3]-.04,REST[RN['calf_l']][2,3]+.0),1.12,1.18,'cloth',0x1c1e23,'calf_l' if s>0 else 'calf_r',0,10) for s in(-1,1)],lambda:katana(.60,.24)),
 'msam_P':(lambda:samurai('horns')+cloak(0xe0e0e0,0,1.02,.17)[:0]+saya(),lambda:yari(2.7,.80)),
 'msam_E':(lambda:samurai('moon')+saya(),lambda:yari(2.7,.80)),
 'jcrew':(lambda:sbody(LAC,1,0x8d8168,0,LAC,1,(0x6f6550,0x5a4a34,0x4a3a26))+hakama(0x3b414f,0,.52,'cloth',.112)+lapels(0x2a2c33)+obi(0xe6dcc2)+jingasa(0,0x1b1c20,True,1.75),None),
}
if __name__=='__main__':
    ks=[a[2:].split(',') for a in ARGJ if a.startswith('k=')]; ks=ks[0] if ks else ([] if 'nomesh' in ARGJ else list(JDEF)); import os; CJ='/home/claude/work/build/units/jp/'; os.makedirs(CJ,exist_ok=True)
    for k in ks:
        b,w=JDEF[k]; ps=b()+(w() if w else []); n0=sum(len(q['I'])//3 for q in ps); ps,f=cull(ps); n1=sum(len(q['I'])//3 for q in ps); reset(); m=[build(ps,t,ws if w else 0) for t,ws in((6200,.10),(1500,.09),(520,.12))]; json.dump(m,open(CJ+k+'.json','w')); print(k,'source',n0,'seen',n1,'->',[(x['t'],x['n']) for x in m],flush=True)

    # ---- moves ----
    us=open(TV+'units_era.py').read(); mid=us[us.index("# ---- clips ----"):us.index("# shared firearms")]; exec(compile(mid,'mid','exec'))
    U3=lambda v:np.array(v,float)/np.linalg.norm(v)
    FL=np.linalg.inv(REST[RN['hand_l']])@Tr(gl)@Rb((.30,-.05,1),(0,1,0)); FR=FIXS
    KID={}
    for b in RN:
        for sd in 'lr':
            if b.endswith('_'+sd) and b.startswith(('index','middle','ring','pinky','thumb')): KID.setdefault(sd,[]).append(RN[b])
    def frameW(pos,z,edge):
        '''weapon frame: blade or shaft along z, edge (the -x side) towards edge'''
        z=U3(z); x=-np.array(edge,float); x=x-(x@z)*z; x=U3(x); y=np.cross(z,x); R=np.eye(4); R[:3,0],R[:3,1],R[:3,2]=x,y,z; R[:3,3]=pos; return R
    def rotab(a,b):
        a,b=U3(a),U3(b); c=a@b; v=np.cross(a,b); s_=np.linalg.norm(v); R=np.eye(4)
        if s_<1e-7: return R
        k=v/s_; K=np.array([[0,-k[2],k[1]],[k[2],0,-k[0]],[-k[1],k[0],0]]); R[:3,:3]=np.eye(3)+K*s_+K@K*(1-c); return R
    def arm(M,sd,H,pole):
        '''bend one arm so that its hand arrives at H (full matrix), elbow towards pole'''
        u,l,h=RN['upperarm_'+sd],RN['lowerarm_'+sd],RN['hand_'+sd]; S=M[u][:3,3].copy(); E=M[l][:3,3].copy(); W=M[h][:3,3].copy(); L1=np.linalg.norm(E-S); L2=np.linalg.norm(W-E); T=H[:3,3].copy(); d=T-S; D=np.linalg.norm(d); D2=min(D,(L1+L2)*.992); d=d/D; T=S+d*D2
        a=(L1*L1-L2*L2+D2*D2)/(2*D2); hgt=math.sqrt(max(0,L1*L1-a*a)); p=np.array(pole,float); p=p-(p@d)*d; p=U3(p); E2=S+d*a+p*hgt
        R1=rotab(E-S,E2-S); n=dict(M); n[u]=Tr(S)@R1@Tr(-S)@M[u]; R2=rotab(W-E,T-E2); n[l]=Tr(E2)@R2@Tr(-E)@M[l]; H2=H.copy(); H2[:3,3]=T; X=H2@np.linalg.inv(M[h]); n[h]=H2
        for j in KID[sd]: n[j]=X@M[j]
        return n
    def held(M,W,gap,sway=1):
        '''both fists on the weapon: right hand at its origin, left hand gap metres along it'''
        hr=W@np.linalg.inv(FR); hl=W@Tr([0,0,gap])@np.linalg.inv(FL); M=arm(M,'r',hr,(-.75,-.75,-.25)); return arm(M,'l',hl,(.80,-.70,-.15))
    def asdict(M): return M if isinstance(M,dict) else {j:m for j,m in enumerate(M)}
    PB=RN['spine_03']; base0=asdict(smp('idle-a',12)[0])[PB]
    def key_path(keys,t):
        '''keys: (time, hand position, blade direction, edge direction); eased between'''
        ts=[k[0] for k in keys]; i=max(0,min(len(ts)-2,int(np.searchsorted(ts,t,side='right'))-1)); f=np.clip((t-ts[i])/(ts[i+1]-ts[i]),0,1); e=keys[i+1][4] if len(keys[i+1])>4 else 1; f=f**e if e!=1 else f*f*(3-2*f); a,b=keys[i],keys[i+1]; mix=lambda q:np.array(a[q],float)*(1-f)+np.array(b[q],float)*f; z0,z1=U3(a[2]),U3(b[2]); an=math.acos(np.clip(z0@z1,-1,1)); z=(math.sin((1-f)*an)*z0+math.sin(f*an)*z1)/math.sin(an) if an>1e-3 else z1; ed=mix(3); return mix(1),z,ed
    def move(name,legs,fps,keys,gap,follow=.75,twist=None,crouch=0,loop=True,T=None,t0=0):
        '''body from a library clip; the weapon path is given in the chest's own frame, so it breathes and sways with him'''
        src=smp(legs,fps,0,None,True) if isinstance(legs,str) else legs; n=len(src) if T is None else int(round(T*fps)); out=[]
        for i in range(n):
            M=dict(asdict(src[int(i+t0*fps)%len(src)])); t=i/fps
            if twist: M=torso(M,*key_tw(twist,t))
            pos,z,ed=key_path(keys,(t if not loop else (i/n)*keys[-1][0])); D=M[PB]@np.linalg.inv(base0); c=D[:3,3]; Rd=D[:3,:3]; ax=rotab([0,0,1],Rd@np.array([0,0,1.])); k=follow; ang=math.atan2(ax[0,2],ax[2,2])*k; ca,sa=math.cos(ang),math.sin(ang); Y=np.array([[ca,0,sa],[0,1,0],[-sa,0,ca]]); o=M[PB][:3,3]; ob=base0[:3,3]; pos=o+Y@(np.array(pos)-ob); W=frameW(pos,Y@z,Y@np.array(ed)); M=held(M,W,gap); M['W']=W; out.append(M)
        PF[name]=(out,fps)
    def key_tw(keys,t):
        ts=[k[0] for k in keys]; i=max(0,min(len(ts)-2,int(np.searchsorted(ts,t,side='right'))-1)); f=np.clip((t-ts[i])/(ts[i+1]-ts[i]),0,1); f=f*f*(3-2*f); return [keys[i][q]*(1-f)+keys[i+1][q]*f for q in(1,2,3)]
    UPS=[RN[b] for b in RN if any(b.startswith(x) for x in('spine_02','spine_03','neck','head','clavicle','upperarm','lowerarm','hand','index','middle','ring','pinky','thumb'))]; PEL=[j for j in range(400)]
    def torso(M,yaw,lean,drop):
        '''turn the shoulders, bend from the waist'''
        p=M[RN['spine_02']][:3,3]; cy,sy,cl_,sl=math.cos(yaw),math.sin(yaw),math.cos(lean),math.sin(lean); R=np.eye(4); R[:3,:3]=np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cl_,-sl],[0,sl,cl_]]); X=Tr(p)@R@Tr(-p); n=dict(M)
        for j in UPS:
            if j in n: n[j]=X@n[j]
        return n
    PF={}
    # katana: middle guard, high guard on the move, four cuts and a parry. Positions are the right hand's, in metres, facing +z
    GU=(( -.03,1.115,.33),(0,.62,.80),(0,-.80,.62)); Hh=((-.17,1.42,.10),(.06,.93,-.30),(-.1,.3,.95)); UPc=((-.02,1.74,.06),(0,.55,-.84),(0,.84,.55))
    move('kidle','idle-shield',12,[(0,)+GU,(.5,(-.035,1.10,.335),(.03,.58,.82),(0,-.82,.58)),(1,)+GU],-.155)
    move('kidle2','idle-a',10,[(0,(-.16,1.30,.20),(.05,.97,-.05),(-.1,.05,1)),(1,(-.165,1.31,.195),(.06,.96,-.08),(-.1,.08,1)),(2,(-.16,1.30,.20),(.05,.97,-.05),(-.1,.05,1))],-.155)
    move('kwalk','walk',24,[(0,)+GU,(1,)+GU],-.155,.4)
    move('krun','jog',24,[(0,)+Hh,(.5,(-.175,1.40,.09),(.08,.92,-.34),(-.1,.34,.94)),(1,)+Hh],-.155,.55)
    B_='sword-regular-a'
    move('kc1','idle-shield',24,[(0,)+GU,(.26,)+UPc,(.33,)+UPc,(.47,(-.02,1.13,.50),(0,-.16,.98),(0,-.98,-.16),.8),(.62,(-.02,.98,.44),(0,-.50,.86),(0,-.86,-.50)),(.95,)+GU],-.155,.7,[(0,0,0,0),(.28,0,-.20,0),(.47,0,.30,0),(.62,0,.34,0),(.95,0,0,0)],0,False,.96)
    move('kc2','idle-shield',24,[(0,)+GU,(.26,(-.24,1.58,.02),(-.10,.70,-.70),(-.3,.65,.70)),(.44,(.06,1.18,.48),(.52,-.10,.84),(.55,-.80,-.2),.8),(.60,(.20,1.00,.34),(.80,-.50,.34),(.4,-.8,-.4)),(.98,)+GU],-.155,.7,[(0,0,0,0),(.26,-.50,-.10,0),(.46,.35,.22,0),(.62,.55,.26,0),(.98,0,0,0)],0,False,1.0)
    move('kc3','idle-shield',24,[(0,)+GU,(.26,(.24,1.42,.10),(.55,.45,-.70),(.7,.0,.7)),(.44,(-.02,1.22,.50),(-.35,.02,.94),(-.94,-.1,-.3),.8),(.58,(-.28,1.24,.30),(-.92,.06,.38),(-.4,-.1,-.9)),(.98,)+GU],-.155,.7,[(0,0,0,0),(.26,.50,0,0),(.46,-.35,.14,0),(.60,-.55,.12,0),(.98,0,0,0)],0,False,1.0)
    move('kc4','idle-shield',24,[(0,)+GU,(.24,(-.10,1.12,.10),(.04,.12,.99),(0,-1,.1)),(.40,(-.02,1.24,.56),(.02,.10,.99),(0,-1,.1),.7),(.54,(-.02,1.23,.54),(.02,.10,.99),(0,-1,.1)),(.90,)+GU],-.155,.8,[(0,0,0,0),(.24,-.35,-.05,0),(.42,.30,.26,0),(.54,.26,.24,0),(.90,0,0,0)],0,False,.92)
    move('kblk','idle-shield',20,[(0,)+GU,(.14,(-.20,1.50,.32),(.90,.10,.28),(0,.95,.2),.7),(.46,(-.20,1.48,.30),(.90,.08,.26),(0,.95,.2)),(.80,)+GU],-.155,.8,[(0,0,0,0),(.14,.10,-.14,0),(.46,.08,-.10,0),(.80,0,0,0)],0,False,.8)
    # spear: carried upright, levelled at the hip, thrust and beat
    S_=((-.17,1.02,-.06),(.13,.10,.98),(0,-1,.1)); SU=((-.17,1.10,.20),(.02,.985,.05),(0,0,1))
    move('pidle','idle-a',12,[(0,)+SU,(1,(-.172,1.105,.202),(.03,.984,.04),(0,0,1)),(2,)+SU],.42,.5)
    move('pgrd','idle-shield',12,[(0,)+S_,(.5,(-.17,1.01,-.05),(.13,.09,.98),(0,-1,.1)),(1,)+S_],.62)
    move('pwalk','walk',24,[(0,)+SU,(1,)+SU],.42,.4)
    move('prun','jog',24,[(0,(-.20,1.10,-.02),(.10,.34,.93),(0,-1,.3)),(1,(-.20,1.10,-.02),(.10,.34,.93),(0,-1,.3))],.55,.5)
    move('pst1','idle-shield',24,[(0,)+S_,(.24,(-.22,1.08,-.26),(.17,.08,.98),(0,-1,.1)),(.38,(-.08,1.18,.26),(.05,.02,1),(0,-1,.1),.7),(.50,(-.08,1.17,.24),(.05,.02,1),(0,-1,.1)),(.86,)+S_],.56,.8,[(0,0,0,0),(.24,-.42,-.04,0),(.40,.32,.22,0),(.50,.30,.20,0),(.86,0,0,0)],0,False,.88)
    move('pst2','idle-shield',24,[(0,)+S_,(.26,(-.20,1.40,-.16),(.12,-.06,.99),(0,-1,.1)),(.40,(-.06,1.42,.24),(.04,-.16,.98),(0,-1,.1),.7),(.52,(-.06,1.40,.22),(.04,-.16,.98),(0,-1,.1)),(.92,)+S_],.52,.8,[(0,0,0,0),(.26,-.40,-.08,0),(.42,.32,.18,0),(.52,.28,.16,0),(.92,0,0,0)],0,False,.94)
    move('pst3','idle-shield',24,[(0,)+S_,(.30,(-.12,1.34,.02),(.06,.86,.50),(0,-.5,.86)),(.46,(-.12,1.12,.14),(.06,-.10,.99),(0,-1,-.1),.7),(.60,(-.12,1.10,.12),(.06,-.12,.99),(0,-1,-.1)),(1.0,)+S_],.56,.8,[(0,0,0,0),(.30,-.1,-.16,0),(.48,.10,.30,0),(.60,.08,.26,0),(1.0,0,0,0)],0,False,1.0)
    hb=mixed('hit-chest','idle-shield','l',24,loop=False)
    move('khit',[asdict(m) for m in hb],24,[(0,)+GU,(.2,(-.10,1.20,.26),(-.2,.75,.62),(0,-.6,.75)),(.6,)+GU],-.155,.9,None,0,False,min(.7,len(hb)/24))
    move('phit',[asdict(m) for m in hb],24,[(0,)+S_,(.2,(-.20,1.06,-.12),(.05,.30,.95),(0,-1,.3)),(.6,)+S_],.60,.9,None,0,False,min(.7,len(hb)/24))
    fr_=[]; clips={}
    for k,(F,fps) in PF.items():
        clips[k]=[len(fr_),len(F),fps]
        for M in F: W=M['W']; fr_.append(np.stack([M[RN[b]] for b in BONES[:-3]]+[W,W@Tr([0,0,-.15]),ZERO])@IB)
    A=np.stack(fr_)[:,:,:3,:].reshape(len(fr_),-1,4).astype(np.float16); print('moves',clips,'bad',int(np.isnan(A).sum()))
    CJ='/home/claude/work/build/units/jp/'; d={'mesh':{k:json.load(open(CJ+k+'.json')) for k in JDEF},'anim':{'bones':len(BONES),'frames':len(fr_),'d':b64(A),'clips':clips}}
    for k in d['mesh']:
        for m in d['mesh'][k]:
            if m.get('uf'): u=np.frombuffer(base64.b64decode(m['u']),np.float32); m['u']=base64.b64encode((np.round(u*2048)/2048).astype(np.float32).tobytes()).decode()
    o='HGV.load("jp",'+json.dumps(d,separators=(',',':'))+')'; open(V+'art-jp.js','w').write(o); print('art-jp.js MB',round(len(o)/1e6,2))
