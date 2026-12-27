# Natural Earth 110m land (dominio público) → un path SVG equirectangular, viewBox 0 0 1000 400 (lat 84..-60)
import json,sys
g=json.load(open(sys.argv[1]));W=1000;LT=84;LB=-60;H=round(W*(LT-LB)/360)
def px(c): return (round((c[0]+180)/360*W), min(round((LT-c[1])/(LT-LB)*H),H+6))
d='';n=0
for f in g['features']:
    geo=f['geometry'];polys=[geo['coordinates']] if geo['type']=='Polygon' else geo['coordinates']
    for p in polys:
        r=p[0]
        if max(c[1] for c in r)<LB: continue
        pts=[]
        for c in r:
            q=px(c)
            if not pts or pts[-1]!=q: pts.append(q)
        if len(pts)<4: continue
        xs=[a for a,b in pts];ys=[b for a,b in pts]
        if (max(xs)-min(xs))*(max(ys)-min(ys))<14: continue
        s='M%d %d'%pts[0];pv=pts[0]
        for q in pts[1:]:
            s+='l%d %d'%(q[0]-pv[0],q[1]-pv[1]);pv=q
        d+=s+'z';n+=1
print(W,H,n,len(d));open(sys.argv[2],'w').write(d)
