"""Genera las texturas (decals) frontales y traseras de las 4 variantes. Uso: python make_textures.py [screen_img]"""
import sys, math
from PIL import Image, ImageDraw, ImageFont
OUT="../tex/"
F="/usr/share/fonts/opentype/inter/Inter-Bold.otf"
FB="/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf"
W,H=2370,1000
def font(s,b=False): return ImageFont.truetype(FB if b else F,s)
def rr(d,box,r,fill): d.rounded_rectangle(box,radius=r,fill=fill)
LENS=lambda cx:(cx*W,0.58*H)
def common(d,fg_slit=(20,20,24),vf=True):
    rr(d,(0.065*W,0.10*H,0.165*W,0.19*H),14,fg_slit)          # ventana flash
    if vf: rr(d,(0.80*W,0.09*H,0.94*W,0.22*H),14,(18,18,22))   # visor
def yellow():
    im=Image.new("RGB",(W,H),(245,203,28)); d=ImageDraw.Draw(im)
    cols=[(18,22,110),(30,60,205),(150,32,150),(228,45,52),(242,122,30),(246,176,28)]
    top,bot=0.40*H,H
    sh=(bot-top)/len(cols)
    for i,c in enumerate(cols):
        y0=top+i*sh; y1=y0+sh+2
        left=[(0.06*W+0.22*W*max(0,1-((y0+(y1-y0)*k/20)-top)/(bot-top))**2.2,y0+(y1-y0)*k/20) for k in range(21)]
        d.polygon(left+[(W,y1),(W,y0)],fill=c)
    d.text((0.93*W,0.385*H),"1984",font=font(130,True),fill=(255,255,255),anchor="rs")
    d.text((0.20*W,0.15*H),"THUMB",font=font(34,True),fill=(200,30,40),anchor="ls")
    d.text((0.30*W,0.15*H),"CAMERA  Record Anytime Anywhere",font=font(34,True),fill=(30,60,205),anchor="ls")
    common(d); return im
def red():
    im=Image.new("RGB",(W,H),(212,38,30)); d=ImageDraw.Draw(im)
    d.text((0.20*W,0.40*H),"THUMB",font=font(120,True),fill=(255,205,40),anchor="ls")
    d.text((0.20*W,0.95*H),"CAMERA",font=font(430,True),fill=(255,255,255),anchor="ls")
    d.text((0.93*W,0.40*H),"CAMERA",font=font(40,True),fill=(255,255,255),anchor="rs")
    for r in range(3):
        for c in range(2): d.ellipse((0.90*W+c*40,0.66*H+r*50,0.90*W+c*40+22,0.66*H+r*50+22),fill=(120,15,15))
    common(d); return im
def blue():
    im=Image.new("RGB",(W,H),(28,70,195)); d=ImageDraw.Draw(im)
    d.polygon([(0.70*W,H),(0.84*W,0.40*H),(0.98*W,H)],fill=(240,60,50))
    d.polygon([(0.55*W,H),(0.63*W,0.62*H),(0.71*W,H)],fill=(250,200,30))
    d.ellipse((0.06*W,0.55*H,0.26*W,1.05*H),fill=(30,200,220))
    d.polygon([(0.05*W,0.30*H),(0.20*W,0.55*H),(0.02*W,0.55*H)],fill=(250,200,30))
    d.text((0.30*W,0.16*H),"CAMERA  Record Anytime Anywhere",font=font(34,True),fill=(255,255,255),anchor="ls")
    d.text((0.95*W,0.97*H),"1984",font=font(90,True),fill=(255,255,255),anchor="rs")
    common(d); return im
def green():
    im=Image.new("RGB",(W,H),(122,206,38)); d=ImageDraw.Draw(im)
    d.text((0.30*W,0.16*H),"CAMERA  Record Anytime Anywhere",font=font(34,True),fill=(20,50,10),anchor="ls")
    d.text((0.93*W,0.95*H),"G6",font=font(180,True),fill=(20,60,10),anchor="rs")
    common(d); return im
def rear(screen=None,bg=(14,14,16)):
    im=Image.new("RGB",(W,H),bg); d=ImageDraw.Draw(im)
    sx0,sy0,sx1,sy1=int(0.07*W),int(0.14*H),int(0.72*W),int(0.86*H)
    rr(d,(sx0-14,sy0-14,sx1+14,sy1+14),22,(30,30,34))
    if screen is None: d.rectangle((sx0,sy0,sx1,sy1),fill=(8,10,12))
    else: im.paste(screen.resize((sx1-sx0,sy1-sy0),Image.LANCZOS),(sx0,sy0))
    for i in range(3):
        cy=int((0.25+0.25*i)*H); cx=int(0.86*W); d.ellipse((cx-45,cy-45,cx+45,cy+45),fill=(32,32,36),outline=(60,60,66),width=4)
    return im
if __name__=="__main__":
    for n,f in [("yellow",yellow),("red",red),("blue",blue),("green",green)]:
        f().save(f"{OUT}front_{n}.png")
    scr=Image.open(sys.argv[1]).convert("RGB") if len(sys.argv)>1 else None
    rear(scr).save(OUT+"rear.png"); print("ok")
