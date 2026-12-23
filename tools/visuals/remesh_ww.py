# the WWII soldiers, through the same mill as remesh.py. usage: remesh_ww.py [out.js] [k=rifleP,...]
import sys,json
V='/home/claude/reycevaneeghen/high-ground/visuals/'; ARG=sys.argv[1:]; sys.argv=sys.argv[:1]
full=open('/home/claude/work/bl/units.py').read(); exec(compile(full[:full.index('def build(ps')],'ww','exec'))
import numpy as np,math
from mathutils import Vector
r_=open('/home/claude/reycevaneeghen/high-ground/tools/visuals/remesh.py').read()
exec(compile(r_[r_.index('NEED='):r_.index('PI=math.pi')],'cull','exec')); PI=math.pi
b_=full[full.index('def build(ps'):full.index("reset(); out=")]; i=r_.index('bs=bsrc.replace('); bsrc=b_; exec(compile(r_[i:r_.index("if __name__==")],'b2','exec'))
for x in body:
    if x['L']==LAY['skin']: t=x['I'].reshape(-1,3); c=x['P'][t].mean(1); x['I']=t[(c[:,1]>1.575)|(np.abs(c[:,0])<.066)].reshape(-1)
def helm(side):
    e,z=hx*1.16,hz*1.16
    if side=='P': return [lathe([(.02,.125),(.24,.121),(.45,.112),(.60,.100),(.74,.083),(.86,.058),(.94,.030),(.98,0),(1.0,-.035),(1.10,-.046),(1.095,-.053),(.96,-.045)],(0,ty-.085,cz-.004),e,z,'paint',0xd0d0d0,'head',.95,26,lambda a,i,r:(.012*max(0,math.cos(a)) if i>7 else 0),-.10)]+[rod((s*hx*.98,ty-.13,cz+.01),(s*hx*.45,ty-.265,cz+hz*.62),.006,.006,'leather',LE,'head',n=5) for s in(-1,1)]
    fl=lambda a,i,r:(-.045*max(0,-math.cos(a))**.6-.030*abs(math.sin(a))**1.5+.02*max(0,math.cos(a)) if i>7 else (-.045*max(0,-math.cos(a))**.6-.030*abs(math.sin(a))**1.5+.02*max(0,math.cos(a)))*.4 if i==7 else 0)
    return [lathe([(.02,.118),(.26,.115),(.48,.108),(.64,.096),(.78,.080),(.89,.056),(.96,.030),(1.0,.0),(1.02,-.022),(1.20,-.055),(1.195,-.062),(.98,-.04)],(0,ty-.085,cz-.004),e,z,'paint',0xc8c8c8,'head',.95,26,fl,-.06)]+[rod((s*hx*.98,ty-.13,cz+.01),(s*hx*.45,ty-.265,cz+hz*.62),.006,.006,'leather',LE,'head',n=5) for s in(-1,1)]
j=full.index("K_={'rifleP'"); exec(compile(full[j:full.index('\n',j)],'k','exec')); j=full.index("LOW={"); exec(compile(full[j:full.index('\n',j)],'l','exec'))
o=[a for a in ARG if a.endswith('.js')]; out=o[0] if o else V+'art-units.js'; ks=[a[2:].split(',') for a in ARG if a.startswith('k=')]; s=open(out).read(); i,j=s.index('{'),s.rindex(')'); d=json.loads(s[i:j])
for k in (ks[0] if ks else list(K_)):
    m=[]; gun=any(q['B'][0,BI['weapon']]>.5 for q in K_[k])
    for lv,(t,w) in enumerate(((5600,.20),(1350,.06),(490,.10))): ps,_=cull(body+(K_[k] if not lv or k not in LOW else LOW[k])); reset(); m.append(build(ps,t,w if gun else 0))
    d['mesh'][k]=m; print(k,[(x['t'],x['n']) for x in m],flush=True)
n=s[:i]+json.dumps(d,separators=(',',':'))+s[j:]; open(out,'w').write(n); print('MB',round(len(s)/1e6,2),'->',round(len(n)/1e6,2))
