# Outlines of the display face's capitals the bb Dashboards name uses, as evenly sampled polygons (one unit = 1/1000 em, y down, baseline 0).
import sys, math, json
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
f = TTFont(sys.argv[1]); print({a.axisTag:(a.minValue,a.defaultValue,a.maxValue) for a in f['fvar'].axes}, f['head'].unitsPerEm, file=sys.stderr)
f = instantiateVariableFont(f, {'wdth':64,'wght':900})
gs=f.getGlyphSet(); cmap=f.getBestCmap(); upm=f['head'].unitsPerEm; k=1000/upm
def flat(ch):
    pen=DecomposingRecordingPen(gs); gs[cmap[ord(ch)]].draw(pen); cs=[];cur=[]
    for op,a in pen.value:
        if op=='moveTo': cur=[('c',a[0])]
        elif op=='lineTo': cur.append(('c',a[0]))
        elif op=='qCurveTo':
            pts=list(a); p0=cur[-1][1]
            for i in range(len(pts)-1):
                c=pts[i]; e=pts[i+1] if i==len(pts)-2 else ((pts[i][0]+pts[i+1][0])/2,(pts[i][1]+pts[i+1][1])/2)
                for s in range(1,13):
                    t=s/12; cur.append(('c' if s==12 else 'm',((1-t)**2*p0[0]+2*t*(1-t)*c[0]+t*t*e[0],(1-t)**2*p0[1]+2*t*(1-t)*c[1]+t*t*e[1])))
                p0=e
        elif op in('closePath','endPath'):
            if cur[0][1]==cur[-1][1]: cur.pop()
            cs.append([p for _,p in cur])
    return cs
def sample(poly,n):
    # keep true corners, share the rest by length
    m=len(poly)
    def ang(i):
        a,b,c=poly[i-1],poly[i],poly[(i+1)%m]; v=(b[0]-a[0],b[1]-a[1]);w=(c[0]-b[0],c[1]-b[1])
        return abs(math.degrees(math.atan2(v[0]*w[1]-v[1]*w[0],v[0]*w[0]+v[1]*w[1])))
    corners=[i for i in range(m) if ang(i)>25] or [0]
    L=lambda a,b: math.hypot(a[0]-b[0],a[1]-b[1])
    segs=[]
    for q,i in enumerate(corners):
        j=corners[(q+1)%len(corners)]; pts=[poly[i]]; x=i
        while True:
            x=(x+1)%m; pts.append(poly[x])
            if x==j: break
        segs.append((pts,sum(L(pts[z],pts[z+1]) for z in range(len(pts)-1))))
    tot=sum(s[1] for s in segs); cnt=[max(1,int(n*s[1]/tot)) for s in segs]
    while sum(cnt)<n: 
        q=max(range(len(segs)),key=lambda z:segs[z][1]/cnt[z]); cnt[q]+=1
    while sum(cnt)>n:
        q=min((z for z in range(len(segs)) if cnt[z]>1),key=lambda z:segs[z][1]/cnt[z]); cnt[q]-=1
    out=[]
    for (pts,l),c in zip(segs,cnt):
        for s in range(c):
            d=l*s/c; z=0
            while z<len(pts)-2 and d>L(pts[z],pts[z+1]): d-=L(pts[z],pts[z+1]); z+=1
            e=L(pts[z],pts[z+1]) or 1; t=d/e; out.append((pts[z][0]+(pts[z+1][0]-pts[z][0])*t,pts[z][1]+(pts[z+1][1]-pts[z][1])*t))
    return out
def area(p): return sum(p[i-1][0]*p[i][1]-p[i][0]*p[i-1][1] for i in range(len(p)))/2
res={}
for ch in 'BDASHOR':
    cs=sorted(flat(ch),key=lambda p:-abs(area(p)))
    out=[]
    for i,c in enumerate(cs):
        c=[(x*k,-y*k) for x,y in c]
        s=sample(c,72 if i==0 else 28)
        if (area(s)<0)==(i==0): s=s[::-1]     # outer clockwise on screen, counters the other way
        # start nearest the top left corner, so every piece turns the same way into every other
        x0=min(p[0] for p in s); y0=min(p[1] for p in s); st=min(range(len(s)),key=lambda q:(s[q][0]-x0)+(s[q][1]-y0)); s=s[st:]+s[:st]
        out.append([v for p in s for v in (round(p[0]),round(p[1]))])
    res[ch]={'w':round(f['hmtx'][cmap[ord(ch)]][0]*k),'c':out}
res[' ']={'w':round(f['hmtx'][cmap[32]][0]*k),'c':[]}
print(json.dumps(res,separators=(',',':')))
