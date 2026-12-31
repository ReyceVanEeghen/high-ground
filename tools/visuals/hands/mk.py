s=open('/tmp/guns/gl/fp.cjs').read().split('\n')
pre='\n'.join(s[2:4]) # HG,OUT / colors
out="""// how deep his hands and arms go into the gun, frame by frame. node meas.cjs [guns] [states]   no picture, no GL
const fs=require('fs'),vm=require('vm');const T=require('/home/claude/work/deps/node_modules/three/build/three.js');
const HG=process.env.HG||'/home/claude/w_guns',L='hmg',LIT='day',W=1440,Hh=860;let clock=1000;
const kitL=require('/home/claude/t/clipview/ras.cjs').kitL,scene=new T.Scene();
"""
for l in s:
    if l.startswith('const ns3=') or l.startswith('const hook=') or l.startswith('const cv=()=>') or l.startswith('const CT=') or l.startswith("{const vs=") or l.startswith('for(const f of[') or l.startswith('if(/hmg/') : out+=l+'\n'
    if l.startswith('const OB='):out+=l+'\n'
out+=open('/tmp/guns31/t/body.js').read().replace("const guns=(process",open('/tmp/guns31/t/slice.js').read()+"const guns=(process",1)

out=out.replace("vm.runInContext(fs.readFileSync(HG+'/visuals/'+f+'.js','utf8'),ctx,{filename:f});","{let a=fs.readFileSync(HG+'/visuals/'+f+'.js','utf8');const E={'hg-hands':'H.__X={bones,BM,handData,LV,holdOf,FIT};','md-arms':'H.__A={HAND_AR,HAND_DM,magHand};'}[f];if(E){const i=a.lastIndexOf('})();');a=a.slice(0,i)+E+a.slice(i);}vm.runInContext(a,ctx,{filename:f});}")
assert '__X' in out
open('/tmp/guns31/t/meas.cjs','w').write(out)
t2=out[:out.index('/* SLICE=')]
open('/tmp/guns31/t/tune.cjs','w').write(t2+open('/tmp/guns31/t/tune.js').read())
sol=out[:out.index('const SOLVE_HERE') ] if 'const SOLVE_HERE' in out else out[:out.index('/* SLICE=')]
open('/tmp/guns31/t/solve.cjs','w').write(sol+open('/tmp/guns31/t/solve.js').read())

