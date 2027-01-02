"""P17-40: a small brush for reshaping and repainting a painted study in the portrait plane.

Pictures are the 712 x 912 plane (js/art/portrait/rig.js) at two px a unit with a 120-unit margin, RGBA with the
colour multiplied by alpha, as float32. Points are plane units. A stroke works on the crop round its points.
"""
import numpy as np, cv2
from PIL import Image
ORG=[0,0]   # the crop's corner, px
def P(x,y): return ((x+120)*2-ORG[0],(y+120)*2-ORG[1])
def grid(img):
    Y,X=np.mgrid[0:img.shape[0],0:img.shape[1]].astype(np.float32); return (X+ORG[0])/2-120,(Y+ORG[1])/2-120
def local(fn,pad=14):
    """run a painting function on a crop round its points"""
    def g(img,pts,*a,**k):
        q=np.array([P(*p[:2]) for p in pts]); e=pad*2+12*k.get('soft',3)
        x0,y0=np.maximum((q.min(0)-e).astype(int),0); x1,y1=(q.max(0)+e).astype(int)
        v=img[y0:y1,x0:x1]
        if v.size==0: return img
        ORG[0]+=x0; ORG[1]+=y0
        try: fn(v,pts,*a,**k)
        finally: ORG[0]-=x0; ORG[1]-=y0
        return img
    return g
def load(path):
    a=np.asarray(Image.open(path).convert('RGBA')).astype(np.float32)
    a[...,:3]*=a[...,3:]/255
    return a
def fall(d2): return np.clip(1-d2,0,1)**2
def flat(d2):  # whole inside, easing out at the edge
    t=np.clip((1-np.sqrt(d2))/.55,0,1); return t*t*(3-2*t)
class Warp:
    """ops in plane units, applied in order; sampled by inverse maps"""
    def __init__(s): s.ops=[]
    def shift(s,cx,cy,dx,dy,rx,ry): s.ops.append(lambda x,y:(x-dx*(w:=fall(((x-cx)/rx)**2+((y-cy)/ry)**2)),y-dy*w)); return s
    def scale(s,cx,cy,sx,sy,rx,ry):
        def f(x,y):
            w=fall(((x-cx)/rx)**2+((y-cy)/ry)**2)
            return cx+(x-cx)*(1+(1/sx-1)*w), cy+(y-cy)*(1+(1/sy-1)*w)
        s.ops.append(f); return s
    def grow(s,cx,cy,sx,sy,rx,ry):
        def f(x,y):
            w=flat(((x-cx)/rx)**2+((y-cy)/ry)**2)
            return cx+(x-cx)*(1+(1/sx-1)*w), cy+(y-cy)*(1+(1/sy-1)*w)
        s.ops.append(f); return s
    def bands(s,cx,rx,ys,to):
        """rows moved within a column round cx, easing out at its sides; never folds"""
        ys=[-9999]+ys+[9999]; to=[-9999]+to+[9999]
        def f(x,y):
            w=flat(((x-cx)/rx)**2); return x, y+(np.interp(y,to,ys)-y)*w
        s.ops.append(f); return s
    def width(s,ys,ks,cx=355):
        s.ops.append(lambda x,y:(cx+(x-cx)/np.interp(y,ys,ks),y)); return s
    def tall(s,ys,to):   # y bands: source ys land on `to`
        s.ops.append(lambda x,y:(x,np.interp(y,to,ys))); return s
    def both(s,f,x,y,*a,mx=None):
        """the same on both sides of the face; x is the distance from the middle"""
        if f=='grow': s.grow(355-x,y,*a); s.grow(355+x,y,*a); return s
        if f=='shift': s.shift(355-x,y,-a[0],*a[1:]); s.shift(355+x,y,*a)
        else: s.scale(355-x,y,*a); s.scale(355+x,y,*a)
        return s
    def __call__(s,img):
        h,w=img.shape[:2]; Y,X=np.mgrid[0:h,0:w].astype(np.float32); x=X/2-120; y=Y/2-120
        for f in reversed(s.ops): x,y=f(x,y)
        return cv2.remap(img,((x+120)*2).astype(np.float32),((y+120)*2).astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT)
def over(a,b):  # premultiplied
    return b+a*(1-b[...,3:]/255)
SS=2
def mask(shape,draw):
    m=np.zeros((shape[0]*SS,shape[1]*SS),np.uint8); draw(m); return cv2.resize(m,(shape[1],shape[0]),interpolation=cv2.INTER_AREA).astype(np.float32)/255
def curve(pts,n=60):
    """Catmull-Rom through plane points (x,y[,width])"""
    p=np.array(pts,float); q=np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]]); out=[]
    for i in range(1,len(q)-2):
        t=np.linspace(0,1,n,endpoint=False)[:,None]; a,b,c,d=q[i-1],q[i],q[i+1],q[i+2]
        out.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t**2+(-a+3*b-3*c+d)*t**3))
    return np.vstack(out+[p[-1:]])
def tint(img,m,col,op=1,mode='normal'):
    m=(m*op)[...,None]; a=img[...,3:]/255; c=np.array(col,np.float32)
    if mode=='mul': new=img[...,:3]*(c/255)
    else: new=c*a
    img[...,:3]=img[...,:3]*(1-m)+new*m; return img
@local
def brush(img,pts,col,op=1,soft=0,mode='normal'):
    c=curve(pts)
    def dr(m):
        for x,y,w in c: 
            X,Y=P(x,y); cv2.circle(m,(int(X*SS*8),int(Y*SS*8)),max(1,int(w*1.6*SS*8)),255,-1,cv2.LINE_AA,3)
    m=mask(img.shape,dr)
    if soft: m=cv2.GaussianBlur(m,(0,0),soft*2)
    return tint(img,m,col,op,mode)
@local
def area(img,pts,col,op=1,soft=3,mode='normal'):
    c=curve(list(pts)+[pts[0]])
    m=mask(img.shape,lambda m:cv2.fillPoly(m,[np.array([[v*SS for v in P(x,y)] for x,y in c[:,:2]],np.int32)],255))
    if soft: m=cv2.GaussianBlur(m,(0,0),soft*2)
    return tint(img,m,col,op,mode)
def glow(img,cx,cy,rx,ry,col,op,mode='normal'):
    x,y=map(int,P(cx-rx,cy-ry)); x1,y1=map(int,P(cx+rx,cy+ry)); x,y=max(x,0),max(y,0); v=img[y:y1,x:x1]; h,w=v.shape[:2]
    X,Y=np.meshgrid((np.arange(w)+x+ORG[0])/2-120,(np.arange(h)+y+ORG[1])/2-120); tint(v,fall(((X-cx)/rx)**2+((Y-cy)/ry)**2).astype(np.float32),col,op,mode); return img
def heal(img,pts,r=6):
    """paint a region out of the skin around it"""
    c=curve(list(pts)+[pts[0]]); h,w=img.shape[:2]; s=4
    poly=np.array([P(x,y) for x,y in c[:,:2]],np.float32)
    m=np.zeros((h,w),np.uint8); cv2.fillPoly(m,[poly.astype(np.int32)],255)
    sm=cv2.resize(np.clip(img[...,:3],0,255).astype(np.uint8),(w//s,h//s),interpolation=cv2.INTER_AREA); mm=cv2.dilate(cv2.resize(m,(w//s,h//s)),np.ones((3,3)))
    f=cv2.resize(cv2.GaussianBlur(cv2.inpaint(sm,(mm>0).astype(np.uint8),r,cv2.INPAINT_TELEA),(0,0),2),(w,h),interpolation=cv2.INTER_CUBIC).astype(np.float32)
    k=cv2.GaussianBlur(m.astype(np.float32)/255,(0,0),5)[...,None]
    img[...,:3]=img[...,:3]*(1-k)+f*k; return img
def smooth_lines(img,box,thr=7):
    """thin dark lines lifted to the skin round them (a closing)"""
    x0,y0=map(int,P(*box[:2])); x1,y1=map(int,P(*box[2:])); r=img[y0:y1,x0:x1,:3]
    u=np.clip(r,0,255).astype(np.uint8); c=cv2.morphologyEx(u,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(23,23))); c=cv2.GaussianBlur(c,(0,0),4).astype(np.float32)
    d=(c-r).mean(-1); k=cv2.GaussianBlur((d>thr).astype(np.float32),(0,0),3); k=np.clip(k*2,0,1)
    e=np.ones_like(k); f=24; e[:f]*=np.linspace(0,1,f)[:,None]; e[-f:]*=np.linspace(1,0,f)[:,None]; e[:,:f]*=np.linspace(0,1,f)[None]; e[:,-f:]*=np.linspace(1,0,f)[None]
    k=(k*e)[...,None]; img[y0:y1,x0:x1,:3]=r*(1-k)+c*k; return img
def brow(img,side,pts,col,op=.8,hairs=26,seed=1,w=1.1):
    """a brow of separate hairs over a soft ground; pts from the middle out: (distance, y, half thickness)"""
    r=np.random.default_rng(seed+side); c=curve([(355+side*d,y,t) for d,y,t in pts])
    brush(img,[(355+side*d,y,t*.8) for d,y,t in pts],col,op*.62,soft=1.2)
    for i in range(hairs):
        k=int(len(c)*(i+r.random()*.8)/hairs); k=min(k,len(c)-2); x,y,t=c[k]; dx,dy=c[min(k+12,len(c)-1),:2]-c[k,:2]; L=8+9*r.random(); n=np.hypot(dx,dy)+1e-6
        up=.55*(1-k/len(c)); ox=r.uniform(-.6,.9)*t
        brush(img,[(x,y+ox+t*.4,w*.5),(x+dx/n*L*.5,y+ox+dy/n*L*.5-up*L*.35,w),(x+dx/n*L,y+ox+dy/n*L-up*L*.6,w*.3)],col,op)
    return img
def sides(pts,s): return [(355+s*p[0],*p[1:]) for p in pts]
def blend(img,new,m): m=m[...,None]; img[...,:3]=img[...,:3]*(1-m)+new[...,:3]*m; return img
def eye(img,s,up,*a,**k):
    return _eye(img,sides(up,s)+sides(a[0],s),s,up,*a,**k)
def _eyein(img,_,s,up,lo,iris,r,cx,cy,ink,skin,lash=2.6,white=(214,200,182),crease=None,wing=True,shade=.5,line=1.0):
    """one painted eye: white, iris, lid shadow, lash line, lower lid; s: -1 or 1; points are (distance, y)"""
    u=curve(sides(up,s)); l=curve(sides(lo,s)); poly=np.vstack([u,l])
    f=lambda m:cv2.fillPoly(m,[np.array([[v*SS for v in P(x,y)] for x,y in poly],np.int32)],255)
    op=mask(img.shape,f); op=cv2.GaussianBlur(op,(0,0),.8)
    e=img.copy(); e[...,:3]=np.array(white,np.float32)
    X,Y=355+s*cx-s*1.5,cy
    ci=lambda rr,ox=0,oy=0:cv2.GaussianBlur(mask(img.shape,lambda m:cv2.circle(m,tuple(int(v*SS*8) for v in P(X+ox,Y+oy)),int(rr*2*SS*8),255,-1,cv2.LINE_AA,3)),(0,0),1)
    ir=np.array(iris,float)
    for m,c,o in((ci(r),ir*.42,1),(ci(r*.88),ir*.86,1),(ci(r*.62,0,r*.16),np.minimum(ir*1.3+14,255),.75),(ci(r*.45),(24,18,16),1)): tint(e,m,c,o)
    h,w=img.shape[:2]; yy=grid(img)[1]; top=u[:,1].min()
    xx=grid(img)[0]; tint(e,np.clip((np.abs(xx-X)-r*.9)/(r*1.5),0,1)*.7,(132,92,80),1)
    tint(e,np.clip(1-(yy-top)/(r*.95),0,1),(58,40,34),shade)          # the lid's shadow
    tint(e,ci(r*.17,-r*.34,-r*.36),(255,252,244),.95); tint(e,ci(r*.09,r*.3,r*.36),(255,252,244),.5)
    dist=np.array([1.0]); blend(img,e,op)
    n=len(up); ws=[.7]+[1.1+ (lash-1.1)*(i/(n-2)) for i in range(1,n-1)]+[lash*.9]
    pts=[(d,y-.4,w*line) for (d,y),w in zip(up,ws)]
    if wing: d,y=up[-1]; pts.append((d+9,y-3.5,.4))
    brush(img,sides(pts,s),ink,.95)
    brush(img,sides([(d,y+.6,w) for (d,y),w in zip(lo,[1.5]+[.9]*(len(lo)-2)+[.6])],s),ink,.6)
    d,y=up[0]; brush(img,sides([(d-1,y+.5,1.6),(d+6,y-1,1.9)],s),(178,92,80),.55,soft=.8)
    if crease: brush(img,sides([(d,y,w) for d,y,w in crease],s),skin,.7,soft=.5)
    return img
_eye=local(_eyein,40)
def lashes(img,s,up,ink,n=7,L=8):
    c=curve(sides(up,s)); 
    for i in range(n):
        k=int(len(c)*(.5+.48*i/(n-1))); k=min(k,len(c)-1); x,y=c[k]; g=.5+.5*i/(n-1)
        brush(img,[(x,y,1.3),(x+s*L*.45*g,y-L*.42,.9),(x+s*L*g,y-L*.62,.3)],ink,.9)
    return img
