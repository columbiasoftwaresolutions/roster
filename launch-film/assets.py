from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image
import numpy as np
from pathlib import Path

Path("work").mkdir(exist_ok=True)
for weight in [400,500,600,700]:
    font=TTFont("node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2")
    font=instantiateVariableFont(font,{"wght":weight})
    font.flavor=None
    font.save(f"work/{weight}.ttf")
font=TTFont("node_modules/@fontsource/lora/files/lora-latin-500-italic.woff2")
font.flavor=None
font.save("work/serif.ttf")

rng=np.random.default_rng(12)
def rgb(hexcode):
    return np.array(list(bytes.fromhex(hexcode)))
def save(name,pixels):
    Image.fromarray(np.uint8(np.clip(pixels,0,255))).save("work/"+name+".png")
y,x=np.mgrid[0:1080,0:1920]
x=x/1920
y=y/1080
for name,base,colors in [
    ("silk","fcfbf6",["c7e8da","b1d9c8","ffedce"]),
    ("night","041c19",["075346","084038","0a2826"]),
    ("ice","f8fafc",["c3dff1","cae3ef","eaeef8"])]:
    img=np.zeros((*x.shape,3))+rgb(base)
    for c,(cx,cy,r) in zip(colors,[(-.07,.95,.53),(1.04,.04,.43),(.83,1.24,.48)]):
        a=np.exp(-((x-cx)**2+(y-cy)**2)/r**2)[:,:,None]
        img+=(rgb(c)-img)*a
    save(name,img+rng.normal(0,1.75,(*x.shape,1)))
# Orthographic spheres, with a strip softbox, sky reflection and rim light
y,x=np.mgrid[-1:1:512j,-1:1:512j]
r=np.hypot(x,y)
z=np.sqrt(np.maximum(0,1-r*r))
rx,ry,rz=2*x*z,2*y*z,2*z*z-1
for i,(lo,mid,hi) in enumerate([("012f27","009573","90f5bc"),("33685e","9cdabf","eeffe6"),("b26b2f","ffbb6e","fff1a8"),("517e8b","8bbed9","f6ffff"),("7b938b","e1eee7","ffffff")]):
    key=np.clip(.32-.41*y-.25*x+.22*z,0,1)[:,:,None]
    surf=rgb(lo)+(rgb(mid)-rgb(lo))*key+(rgb(hi)-rgb(mid))*key**4
    rim=(1-z)**2
    glow=.57*rim+.34*np.maximum(0,ry)**6+.68*np.exp(-((rx+.49)**2/.048+(ry+.61)**2/.019+(rz-.59)**2/.28))+.18*np.maximum(0,-ry)**5
    surf+=(255-surf)*glow[:,:,None]
    save("b"+str(i),np.dstack((surf,255*np.clip((1-r)*255,0,1))))
