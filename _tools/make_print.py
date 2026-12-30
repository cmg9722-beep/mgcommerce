# 틀린그림찾기 A4 인쇄 자료(문제+정답 PDF, 미리보기) 만들기. 쪽은 make_print_pages.py
import os, json, io, sys, random
from PIL import Image, ImageDraw, ImageChops, ImageStat
import pymupdf, qrcode
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
G='play/dokkaebi/game/'
src=open(G+'scenes_meta.js',encoding='utf-8').read(); META=json.JSONDecoder().raw_decode(src[src.index('{'):])[0]
META['s5_observatory']=dict(ko='벚꽃 호숫길',en='Cherry blossom lakeside')
META.update({k:dict(ko=a,en=b) for k,a,b in [('w1_bukchon','눈 온 북촌','Snowy Bukchon'),('w2_palacejang','눈 내린 궁궐 장독대','Palace jars in snow'),('w3_wintermarket','겨울 시장','Winter market'),('w4_sled','눈썰매장','Sledding hill'),('w5_xmasstreet','크리스마스 거리','Christmas street'),('w6_xmascafe','크리스마스 카페','Christmas cafe'),('w7_kimjang','김장하는 날','Kimchi-making day'),('w8_sunrise','새해 해돋이','New Year sunrise')]})
F='C:/Windows/Fonts/malgun.ttf'; FB='C:/Windows/Fonts/malgunbd.ttf'
SKIP={'s1_pond','s1_gate','s1_stonewall','s2_hanbok','s2_village','s4_haenyeo'}  # 어색한 장면
BAN=json.load(open('_tools/print_ban.json',encoding='utf-8')) if os.path.exists('_tools/print_ban.json') else {}
def build(k,n=7):
    d=G+'levels/'+k+'/'; L=json.load(open(d+'level.json',encoding='utf-8'))
    base=Image.open(d+L['base']).convert('RGB'); W,H=base.size; c=[]
    for x in L['diffs']:
        if x['id'] in BAN.get(k,[]): continue
        p=Image.open(d+x['patch']).convert('RGBA'); im=base.copy(); im.paste(p,tuple(x['at']),p)
        hx,hy,hw,hh=x['hit']; box=(max(0,hx),max(0,hy),min(W,hx+hw),min(H,hy+hh))
        g=ImageStat.Stat(ImageChops.difference(base.crop(box),im.crop(box)).convert('L')).mean[0]
        c.append((g*(hw*hh)**.5,x,p))
    c.sort(key=lambda t:-t[0]); pick=[]
    for s,x,p in c:
        a=x['hit']; cx,cy=a[0]+a[2]/2,a[1]+a[3]/2
        if s<350: continue
        if all(((cx-b[0]-b[2]/2)**2+(cy-b[1]-b[3]/2)**2)**.5>max(130,max(a[2],a[3])/2+max(b[2],b[3])/2+36) for b in [y['hit'] for _,y,_ in pick]): pick.append((s,x,p))
        if len(pick)==n: break
    im=base.copy()
    for _,x,p in pick: im.paste(p,tuple(x['at']),p)
    ans=im.copy(); dr=ImageDraw.Draw(ans)
    for i,(_,x,_p) in enumerate(pick):
        a=x['hit']; r=max(a[2],a[3])/2+16; cx,cy=a[0]+a[2]/2,a[1]+a[3]/2
        dr.ellipse((cx-r,cy-r,cx+r,cy+r),outline=(255,255,255),width=12); dr.ellipse((cx-r+3,cy-r+3,cx+r-3,cy+r-3),outline=(225,30,40),width=7)
    return base,im,ans,[x['id'] for _,x,_ in pick]
def jpg(i,q=84):
    b=io.BytesIO(); i.save(b,'JPEG',quality=q,optimize=True); return b.getvalue()
def qr(u):
    b=io.BytesIO(); qrcode.make(u,box_size=6,border=1).save(b,'PNG'); return b.getvalue()
mm=72/25.4
T={'ko':dict(t='틀린그림찾기 · {}',s='위와 아래 그림에서 다른 곳 {}군데를 찾아 아래 그림에 동그라미 하세요.',a='정답 · {}',nm='이름',f='무료 인쇄 자료 · mgcommerce.net/ko/print',q='더 많은 문제를 휴대폰으로',u='https://mgcommerce.net/ko/play/dokkaebi/?from=print'),
   'en':dict(t='Spot the Difference · {}',s='Find {} differences and circle them on the lower picture.',a='Answers · {}',nm='Name',f='Free printable · mgcommerce.net/en/print',q='More puzzles on your phone',u='https://mgcommerce.net/play/dokkaebi/?from=print')}
def pdf(k,lang,base,im,ans,n):
    t=T[lang]; name=META[k][lang]; D=pymupdf.open(); w,h=595.3,841.9; iw=166*mm; ih=iw*.75; x=(w-iw)/2
    Q=qr(t['u']); jb,ji,ja=jpg(base),jpg(im),jpg(ans)
    def txt(p,pos,s,sz,b=False,col=(.1,.1,.1)): p.insert_text(pos,s,fontsize=sz,fontname='B' if b else 'R',fontfile=FB if b else F,color=col)
    p=D.new_page(width=w,height=h)
    txt(p,(x,44),t['t'].format(name),19,True); txt(p,(x,62),t['s'].format(n),10.5)
    txt(p,(x+iw-130,44),t['nm']+' ____________',11)
    y=70; p.insert_image(pymupdf.Rect(x,y,x+iw,y+ih),stream=jb); y2=y+ih+8; p.insert_image(pymupdf.Rect(x,y2,x+iw,y2+ih),stream=ji)
    fy=y2+ih+8
    def foot(p,fy):
        p.insert_image(pymupdf.Rect(x+iw-38,fy,x+iw,fy+38),stream=Q); txt(p,(x+iw-38-150,fy+22),t['q'],9.5); txt(p,(x,fy+22),t['f'],9.5,col=(.35,.35,.35))
    foot(p,fy)
    p=D.new_page(width=w,height=h); txt(p,(x,44),t['a'].format(name),19,True); p.insert_image(pymupdf.Rect(x,70,x+iw,70+ih),stream=ja); foot(p,70+ih+8)
    D.set_metadata(dict(title=t['t'].format(name),author='MG Commerce')); D.subset_fonts()
    out=f'img/print/{lang}/{k}.pdf'; os.makedirs(os.path.dirname(out),exist_ok=True); D.save(out,garbage=4,deflate=True); return out
if __name__=='__main__':
    ALL=sys.argv[1:] in ([],['0/2'],['1/2']); ks=[a for a in sys.argv[1:] if '/' not in a] or [k for k in sorted(os.listdir(G+'levels')) if os.path.isdir(G+'levels/'+k) and k not in SKIP]; info={}
    part=sys.argv[1] if ALL and len(sys.argv)>1 else ''
    if part: ks=ks[int(part[0])::2]
    os.makedirs('img/print/th',exist_ok=True)
    for k in ks:
        b,i,a,ids=build(k); print(k,len(ids),ids)
        if len(ids)<5: print('  적음, 제외'); continue
        for l in T: o=pdf(k,l,b,i,a,len(ids))
        s=Image.new('RGB',(640,240),'white'); s.paste(b.resize((316,237)),(0,1)); s.paste(i.resize((316,237)),(324,1)); s.save(f'img/print/th/{k}.webp',quality=78)
        info[k]=dict(n=len(ids),ko=META[k]['ko'],en=META[k]['en'],kb=os.path.getsize(o)//1024)
        if os.environ.get('CHK'): c=Image.new('RGB',(1280*2,960)); c.paste(b,(0,0)); c.paste(a,(1280,0)); c.resize((1600,600)).save(os.environ['CHK']+f'/{k}.jpg',quality=82)
    if ALL: json.dump(info,open('_tools/print_info%s.json'%part[:1],'w',encoding='utf-8'),ensure_ascii=False,indent=0)
