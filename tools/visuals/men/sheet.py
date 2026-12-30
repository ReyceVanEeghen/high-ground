"""python3 sheet.py out.jpg gk a,b,c [clip] : several men side by side"""
import sys,importlib,collections; from view import *
out,mod,names=sys.argv[1:4]; clip=(sys.argv[4] if len(sys.argv)>4 else 'sidle').split(','); M=importlib.import_module(mod); ds=[]; names=names.split(','); n=len(names)
for i,nm in enumerate(names):
    m=getattr(M,nm)(0); print(nm,m.tris(),end=' | '); 
    if 'bare' in out: m=four(m)
    d=m.bake(16); c=clip[i%len(clip)]
    for k,rz in enumerate((.45,3.5)): x=(i*2+k-(2*n-1)/2)*.92; ds+=[(posed(d,c),(x,0,0),rz),(posed(skinbody(),c),(x,0,0),rz)]
look(ds,out,(0,1.2,4.2*max(1,n*.62)+1),(0,.95,0),50,min(2400,620*n+200),1000 if n>2 else 1200,14)
