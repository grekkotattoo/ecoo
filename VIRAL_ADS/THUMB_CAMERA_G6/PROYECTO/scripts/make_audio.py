"""Audio original (síntesis numpy, 0 EUR, sin derechos). Salida: ../../AUDIO/*.wav"""
import numpy as np, scipy.signal as ss, wave, os
SR=44100; DUR=15.0; N=int(SR*DUR); rng=np.random.default_rng(3)
T=np.arange(N)/SR
def lp(x,f,o=2): b,a=ss.butter(o,f/(SR/2),'low'); return ss.lfilter(b,a,x)
def hp(x,f,o=2): b,a=ss.butter(o,f/(SR/2),'high'); return ss.lfilter(b,a,x)
def bp(x,f1,f2,o=2): b,a=ss.butter(o,[f1/(SR/2),f2/(SR/2)],'band'); return ss.lfilter(b,a,x)
def env(t0,a,d,n=None):
    e=np.zeros(N); i0=int(t0*SR); L=int((a+d)*SR); tt=np.arange(L)/SR
    sh=np.where(tt<a,tt/max(a,1e-4),np.exp(-(tt-a)/d*4)); e[i0:i0+L]=sh[:max(0,min(L,N-i0))]; return e
def place(sig,t0):
    o=np.zeros(N); i=int(t0*SR); o[i:i+len(sig)]=sig[:max(0,N-i)]; return o
def noise(): return rng.standard_normal(N)
def sine(f,ph=0): return np.sin(2*np.pi*np.cumsum(f)/SR+ph)
# --- 1) rodadura sobre hormigón 0-5.3 (se apaga con el tiempo congelado)
roll=bp(noise(),300,3200)*np.clip(T/2.4,0,1)**1.5*0.35
roll*=np.where(T<2.4,1,np.exp(-(T-2.4)/1.5)); roll*=(T<5.3)
rum=lp(noise(),120)*0.9*(T<5.3)*np.clip(T/1.5,0,1)
rolling=roll+rum*0.25
# traqueteo de ruedas
click=np.zeros(N)
for ti in np.arange(0.3,2.6,0.11):
    click+=place(hp(rng.standard_normal(300),1500)*np.exp(-np.arange(300)/60)*rng.uniform(.1,.25),ti)
# --- 2) rampa / despegue 2.4 y whoosh grave
wh=bp(noise(),200,1800)*env(2.5,.5,.9)*0.5
# --- 3) carga del flash: silbido 3.6-5.3
f=np.where((T>3.6)&(T<5.3),600+(T-3.6)/1.7*5400,0); charge=sine(f)*((T>3.6)&(T<5.3))*np.clip((T-3.6)*2,0,1)*0.09
# --- 4) obturador (doble clic) + pop del flash + golpe sub en 5.3
def shutter(t0):
    a=hp(rng.standard_normal(900),2500)*np.exp(-np.arange(900)/110)*0.7
    b=lp(rng.standard_normal(1800),1800)*np.exp(-np.arange(1800)/350)*0.5
    return place(a,t0)+place(b,t0+0.045)
click2=shutter(5.28)
pop=hp(noise(),3000)*env(5.3,.002,.35)*0.8
sub=sine(np.full(N,52)+np.where(T>5.3,-18*(T-5.3),0).clip(-30,0))*env(5.3,.004,1.6)*0.9
# --- 5) congelación 5.4-8.9: silencio + pitido leve y aire
freeze=((T>5.55)&(T<8.9)); ring=sine(np.full(N,3150))*0.012*np.clip(np.exp(-(T-5.6)/1.3),0,1)*freeze
air=lp(noise(),400)*0.015*freeze
# --- 6) riser a 8.9 y corte
riser=hp(noise(),1500)*np.clip((T-8.2)/.7,0,1)*(T<8.95)*0.18*(T>8.2)
# --- 7) música synthwave 9.0-15 (original): Am F C G, 112 BPM
bpm=112; beat=60/bpm
def saw(f,t0,dur):
    n=int(dur*SR); tt=np.arange(n)/SR; x=np.zeros(n)
    for d in(0,.004,-.004): x+=ss.sawtooth(2*np.pi*f*(1+d)*tt)
    x=lp(x,3200)*np.exp(-tt*(2.5/dur+1.2))*0.07; return place(x,t0)
chords=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]]
music=np.zeros(N); mf=lambda m:440*2**((m-69)/12)
t=9.0; step=0
while t<DUR-0.05:
    ch=chords[(step//8)%4]; note=ch[step%3]+12*(step%2)
    music+=saw(mf(note+12),t,beat/2)
    if step%8==0: music+=place(lp(ss.sawtooth(2*np.pi*mf(ch[0]-12)*np.arange(int(beat*4*SR))/SR),300)*np.exp(-np.arange(int(beat*4*SR))/SR*1.1)*0.28,t)
    t+=beat/2; step+=1
for k in range(int((DUR-9.0)/beat)):                       # batería
    tb=9.0+k*beat
    kk=sine(np.linspace(140,45,int(.22*SR)))*np.exp(-np.arange(int(.22*SR))/SR*14)*0.9
    music+=place(kk,tb)
    music+=place(hp(rng.standard_normal(int(.06*SR)),7000)*np.exp(-np.arange(int(.06*SR))/SR*60)*0.2,tb+beat/2)
    if k%2==1: music+=place(bp(rng.standard_normal(int(.18*SR)),1200,6000)*np.exp(-np.arange(int(.18*SR))/SR*22)*0.5,tb)
music*=np.clip((T-9.0)*6,0,1)
# clic obturador en el giro del producto (9+2.0) y destello de transición
click3=shutter(11.0)*0.9
whoosh2=bp(noise(),400,5000)*env(9.0,.05,.9)*0.35
# --- mezcla
L=rolling*1.0+click*0.6+wh+charge+click2+pop+sub+ring+air+riser+music+click3+whoosh2
R=L*0.97+np.roll(L,60)*0.03
m=np.stack([L,R],1); m=np.tanh(m*0.9); m/=np.abs(m).max()/0.89
# fundido final
m*=np.clip((DUR-T)/0.5,0,1)[:,None]
out=os.path.join(os.path.dirname(__file__),"..","..","AUDIO"); os.makedirs(out,exist_ok=True)
with wave.open(out+"/anuncio_mezcla.wav","wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((m*32767).astype(np.int16).tobytes())
print("audio ok")
