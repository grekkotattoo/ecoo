import sys; sys.path.insert(0,".")
from PIL import Image, ImageEnhance, ImageDraw
import make_textures as mt
im=Image.open("../../RENDERS/action/f_0178.png").convert("RGB"); w,h=im.size
sw=int(w*.9); sh=int(sw*.5); y0=int(h*.30)
crop=im.crop((int(.05*w),y0,int(.05*w)+sw,y0+sh)).resize((980,490)); crop=ImageEnhance.Color(crop).enhance(1.15)
d=ImageDraw.Draw(crop); d.ellipse((24,22,44,42),fill=(230,30,30)); d.text((54,22),"00:12",fill=(255,255,255))
crop.save("../tex/screen.png")
for n,f in [("yellow",mt.yellow),("red",mt.red),("blue",mt.blue),("green",mt.green)]:
    mt.crop(mt.rear(n,crop),.15/4.5,.15/2.0).save(f"../tex/rear_{n}.png")
print("rear ok")
