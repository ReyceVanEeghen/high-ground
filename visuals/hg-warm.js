/* High Ground visual engine, part 4: no freezes.
   A graphics driver needs 50 to 500 ms to compile a shader, and three.js asks for each one the first time something is drawn, in the middle of a battle.
   It also throws a shader away when its last user is gone, so a one-second shock ring used to be compiled again for every explosion.
   Here (1) every compiled program is kept and handed back when the same source is asked for again, and (2) after a battlefield is built, all of
   its programs are compiled side by side behind the loading screen, then everything is drawn once before the player sees it. */
(()=>{const H=window.HGV,T=window.THREE;if(!H||!H.on)return;
let gl,R,raw={},ext=null,dry=false,state=0,t0=0,cb=null,wait=[];const memo=new Map(),src=new WeakMap(),stat=H.warmStat={programs:0,reused:0,late:[],ms:0,t:{}};
H.warmGL=r=>{R=r;gl=r.getContext();if(!gl.createProgram||H.noWarm)return;ext=gl.getExtension('KHR_parallel_shader_compile');
 // the page's own shaders are checked by the tests; asking for the log makes the browser wait for the driver on every single one
 if(!window.__glCheck)r.debug.checkShaderErrors=false;
 const own=['createProgram','attachShader','bindAttribLocation','linkProgram','compileShader','shaderSource','getProgramParameter','getProgramInfoLog','getActiveUniform','getActiveAttrib','getUniformLocation','getAttribLocation','useProgram','deleteProgram','drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced'];
 for(const k of own)if(gl[k])raw[k]=gl[k].bind(gl);
 gl.createProgram=()=>({sh:[],at:[],e:null,dry});
 gl.shaderSource=(s,t)=>{src.set(s,t);raw.shaderSource(s,t);};
 gl.compileShader=s=>{if(window.__glCheck)raw.compileShader(s);};
 gl.attachShader=(p,s)=>{p.sh.push(s);};
 gl.bindAttribLocation=(p,i,n)=>{p.at.push([i,n]);};
 gl.linkProgram=p=>{const key=p.sh.map(s=>src.get(s)).join('\u0001')+'\u0001'+p.at.join();let l=memo.get(key);if(!l)memo.set(key,l=[]);let e=l.find(q=>!q.used);
  if(e)stat.reused++;else{e={p:raw.createProgram(),used:false,done:!ext};for(const s of p.sh){if(!window.__glCheck)raw.compileShader(s);gl.__proto__.attachShader.call(gl,e.p,s);}for(const[i,n]of p.at)raw.bindAttribLocation(e.p,i,n);raw.linkProgram(e.p);l.push(e);stat.programs++;if(state===0&&stat.ms)stat.late.push(H.lateFull?key:key.slice(0,60));if(!e.done)wait.push(e);}
  e.used=true;p.e=e;p.sh=[];};
 gl.deleteProgram=p=>{if(p&&p.e){p.e.used=false;p.e=null;}};
 /* what the driver says about a finished shader never changes, and every question makes the browser wait until the card has caught up (176 ms was seen). A label or a blast ring asked all of them again each time one appeared: now the answers are kept with the shader */
 const known=(e,k,f)=>{const m=e.said||(e.said=new Map());let v=m.get(k);if(v===undefined){v=f();stat.asked=(stat.asked||0)+1;if(v!==undefined)m.set(k,v);}return v;};
 gl.getProgramParameter=(p,k)=>{if(k!==gl.ACTIVE_UNIFORMS&&k!==gl.ACTIVE_ATTRIBUTES)return raw.getProgramParameter(p.e.p,k);return p.dry?0:known(p.e,k,()=>raw.getProgramParameter(p.e.p,k));};
 gl.getProgramInfoLog=p=>raw.getProgramInfoLog(p.e.p);for(const k of['getActiveUniform','getActiveAttrib','getUniformLocation','getAttribLocation'])gl[k]=(p,a)=>known(p.e,k+a,()=>raw[k](p.e.p,a));
 /* in the rehearsal a program that already exists must really be bound: three.js uploads its new light and exposure values then, and never sends them again */
 gl.useProgram=p=>{if(!dry||(p&&!p.dry))raw.useProgram(p?p.e.p:null);};
 for(const k of['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced'])if(raw[k])gl[k]=(...a)=>{if(!dry)raw[k](...a);};
};
/* one small example of everything a battle can throw up later: bars, labels, rings, tracers, sparks, debris */
let spec=null;function specimens(){if(spec)return spec;spec=new T.Group();const c=document.createElement('canvas');c.width=c.height=2;const map=new T.CanvasTexture(c),g=new T.PlaneGeometry(1,1),B=o=>new T.MeshBasicMaterial(o),add=(m,s)=>{const o=s?new T.Sprite(m):new T.Mesh(g,m);o.scale.setScalar(.001);o.castShadow=o.receiveShadow=!s;spec.add(o);};
 for(const m of[undefined,map])for(const d of[true,false])for(const s of[true,false])add(new T.SpriteMaterial({...(m?{map:m}:{}),transparent:true,depthTest:d,sizeAttenuation:s}),1);{/* a glow whose picture is kept in screen colours: another shader than the plain ones */const m2=new T.CanvasTexture(c);m2.encoding=T.sRGBEncoding;for(const s of[true,false])add(new T.SpriteMaterial({map:m2,transparent:true,sizeAttenuation:s}),1);}
 for(const d of[true,false])for(const side of[T.FrontSide,T.DoubleSide])for(const m of[undefined,map])add(B({...(m?{map:m}:{}),transparent:true,depthTest:d,depthWrite:false,side}));
 add(B({}));add(B({side:T.DoubleSide}));for(const side of[T.FrontSide,T.DoubleSide]){for(const flatShading of[false,true])add(new T.MeshStandardMaterial({side,flatShading}));add(new T.MeshLambertMaterial({side}));}
 add(new T.MeshLambertMaterial({transparent:true}));if(H.gearMat){const n=g.attributes.position.count,q=new T.Mesh(g.clone(),H.gearMat()),A=(k,z)=>q.geometry.setAttribute(k,new T.BufferAttribute(new Float32Array(n*z),z));A('gr',4);A('aL',1);A('color',3);q.scale.setScalar(.001);q.castShadow=q.receiveShadow=true;spec.add(q);}for(const side of[T.FrontSide,T.DoubleSide])add(B({transparent:true,depthWrite:false,fog:false,side}));if(H.vmMats)for(const m of H.vmMats())if(m)add(m);if(H.edgeMat){const q=new T.Mesh(H.edgeGeo?H.edgeGeo(new T.BoxGeometry(1,1,1),{w:.1,min:.1})||g:g,H.edgeMat('steel'));q.scale.setScalar(.001);q.receiveShadow=true;spec.add(q);const n=new T.InstancedMesh(q.geometry,q.material,1);n.setMatrixAt(0,new T.Matrix4().makeScale(.001,.001,.001));n.receiveShadow=true;spec.add(n);}
 {/* the streak behind an arrow */const q=new T.InstancedMesh(g.clone(),B({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}),1);q.geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(12).fill(1),3));q.setMatrixAt(0,new T.Matrix4().makeScale(.001,.001,.001));spec.add(q);}{/* drops of blood */const q=new T.InstancedMesh(g,new T.MeshStandardMaterial({roughness:.28,metalness:0}),1);q.instanceColor=new T.InstancedBufferAttribute(new Float32Array(3),3);q.setMatrixAt(0,new T.Matrix4().makeScale(.001,.001,.001));spec.add(q);}if(H.momentWarm)for(const g of H.momentWarm())spec.add(g);return spec;}
const show=(on)=>{const l=document.getElementById('loading');if(l){if(on)l.textContent='Preparing the battlefield';l.hidden=!on;}};
let held=[],hid=[];function open(){const S=H.x.scene,s=specimens();if((H.era0||H.era)==='rome'&&H.eleWarm&&!s.userData.ele){s.userData.ele=new T.Group();s.userData.ele.add(...H.eleWarm());s.add(s.userData.ele);}if(s.userData.ele)s.userData.ele.visible=(H.era0||H.era)==='rome';if(H.combatWarm)s.add(H.combatWarm());s.position.set(0,-30,0);S.add(s);held=[];hid=[];S.traverse(o=>{if(o.isMesh&&o.frustumCulled){o.frustumCulled=false;held.push(o);}/* what waits, hidden, for its moment is shown to the driver now: smoke from the barrel, drones, sparks, drops */if(H.sf&&!o.visible&&(o.isMesh||o.isPoints||o.isLine)&&(o.userData.keep||o.userData.early||o.userData.hor/* blood on the ground: its shader was made at the first wound */)){o.visible=true;hid.push(o);}});H._fw=0;}
function shut(){for(const o of held)o.frustumCulled=true;held=[];for(const o of hid)o.visible=false;hid=[];if(spec&&spec.parent)spec.parent.remove(spec);}
/* everything is rehearsed, also what the present picture quality leaves out: the quality goes up in the middle of a battle when there is room, and five shaders were built at that moment */
const each=draw=>{H.rehearse=1;try{for(let i=0;i<2;i++){H.mark(0,0,0,.001,.001,0,0);H.warmPut();draw();}}finally{H.rehearse=0;}};
/* quiet: the same work done ahead of time, behind the title and the map, so the loading screen finds it finished */
H.warmUp=q=>{if(!R||!raw.useProgram||H.noWarm){H.quiet=false;return;}H.quiet=!!q;state=1;t0=Date.now();stat.t={};};
/** called before each frame; true means the frame is still ours */
H.warming=draw=>{if(!state)return false;
 if(state===1){if(!H.quiet)show(true);state=2;/* things that used to be made at the moment they were first needed, in the middle of the fight, register themselves in H.early */if(H.sf&&H.early){for(const f of H.early)try{f();}catch(e){console.warn('early',e);}}if(H.prepNear)H.prepNear();return true;}
 if(state===2){if(!ext){state=3;return true;}const seen=new Set(),P=R.properties,get=P.get;P.get=m=>{if(m&&m.isMaterial)seen.add(m);return get(m);};dry=true;open();try{each(draw);}finally{dry=false;P.get=get;shut();}
  for(const m of seen){const q=get(m).programs;let d=false;if(q)q.forEach(p=>{if(p.program&&p.program.dry)d=true;});if(d)m.dispose();}R.resetState();state=3;return true;}
 if(state===3){wait=wait.filter(e=>!(e.done=raw.getProgramParameter(e.p,0x91B1)));/* the driver compiles on its own threads: meanwhile build every model this battle can call up, which used to freeze the fight at each first appearance */const dtw=Date.now()-t0,end=Date.now()+(H.quiet?1:42),job=(n,f)=>{/* on the loading screen a frame is worth a good 40 ms of work, not one small job */const a=Date.now();let more=false;do more=f();while(more&&Date.now()<end);stat.t[n]=(stat.t[n]||0)+Date.now()-a;return more;};
  if(H.idleWork&&dtw<14000&&job('models',H.idleWork))return true;if(H.nearBusy&&dtw<16000&&job('near',()=>H.nearBuild())){return true;}if(wait.length&&dtw<15000){stat.t.shaders=dtw;return true;}if(H.nearBusy&&dtw<16000&&H.nearBusy()){stat.t.busy=dtw;return true;}if(H.vmPrep&&dtw<18000&&job('hands',()=>H.vmPrep(H.campNow&&H.campNow()==='gk'?'gk':H.era)))return true;wait=[];state=4;return true;}
 stat.t.draw0=Date.now()-t0;open();try{each(draw);}finally{shut();}state=0;stat.ms=Date.now()-t0;stat.t.all=stat.ms;if(H.quiet)H.quiet=false;else show(false);return false;};
})();
