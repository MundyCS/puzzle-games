from lib import *
import sys
import os;OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','pics','')
def sky(W,H,cs,amp=14,seed=1):
    r=random.Random(seed);n=len(cs);it=[(box(0,0,W,H),cs[0])]
    for i in range(1,n): it.append((wave(H*i/n,amp,r.uniform(420,800),r.uniform(0,6),W,H+50),cs[i]))
    return it
def cloud(x,y,s,c='#ffffff',c2='#dfe9f2'):
    a=unary_union([E(0,0,90,26),C(-38,-16,30),C(6,-30,38),C(48,-12,27)])
    b=a.intersection(A.translate(a,-8,20));return T([(a,c,1),(b,c2)],x,y,s)
def dahlia(x,y,r,cs,rot=0,rings=6):
    g=[];
    for k in range(rings):
        t=k/(rings-1);rr=r*(1-t*.74);n=[17,16,14,12,9,6,5][k]
        for i in range(n):
            a=rot+360/n*(i+(k%2)*.5);w=2*math.pi*rr/n*.82
            g.append((petal(rr*.12*math.cos(math.radians(a)),rr*.12*math.sin(math.radians(a)),rr*.88,w,a),mix(cs[min(k,len(cs)-1)],'#fff3dc' if i%3==0 else '#40102a',.13 if i%3!=1 else 0),1 if k==0 else 0))
    g.append((C(0,0,r*.13),cs[-1],1));return T(g,x,y)
def sprig(x,y,l,w,a,c):
    q=leaf(0,0,l,w,0);h=q.intersection(box(-5,0,l+5,w))
    return T([(q,c,1),(h,dk(c,.22))],x,y,1,a)
def bouquet():
    W,H=1000,1240;it=[];rnd=random.Random(4)
    for i in range(10): it.append((R(i*100,0,100,900),['#cfe0d6','#bdd3c9'][i%2]))
    for i in range(10):
        for j in range(8):
            x,y=i*100+50,j*118+(60 if i%2 else 10)
            it.append((Pg([(x,y-38),(x+24,y),(x,y+38),(x-24,y)]),['#a9c5b8','#d9e8de'][i%2]))
            it.append((Pg([(x,y-17),(x+11,y),(x,y+17),(x-11,y)]),['#e5c98a','#8fb3a5'][i%2]))
    it.append((R(0,820,1000,22),'#8a5a3c',1));it.append((R(0,842,1000,14),'#6d432b'))
    # table cloth in perspective checks
    it.append((R(0,856,1000,400),'#f6ead6',1))
    ys=[856,890,932,984,1048,1126,1240]
    for j in range(6):
        y0,y1=ys[j],ys[j+1];f=lambda u,y:500+(u*100-500)*(1+(y-856)/384*.75)
        for i in range(-1,11):
            c=['#f6ead6','#e3a59a','#c9685f'][(i%2)+(j%2)]
            it.append((Pg([(f(i,y0),y0),(f(i+1,y0),y0),(f(i+1,y1),y1),(f(i,y1),y1)]),c))
    # vase
    v=S([(415,740),(400,800),(345,880),(330,970),(380,1060),(440,1088),(560,1088),(620,1060),(670,970),(655,880),(600,800),(585,740)])
    it.append((E(540,1088,230,34),'#a4574f'))
    vg=[(v,'#2f5d8c',1)]
    for k,(y,h,c) in enumerate([(770,26,'#e9eef2'),(812,18,'#7ba3c9'),(862,16,'#e9eef2'),(1010,16,'#e9eef2'),(1042,20,'#7ba3c9')]): vg.append((A.translate(E(500,y+8,240,20).union(E(500,y+8+h,240,20)).convex_hull.difference(E(500,y+6,242,20)),0,0),c))
    for i in range(7):
        x=350+i*50;y=950+10*math.cos((i-3)/3)
        for a in range(6): vg.append((petal(x,y,25,14,a*60+30),['#f3d58a','#e9eef2'][i%2]))
        vg.append((C(x,y,6),'#c9685f'))
    vg.append((S([(600,790),(652,890),(668,970),(620,1060),(560,1090),(640,960),(625,880)]),'#234a73'))
    it+=clip(vg,v);it.append((E(500,742,98,17),'#e9eef2',1));it.append((E(500,742,80,10),'#1f3a5a'))
    for a,b in[(470,300),(500,480),(530,690),(550,640),(450,390)]: it.append((rib([(a,745),((a+b)/2,640),(b,520)],11),['#5a8a4d','#3d6650'][a%20>0],1))
    # foliage
    for i in range(30):
        a=rnd.uniform(150,390);d=rnd.uniform(120,300);x=500+d*math.cos(math.radians(a))*1.05;y=470+d*math.sin(math.radians(a))
        it+=sprig(x,y,rnd.uniform(110,170),rnd.uniform(42,62),a+rnd.uniform(-30,30),pick(['#4f7d4a','#6b9a55','#3d6650','#86ab62'],i))
    for x,a in[(430,120),(570,60),(480,100),(390,150),(620,25)]: it+=sprig(x,690,140,54,a,'#5a8a4d')
    P=[['#8c2f4a','#a83d58','#c4536a','#da7584','#eba0a0','#f6c9b8'],['#c4622d','#d97b34','#e99a45','#f2b65c','#f8d080','#fbe6ad'],['#6a3f7d','#80529a','#9a6bb3','#b58ac8','#cfaedb','#e6d2ea'],['#d9a7a0','#e6bdb0','#f0d0c0','#f7e0d0','#fbece0','#f0c060'],['#a32c2c','#bf3d33','#d6553f','#e57355','#f09a78','#f7c4a0']]
    for x,y,r,k,o in[(300,250,118,2,5),(690,240,122,1,12),(500,170,112,3,0),(215,455,112,1,8),(785,460,116,0,3),(370,600,112,4,9),(640,610,120,3,4),(500,405,142,0,0)]: it+=dahlia(x,y,r,P[k],o)
    # berries
    for p in([(230,380),(170,330),(118,252)],[(170,330),(150,300),(120,300)],[(780,360),(850,330),(880,290)],[(850,330),(880,335),(905,320)]): it.append((rib(p,6),'#4f7d4a',1))
    for x,y in[(120,300),(150,270),(118,250),(880,290),(905,320),(870,330),(560,300),(385,440)]: it.append((C(x,y,15),'#3b4f8f',1));it.append((C(x-4,y-5,4.5),'#a9b8e0'))
    # pears + fallen petals + cup
    for x,y,s,c,f in[(180,1075,1,'#c9b545',1),(265,1110,.92,'#a8b04a',-1)]:
        p=S([(0,-92),(22,-78),(28,-40),(58,0),(52,48),(0,64),(-52,48),(-58,0),(-28,-40),(-22,-78)])
        g=[(E(12,62,70,14),'#a4574f'),(p,c,1),(p.difference(A.translate(p,-18*f,-10)),dk(c,.22)),(E(-22*f,8,11,20,15*f),lt(c,.5)),(rib([(0,-88),(4,-104),(14,-116)],7),'#6d432b',1)];it+=T(g,x,y,s,-6*f)
    g=[(E(0,58,118,24),'#a4574f'),(E(0,50,112,24),'#eef0ea',1),(E(0,46,78,14),'#cdd8d6'),(rib([(58,-16),(98,-18),(92,22),(50,30)],13),'#e9eef2',1),(S([(-66,-36),(-60,10),(-32,46),(32,46),(60,10),(66,-36)]),'#eef0ea',1),(clip([(R(-80,-14,160,16),'#7ba3c9')],S([(-66,-36),(-60,10),(-32,46),(32,46),(60,10),(66,-36)]))[0]),(E(0,-36,66,15),'#d5dede',1),(E(0,-34,54,10),'#7a4a2e')]
    it+=T(g,800,1090,1.05)
    for x,y,a in[(450,1165,20),(520,1190,160),(610,1150,70),(90,960,30),(880,950,130)]: it.append((petal(x,y,46,24,a),'#da7584',1))
    bake('dahlias','Dahlias',W,H,it,72,OUT+'dahlias.json')

def houses():
    W,H=1200,1200;it=sky(W,820,['#8fbfd9','#a3cbdf','#b8d7e3','#cce2e6','#e0ebe4','#f1efdc','#f7e6c8'],16,3);rnd=random.Random(7)
    for x,y,s in[(180,110,1.2),(560,70,.9),(980,130,1.3),(760,190,.7)]: it+=cloud(x,y,s)
    for k,(c,y) in enumerate([('#9db8a8',560),('#7f9f8c',620)]):
        for i in range(16): it.append((C(i*85+k*40-20,y+rnd.uniform(-20,20),68),mix(c,'#5f7f6e',(i%4)*.13)))
    it.append((R(0,960,W,300),'#b9b2a6'))
    pal=[('#c8553d','#f3e3c3','#2f4858','#e9b44c'),('#5b8e8b','#f4efe1','#9c3f3a','#e0c48a'),('#e2b04a','#fbf4e2','#4a6b57','#b5503c'),('#7d6a9e','#f1e7ef','#33415c','#d98d8d')]
    for n in range(4):
        x=n*300;b,t,d,a=pal[n];g=[];w=300
        g.append((R(8,330,284,640),b,1))
        for j in range(11): 
            if j%2: g.append((R(8,330+j*52,284,26),dk(b,.1)))
        # gable roof
        if n%2==0:
            ro=Pg([(-8,350),(150,140),(308,350)]);g.append((ro,d,1))
            inn=Pg([(34,342),(150,188),(266,342)]);g.append((inn,b,1))
            sc=[]
            for r in range(9):
                for i in range(12): sc.append((C(22+i*24+(r%2)*12,196+r*19,13.5).intersection(R(0,196+r*19,320,20)),mix(b,t,.15+.17*((i+r)%3))))
            g+=clip(sc,inn);g.append((C(150,290,30),t,1));g.append((C(150,290,22),'#a9cfe0'))
            for q in(0,90,180,270): g.append((ring(150,290,8,22,q+6,q+84),['#a9cfe0','#7fb3cc'][q//90%2]))
            g.append((C(150,290,8),a));g.append((R(146,100,8,46),a,1));g.append((C(150,98,9),a,1))
        else:
            g.append((Pg([(0,340),(26,205),(274,205),(300,340)]),d,1))
            sc=[]
            for r in range(7):
                for i in range(14): sc.append((R(i*23-(r%2)*11,206+r*20,21,18),mix(d,t,.06+.1*((i*3+r*2)%4))))
            g+=clip(sc,Pg([(4,336),(30,210),(270,210),(296,336)]))
            g.append((Pg([(98,300),(98,232),(150,182),(202,232),(202,300)]),t,1));g.append((Pg([(84,238),(150,170),(216,238),(208,248),(150,190),(92,248)]),a,1))
            g.append((R(120,236,60,64),'#a9cfe0',1));g.append((R(147,236,6,64),t));g.append((R(120,265,60,6),t));g.append((R(121,237,26,28),'#7fb3cc'))
            for q in range(9): g.append((Pg([(34+q*29,205),(40+q*29,190),(46+q*29,205)]),a))
            g.append((R(228,140,34,80),dk(b,.25),1));g.append((R(222,132,46,14),t,1))
        g.append((R(-4,340,308,20),t,1))
        for i in range(12): g.append((R(6+i*25,360,13,16),t if i%2 else a))
        # bay
        def win(x,y,w,h,arch=False):
            o=[(R(x-9,y-9,w+18,h+18),t,1)]
            if arch:o.append((Point(x+w/2,y-8).buffer(w/2+8).intersection(R(0,0,400,y-8)),a,1));o.append((Point(x+w/2,y-9).buffer(w/2-5).intersection(R(0,0,400,y-10)),lt(a,.4)))
            o+=[(R(x,y,w,h),'#8fbdd3',1),(R(x,y,w,h*.48),'#b9d9e6'),(Pg([(x,y),(x+w*.42,y),(x,y+h*.45)]),d),(Pg([(x+w,y),(x+w*.58,y),(x+w,y+h*.45)]),mix(d,t,.25)),(R(x,y+h*.48,w,6),t),(R(x-14,y+h+7,w+28,11),t,1)]
            if h>90:o.append((Pg([(x+w*.3,y+h),(x+w*.36,y+h*.75),(x+w*.64,y+h*.75),(x+w*.7,y+h)]),'#f2cf7a'))
            return o
        for wx in(38,126,214): g+=win(wx,430,48,100,wx==126)
        g.append((R(0,574,300,14),t,1));g.append((R(0,588,300,8),a))
        g.append((Pg([(6,628),(20,596),(176,596),(190,628)]),d,1))
        for i in range(7): g.append((Pg([(10+i*26,628),(22+i*22.5,598),(33+i*22.5,598),(23+i*26,628)]),mix(d,t,.18)))
        g.append((R(16,628,164,260),mix(b,t,.2),1));g.append((R(10,628,176,14),t,1))
        g+=win(32,670,40,112);g+=win(88,670,74,112)
        for i in range(4): g.append((R(26+i*38,822,30,50),mix(b,t,.45),1));g.append((R(33+i*38,830,16,34),mix(b,d,.25)))
        # door + steps
        g.append((R(196,640,96,250),t,1));g.append((R(208,672,72,218),d,1));g.append((R(208,650,72,18),'#f2cf7a'))
        g.append((R(218,686,52,76),'#b9d9e6',1));g.append((Pg([(218,762),(270,700),(270,762)]),'#8fbdd3'))
        for i in(0,1): g.append((R(218+i*28,778,23,90),mix(d,t,.25)))
        g.append((C(272,786,4.5),a))
        g.append((Pg([(188,640),(244,598),(300,640)]),t,1));g.append((Pg([(208,634),(244,608),(280,634)]),a))
        for i in range(5): g.append((R(196-i*5,890+i*17,96+i*10,17),mix('#d8cfbf','#8f877a',i*.17),1))
        g.append((R(6,888,182,84),'#8b6f5c',1))
        for r in range(4):
            for i in range(5): g.append((R(8+i*38-(r%2)*18,891+r*20,35,17).intersection(R(6,888,182,84)),pick(['#a5836b','#97745d','#b5937a'],i+r*2)))
        for i in range(6):
            cx=22+i*30;g.append((C(cx,872+(i%2)*8,21),pick(['#5f8a55','#7aa565','#4c7350'],i+n),1))
            for z in range(3): g.append((C(cx-9+z*9,864+(i%2)*8+(z%2)*11,4.6),pick(['#e8697d','#f5d76e','#f3f0ea','#c98bd0'],i+n)))
        it+=T(g,x,-4)
    it.append((R(0,972,W,60),'#d9d2c4',1))
    for i in range(12): it.append((R(i*100,972,100,60),['#d9d2c4','#cbc3b4'][i%2]))
    it.append((R(0,1032,W,14),'#8f877a',1));it.append((R(0,1046,W,160),'#6f7078'))
    for r in range(5):
        for i in range(16): it.append((R(i*80-(r%2)*40+2,1050+r*31,76,28),pick(['#7c7d86','#686972','#8b8c94','#74757f'],i*3+r*5)))
    # bicycle-free: street trees and a parked car
    for x in(300,905):
        it.append((R(x-9,700,18,300),'#6b4a35',1));f=[]
        for i in range(15):
            a=i*2.4;q=9*i**.5*3.2;f.append((C(x+q*math.cos(a),640+q*math.sin(a),42-i*.8),pick(['#4f8052','#69995b','#86b068','#5c8d56'],i),1))
        it+=f[::-1];it.append((Pg([(x-34,1000),(x+34,1000),(x+26,1032),(x-26,1032)]),'#a4573f',1))
    c=[(S([(-190,30),(-186,-14),(-110,-26),(-70,-78),(50,-82),(104,-28),(184,-14),(192,30),(180,44),(-180,44)]),'#3f7f8c',1),(Pg([(-96,-26),(-62,-66),(-12,-70),(-12,-26)]),'#cfe6ec',1),(Pg([(0,-26),(0,-70),(44,-70),(84,-26)]),'#b4d6e0',1),(R(-184,2,370,9),'#e9e2d0'),(R(-14,-24,4,60),'#2d5f6a'),(R(4,-14,24,6),'#e9e2d0'),(E(180,-2,8,11),'#f5d76e',1),(E(-182,-2,7,11),'#c8553d',1)]
    for q in(-112,112): c+=[(C(q,42,36),'#33343c',1),(C(q,42,22),'#d8d8d2',1),(C(q,42,9),'#8b8c94')]
    it+=T(c,620,1100,1.05)
    bake('houses','Painted row',W,H,it,88,OUT+'houses.json')

def balloons():
    W,H=1000,1240;it=sky(W,860,['#5f8fc0','#749fca','#8bb0d2','#a5c2d9','#c2d3dc','#dedfd6','#f3e2c4','#f8d2a4','#f4b98c'],20,5);rnd=random.Random(3)
    it+=[(C(740,760,120),'#fbe3a8'),(C(740,760,84),'#fdf0c8')]
    for x,y,s in[(130,330,1.1),(860,150,1.2),(560,560,.9),(250,700,1),(900,520,.8)]: it+=cloud(x,y,s,'#fbf5ea','#e6dcd6')
    for k,(y,c,am,pe) in enumerate([(800,'#a69ab8',34,520),(850,'#8d8fae',28,380),(895,'#7a9a94',30,640)]): 
        w=wave(y,am,pe,k*2,W+400,H,-200);it.append((w,c,1));it.append((w.intersection(A.translate(w,60,34)),dk(c,.12)))
    def field(poly,cs,ang,wd):
        g=[(poly,cs[0],1)];q=[]
        for i in range(-40,41): q.append((A.rotate(R(-900,i*wd,1800,wd),ang,origin=(0,0)),pick(cs,i)))
        return g+clip(T(q,*poly.centroid.coords[0]),poly)
    hill=wave(960,24,900,1,W,H);it.append((hill,'#8fb568',1))
    F=[([(0,930),(230,945),(180,1050),(0,1060)],['#c9b45a','#ddc970'],-8,15),([(230,945),(520,965),(560,1040),(180,1050)],['#7fa65a','#96ba6c','#6b934e'],60,20),([(520,965),(800,985),(860,1060),(560,1040)],['#d98f55','#e5a76c'],4,14),([(800,985),(1010,980),(1010,1080),(860,1060)],['#5f8a55','#74a065'],80,22),([(0,1060),(180,1050),(300,1250),(-10,1250)],['#9b7fb5','#b397c9','#866aa1'],70,24),([(180,1050),(560,1040),(620,1250),(300,1250)],['#e2c465','#efd888','#d1af50'],82,26),([(560,1040),(860,1060),(960,1250),(620,1250)],['#6f9e58','#87b56b'],-66,28),([(860,1060),(1010,1080),(1010,1250),(960,1250)],['#c4705a','#d58a72'],40,20)]
    for p,cs,a,w in F: it+=field(Pg(p),cs,a,w)
    for i in range(24):
        x,y=rnd.uniform(10,990),[945,1048,1060][i%3]+rnd.uniform(-8,8);s=rnd.uniform(14,24)
        it+=[(R(x-3,y,6,s),'#6b4a35'),(E(x,y-s*.6,s*.8,s*1.1),pick(['#4a7350','#5f8a55','#3d6048'],i),1)]
    for x,y,c in[(420,1010,'#f3e6cf'),(465,1022,'#e8d3b0'),(690,1012,'#f3e6cf'),(110,1000,'#e8d3b0')]: it+=[(R(x,y,38,28),c,1),(Pg([(x-5,y),(x+19,y-20),(x+43,y)]),'#b5503c',1),(R(x+14,y+12,10,16),'#6b4a35'),(R(x+27,y+8,7,8),'#8fbdd3')]
    def balloon(x,y,s,cs,kind):
        env=S([(0,-150),(82,-122),(122,-50),(108,28),(56,96),(26,128),(-26,128),(-56,96),(-108,28),(-122,-50),(-82,-122)]);g=[]
        n=8;ed=[math.sin(math.pi*(i/n-.5)) for i in range(n+1)]
        for i in range(n):
            a,b=ed[i]*1.02,ed[i+1]*1.02
            pr=[(0,-151),(82,-122),(122,-50),(108,28),(56,96),(26,129)];z=sm(pr,False,8)
            gore=Pg([(a*px,py) for px,py in z]+[(b*px,py) for px,py in z[::-1]]).buffer(.4).intersection(env)
            sh=.0 if i<3 else .1 if i<6 else .22
            if kind==0:
                for k in range(7): g.append((gore.intersection(R(-130,-152+k*42,260,42)),dk(cs[(i+k)%len(cs)],sh)))
            elif kind==1:
                g.append((gore,dk(cs[i%2],sh)))
                g.append((gore.intersection(E(0,-20,150,34).difference(E(0,-34,150,30))),dk(cs[2],sh)));g.append((gore.intersection(R(-130,20,260,26)),dk(cs[3],sh)))
            else:
                g.append((gore,dk(cs[0],sh)))
                for k in range(6):
                    yy=-120+k*42;q=gore.intersection(R(-130,yy,260,42))
                    if q.is_empty: continue
                    m=q.bounds;cx=(m[0]+m[2])/2;g.append((Pg([(cx,yy+2),(m[2],yy+21),(cx,yy+40),(m[0],yy+21)]).intersection(gore),dk(cs[1+(i+k)%3],sh)))
        g=[(env,cs[0],1)]+g+[(R(-26,122,52,12),dk(cs[0],.35),1)]
        for q in(-22,-8,8,22): g.append((LineString([(q,134),(q*.85,172)]),0,'l'))
        g+=[(R(-22,172,44,32),'#a8713f',1),(R(-22,182,44,8),'#c99258'),(R(-22,195,44,5),'#c99258'),(R(-26,168,52,8),'#6b4a35',1),(C(-8,160,7),'#e8b58f',1),(C(9,161,7),'#8a5a3c',1)]
        return T(g,x,y,s)
    it+=balloon(840,360,.55,['#5b8e8b','#f3e6cf','#c8553d','#e9b44c'],1)
    it+=balloon(120,560,.5,['#e2b04a','#7d6a9e','#f3e6cf','#c8553d'],2)
    it+=balloon(600,690,.42,['#b5503c','#f3e6cf','#33415c'],0)
    it+=balloon(700,250,1.0,['#33415c','#e9b44c','#f3e6cf','#5b8e8b'],2) if 0 else balloon(640,300,1.0,['#33527c','#e9b44c','#f3e6cf','#d9694f'],2)
    it+=balloon(300,330,1.65,['#c8453d','#f0a03c','#f6d667','#4f9a8f','#3a6ea5','#7d5a9e'],0)
    it+=balloon(800,780,1.0,['#d98d8d','#f6ead6','#7d3f5a','#e9b44c'],1)
    for x,y in[(470,150),(505,170),(440,180),(930,300)]: it.append((rib([(x-20,y-6),(x-8,y-10),(x,y),(x+8,y-10),(x+20,y-6)],4.5),'#33415c'))
    bake('balloons','Morning flight',W,H,it,56,OUT+'balloons.json')

def rose():
    W=H=1000;it=[(box(0,0,W,H),'#3b4663')];c=500
    for i in range(4):
        x,y=[(0,0),(1000,0),(1000,1000),(0,1000)][i]
        for k,r in enumerate([250,205,160,115,70]):
            for j in range(6): it.append((ring(x,y,0,r,i*90+j*15,i*90+j*15+15),pick([['#5a7aa8','#46628f'],['#d9a441','#c48a33'],['#8a3f52','#a3546a'],['#6f9a86','#5a8272'],['#f0dfb8','#e3cc98']][k],j)))
    it.append((C(c,c,490),'#2c3350',1))
    def rg(r0,r1,n,cs,off=0): 
        for i in range(n): it.append((ring(c,c,r0,r1,off+i*360/n,off+(i+1)*360/n),dk(pick(cs,i),.13) if r0 in(456,276) and i%2 else pick(cs,i)))
    rg(456,484,48,['#d9a441','#8a3f52','#f0dfb8','#46628f']);rg(300,456,24,['#33507f','#3f6196'])
    for i in range(24):
        a=i*15;f=lambda r,q=0:(c+r*math.cos(math.radians(a+q)),c+r*math.sin(math.radians(a+q)))
        it.append((leaf(*f(312),140,58,a),['#c94f4f','#e08a4a'][i%2],1));it.append((leaf(*f(335),92,34,a),['#e58b7b','#f2b86a'][i%2]));it.append((C(*f(385),9),'#fbeecb'))
        it.append((C(*f(432,7.5),13),['#7fb3a0','#b8d3a0'][i%2],1));it.append((C(*f(326,7.5),9),'#d9a441'))
    rg(276,300,36,['#f0dfb8','#6f9a86','#d9a441']);it.append((C(c,c,276),'#5b3f6e',1));rg(150,276,12,['#5b3f6e','#6e4f85'],15)
    for i in range(12):
        a=i*30;f=lambda r,q=0:(c+r*math.cos(math.radians(a+q)),c+r*math.sin(math.radians(a+q)))
        p=petal(*f(118),152,82,a);it.append((p,['#4f9a8f','#3a7f86'][i%2],1));it.append((p.intersection(petal(*f(118),152,82,a+9)),['#76b8aa','#5aa0a3'][i%2]));it.append((petal(*f(150),92,36,a),['#cfe3c4','#a9d0c0'][i%2]))
        it.append((C(*f(248,15),15),'#e58b7b',1));it.append((C(*f(248,15),7),'#fbeecb'));it.append((leaf(*f(172,15),58,18,a+15),'#b397c9'))
    it.append((C(c,c,128),'#8a3f52',1));rg(108,128,24,['#d9a441','#8a3f52'])
    for k,(r,n,w,cs) in enumerate([(108,12,50,['#c94f4f','#e08a4a']),(80,8,50,['#f2b86a','#f0dfb8']),(50,6,34,['#5a7aa8','#7fb3a0'])]):
        for i in range(n): it.append((petal(c,c,r,w,i*360/n+k*12),cs[i%2],1))
    it.append((C(c,c,19),'#fbeecb',1));it.append((C(c,c,9),'#c94f4f'))
    bake('rose','Rose window',W,H,it,35,OUT+'rose.json')

def fish(L_,cs,kind=0):
    b=S([(-100,0),(-60,-42),(0,-58),(60,-40),(100,-4),(96,8),(60,38),(0,54),(-60,38)]);g=[]
    t=S([(-88,0),(-128,-46),(-160,-56),(-146,0),(-160,54),(-128,44)]);g+=[(t,cs[1],1)]
    for q in(-26,0,26): g.append((Pg([(-88,q*.1),(-165,q-6),(-165,q+6)]).intersection(t),cs[2]))
    d=S([(-50,-40),(-30,-88),(30,-92),(58,-40),(0,-44)]);g.append((d,cs[1],1))
    for q in(-20,6,32): g.append((Pg([(q,-40),(q-8,-100),(q+5,-100)]).intersection(d),cs[2]))
    g.append((S([(-40,38),(-52,80),(-4,72),(14,44)]),cs[1],1));g.append((b,cs[0],1));q=[]
    if kind==0:
        for x in(-72,-22,32): q+=[(S([(x-13,-70),(x-4,0),(x-13,70),(x+13,70),(x+22,0),(x+13,-70)]),cs[3],1)]
    elif kind==1:
        for i in range(5): q.append((R(-110,-44+i*20,170,10),cs[3] if i%2 else cs[2]))
    else:
        for r in range(6):
            for i in range(8): q.append((C(40-r*24,-60+i*17+(r%2)*8,11.5),mix(cs[0],cs[3],.15+.2*((i+r)%4)),0))
    q.append((S([(-110,30),(0,40),(110,16),(110,80),(-110,80)]),lt(cs[0],.55)))
    g+=clip(q,b);h=b.intersection(S([(58,-70),(50,0),(58,70),(140,70),(140,-70)]));g.append((h,lt(cs[0],.3),1))
    g+=[(C(76,-10,10.5),'#fbf5e6',1),(C(78,-10,5.2),'#26263a'),(S([(8,8),(-32,2),(-38,26),(-2,30)]),cs[2],1),(L([(84,18),(92,14),(97,9)],False),0,'l')]
    return T(g,s=L_)
def reef():
    W,H=1000,1240;it=sky(W,1240,['#8fd3d6','#74c4cd','#5cb3c4','#479fb8','#3a8bab','#31779c','#2b658b','#28567a'],26,9);rnd=random.Random(11)
    for i,(a,w) in enumerate([(120,70),(330,50),(520,90),(760,60)]): 
        ray=Pg([(a,-5),(a+w,-5),(a+w*2.2-160,820),(a-160,820)])
        for k,cc in enumerate(['#a9e0de','#8ed2d6','#76c3cf','#60b2c6','#4e9fba']): it.append((ray.intersection(R(-300,k*164,1600,164)),cc))
    rk=S([(-40,1260),(-40,760),(60,700),(150,760),(190,880),(300,930),(330,1060),(420,1120),(420,1260)]);it.append((rk,'#5a5278',1));it+=clip([(S([(x,y),(x+80,y-30),(x+110,y+30),(x+30,y+60)]),pick(['#6d638c','#4b4567','#7d739c'],i)) for i,(x,y) in enumerate([(-20,800),(70,780),(40,880),(140,930),(-10,980),(230,1000),(100,1040)])],rk)
    rk=S([(1040,1260),(1040,820),(930,780),(850,850),(830,970),(720,1040),(660,1140),(640,1260)]);it.append((rk,'#4b4a70',1));it+=clip([(S([(x,y),(x+80,y-30),(x+110,y+30),(x+30,y+60)]),pick(['#5f5d86','#3f3e60','#72709a'],i)) for i,(x,y) in enumerate([(880,860),(850,960),(930,1000),(760,1070)])],rk)
    for k,(y,c) in enumerate([(1100,'#d9c08c'),(1140,'#e8d3a2'),(1185,'#f1e2ba')]): it.append((wave(y,12,500,k*2,W,H+20),c,1))
    def fan(x,y,s,cs,a0=-160,a1=-20):
        g=[];n=9
        for i in range(n):
            a=a0+(a1-a0)*i/(n-1);r=150+20*math.sin(i*1.7)
            g.append((petal(0,0,r,44,a),cs[i%2],1));g.append((petal(20*math.cos(math.radians(a)),20*math.sin(math.radians(a)),r*.7,20,a),cs[2]))
        return T(g,x,y,s)
    def tree(x,y,s,c,seed):
        r=random.Random(seed);g=[]
        def br(px,py,a,l,w,d):
            qx,qy=px+l*math.cos(a),py+l*math.sin(a);g.append((px,py,qx,qy,w,d))
            if d<3:
                for da in(-.5,.42): br(qx,qy,a+da+r.uniform(-.12,.12),l*.78,w*.8,d+1)
        br(0,0,-1.57,70,30,0);u=unary_union([LineString([(a,b),(p,q)]).buffer(w/2) for a,b,p,q,w,d in g])
        o=[(u,c,1)]
        for a,b,p,q,w,d in g:
            for t in(.3,.75): o.append((C(a+(p-a)*t,b+(q-b)*t,w*.24),lt(c,.45)))
        return T(o,x,y,s)
    def weed(x,y,h,c,ph):
        o=[];pts=[(x+16*math.sin(ph+k*.9),y-h*k/7) for k in range(8)];o.append((rib(pts,9),dk(c,.2),1))
        for k in range(1,7):
            for sd in(-1,1): o.append((leaf(pts[k][0],pts[k][1],52,20,-90+sd*48),c if (k+sd)%3 else lt(c,.25),1))
        return o
    def tube(x,y,h,w,c): return [(R(x-w/2,y-h,w,h+20),c,1),(R(x-w/2,y-h,w*.3,h+20),lt(c,.3)),(E(x,y-h,w/2+3,w*.24),lt(c,.45),1),(E(x,y-h,w/3,w*.13),dk(c,.4))]
    it+=weed(70,770,360,'#4f9a72',0)+weed(930,840,390,'#6fae6a',2)+weed(985,860,300,'#3f8068',1)+weed(150,830,260,'#7fb75f',3)
    it+=fan(120,860,1.05,['#c25f8a','#d97fa3','#f0b3c6'])+tree(905,900,1.15,'#e2793f',4)+tree(270,1060,.95,'#d94f55',8)
    it+=fan(790,1080,.95,['#8f6cc0','#a988d3','#d3bdea'])
    for x,h,w,c in[(400,120,44,'#e0b043'),(446,170,46,'#d99a35'),(490,95,40,'#edc566')]: it+=tube(x,1130,h,w,c)
    for x,y,r,c in[(60,1010,70,'#e8957a'),(640,1130,64,'#6fb3a4'),(960,1090,72,'#d9b64f')]:
        b=C(x,y,r);it.append((b,c,1));q=[]
        for i in range(1,9):
            for j in range(int(i*5)): q.append((C(x+r*i/8.2*math.cos(j*2*math.pi/int(i*5)+i),y+r*i/8.2*math.sin(j*2*math.pi/int(i*5)+i),r*.042+1),lt(c,.4) if (i+j)%2 else dk(c,.22)))
        it+=clip(q,b)
    # anemone
    for i in range(15):
        a=-165+i*150/14;x=230+40*math.cos(math.radians(a));l=88
        it.append((rib([(x,1170),(x+l*.5*math.cos(math.radians(a))+8*math.sin(i),1170+l*.5*math.sin(math.radians(a))),(x+l*math.cos(math.radians(a)),1170+l*math.sin(math.radians(a)))],15),pick(['#f0a58c','#f6c3a8','#e58270'],i),1))
        it.append((C(x+l*math.cos(math.radians(a)),1170+l*math.sin(math.radians(a)),8.5),'#c25f8a',1))
    it.append((S([(170,1165),(230,1150),(290,1165),(280,1215),(180,1215)]),'#b5566b',1))
    # turtle
    g=[]
    for p in([(60,-40),(140,-120),(190,-130),(150,-60),(90,-10)],[(60,45),(110,110),(100,150),(50,110),(20,60)],[(-90,-30),(-150,-60),(-165,-40),(-110,0)],[(-85,30),(-135,70),(-120,90),(-70,50)]):
        q=S(p);g.append((q,'#7f9f5a',1));cx,cy=q.centroid.coords[0]
        g+=clip([(C(cx+a,cy+b,10),'#b7c98a') for a,b in((-34,-24),(-12,-8),(10,10),(30,-30),(28,-6),(-10,20),(12,34),(-30,6))],q.buffer(-4))
    hd=S([(96,-20),(130,-34),(172,-20),(176,8),(140,24),(96,16)]);g+=[(hd,'#8fae66',1),(C(150,-10,6.5),'#26263a',1)]+clip([(C(112,-8,8),'#b7c98a'),(C(128,6,8),'#b7c98a'),(C(131,-16,6),'#b7c98a')],hd)
    sh=E(0,0,112,82);g+=[(sh,'#8a5f3a',1)];q=[(E(0,0,97,68),'#b5803f',1)]
    hexa=lambda x,y,r:Pg([(x+r*math.cos(math.pi/3*k),y+r*.92*math.sin(math.pi/3*k)) for k in range(6)])
    for i,(x,y) in enumerate([(0,0),(47,-24),(47,26),(0,-50),(0,50),(-47,-24),(-47,26),(92,0),(-92,0)]): q+=[(hexa(x,y,29),pick(['#d9a955','#c48f45','#a8733a'],i),1),(hexa(x,y,14),pick(['#ecc981','#deb365'],i))]
    g+=clip(q,E(0,0,97,68));it+=T(g,650,560,1.15,-18)
    it+=T(fish(1.05,['#f08a3c','#d9652f','#f7b267','#fbf1dc'],0),260,470)+T(fish(.72,['#f08a3c','#d9652f','#f7b267','#fbf1dc'],0),470,860,1,-12,-1)
    it+=T(fish(1.0,['#3f6fb5','#f2c94c','#2b4f8a','#7fa8dc'],2),740,230,1,8,-1)+T(fish(.8,['#f2d35c','#e0a83a','#fbeaa0','#4a4a78'],1),400,215,1,-6)
    it+=T(fish(.62,['#d9628a','#a83d6a','#f0a3bd','#fbe0e6'],0),130,240,1,5)+T(fish(.6,['#5fb39a','#2f8074','#a5dcc4','#246055'],2),560,1000,1,4)+T(fish(.5,['#f2d35c','#e0a83a','#fbeaa0','#4a4a78'],1),300,680,1,8,-1)
    for x,y,r in[(330,380,13),(352,345,9),(338,312,7),(850,170,14),(880,130,9),(180,170,10),(196,140,7),(560,440,8),(600,900,12),(618,870,8),(500,60,11)]: it+=[(C(x,y,r),'#d8f1f0',1),(C(x-r*.25,y-r*.25,max(2.6,r*.35)),'#ffffff')]
    st=lambda x,y,r,c:[(Pg([(x+(r if k%2==0 else r*.45)*math.cos(math.pi/5*k-1.57),y+(r if k%2==0 else r*.45)*math.sin(math.pi/5*k-1.57)) for k in range(10)]).buffer(5),c,1)]+[(C(x+r*.55*math.cos(math.pi*.4*k-1.57),y+r*.55*math.sin(math.pi*.4*k-1.57),4.5),lt(c,.5)) for k in range(5)]+[(C(x,y,6),lt(c,.5))]
    it+=st(560,1195,36,'#d9534a')+st(880,1200,30,'#e89a3f')
    for x,y,c in[(420,1205,'#f3c9b8'),(700,1210,'#cdb5dd')]:
        for i in range(7): it.append((petal(x,y+14,40,17,-150+i*20),c if i%2 else dk(c,.14),1))
    bake('reef','Coral reef',W,H,it,80,OUT+'reef.json')

def library():
    W,H=1100,1240;rnd=random.Random(21);it=[(box(0,0,W,H),'#6b4630')]
    bk=['#8c2f39','#b5483f','#d0733f','#e0a043','#e8c66a','#8fa35a','#5d8054','#3f6b57','#2f6f73','#3f86a0','#5fa3c4','#34568b','#46467d','#6b5291','#93639c','#b86f8e','#d99aa5','#e6cfae','#c2a07a','#8b6a50','#5a4a4a','#8a9199','#c9ccc4','#39434f']
    sh=[40,275,510,745];hh=205
    for y in sh:
        it.append((R(34,y,W-68,hh),'#3f2a22',1))
    def books(x0,x1,y,h):
        x=x0;o=[]
        while x<x1-18:
            w=min(rnd.choice([22,26,30,34,40,46]),x1-x);hb=h*rnd.uniform(.66,.94);c=rnd.choice(bk);c=mix(c,rnd.choice(['#fff3dc','#1c1830']),rnd.choice([0,0,.12,.2]));t=y+h-hb
            o.append((R(x,t,w,hb),c,1));k=rnd.randrange(5);g=rnd.choice(['#e8c66a','#f0e3c8','#d9a35a',lt(c,.4),dk(c,.35)])
            if k==0:o+=[(R(x,t+14,w,8),g),(R(x,t+hb-24,w,8),g)]
            elif k==1:o+=[(R(x+5,t+26,w-10,hb*.32),g)]
            elif k==2:o+=[(R(x,t+hb*.18+q*15,w,6),g) for q in range(3)]
            elif k==3:o+=[(E(x+w/2,t+hb*.3,w*.3,w*.42),g),(R(x,t+hb-34,w,14),g)]
            else:o+=[(R(x,t,w,hb*.2),g),(Pg([(x+w/2,t+hb*.45),(x+w*.82,t+hb*.56),(x+w/2,t+hb*.67),(x+w*.18,t+hb*.56)]),g)]
            x+=w
        return o
    def stack(x,y,ws):
        o=[]
        for w,c in ws: y-=24;o+=[(R(x-w/2,y,w,24),c,1),(R(x-w/2+12,y,9,24),lt(c,.45)),(R(x+w/2-9,y+4,9,16),'#f0e3c8')]
        return o
    def pot(x,y,s,c,kind):
        g=[]
        if kind==0:
            for i in range(13): g.append((leaf(0,-60,rnd.uniform(62,96),24,-170+i*160/12),pick(['#4f8a5a','#6da765','#3b6e50','#92be72'],i),1))
            g+=[(Pg([(-40,-62),(40,-62),(30,0),(-30,0)]),c,1),(Pg([(-44,-74),(44,-74),(42,-56),(-42,-56)]),lt(c,.25),1)]
            for i in range(5): g.append((Pg([(-28+i*14,-40),(-21+i*14,-26),(-28+i*14,-12),(-35+i*14,-26)]),lt(c,.5)))
        elif kind==1: # trailing vine
            for sd in(-1,1):
                for i in range(7): g.append((leaf(sd*(20+9*i),-62+i*i*1.6-10,36,20,90-sd*(60-9*i)),pick(['#7fb069','#5c9358','#a5cb80'],i),1))
            for i in range(7): g.append((leaf(0,-58,54,22,-150+i*20),pick(['#5c9358','#7fb069'],i),1))
            g+=[(S([(-34,-62),(-44,-30),(-24,0),(24,0),(44,-30),(34,-62)]),c,1),(clip([(R(-50,-40,100,12),lt(c,.5))],S([(-34,-62),(-44,-30),(-24,0),(24,0),(44,-30),(34,-62)]))[0])]
        else: # vase
            v=S([(-14,-128),(-16,-96),(-44,-54),(-34,-8),(-20,0),(20,0),(34,-8),(44,-54),(16,-96),(14,-128)]);g+=[(v,c,1)]+clip([(R(-60,-88+q*22,120,10),pick([lt(c,.5),'#e8c66a',dk(c,.3)],q)) for q in range(4)],v)+[(E(0,-128,17,6),lt(c,.4),1)]
        return T(g,x,y,s)
    def globe(x,y):
        b=C(0,-104,66);land=[S(p) for p in([(-50,-140),(-20,-150),(-8,-120),(-30,-96),(-56,-110)],[(-26,-92),(-6,-84),(-12,-52),(-28,-60)],[(14,-150),(48,-140),(56,-110),(30,-100),(10,-120)],[(18,-94),(44,-90),(36,-56),(20,-64)])]
        return T([(R(-40,-14,80,14),'#7a4a2e',1),(R(-8,-40,16,28),'#a8713f',1),(ring(0,-104,68,82,-70,110),'#d9a441',1),(b,'#5fa3c4',1),(b.difference(A.translate(b,-20,-12)),'#3f86a0')]+[(l,pick(['#c9b56a','#a3b56a'],i),1) for i,l in enumerate(clip([(q,0) for q in land],b)) for l in[l[0]]],x,y)
    def clock(x,y):
        g=[(S([(-52,0),(-58,-60),(0,-128),(58,-60),(52,0)]),'#8a4f2e',1),(C(0,-62,40),'#d9a441',1),(C(0,-62,33),'#f7ecd2',1)]
        g+=[(C(26*math.cos(k*math.pi/6),-62+26*math.sin(k*math.pi/6),3),'#5a3a28') for k in range(12)]+[(rib([(0,-62),(0,-80),(0,-84)],4),'#33303a'),(rib([(0,-62),(12,-54),(14,-53)],4.6),'#8c2f39')];return T(g,x,y)
    b=lambda i:sh[i]+hh
    it+=books(40,300,sh[0],hh)+pot(365,b(0),1.05,'#c9684a',1)+books(430,700,sh[0],hh)+globe(790,b(0))+books(880,1066,sh[0],hh)
    it+=stack(120,b(1),[(150,'#34568b'),(130,'#e0a043'),(140,'#8c2f39')])+pot(120,b(1)-72,.85,'#3f86a0',2)+books(205,520,sh[1],hh)+clock(590,b(1))+books(660,900,sh[1],hh)+pot(980,b(1),1.15,'#46467d',0)
    it+=books(40,420,sh[2],hh)+pot(480,b(2),1.1,'#b5483f',2)+books(530,760,sh[2],hh)+books(960,1066,sh[2],hh)
    it+=[(R(790,sh[2]+40,150,160),'#d9a441',1),(R(804,sh[2]+54,122,132),'#f0e3c8',1),(R(816,sh[2]+66,98,50),'#a9cfe0'),(C(886,sh[2]+84,11),'#f2c94c'),(Pg([(816,sh[2]+140),(850,sh[2]+92),(874,sh[2]+122),(892,sh[2]+104),(914,sh[2]+134),(914,sh[2]+140)]),'#6b7f9a'),(R(816,sh[2]+138,98,36),'#6d9a5a')]
    it+=books(40,1066,sh[3],hh)
    for y in sh: it+=[(R(20,y+hh,W-40,28),'#94623f',1),(R(20,y+hh+18,W-40,10),'#7a4d31')]
    it+=[(R(10,0,28,W),'#a8734a',1),(R(W-38,0,28,W),'#a8734a',1),(R(0,0,W,40),'#a8734a',1),(R(0,26,W,14),'#c48d5c')]
    # floor, rug, armchair with a cat, lamp
    it.append((R(0,978,W,270),'#b98a5c',1))
    for r in range(6):
        for i in range(8): it.append((R(i*170-(r%3)*56,978+r*45,168,43),pick(['#c4966a','#b2835a','#a87a50','#cfa377'],i*3+r)))
    for k,(a,c) in enumerate([(500,'#7a3040'),(468,'#e0c08a'),(445,'#3f5f7a'),(385,'#c9684a'),(330,'#e8d3a6')]): it.append((E(560,1190,a,a*.25),c,1))
    for i in range(40): q=i*9*math.pi/180;it.append((C(560+415*math.cos(q),1190+103*math.sin(q),8),'#e8c66a'))
    ch=['#3f7a78','#56928e','#2f5f60','#74aba4']
    g=[(R(-150,130,26,50),'#5a3a28',1),(R(124,130,26,50),'#5a3a28',1),(S([(-140,60),(-150,-120),(-90,-190),(0,-202),(90,-190),(150,-120),(140,60)]),ch[0],1)]
    bkp=S([(-108,40),(-116,-110),(-70,-162),(0,-172),(70,-162),(116,-110),(108,40)]);g.append((bkp,ch[1],1));t=[]
    for r in range(8):
        for i in range(8): x,y=-126+i*36+(r%2)*18,-176+r*27;t.append((Pg([(x,y-27),(x+18,y),(x,y+27),(x-18,y)]),pick([ch[1],ch[3],lt(ch[1],.12)],i+r)));t.append((C(x,y-27,4.4),'#e8c66a'))
    g+=clip(t,bkp)
    g+=[(S([(-122,28),(0,10),(122,28),(126,84),(-126,84)]),ch[3],1),(R(-140,84,280,56),ch[0],1),(R(-140,120,280,20),ch[2]),(S([(-196,20),(-184,-26),(-140,-30),(-118,0),(-118,142),(-186,142)]),ch[1],1),(S([(196,20),(184,-26),(140,-30),(118,0),(118,142),(186,142)]),ch[1],1),(C(-156,6,24),ch[2],1),(C(156,6,24),ch[2],1),(C(-156,6,11),ch[3]),(C(156,6,11),ch[3])]
    # cat
    cc='#e08a3f'
    body=S([(-62,58),(-70,10),(-40,-34),(10,-44),(58,-20),(76,24),(66,58),(0,66)])
    g+=[(rib([(62,44),(100,40),(108,8),(92,-10)],21),cc,1),(body,cc,1)]+clip([(S([(x,-70),(x+10,-20),(x+4,20),(x+18,20),(x+24,-20),(x+14,-70)]),'#b5602a') for x in(-14,16,46)],body)
    hd=S([(-90,-20),(-92,-62),(-78,-44),(-52,-46),(-36,-66),(-34,-22),(-44,4),(-64,10),(-84,2)],6)
    g+=[(hd,'#eb9c52',1),(Pg([(-87,-52),(-86,-38),(-79,-41)]).buffer(1.5),'#f3b9a5'),(Pg([(-41,-55),(-42,-38),(-50,-42)]).buffer(1.5),'#f3b9a5'),(S([(-78,-8),(-63,-14),(-48,-8),(-52,4),(-64,8),(-75,4)]),'#fbeed8'),(Pg([(-67,-13),(-59,-13),(-63,-7)]).buffer(1),'#c9684a'),(R(-68,-46,4.5,16),'#b5602a'),(R(-60,-46,4.5,16),'#b5602a'),(L([(-81,-20),(-75,-16),(-69,-20)]).simplify(0) if 0 else LineString(sm([(-82,-21),(-76,-16),(-70,-20)],False)),0,'l'),(LineString(sm([(-57,-20),(-51,-16),(-45,-21)],False)),0,'l'),(E(-52,58,23,10),'#fbeed8',1),(E(-10,60,22,9),'#fbeed8',1)]
    it+=T(g,520,985,1.12)
    l=[(E(0,170,58,13),'#a8713f',1),(R(-6,-190,12,360),'#d9a441',1),(Pg([(-58,-290),(58,-290),(98,-180),(-98,-180)]),'#f2d28a',1)]
    for i in range(7): l.append((Pg([(-58+i*16.6,-290),(-58+i*16.6+8.3,-290),(-98+i*28+14,-180),(-98+i*28,-180)]),'#e8b85f'))
    l+=[(R(-98,-188,196,12),'#b5483f',1),(R(-60,-296,120,9),'#b5483f',1),(C(0,-300,8),'#d9a441',1)];it+=T(l,890,960)
    s=[(R(-62,-8,124,14),'#94623f',1),(R(-50,6,13,100),'#7a4d31',1),(R(37,6,13,100),'#7a4d31',1),(R(-50,60,100,10),'#94623f',1)]
    it+=T(s,190,1040)+stack(180,1032,[(104,'#5d8054'),(92,'#b86f8e'),(98,'#e8c66a')])
    m=S([(-26,-46),(-24,-6),(-14,0),(14,0),(24,-6),(26,-46)]);it+=T([(ring(26,-24,9,17,-90,90),'#f0e3c8',1),(m,'#f0e3c8',1),(R(-23,-30,46,9),'#3f86a0'),(E(0,-46,26,7),'#6b4630',1)],180,960)
    bake('library','Reading nook',W,H,it,110,OUT+'library.json')

def lighthouse():
    W,H=1000,1240;rnd=random.Random(5);it=[(box(0,0,W,H),'#f7c98b')];sx,sy=330,700
    cs=['#4a5a8f','#6b6aa0','#8f78a8','#b886a6','#d9969a','#eda88c','#f6bd84','#fbd28e','#fde4a8']
    for i,r in enumerate([1100,760,640,530,430,340,260,185]): it.append((C(sx,sy,r),cs[i]))
    for i in range(28):
        a=180+i*180/27
        if i%2: it.append((ring(sx,sy,105,190,a-3.6,a+3.6),'#fde4a8')) ;it.append((ring(sx,sy,190,340,a-3.2,a+3.2),mix(cs[6],'#fff0c0',.35)));it.append((ring(sx,sy,340,640,a-3,a+3),mix(cs[4],'#ffd8a0',.3)));it.append((ring(sx,sy,640,1200,a-2.8,a+2.8),mix(cs[1],'#c79ab0',.3)))
    it.append((C(sx,sy,96),'#fff3cf',1))
    for x,y,s in[(150,240,1.2),(480,130,1),(90,470,.9),(560,420,1.1)]: it+=cloud(x,y,s,'#f3cfc0','#c998ae')
    it.append((S([(-50,720),(60,650),(180,680),(300,670),(420,700),(560,680),(700,720),(700,800),(-50,800)]),'#8a7aa3',1))
    sea=['#d98f7f','#b87a8a','#8f6f95','#6f7ba6','#5788ad','#4a93ac','#3f8aa0','#357a94','#2c6883','#255872']
    for r in range(12):
        y=715+r*46;n=int(16-r*.8);w=1000/n*1.35;c=sea[min(9,r)]
        it.append((R(0,y,W,60 if r<11 else 300),c))
        for i in range(-1,n+1):
            x=i*1000/n+(r%2)*500/n;it.append((E(x,y+30,w*.55,22+r),mix(c,['#fbe0b0','#1f3f5f','#8fd0cf'][(i+r)%3],.18),1));it.append((E(x,y+38,w*.34,12+r*.7),mix(c,'#fbe8c8',.32)))
    def boat(x,y,s,c1,c2,h):
        g=[(R(-3,-150,6,152),'#6b4630',1),(Pg([(8,-146),(82,-14),(8,-14)]),c1,1),(Pg([(8,-80),(45,-80),(56,-60),(8,-60)]),c2),(Pg([(8,-38),(68,-38),(82,-14),(8,-14)]),dk(c1,.12)),(Pg([(-8,-126),(-8,-14),(-60,-14)]),c2,1),(Pg([(-8,-50),(-43,-50),(-60,-14),(-8,-14)]),lt(c2,.25)),(Pg([(3,-150),(30,-158),(3,-166)]),h,1),(Pg([(-78,0),(92,0),(66,34),(-58,34)]),h,1),(R(-76,4,164,8).intersection(Pg([(-78,0),(92,0),(66,34),(-58,34)])),'#fbf1dc')];return T(g,x,y,s)
    it+=boat(470,790,.62,'#f7ead0','#e0a043','#8c2f39')+boat(150,930,1.15,'#d9694f','#f7ead0','#34568b')
    # cliff
    cl=S([(1040,640),(900,655),(740,690),(640,740),(620,820),(560,900),(540,1000),(450,1090),(430,1260),(1040,1260)]);it.append((cl,'#6f5a57',1));q=[]
    for i in range(70): x,y=rnd.uniform(430,1010),rnd.uniform(740,1240);a,b=rnd.uniform(34,64),rnd.uniform(24,42);q.append((S([(x-a,y),(x-a*.4,y-b),(x+a*.5,y-b*.8),(x+a,y+b*.2),(x+a*.3,y+b),(x-a*.6,y+b*.8)],5),pick(['#80695f','#94796a','#5d4b4e','#a88c78','#6f5a57','#4f4048'],i),0))
    it+=clip(q,cl);tp=S([(1040,630),(900,645),(740,680),(630,735),(640,770),(760,740),(880,745),(1040,760)]);it.append((tp,'#7f9f52',1))
    for i in range(26): x=650+i*14.5;y=742-(x-650)*.24+rnd.uniform(0,40);it.append((leaf(x,y+14,34,11,-90+rnd.uniform(-30,30)),pick(['#9dba62','#64853f','#b5cc78'],i)))
    # house
    it+=[(R(640,600,130,110),'#f3e6cf',1),(Pg([(626,604),(660,550),(750,550),(784,604)]),'#a8453c',1)]
    for r in range(3):
        for i in range(8): it.append((R(640+i*18-(r%2)*8,553+r*17,15,14).intersection(Pg([(630,602),(662,553),(748,553),(780,602)])),pick(['#c25f50','#94382f','#b5503c'],i+r)))
    for x in(658,722): it+=[(R(x,628,30,38),'#f2c94c',1),(R(x+13,628,4.4,38),'#fbf1dc'),(R(x-5,664,40,7),'#a8453c')]
    it+=[(R(694,650,22,60),'#34568b',1),(R(674,520,20,40),'#94796a',1),(R(670,514,28,9),'#6f5a57',1)]
    # tower
    f=lambda y:(46+(y-250)*.062);tw=Pg([(850-f(250),250),(850+f(250),250),(850+f(700),700),(850-f(700),700)]);it.append((tw,'#fbf1dc',1))
    for k in range(6):
        y=250+k*75;b=tw.intersection(R(700,y,300,75));c=['#c8453d','#fbf1dc'][k%2]
        it+=[(b,c,1),(b.intersection(Pg([(850-f(250)*.35,240),(850-f(700)*.35,710),(700,710),(700,240)])),lt(c,.3) if k%2==0 else '#ffffff'),(b.intersection(Pg([(850+f(250)*.45,240),(850+f(700)*.45,710),(1000,710),(1000,240)])),dk(c,.2))]
    for y in(345,495): it+=[(R(838,y,24,36).union(C(850,y,12)),'#34568b',1),(R(842,y+4,16,13),'#8fbdd3')]
    it+=[(R(832,640,36,64).union(C(850,640,18)),'#34568b',1),(C(860,676,3.4),'#f2c94c')]
    it+=[(Pg([(-10,96),(850,178),(850,196),(-10,330)]),'#fdeab5'),(Pg([(-10,165),(850,183),(850,192),(-10,262)]),'#fff7dc')]
    it+=[(R(786,236,128,18),'#33415c',1),(R(796,254,108,10),'#50628a',1),(R(822,160,56,60),'#fbe08a',1),(R(836,168,28,46),'#fff7dc'),(C(850,190,10),'#f2a93c',1)]
    for x in(818,846,876): it.append((R(x,160,6,60),'#33415c'))
    it+=[(Pg([(804,162),(850,108),(896,162)]),'#c8453d',1),(Pg([(850,108),(896,162),(866,162)]),'#94302f'),(C(850,102,9),'#33415c',1),(R(847.6,70,4.8,28),'#33415c'),(R(784,216,132,7),'#33415c',1)]
    for i in range(8): it.append((R(788+i*17,222,5,16),'#33415c'))
    for x,y,s in[(300,330,1),(360,300,.7),(420,350,.8),(620,250,.8)]: it.append((A.scale(rib([(x-34,y-10),(x-15,y-18),(x,y),(x+15,y-18),(x+34,y-10)],7),s,s),'#fbf5ea',1))
    for x,y,a in[(420,1170,60),(380,1200,48),(520,1120,40),(470,1215,56)]: it+=[(E(x,y,a,a*.4),'#e8f3ee',1),(E(x+4,y-3,a*.6,a*.2),'#bfe0dc')]
    bake('lighthouse','Last light',W,H,it,64,OUT+'lighthouse.json')

def koi():
    W,H=1000,1240;rnd=random.Random(8);it=sky(W,1240,['#2f7f86','#2a747d','#266a75','#235f6c','#205563','#1d4b5a'],30,2)
    for x,y,n in[(260,300,6),(760,820,7),(180,1020,5),(820,220,5)]:
        for k in range(n,0,-1): it.append((E(x,y,k*42,k*25),mix(['#3f969a','#2f7f86'][k%2],'#1d4b5a',y/2600+k*.02)))
    def koi1(x,y,s,rot,base,sp,sp2,bend=1):
        sp_=[(150,0),(100,-6*bend),(40,-4*bend),(-20,8*bend),(-80,26*bend),(-130,34*bend)];w=[16,40,50,44,28,12];up=[];dn=[]
        for i,(a,b) in enumerate(sp_): up.append((a,b-w[i]));dn.append((a,b+w[i]))
        b=S([(176,0)]+up+dn[::-1]);g=[]
        for sd in(-1,1):
            f=S([(70,sd*34),(66,sd*96),(20,sd*112),(18,sd*72),(36,sd*38)]);g.append((f,lt(base,.5),1))
            for q in range(3): g.append((Pg([(62,sd*30),(56-q*18,sd*120),(47-q*18,sd*120)]).intersection(f),sp2))
            f=S([(-50,sd*28+14*bend),(-70,sd*70+14*bend),(-100,sd*66+20*bend),(-84,sd*24+24*bend)]);g.append((f,lt(base,.5),1))
        for r,c in((14,sp),(-6,lt(base,.4)),(-26,sp2)): g.append((petal(-122,33*bend,112,46,180-r*bend*1.5-10*bend),c,1))
        g.append((b,base,1));q=[]
        P=[S([(110,-60),(140,-10),(100,20),(60,0),(50,-50)]),S([(30,-60),(40,10),(0,50),(-40,20),(-30,-50)]),S([(-70,-20),(-60,40),(-110,70),(-130,20)])]
        for r in range(12):
            for i in range(9):
                cx,cy=104-r*20,-62+i*18+(r%2)*9+(10 if r>6 else 0);sc=C(cx,cy,14.5);inp=any(p.contains(Point(cx,cy)) for p in P)
                q.append((sc,mix(sp if inp else base,sp2 if inp else '#c9b9a0',[0,.18,.32][(i+r)%3])))
        g+=clip(q,b);hd=b.intersection(S([(112,-60),(104,0),(112,60),(210,60),(210,-60)]));g.append((hd,lt(base,.35),1));g.append((S([(150,-14),(166,0),(150,14),(122,10),(122,-10)]),sp,1))
        g.append((rib([(96,-6*bend),(20,-2*bend),(-60,22*bend)],11),sp,1))
        for sd in(-1,1): g+=[(C(146,sd*22,6.6),'#26263a',1),(rib([(172,sd*7),(188,sd*14),(196,sd*26)],5),sp2)]
        sh=[(A.translate(t[0],0,0),'#1a4450') for t in g if len(t)>2 and t[2]==1][:20]
        return T([(unary_union([t[0] for t in sh]),'#1a4450')],x+22,y+34,s,rot)+T(g,x,y,s,rot)
    it+=koi1(330,370,1.35,35,'#f6ead6','#e0602f','#b53f26')+koi1(680,560,1.5,-125,'#f0a03c','#d9652f','#f8d080',-1)+koi1(330,840,1.45,-20,'#e9e6e0','#34405c','#c8453d')+koi1(700,1010,1.1,165,'#f2c94c','#e08a2f','#fbe6a5',-1)+koi1(560,130,.95,190,'#f6ead6','#d9534a','#f0a58c')
    def pad(x,y,r,rot,c):
        cut=lambda q:q.difference(Pg([(0,0),(r*1.2,-r*.2),(r*1.2,r*.2)]));g=[(cut(C(0,0,r)),c,1)]
        for i in range(12): 
            if i in(0,): continue
            g.append((cut(ring(0,0,0,r*.9,i*30-1,i*30+15)),mix(c,'#d3e39a',.12+.12*(i%3))))
        g.append((cut(ring(0,0,r*.9,r,20,340)),dk(c,.2)));g.append((C(0,0,r*.1),lt(c,.5)))
        return T([(cut(C(0,0,r)),'#1a4450')],x+12,y+18,1,rot)+T(g,x,y,1,rot)
    for x,y,r,a,c in[(110,130,120,30,'#5f9a5a'),(255,70,80,120,'#7fb066'),(900,130,130,150,'#4f8a5c'),(960,330,95,200,'#83b368'),(90,640,105,-40,'#6ba35c'),(930,740,110,170,'#5f9a5a'),(110,1130,150,-60,'#4f8a5c'),(300,1170,95,-120,'#83b368'),(890,1150,140,-130,'#6ba35c'),(520,700,64,80,'#7fb066')]: it+=pad(x,y,r,a,c)
    def lotus(x,y,s,cs):
        g=[]
        for k,(n,l,w) in enumerate([(12,100,44),(10,82,40),(8,62,34),(6,42,26)]):
            for i in range(n): a=i*360/n+k*17;g.append((leaf(0,0,l,w,a,.6),cs[k],1));g.append((leaf(l*.12*math.cos(math.radians(a)),l*.12*math.sin(math.radians(a)),l*.62,w*.36,a,.6),lt(cs[k],.35)))
        g.append((C(0,0,17),'#f2c94c',1))
        for i in range(6): g.append((C(10*math.cos(i*1.05),10*math.sin(i*1.05),3.6),'#d9862f'))
        return T(g,x,y,s)
    it+=lotus(150,170,1.05,['#d9628a','#e58aa6','#f0b0c0','#f9d6d9'])+lotus(880,1110,1.3,['#d9628a','#e58aa6','#f0b0c0','#f9d6d9'])+lotus(925,185,.85,['#e6d2ea','#efe0f0','#f7edf4','#fdf8f5'])+lotus(105,1090,1.0,['#e6d2ea','#efe0f0','#f7edf4','#fdf8f5'])
    # dragonfly
    g=[(leaf(0,0,86,24,a,.65),c,1) for a,c in((-32,'#a9d8dc'),(32,'#a9d8dc'),(-148,'#cbe9e6'),(148,'#cbe9e6'))]+[(rib([(0,-16),(0,30),(4,92)],10),'#34568b',1)]+[(R(-5,24+k*17,11,8),'#5fa3c4') for k in range(4)]+[(E(0,-6,12,17),'#3f86a0',1),(C(0,-28,10),'#d9534a',1)];it+=T(g,520,690,1.0,25)
    bake('koi','Koi pond',W,H,it,68,OUT+'koi.json')
F=dict(bouquet=bouquet,houses=houses,balloons=balloons,rose=rose,reef=reef,library=library,lighthouse=lighthouse,koi=koi)
for k in sys.argv[1:]: F[k]()
