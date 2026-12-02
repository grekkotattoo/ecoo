"""Postpro: bloom, viñeteo, grano, escalado a 1080x1920. Uso: python post.py in_dir out_dir"""
import cv2, numpy as np, glob, os, sys
src,dst=sys.argv[1],sys.argv[2]; os.makedirs(dst,exist_ok=True)
rng=np.random.default_rng(1)
def run(f):
    im=cv2.imread(f).astype(np.float32)/255
    im=cv2.resize(im,(1080,1920),interpolation=cv2.INTER_LANCZOS4)
    bl=cv2.GaussianBlur(im,(0,0),2); im=np.clip(im+0.6*(im-bl),0,1)   # nitidez
    lum=im.max(2,keepdims=True); hi=np.clip((lum-.88)/.12,0,1)*im
    bloom=cv2.GaussianBlur(hi,(0,0),10)*.35+cv2.GaussianBlur(hi,(0,0),40)*.25
    im=1-(1-im)*(1-np.clip(bloom,0,1))                                # screen
    h,w=im.shape[:2]; y,x=np.mgrid[0:h,0:w]; v=1-.28*(((x-w/2)/(w/2))**2+((y-h/2)/(h/2))**2*.6)
    im*=v[...,None]; im+=rng.normal(0,.012,im.shape).astype(np.float32)
    cv2.imwrite(os.path.join(dst,os.path.basename(f)),(np.clip(im,0,1)*255).astype(np.uint8))
for f in sorted(glob.glob(src+"/f_*"+(sys.argv[3] if len(sys.argv)>3 else "")+".png")):
    o=os.path.join(dst,os.path.basename(f))
    if not os.path.exists(o): run(f)
print("post ok",src)
