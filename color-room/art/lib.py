import math,random,json,heapq
from shapely.geometry import Polygon,LineString,Point,MultiPolygon,box
from shapely.ops import unary_union,polylabel,linemerge
from shapely.strtree import STRtree
from shapely import affinity as A, make_valid
def rgb(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))
def hx(c): return '#%02x%02x%02x'%tuple(max(0,min(255,round(v))) for v in c)
def mix(a,b,t): a,b=rgb(a),rgb(b); return hx([a[i]+(b[i]-a[i])*t for i in range(3)])
def dk(c,t=.2): return mix(c,'#1c1830',t)
def lt(c,t=.25): return mix(c,'#fff8e8',t)
def pick(cs,i): return cs[i%len(cs)]
def lab(h):
    r=[(v/255/12.92 if v/255<=.04045 else ((v/255+.055)/1.055)**2.4) for v in rgb(h)]
    x=(.4124*r[0]+.3576*r[1]+.1805*r[2])/.95047;y=.2126*r[0]+.7152*r[1]+.0722*r[2];z=(.0193*r[0]+.1192*r[1]+.9505*r[2])/1.08883
    f=lambda t:t**(1/3) if t>.008856 else 7.787*t+16/116
    return (116*f(y)-16,500*(f(x)-f(y)),200*(f(y)-f(z)))
def Pg(p): 
    g=Polygon(p); return g if g.is_valid else g.buffer(0)
def R(x,y,w,h): return box(x,y,x+w,y+h)
def C(x,y,r): return Point(x,y).buffer(r,quad_segs=max(8,int(r**.5*3.2)))
def E(x,y,a,b,rot=0): return A.rotate(A.scale(C(0,0,max(a,b)),a/max(a,b),b/max(a,b)),rot,origin=(0,0)) if False else A.translate(A.rotate(A.scale(C(0,0,max(a,b)),a/max(a,b),b/max(a,b),origin=(0,0)),rot,origin=(0,0)),x,y)
def sm(p,closed=True,n=10):
    out=[];N=len(p)
    for i in range(N if closed else N-1):
        g=lambda k:p[k%N] if closed else p[max(0,min(N-1,k))]
        a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
        for k in range(n):
            t=k/n;out.append(tuple(.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t**3) for j in (0,1)))
    if not closed: out.append(tuple(p[-1]))
    return out
def S(p,n=10): return Pg(sm(p,True,n))
def L(p,closed=False,n=10): return LineString(sm(p,closed,n))
def rib(p,w,cap=1): return L(p).buffer(w/2,cap_style=cap)
def leaf(x,y,l,w,a,tip=.5):
    a=math.radians(a);q=[]
    for i in range(17):
        t=i/16;q.append((t*l,w/2*math.sin(math.pi*t**(math.log(.5)/math.log(tip)))**.85))
    q=q+[(u,-v) for u,v in q[-2:0:-1]]
    return Pg([(x+u*math.cos(a)-v*math.sin(a),y+u*math.sin(a)+v*math.cos(a)) for u,v in q])
def petal(x,y,l,w,a):  # rounded tip
    a=math.radians(a);q=sm([(0,0),(l*.35,w*.3),(l*.75,w*.5),(l,w*.16),(l*1.02,0),(l,-w*.16),(l*.75,-w*.5),(l*.35,-w*.3)],True,6)
    return Pg([(x+u*math.cos(a)-v*math.sin(a),y+u*math.sin(a)+v*math.cos(a)) for u,v in q])
def ring(x,y,r0,r1,a0,a1):
    n=max(6,int((a1-a0)/4));f=lambda r,a:(x+r*math.cos(math.radians(a)),y+r*math.sin(math.radians(a)))
    o=[f(r1,a0+(a1-a0)*i/n) for i in range(n+1)]
    return Pg(o+([f(r0,a1-(a1-a0)*i/n) for i in range(n+1)] if r0>0 else [(x,y)]))
def T(g,x=0,y=0,s=1,rot=0,fx=1):
    o=[]
    for t in g:
        q=A.scale(t[0],s*fx,s,origin=(0,0));q=A.rotate(q,rot,origin=(0,0));o.append((A.translate(q,x,y),)+tuple(t[1:]))
    return o
def clip(g,m): return [(t[0].intersection(m),)+tuple(t[1:]) for t in g if t[0].intersects(m)]
def wave(y,amp,per,ph,w,h,x0=0):
    return Pg([(x0+i*8,y+amp*math.sin((i*8)/per*2*math.pi+ph)) for i in range(int(w/8)+2)]+[(x0+w+8,h),(x0,h)])
def polys(g):
    if g.is_empty: return []
    if g.geom_type=='Polygon': return [g]
    if hasattr(g,'geoms'): return [p for q in g.geoms for p in polys(q)]
    return []
def lines(g):
    if g.is_empty: return []
    if g.geom_type in('LineString','LinearRing'): return [g]
    if hasattr(g,'geoms'): return [p for q in g.geoms for p in lines(q)]
    return []
def bake(id,name,W,H,items,target,out,minr=1.9):
    """items: (geom,color,kind) kind 0 fill,1 fill+heavy outline, 'l' ink line"""
    frame=box(0,0,W,H);above=Polygon();regs=[];ink=[]
    for it in reversed(items):
        g,c=it[0],it[1];k=it[2] if len(it)>2 else 0
        if g.is_empty: continue
        if k=='l':
            for q in lines(g.intersection(frame).difference(above)):
                if q.length>3: ink.append(q)
            continue
        g=make_valid(g).intersection(frame)
        if k==1:
            for q in lines(g.boundary.difference(above.buffer(-.25,quad_segs=1)).difference(frame.boundary.buffer(.5))): 
                if q.length>3: ink.append(q)
        for p in polys(g.difference(above)):
            if p.area>.02: regs.append([p,c])
        above=above.union(g)
    # merge slivers
    def inr(p):
        if p.area<8: return 0
        if p.buffer(-minr).is_empty: return 0
        return 9
    alive={i:r for i,r in enumerate(regs)};small=[i for i,r in alive.items() if inr(r[0])<minr]
    small.sort(key=lambda i:alive[i][0].area);drop=0
    ids=list(alive);tree=STRtree([alive[i][0] for i in ids]);par=list(range(len(regs)))
    def root(i):
        while par[i]!=i:i=par[i]
        return i
    for i in small:
        i=root(i)
        if inr(alive[i][0])>=minr: continue
        p,c=alive[i];best=None;seen=set()
        for j in tree.query(p.buffer(.3)):
            j=root(int(j))
            if j==i or j in seen: continue
            seen.add(j);q=alive[j]
            s=p.buffer(.15).intersection(q[0]).area*(3 if q[1]==c else 1)
            if s>0 and (best is None or s>best[0]): best=(s,j)
        if best is None: drop+=1;del alive[i];continue
        j=best[1];u=alive[j][0].buffer(.03).union(p.buffer(.03)).buffer(-.03);ps=polys(u) or polys(alive[j][0].buffer(.03).union(p.buffer(.03))) or [alive[j][0]]
        alive[j][0]=max(ps,key=lambda a:a.area);par[i]=j;del alive[i]
    regs=list(alive.values())
    # reduce colours to target: merge closest pair weighted by use
    cnt={}
    for p,c in regs: cnt[c]=cnt.get(c,0)+p.area**.5
    cl=[[lab(c),n,c,[c]] for c,n in cnt.items()];raw=len(cl)
    while len(cl)>target:
        b=None
        for i in range(len(cl)):
            for j in range(i):
                a,q=cl[i],cl[j];d=math.dist(a[0],q[0])
                if b is None or d<b[0]: b=(d,i,j)
        _,i,j=b;a,q=cl[i],cl[j]
        if a[1]>q[1]: q[2]=a[2];q[0]=a[0]
        q[1]+=a[1];q[3]+=a[3];cl.pop(i)
    # number: walk nearest neighbour from lightest
    order=[max(range(len(cl)),key=lambda i:cl[i][0][0])];left=set(range(len(cl)))-set(order)
    while left:
        n=min(left,key=lambda i:math.dist(cl[i][0],cl[order[-1]][0]));order.append(n);left.remove(n)
    m={}
    for k,i in enumerate(order):
        for c in cl[i][3]: m[c]=k
    def enc(co):
        o=[];px=py=0;last=None
        for x,y in co:
            X,Y=round(x*10),round(y*10)
            if last==(X,Y): continue
            o+= [X-px,Y-py];px,py=X,Y;last=(X,Y)
        return o
    R_=[];mr=99
    for p,c in regs:
        q=p.simplify(.06)
        if q.geom_type!='Polygon' or q.is_empty:q=p
        lp=polylabel(p,.4);r=p.boundary.distance(lp);mr=min(mr,r)
        R_.append([m[c],round(lp.x,1),round(lp.y,1),round(r,1)]+[enc(t.coords) for t in [q.exterior,*q.interiors]])
    R_.sort(key=lambda r:(round(r[2]/40),r[1]))
    d=dict(id=id,name=name,w=W,h=H,pal=[cl[i][2] for i in order],r=R_,ink=[enc(q.simplify(.08).coords) for q in ink])
    s=json.dumps(d,separators=(',',':'));open(out,'w').write(s)
    print(id,'regions',len(R_),'colors',len(d['pal']),'raw',raw,'minr %.1f'%mr,'drop',drop,'kb',len(s)//1024,'maxperc',sorted(__import__('collections').Counter(r[0] for r in R_).values())[:3])
