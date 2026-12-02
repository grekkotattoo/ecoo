"""Texturas fieles a las referencias (posiciones medidas sobre las capturas). Uso: python make_textures.py [screen_img]"""
import sys, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
OUT="../tex/"; FD="/usr/share/fonts/opentype/inter/"
W,H=2300,1000          # cara frontal / trasera
TW,TH=2300,600         # cara superior
EW,EH=600,1000         # cara lateral
def F(name,s): return ImageFont.truetype(FD+name,s)
def box(im,text,fontname,bx,fill,rot=0,outline=None,ow=6):
    """Dibuja 'text' escalado EXACTAMENTE al rectángulo bx=(x0,y0,x1,y1) en px."""
    f=F(fontname,300 if len(text)<=12 else 110); l=Image.new("RGBA",(2600,500),(0,0,0,0)); d=ImageDraw.Draw(l)
    d.text((40,40),text,font=f,fill=fill,stroke_width=(ow if outline else 0),stroke_fill=outline)
    bb=l.getbbox(); l=l.crop(bb); w=int(bx[2]-bx[0]); h=int(bx[3]-bx[1]); l=l.resize((max(1,w),max(1,h)),Image.LANCZOS)
    if rot: l=l.rotate(rot,expand=True)
    im.paste(l,(int(bx[0]),int(bx[1])),l)
def fx(v): return v*W
def fy(v): return v*H
def rr(d,b,r,fill): d.rounded_rectangle(b,radius=r,fill=fill)
def slot(d,x0,x1,y0,y1): rr(d,(fx(x0),fy(y0),fx(x1),fy(y1)),int(fy(y1-y0)/2),(10,10,12))
def vf(d,x0,x1,y0,y1,gray=False):
    rr(d,(fx(x0),fy(y0),fx(x1),fy(y1)),18,(14,14,16))
    if gray: rr(d,(fx(x0)+20,fy(y0)+16,fx(x1)-20,fy(y1)-16),10,(95,88,90))
def poly(d,pts,fill): d.polygon([(fx(x),fy(y)) for x,y in pts],fill=fill)
def curve(p0,p1,p2,n=40):
    return [((1-t)**2*p0[0]+2*(1-t)*t*p1[0]+t*t*p2[0],(1-t)**2*p0[1]+2*(1-t)*t*p1[1]+t*t*p2[1]) for t in [i/n for i in range(n+1)]]
# ------------------------------------------------------------------ AMARILLA
def yellow():
    Y=(246,206,28); im=Image.new("RGB",(W,H),Y); d=ImageDraw.Draw(im)
    cols=[(26,26,118),(32,48,185),(30,64,205),(120,34,140),(214,32,60),(240,110,32),(246,168,34),(248,196,36)]
    top=.27; bot=.97
    # bloque de franjas completo (recortado por máscara)
    st=Image.new("RGB",(W,H),Y); sd=ImageDraw.Draw(st); n=len(cols)
    for i,c in enumerate(cols): sd.rectangle((0,fy(top+(bot-top)*i/n) if i else 0,W,fy(top+(bot-top)*(i+1)/n)+2),fill=c)
    mask=Image.new("L",(W,H),0); md=ImageDraw.Draw(mask)
    C1=curve((.31,.27),(.20,.55),(.12,.975)); C2=curve((.34,.29),(.25,.58),(.17,.975))   # hueco amarillo 'swoosh'
    left=[(.03,.27)]+C1+[(.03,.975)]
    main=[(.97,.975)]+C2[::-1]+curve((.34,.29),(.45,.18),(.62,.17))[1:]+[(.93,.17),(.985,.21),(.985,.975)]
    md.polygon([(fx(x),fy(y)) for x,y in left],fill=255); md.polygon([(fx(x),fy(y)) for x,y in main],fill=255)
    im.paste(st,(0,0),mask.filter(ImageFilter.GaussianBlur(1.2)))
    box(im,"1984","Inter-Bold.otf",(fx(.80),fy(.24),fx(.945),fy(.43)),(245,245,250))
    box(im,"THUMB","Inter-Black.otf",(fx(.29),fy(.065),fx(.345),fy(.09)),(190,28,36))
    box(im,"CAMERA","Inter-Black.otf",(fx(.29),fy(.10),fx(.44),fy(.175)),(190,28,36))
    box(im,"Record Anytime Anywhere","Inter-Medium.otf",(fx(.46),fy(.085),fx(.81),fy(.165)),(74,70,64))
    d=ImageDraw.Draw(im); slot(d,.09,.21,.13,.21); vf(d,.85,.97,.03,.15,gray=True); return im
# ------------------------------------------------------------------ ROJA
def red():
    R=(222,40,30); im=Image.new("RGB",(W,H),R); d=ImageDraw.Draw(im)
    box(im,"THUMB","Inter-Black.otf",(fx(.03),fy(.31),fx(.295),fy(.46)),(252,252,252))
    box(im,"CAMERA","Inter-Black.otf",(fx(.03),fy(.50),fx(.97),fy(.93)),(252,252,252))
    d=ImageDraw.Draw(im)
    for i in range(6): d.rectangle((fx(.75),fy(.23+i*.0345),fx(.82),fy(.23+i*.0345+.0185)),fill=(252,252,252))
    slot(d,.077,.19,.15,.22); vf(d,.85,.97,.23,.43); return im
# ------------------------------------------------------------------ AZUL
def blue():
    B=(34,70,200); im=Image.new("RGB",(W,H),B); d=ImageDraw.Draw(im)
    teal=(70,196,215); d.rectangle((0,fy(.50),W,H),fill=teal)
    d.rectangle((0,fy(.43),W,fy(.455)),fill=(70,170,235)); d.rectangle((0,fy(.47),W,fy(.49)),fill=(70,170,235))
    poly(d,[(.20,.97),(.33,.60),(.44,.97)],(214,52,62)); poly(d,[(.44,.97),(.56,.62),(.70,.97)],(252,200,40))
    poly(d,[(.77,.97),(.87,.55),(.985,.97)],(232,60,60)); poly(d,[(.03,.60),(.09,.52),(.13,.78),(.03,.80)],(252,200,40))
    d.ellipse((fx(.52),fy(.66),fx(.70),fy(1.02)),fill=(30,190,200)); d.ellipse((fx(.12),fy(.78),fx(.15),fy(.84)),fill=(30,60,160)); d.ellipse((fx(.36),fy(.86),fx(.39),fy(.92)),fill=(30,60,160))
    box(im,"CAMERA","Inter-Black.otf",(fx(.04),fy(.52),fx(.32),fy(.64)),(250,222,60),outline=(30,40,60),ow=5)
    box(im,"THUMB","Inter-Black.otf",(fx(.04),fy(.66),fx(.22),fy(.76)),(210,230,220),outline=(30,40,60),ow=4)
    box(im,"1984","Inter-Black.otf",(fx(.80),fy(.74),fx(.96),fy(.93)),(250,222,60),outline=(30,40,60),ow=5)
    box(im,"THUMB","Inter-Bold.otf",(fx(.24),fy(.27),fx(.30),fy(.295)),(250,214,60))
    box(im,"CAMERA","Inter-Black.otf",(fx(.24),fy(.305),fx(.34),fy(.365)),(250,214,60))
    box(im,"Record Anytime Anywhere","Inter-Medium.otf",(fx(.355),fy(.30),fx(.66),fy(.36)),(240,245,255))
    d=ImageDraw.Draw(im); slot(d,.065,.18,.24,.30); vf(d,.83,.96,.33,.57); return im
# ------------------------------------------------------------------ VERDE
def green():
    G=(126,206,40); im=Image.new("RGB",(W,H),G); d=ImageDraw.Draw(im)
    box(im,"THUMB","Inter-Black.otf",(fx(.29),fy(.065),fx(.345),fy(.09)),(30,70,16))
    box(im,"CAMERA","Inter-Black.otf",(fx(.29),fy(.10),fx(.44),fy(.175)),(30,70,16))
    box(im,"Record Anytime Anywhere","Inter-Medium.otf",(fx(.46),fy(.085),fx(.81),fy(.165)),(40,80,20))
    d=ImageDraw.Draw(im); slot(d,.09,.21,.13,.21); vf(d,.85,.97,.05,.22); return im
BODY={"yellow":(246,206,28),"red":(222,40,30),"blue":(34,70,200),"green":(126,206,40)}
# ------------------------------------------------------------------ CARA SUPERIOR (texto girado, leído desde atrás)
def top(color):
    im=Image.new("RGB",(TW,TH),BODY[color]); t=Image.new("RGBA",(TW,TH),(0,0,0,0))
    col={"red":(252,240,240),"yellow":(190,28,36),"blue":(250,214,60),"green":(30,70,16)}[color]
    box(t,"THUMB CAMERA","Inter-Black.otf",(340,300,920,380),col); box(t,"Record Anytime Anywhere","Inter-Medium.otf",(340,400,920,455),col)
    t=t.rotate(180); im.paste(t,(0,0),t); return im
# ------------------------------------------------------------------ CARA LATERAL DERECHA (altavoz: 2x3 puntos + texto vertical)
def end(color):
    im=Image.new("RGB",(EW,EH),BODY[color]); d=ImageDraw.Draw(im)
    for r in range(3):
        for c in range(2):
            x=EW*(.42+c*.16); y=EH*(.72+r*.07); d.ellipse((x-11,y-11,x+11,y+11),fill=(60,12,12) if color=="red" else (20,20,24))
    col={"red":(252,240,240),"yellow":(190,28,36),"blue":(250,214,60),"green":(30,70,16)}[color]
    t=Image.new("RGBA",(EW,EH),(0,0,0,0)); box(t,"THUMB","Inter-Bold.otf",(120,150,200,185),col); box(t,"CAMERA","Inter-Black.otf",(120,195,540,285),col)
    t=t.rotate(0); im.paste(t,(0,0),t); return im
# ------------------------------------------------------------------ CARA TRASERA
def rear(color,screen=None):
    im=Image.new("RGB",(W,H),BODY[color]); d=ImageDraw.Draw(im)
    bx=(fx(.21),fy(.18),fx(.75),fy(.86)); rr(d,bx,34,(8,8,10))
    ix=(fx(.235),fy(.245),fx(.725),fy(.795))
    if screen is None: rr(d,ix,12,(14,16,20))
    else: im.paste(screen.resize((int(ix[2]-ix[0]),int(ix[3]-ix[1])),Image.LANCZOS),(int(ix[0]),int(ix[1])))
    for yy in(.26,.51,.79):
        cx,cy=fx(.87),fy(yy); r=fy(.095); d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=(14,14,16)); d.ellipse((cx-r*.6,cy-r*.6,cx+r*.6,cy+r*.6),outline=(48,48,52),width=5)
    rr(d,(fx(.04),fy(.15),fx(.14),fy(.28)),10,(14,14,16)); return im
if __name__=="__main__":
    scr=Image.open(sys.argv[1]).convert("RGB") if len(sys.argv)>1 else None
    for n,f in [("yellow",yellow),("red",red),("blue",blue),("green",green)]:
        f().save(f"{OUT}front_{n}.png"); top(n).save(f"{OUT}top_{n}.png"); end(n).save(f"{OUT}end_{n}.png"); rear(n,scr).save(f"{OUT}rear_{n}.png")
    print("ok")
