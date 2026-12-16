// packs baked art into script files that also work from file://
const fs=require('fs'),sharp=require('/home/claude/work/deps/node_modules/sharp');const B='/home/claude/work/build/',O='/home/claude/reycevaneeghen/high-ground/visuals/';
const webp=async(p,q,size,opt)=>'data:image/webp;base64,'+(await(size?sharp(p).resize(size,size):sharp(p)).webp({quality:q,smartSubsample:true,effort:6,alphaQuality:70,...opt}).toBuffer()).toString('base64');
(async()=>{const which=process.argv[2]||'land,kit,units';
 if(which.includes('land')){const G=JSON.parse(fs.readFileSync(B+'ground/meta.json')),D={ground:{},tree:{}};for(const k in G)D.ground[k]={a:await webp(B+`ground/${k}_a.png`,78),n:await webp(B+`ground/${k}_n.png`,80),m:G[k].mean};
  for(const k of['oak','ash','fir'])D.tree[k]={img:await webp(B+`nature/${k}.png`,80),...JSON.parse(fs.readFileSync(B+`nature/${k}.json`))};D.grass=await webp(B+'nature/grass.png',84);
  const s='HGV.load("land",'+JSON.stringify(D)+');';fs.writeFileSync(O+'art-land.js',s);console.log('land',(s.length/1e6).toFixed(2),'MB');}
 if(which.includes('kit')){const P=JSON.parse(fs.readFileSync(B+'kit/props.json')),D={props:P,layers:[]};for(let i=0;i<P._layers.length;i++){const n=String(i).padStart(2,'0');D.layers.push({k:P._layers[i],a:await webp(B+`kit/${n}_a.png`,76),n:await webp(B+`kit/${n}_n.png`,74)});}
  const s='HGV.load("kit",'+JSON.stringify(D)+');';fs.writeFileSync(O+'art-kit.js',s);console.log('kit',(s.length/1e6).toFixed(2),'MB');}
 if(which.includes('units')&&fs.existsSync(B+'units/units.json')){const D=JSON.parse(fs.readFileSync(B+'units/units.json'));for(const k in D.img)D.img[k]=await webp(B+'units/'+D.img[k],84);
  const s='HGV.load("units",'+JSON.stringify(D)+');';fs.writeFileSync(O+'art-units.js',s);console.log('units',(s.length/1e6).toFixed(2),'MB');}
})();
(()=>{const which=process.argv[2]||'eras';if(!which.includes('eras'))return;const D=JSON.parse(fs.readFileSync(B+'units/eras.json'));if(fs.existsSync(B+'units/elephant.json'))D.ele=JSON.parse(fs.readFileSync(B+'units/elephant.json'));const s='HGV.load("eras",'+JSON.stringify(D)+');';fs.writeFileSync(O+'art-eras.js',s);console.log('eras',(s.length/1e6).toFixed(2),'MB');})();

if((process.argv[2]||'').includes('veh')){const s='HGV.load("veh",'+fs.readFileSync(B+'units/vehicles.json','utf8')+');';fs.writeFileSync(O+'art-veh.js',s);console.log('veh',(s.length/1e6).toFixed(2),'MB');}
