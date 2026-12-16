"""Original score for Roster. 120 bpm, sixteen bars and a two-bar logo cadence."""
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io.wavfile import write

sr=48000
mix=np.zeros((36*sr,2))
room=mix.copy()
rng=np.random.default_rng(206)
tau=2*np.pi
def clock(d):
    return np.arange(round(d*sr))/sr
def freq(n):
    return 440*2**((n-69)/12)
def put(start,wave,vol,pan=0,wet=.15):
    a=round(start*sr)
    n=min(len(mix)-a,len(wave))
    if n<=0:return
    wave=wave[:n]*vol
    stereo=wave[:,None]*np.sqrt([1-pan,1+pan])
    mix[a:a+n]+=stereo
    room[a:a+n]+=wet*stereo
def noise(t,lo,hi):
    w=sosfilt(butter(2,[lo,hi],btype="bandpass",fs=sr,output="sos"),rng.normal(size=len(t)))
    return w/np.std(w)
def fade(t,d=.06):
    return np.clip((t[-1]-t)/d,0,1)
def note(at,key,vol=.1,pan=0,d=1.7,shine=.4,wet=.28):
    # Felt transient, two slightly detuned strings and glassy overtones
    t=clock(d)
    x=t*tau*freq(key)
    a=np.sin(x+.13*np.sin(2*x)*np.exp(-12*t))+.48*np.sin(x*1.0017)
    a+=shine*(.68*np.sin(2.002*x)+.25*np.sin(x*3.008)+.21*np.sin(x*5.038))*np.exp(-6*t)
    a+=.047*noise(t,670,3200)*np.exp(-68*t)
    w=a*(1-np.exp(-t*260))*np.exp(-5*t/d)*fade(t)
    put(at,w,vol,pan,wet)
    if d<2.2:put(at+.375,w,.17*vol,-pan,.27)
def cloud(at,chord,level,d=3.45):
    t=clock(d)
    for j,k in enumerate(chord):
        phase=t*tau*freq(k)+.14*np.sin(t*4+j)
        wave=np.sin(phase*1.002)+np.sin(.998*phase)+.27*np.sin(phase*2.005)
        env=np.clip(t/.48,0,1)*np.clip((d-t)/1.63,0,1)
        put(at+j*.028,wave*env,level,(-1)**j*.56,.4)
def bass(at,n,volume,d=1.8):
    t=clock(d)
    x=tau*freq(n)*t
    put(at,(np.sin(x)+.27*np.sin(2*x)+.09*np.sin(3*x))*(1-np.exp(-t*55))*fade(t,.28)*np.exp(-1.1*t),volume,0,.04)
def kick(at,vol):
    t=clock(.49)
    x=53*t+2.8*(1-np.exp(-t*51))
    put(at,np.sin(tau*x)*np.exp(-10*t)*fade(t),vol,0,.035)
def click(at,vol,pan=.1,pitch=1100):
    t=clock(.09)
    w=(noise(t,1150,6800)*.39+np.sin(tau*pitch*t)*.6+np.sin(tau*pitch*.45*t))*np.exp(-98*t)
    put(at,w,vol,pan,.095)
def air(at,d,vol,reverse=False):
    t=clock(d)
    w=noise(t,520,5100)
    env=np.sin(np.pi/2*t/d)**4
    env=env[::-1] if reverse else env
    put(at,w*env*fade(t,.07)*np.clip(t/.05,0,1),vol,-.32 if reverse else .32,.47)
def pop(at,n,vol,pan=0):
    t=clock(.32)
    x=freq(n)*(t-.0045*(1-np.exp(-t*103)))
    put(at,np.sin(tau*x)*(1-np.exp(-t*650))*np.exp(-23*t)*fade(t),vol,pan,.24)

D=[50,57,61,64,66]
G=[43,54,57,59,62]
B=[47,54,57,61,62]
A=[45,52,59,62,64]
harmony=[D,D,G,B,A,G,D,B,A,G,B,G,D,A,G,A,D,D]
for bar,chord in enumerate(harmony):
    at=bar*2
    if bar in [1,8,15,17]:continue
    cloud(at,chord,.013 if bar<9 else .017,4.1 if bar in [0,7,14,16] else 3.14)
    bass(at,chord[0]-12,.145 if bar!=9 else .24,2.7 if bar==16 else 1.77)
    for i,k in enumerate(chord[1:]):
        note(at+.018*i,k,.049,(-1)**i*.33,2.55,.24)
# Syncopated marimba pulse
for b in [3,4,5,6,7,10,11,12,13,14]:
    at=b*2
    chord=harmony[b]
    for i,idx in enumerate([1,3,2,4,1,3,4,2]):
        if i in [2,5] and b<10:continue
        note(at+i*.25,chord[idx]+12,.034*(1.5 if i%3==0 else .85),.47*np.sin(i*2),.61,.74)
    for offset in ([0,.75,1.5] if b<10 else [0,.75,1,1.75]):kick(at+offset,.19)
    for i in range(8):
        t=clock(.14)
        put(at+i*.25,noise(t,6900,13200)*np.exp(-t*(36 if i%2 else 100)),.014 if i%2 else .007,(-1)**i*.45,.15)
    t=clock(.21)
    put(at+1,(.77*noise(t,700,4200)+.5*np.sin(197*tau*t))*np.exp(-29*t),.063,-.14,.24)
# Top line and end mnemonic
for at,key in [(0,74),(.75,81),(1.5,78),(3.25,69),(3.5,74),(4,81),(4.75,83),(5.25,81),(6,78),(8.75,76),(9.25,73),(10,71),(11.5,74),(12,78),(13.25,81),(14,78),(15.5,76),(16.5,73),(18,71),(19,74),(22,83),(22.75,81),(23.25,78),(24,76),(25.5,74),(26,73),(27,69),(28,71),(28.75,74),(29.5,81),(30,76),(31.5,73),(32,74),(33,81),(33.5,78),(34,86)]:
    note(at,key,.071 if at<32 else .088,.19*np.sin(at),2.65 if at<32 else 2.95,.6,.38)
for start,count,d in [(6.45,12,1.07),(10.75,9,.9)]:
    for i in range(count):click(start+(i+1)*d/count,.085,rng.uniform(-.3,.3),rng.uniform(850,1480))
for at in [8.26,9.25,12.94,16.48,26.8]:
    click(at,.137)
    pop(at+.047,74,.096)
    if at!=8.26:pop(at+.178,81,.066)
for at in [.05,3.25,6,10,14,18,22.25,24,28,32,34]:
    kick(at,.24)
    if at>0.5:air(at-.64,.68,.031)
    air(at,.54,.022,True)
for i in range(38):
    pos=i/37
    at=19.4+2.98*pos
    pop(at,[62,66,69,71,74,78,81,83,86,90,93][int(pos*9)+rng.integers(0,2)],.047+.023*np.sin(i),.67*np.cos(i*1.84))
air(19.5,2.87,.024)
air(32,1.6,.03)
# Stereo diffuse returns with decorrelated early reflections
for i in [0,1]:
    t=clock(2.45)
    impulse=noise(t,185,5900)*np.exp(-3.2*t)*np.clip(t/.025,0,1)
    impulse/=np.linalg.norm(impulse)
    for delay,volume in [(.049,.31),(.092,.22),(.179,.16)]:impulse[int((delay+i*.006)*sr)]+=volume
    mix[:,i]+=fftconvolve(room[:,i],impulse)[:len(mix)]
mix*=fade(clock(36),1.21)[:,None]
mix=np.tanh(mix*1.24)
mix*=.88/abs(mix).max()
write("work/score.wav",sr,(mix*32767).astype(np.int16))
