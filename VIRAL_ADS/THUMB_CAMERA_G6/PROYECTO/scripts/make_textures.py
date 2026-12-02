"""Texturas EXACTAS: coordenadas medidas sobre las caras enderezadas (homografía) de las capturas originales.
Fracciones (u,v) de la cara: u izquierda->derecha, v arriba->abajo. Uso: python make_textures.py [screen_img]"""
import sys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
D=os.path.dirname(os.path.abspath(__file__)); OUT=D+"/../tex/"; FD=D+"/../fonts/"
W,H=2250,1000; TW,TH=2250,830; EW,EH=830,1000          # frente/trasera 2.25:1, tapa 4.5x1.66, lateral 1.66x2.0
PX="PoppinsExtraBold-Regular.ttf"; PB="PoppinsBlack-Regular.ttf"; PM="PoppinsMedium-Regular.ttf"; PS="PoppinsSemiBold-Regular.ttf"; OS="Oswald-Light.ttf"
BODY={"yellow":(247,208,40),"red":(230,46,34),"blue":(28,88,200),"green":(160,212,84)}
def F(n,s): return ImageFont.truetype(FD+n,s)
def box(im,text,font,b,fill,outline=None,ow=0,rot=0,keep_h=False):
    """Texto escalado exactamente a la caja b=(x0,y0,x1,y1) en px (caja de tinta)."""
    f=F(font,260); l=Image.new("RGBA",(len(text)*260+200,500),(0,0,0,0)); d=ImageDraw.Draw(l)
    d.text((60,60),text,font=f,fill=fill,stroke_width=ow,stroke_fill=outline); l=l.crop(l.getbbox())
    l=l.resize((max(1,int(b[2]-b[0])),max(1,int(b[3]-b[1]))),Image.LANCZOS)
    if rot: l=l.rotate(rot,expand=True)
    im.paste(l,(int(b[0]),int(b[1])),l)
def U(u,w=W): return u*w
def V(v,h=H): return v*h
def R(u0,v0,u1,v1,w=W,h=H): return (U(u0,w),V(v0,h),U(u1,w),V(v1,h))
def rr(d,b,r,fill): d.rounded_rectangle(b,radius=r,fill=fill)
def common_front(im):
    d=ImageDraw.Draw(im)
    rr(d,R(.080,.155,.192,.215),int(V(.03)),(10,10,12))                  # ventana flash (ranura)
    rr(d,R(.838,.090,.960,.280),16,(10,10,12)); rr(d,R(.848,.110,.950,.260),10,(38,38,42))  # visor
    return d
def bez(p0,p1,p2,n=40): return [((1-t)**2*p0[0]+2*(1-t)*t*p1[0]+t*t*p2[0],(1-t)**2*p0[1]+2*(1-t)*t*p1[1]+t*t*p2[1]) for t in [i/n for i in range(n+1)]]
def yellow():
    im=Image.new("RGB",(W,H),BODY["yellow"])
    bands=[(.0,(24,22,100)),(.37,(36,30,140)),(.49,(14,32,205)),(.578,(150,14,108)),(.672,(236,12,34)),(.758,(250,96,26)),(.853,(252,166,30)),(.903,(252,196,40))]
    st=Image.new("RGB",(W,H)); sd=ImageDraw.Draw(st)
    for i,(v0,c) in enumerate(bands):
        v1=bands[i+1][0] if i+1<len(bands) else 1.0; sd.rectangle(R(0,v0,1,v1),fill=c)
    m=Image.new("L",(W,H),0); md=ImageDraw.Draw(m)
    left=bez((.270,.335),(.170,.55),(.128,.935)); main_l=bez((.300,.335),(.195,.55),(.153,.935))
    top=bez((.300,.335),(.37,.25),(.50,.25))
    LB=[(.031,.375),(.045,.35),(.270,.335)]+left[1:]+[(.031,.935)]
    MB=[(.153,.935)]+main_l[::-1][1:]+top[1:]+[(.955,.25),(.975,.265),(.982,.30),(.982,.935)]
    md.polygon([(U(x),V(y)) for x,y in LB],fill=255); md.polygon([(U(x),V(y)) for x,y in MB],fill=255)
    im.paste(st,(0,0),m.filter(ImageFilter.GaussianBlur(1.0)))
    box(im,"1984",OS,R(.778,.320,.942,.524),(250,250,252))
    box(im,"THUMB",PX,R(.273,.110,.311,.130),(200,30,40)); box(im,"CAMERA",PX,R(.273,.150,.413,.200),(200,30,40))
    box(im,"Record Anytime Anywhere",PS,R(.433,.120,.791,.180),(98,92,80))
    common_front(im); return im
def red():
    im=Image.new("RGB",(W,H),BODY["red"])
    box(im,"THUMB",PX,R(.036,.330,.293,.440),(252,252,250)); box(im,"CAMERA",PB,R(.036,.520,.960,.860),(252,252,250))
    d=common_front(im)
    for i in range(6):
        v=.106+i*(.28-.106-.016)/5; d.rectangle(R(.740,v,.810,v+.017),fill=(252,252,250))
    return im
def blue():
    im=Image.new("RGB",(W,H),BODY["blue"]); d=ImageDraw.Draw(im)
    d.rectangle(R(0,.45,1,.48),fill=(96,196,240)); d.rectangle(R(0,.50,1,.52),fill=(96,196,240)); d.rectangle(R(0,.52,1,.975),fill=(62,192,222))
    P=lambda pts,c: d.polygon([(U(x),V(y)) for x,y in pts],fill=c)
    P([(.12,.66),(.20,.55),(.27,.66)],(252,204,44)); P([(.33,.97),(.43,.58),(.53,.97)],(222,52,72)); P([(.43,.97),(.50,.64),(.58,.97)],(252,204,44))
    d.ellipse(R(.60,.66,.75,1.06),fill=(30,196,206)); P([(.82,.80),(.89,.54),(.965,.80)],(222,52,72)); P([(.70,.97),(.76,.78),(.83,.97)],(252,204,44))
    for (u,v) in [(.30,.88),(.56,.60),(.93,.62),(.10,.90)]: d.ellipse(R(u-.008,v-.017,u+.008,v+.017),fill=(30,70,170))
    O=(28,36,70)
    box(im,"CAMERA",PB,R(.050,.640,.320,.740),(250,224,64),O,8); box(im,"THUMB",PB,R(.053,.770,.270,.860),(214,228,226),O,8)
    box(im,"1984",PB,R(.800,.750,.940,.870),(250,224,64),O,8)
    box(im,"THUMB",PX,R(.284,.130,.320,.155),(250,214,64)); box(im,"CAMERA",PX,R(.284,.170,.435,.240),(250,214,64))
    box(im,"Record Anytime Anywhere",PM,R(.449,.200,.796,.260),(240,245,255))
    common_front(im); return im
def green():   # NOTA: las referencias solo muestran la TRASERA verde; frente = maqueta del molde común.
    im=Image.new("RGB",(W,H),BODY["green"]); c=(30,72,18)
    box(im,"THUMB",PX,R(.273,.110,.311,.130),c); box(im,"CAMERA",PX,R(.273,.150,.413,.200),c)
    box(im,"Record Anytime Anywhere",PM,R(.433,.116,.791,.184),c); common_front(im); return im
REAR_BTN=[(.880,.245,1.0),(.880,.510,1.0),(.866,.805,1.08)]   # medido: el de abajo algo a la izquierda y mayor
TXT={"red":(252,240,240),"yellow":(200,30,40),"blue":(250,214,60),"green":(30,72,18)}
def top(color):
    im=Image.new("RGB",(TW,TH),BODY[color]); t=Image.new("RGBA",(TW,TH),(0,0,0,0))
    # medido: u .52-.91 ; v(desde el frente) .75-.84  -> en imagen (arriba = trasera) y = 1-v ; texto girado 180º
    box(t,"THUMB CAMERA",PX,R(.52,.16,.80,.205,TW,TH),TXT[color]); box(t,"Record Anytime Anywhere",PM,R(.52,.215,.91,.25,TW,TH),TXT[color])
    seg=t.crop((int(.52*TW),int(.16*TH),int(.91*TW),int(.25*TH))).rotate(180)
    im.paste(seg,(int(.52*TW),int(.16*TH)),seg); return im
def end(color):
    im=Image.new("RGB",(EW,EH),BODY[color]); d=ImageDraw.Draw(im)
    if color=="blue":
        d.rectangle(R(0,.45,1,.48,EW,EH),fill=(96,196,240)); d.rectangle(R(0,.50,1,.52,EW,EH),fill=(96,196,240)); d.rectangle(R(0,.52,1,.975,EW,EH),fill=(62,192,222))
        d.polygon([(U(.05,EW),V(.95,EH)),(U(.25,EW),V(.62,EH)),(U(.45,EW),V(.95,EH))],fill=(252,204,44)); d.polygon([(U(.55,EW),V(.95,EH)),(U(.78,EW),V(.58,EH)),(U(.98,EW),V(.95,EH))],fill=(222,52,72))
    for r in range(3):
        for c in range(2):
            x=U(.48+c*.23,EW); y=V(.64+r*.09,EH); d.ellipse((x-17,y-17,x+17,y+17),fill=(90,18,14) if color=="red" else (22,22,26))
    box(im,"THUMB",PX,R(.19,.10,.45,.155,EW,EH),TXT[color]); box(im,"CAMERA",PX,R(.19,.18,.97,.40,EW,EH),TXT[color]); return im
def rear(color,screen=None):
    im=Image.new("RGB",(W,H),BODY[color]); d=ImageDraw.Draw(im)
    rr(d,R(.04,.145,.145,.32),14,(12,12,14))
    rr(d,R(.22,.19,.77,.88),40,(8,8,10))
    sb=R(.307,.33,.697,.748)
    if screen is None: rr(d,sb,8,(16,18,22))
    else: im.paste(screen.resize((int(sb[2]-sb[0]),int(sb[3]-sb[1])),Image.LANCZOS),(int(sb[0]),int(sb[1])))
    for (u,v,k) in REAR_BTN:
        cx,cy,r=U(u),V(v),U(.0425*k)*1.08; d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=tuple(int(c*.72) for c in BODY[color]))
    rr(d,R(.050,.160,.135,.285),10,(40,40,44)); rr(d,R(.058,.175,.127,.270),8,(16,16,18))
    return im
def crop(im,mx,my):
    w,h=im.size; return im.crop((int(mx*w),int(my*h),w-int(mx*w),h-int(my*h)))
if __name__=="__main__":
    scr=Image.open(sys.argv[1]).convert("RGB") if len(sys.argv)>1 else None
    for n,f in [("yellow",yellow),("red",red),("blue",blue),("green",green)]:
        crop(f(),.03/4.5,.03/2.0).save(f"{OUT}front_{n}.png"); crop(top(n),.16/4.5,.18/1.66).save(f"{OUT}top_{n}.png")
        crop(end(n),.18/1.66,.16/2.0).save(f"{OUT}end_{n}.png"); crop(rear(n,scr),.15/4.5,.15/2.0).save(f"{OUT}rear_{n}.png")
    print("ok")
