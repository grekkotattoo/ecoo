import sys; sys.path.insert(0,"."); 
from PIL import Image, ImageEnhance
import make_textures as mt
im=Image.open("../../RENDERS/action/f_0164.png").convert("RGB"); w,h=im.size
crop=im.crop((int(.05*w),int(h*.30),int(.95*w),int(h*.30)+int(.9*w*.46))).resize((900,414))
crop=ImageEnhance.Color(crop).enhance(1.15)
mt.rear(crop).save("../tex/rear.png"); print("rear ok")
