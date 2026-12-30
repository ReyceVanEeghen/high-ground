// the poses the falls begin with, as the modern soldier really stands (guns solved): starts.json
const g=require('/home/claude/t/clipview/grip.cjs'),fs=require('fs');const o={};for(const c of['aim','kaim','run','crun','idle','walk','climb','hst','getup','getupf','kdb','kdf','dback','dbell','dspin','dface','dside','dknee','dhead','druna','drunb','drunc','dkna','dknb','dknc','ffz','die3','die4']){const[s,n,f,...m]=g.C[c];o[c]={fps:f,m,F:Array.from({length:n},(_,i)=>g.M(s+i))};}
fs.writeFileSync(__dirname+'/starts.json',JSON.stringify(o));console.log(Object.keys(o).join(' '));
