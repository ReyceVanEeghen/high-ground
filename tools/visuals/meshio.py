import numpy as np, json, base64, os
def b64(a): return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def pack(pos,nrm,uv,idx,col=None,si=None,sw=None):
    """quantised mesh -> dict (int16 pos, int8 normal, uint16 uv, uint8 colour / skin)"""
    pos=np.asarray(pos,np.float32); mn=pos.min(0); mx=pos.max(0); sc=np.maximum((mx-mn)/2,1e-6); ce=(mn+mx)/2
    uv=np.asarray(uv,np.float32)
    d={'n':len(pos),'c':[round(float(x),5) for x in ce],'s':[round(float(x),5) for x in sc],'p':b64(np.round((pos-ce)/sc*32767).astype(np.int16)),
       'q':b64(np.round(np.clip(np.asarray(nrm),-1,1)*127).astype(np.int8)),'u':b64(np.round(np.clip(uv,0,1)*65535).astype(np.uint16)),'i':b64(np.asarray(idx).astype(np.uint16 if len(pos)<65536 else np.uint32)),'t':len(idx)//3}
    if len(pos)>=65536: d['w']=1
    if col is not None: d['k']=b64(np.round(np.clip(col,0,1)*255).astype(np.uint8)); d['kn']=np.asarray(col).shape[1]
    if si is not None: d['si']=b64(np.asarray(si).astype(np.uint8)); d['sw']=b64(np.asarray(sw).astype(np.uint8))
    return d
def weld(P,N,U,extra=None,dp=5):
    """deduplicate loop vertices"""
    cols=[np.round(P,dp),np.round(N,2),np.round(U,4)]+([np.round(extra,3)] if extra is not None else [])
    K=np.concatenate(cols,1); _,f,inv=np.unique(K,axis=0,return_index=True,return_inverse=True); return f,inv.reshape(-1)
def grab(o,dg=None):
    """triangulated loop data of an evaluated object in world space (z up -> y up)"""
    import bpy
    dg=dg or bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(dg); m=e.to_mesh(); m.calc_loop_triangles()
    nt=len(m.loop_triangles); L=np.empty(nt*3,np.int32); m.loop_triangles.foreach_get('loops',L); mi=np.empty(nt,np.int32); m.loop_triangles.foreach_get('material_index',mi)
    vi=np.empty(len(m.loops),np.int32); m.loops.foreach_get('vertex_index',vi); co=np.empty(len(m.vertices)*3,np.float32); m.vertices.foreach_get('co',co); co=co.reshape(-1,3)
    cn=np.empty(len(m.loops)*3,np.float32); m.corner_normals.foreach_get('vector',cn); cn=cn.reshape(-1,3)
    u=np.zeros((len(m.loops),2),np.float32)
    if m.uv_layers.active: t=np.empty(len(m.loops)*2,np.float32); m.uv_layers.active.data.foreach_get('uv',t); u=t.reshape(-1,2)
    M=np.array(o.matrix_world); P=co[vi[L]]@M[:3,:3].T+M[:3,3]; N=cn[L]@np.linalg.inv(M[:3,:3]); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    V=vi[L]; U=u[L]; e.to_mesh_clear()
    P=np.stack([P[:,0],P[:,2],-P[:,1]],1); N=np.stack([N[:,0],N[:,2],-N[:,1]],1); U=np.stack([U[:,0],1-U[:,1]],1)
    return P,N,U,mi,V
def finish(P,N,U,extra=None):
    f,inv=weld(P,N,U,extra); return P[f],N[f],U[f],inv,(extra[f] if extra is not None else None)
def fillalpha(rgba):
    import cv2
    a=rgba[:,:,3].astype(np.float32)/255; c=rgba[:,:,:3].astype(np.float32)*a[:,:,None]; w=a.copy(); out=rgba[:,:,:3].astype(np.float32); done=a>.5
    for s in (1,2,4,8,16,32,64):
        cb=cv2.GaussianBlur(c,(0,0),s); wb=cv2.GaussianBlur(w,(0,0),s); m=(~done)&(wb>.02); out[m]=cb[m]/wb[m][:,None]; done|=m
    return np.dstack([out.clip(0,255),rgba[:,:,3]]).astype(np.uint8)
