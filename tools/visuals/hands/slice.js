/* SLICE="w;state;hand;z0,z1,.." */
if(process.env.SLICE){const[w,st,u,Zs]=process.env.SLICE.split(';'),o=OB(w);let sp=null;if(w==='hmg'){const M=H.__hmg,g=new T.Group(),n=M.mesh('mdHm','P',M.hmgG,{mud:0});n.position.set(0,1,.05);g.add(n);g.position.set(0,1.6-1.32,-.90);g.rotation.y=Math.PI;g.scale.setScalar(1.12);g.updateMatrixWorld(true);const F=field('hmg',[[n,new T.Matrix4()]]);for(let i=0;i<70;i++){clock+=16;H.vm(.016,GC,{spade:n.matrixWorld,own:true,shot:0});}sp={n:'hmg',F,M:n.matrixWorld};}else{step(o,100);if(/^rel/.test(st)){const T0=REL[w][st==='relE'?1:0];o.relMax=T0;o.emp=st==='relE'?1:0;for(let t=0;t<=+u*T0;t+=.016){o.rel=T0-t;step(o,1);}}if(st==='ads'){o.ads=1;step(o,60);}}
 const ref=sp||{M:H.vmShown().find(g=>g.name==='w_'+w).matrix},Pt=sp?[sp]:H.vmShown().filter(g=>/^w_/.test(g.name)&&!SOFT.test(g.name)).map(g=>({n:g.name,M:g.matrix,F:field(g.name,g.children.filter(m=>m.isMesh).map(m=>[m,new T.Matrix4()]))})).filter(q=>q.F);const X0=-.09,Y0=+(process.env.Y0||-.13),S=.0005,NW=360,NH=440;const out=[];
 for(const z of Zs.split(',').map(Number)){const buf=Buffer.alloc(NW*NH*3,235);for(const q of Pt){const m=new T.Matrix4().copy(q.M).invert().multiply(ref.M);for(let j=0;j<NH;j++)for(let i=0;i<NW;i++){v.set(X0+i*S,Y0+(NH-1-j)*S,z).applyMatrix4(m);const d=at(q.F,v.x,v.y,v.z);if(d>0){const k=(j*NW+i)*3,g=Math.max(40,190-d*9000);buf[k]=g;buf[k+1]=/mag/.test(q.n)?g*.8:g;buf[k+2]=/mag/.test(q.n)?g*.6:g;}}}
  const dot=(p,n,M,c,st2)=>{const m=new T.Matrix4().copy(ref.M).invert().multiply(M);for(let i=0;i<n;i+=st2){p(i);v.applyMatrix4(m);if(Math.abs(v.z-z)>.003)continue;const a=Math.round((v.x-X0)/S),b=NH-1-Math.round((v.y-Y0)/S);const C=typeof c==='function'?c(i):c;for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){const A=a+x,B=b+y;if(A<0||B<0||A>=NW||B>=NH)continue;const k=(B*NW+A)*3;buf[k]=C[0];buf[k+1]=C[1];buf[k+2]=C[2];}}};
  for(const h of[0,1]){const G=H.handGeo(h),M=H.vmHands()[h];if(!G||!M)continue;const p=G.attributes.position.array;dot(i=>v.set(p[i*3],p[i*3+1],p[i*3+2]),D.n,M,i=>{const b=WI[i*4];return b<5?[200,30,30]:b<8?[230,140,0]:[[0,120,255],[0,160,60],[160,0,200],[0,170,180]][(b-8)/3|0];},1);}
  for(const g of H.vmShown())if(/^a_/.test(g.name))for(const me of g.children){const p=me.geometry.attributes.position;dot(i=>v.set(p.getX(i),p.getY(i),p.getZ(i)),p.count,g.matrix,[90,70,20],2);}
  out.push(buf);}
 fs.writeFileSync('/tmp/guns31/t/sl.bin',Buffer.concat(out));require('child_process').execFileSync('python3',['-c',`
from PIL import Image,ImageDraw
import sys
W,H=360,440;d=open('/tmp/guns31/t/sl.bin','rb').read();n=len(d)//(W*H*3);c=5;o=Image.new('RGB',(W*c,H*((n+c-1)//c)));z=sys.argv[1].split(',')
for i in range(n):
    m=Image.frombytes('RGB',(W,H),d[i*W*H*3:(i+1)*W*H*3]);ImageDraw.Draw(m).text((5,5),'z '+z[i],fill='black');o.paste(m,(i%c*W,i//c*H))
o.save(sys.argv[2])`,Zs,process.env.OUT||'/tmp/guns31/t/sl.png']);process.exit(0);}
