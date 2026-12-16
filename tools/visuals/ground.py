# Turn CC0 ground scans into neutral 512px layers: A = albedo (low frequencies flattened) + height in alpha, N = normal.xy + roughness
import csv,cv2,numpy as np,json,os
R='/home/claude/dl/zhangjiashu210303__cc0-assets-cn/贴图/'
T={r[1]:r for r in csv.reader(open('/home/claude/dl/cn_tex.csv',encoding='utf-8-sig'))}
L={'grass':'Rocky Terrain 02','drygrass':'Grass Ground','mud':'Brown Mud 03','dirt':'Dry Mud Field 001','leaves':'Forest Leaves 02','autumn':'Forest Floor','rock':'Rock Face 03','darkrock':'Rock Face 04','pebbles':'Ganges River Pebbles','soil':'Farm Soil','sand':'Aerial Beach 01','gravelsand':'Gravelly Sand','red':'Red Laterite Soil Stones','cliff':'Cliff Side','cracked':'Mud Cracked Dry Riverbed 002','burnt':'Burned Ground 01','snow':'Snow 02','snowpatch':'Snow 03','withered':'Withered Grass'}
rd=lambda d,f:cv2.imdecode(np.fromfile(d+f,np.uint8),cv2.IMREAD_COLOR) if f else None
s2l=lambda c:np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4); l2s=lambda c:np.where(c<.0031308,c*12.92,1.055*np.maximum(c,1e-6)**(1/2.4)-.055)
def wrapblur(a,s):
    p=int(s*3); return cv2.GaussianBlur(np.pad(a,((p,p),(p,p))+((0,0),)*(a.ndim-2),'wrap'),(0,0),s)[p:-p,p:-p]
meta={}
for k,n in L.items():
    r=T[n]; d=R+r[12]+'/'; S=512
    A=cv2.resize(rd(d,r[7]),(S,S),interpolation=cv2.INTER_AREA).astype(np.float32)/255
    N=cv2.resize(rd(d,r[8]),(S,S),interpolation=cv2.INTER_AREA).astype(np.float32)/255
    Ro=cv2.resize(rd(d,r[9]),(S,S),interpolation=cv2.INTER_AREA)[:,:,0].astype(np.float32)/255
    AO=cv2.resize(rd(d,r[10]),(S,S),interpolation=cv2.INTER_AREA)[:,:,0].astype(np.float32)/255 if r[10] else np.ones((S,S),np.float32)
    H=cv2.resize(rd(d,r[11]),(S,S),interpolation=cv2.INTER_AREA)[:,:,0].astype(np.float32)/255 if r[11] else None
    lin=s2l(A)*(.55+.45*AO[:,:,None]); mean=lin.reshape(-1,3).mean(0); bl=wrapblur(lin,70); flat=lin*(mean/np.maximum(bl,1e-4))**.85
    flat*=mean/flat.reshape(-1,3).mean(0); out=np.clip(flat/(mean*1.0)*.22,0,1)     # neutral: mean sits at 0.22 linear
    lum=lin.mean(2)
    if H is None: H=lum
    H=H-wrapblur(H,90)*.8; lo,hi=np.percentile(H,[2,98]); H=np.clip((H-lo)/(hi-lo+1e-6),0,1)
    nx=N[:,:,2]*2-1; ny=N[:,:,1]*2-1
    rgba=np.dstack([l2s(out)*255,H*255]).clip(0,255).astype(np.uint8)
    nr=np.dstack([Ro*255,(ny*.5+.5)*255,(nx*.5+.5)*255]).clip(0,255).astype(np.uint8) # BGR -> R=nx G=ny B=rough
    cv2.imwrite(f'build/ground/{k}_a.png',rgba); cv2.imwrite(f'build/ground/{k}_n.png',nr)
    meta[k]={'src':n,'from':r[3],'mean':[round(float(x),4) for x in mean[::-1]],'rough':round(float(Ro.mean()),3)}
    print(k,meta[k]['from'],meta[k]['mean'],meta[k]['rough'],'nstd',round(float(nx.std()),3))
json.dump(meta,open('build/ground/meta.json','w'))
