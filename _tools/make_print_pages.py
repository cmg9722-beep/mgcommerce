# 인쇄용 틀린그림찾기 쪽(/ko/print/, /en/print/). 먼저 make_print.py 로 PDF 를 만든다.
import os, json, re, html
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import pymupdf
e=html.escape; S='https://mgcommerce.net'; I=json.load(open('_tools/print_info.json',encoding='utf-8'))
W=['w4_sled','w3_wintermarket','w1_bukchon','w2_palacejang','s6_snowvillage','w7_kimjang','w6_xmascafe']
H=['s1_palace','s1_alley','s2_restyard','s2_maru','s2_stream','s5_village']
V=['s5_observatory','s5_cafestreet','s4_market','s4_tangerine','s3_beach','s3_lighthouse','s3_harbor','s3_village','s5_tombpark']
assert sorted(W+H+V)==sorted(I),set(I)^set(W+H+V)
N=len(I)
P={'ko':{'':(f'틀린그림찾기 무료 프린트 {N}장 - 정답 포함 PDF',f'한국 풍경으로 만든 틀린그림찾기 {N}장을 A4 PDF로 무료로 받으세요. 문제 한 장, 정답 한 장입니다. 회원가입이 없습니다.','파일을 열면 첫 장이 문제, 둘째 장이 정답입니다. 문제만 나눠 주려면 인쇄할 때 1쪽만 고르세요.',W+H+V,'전체'),
 'winter':(f'겨울 틀린그림찾기 프린트 {len(W)}장 - 정답 포함 PDF','눈썰매장, 겨울 시장, 눈 온 북촌, 김장하는 날까지. 겨울 풍경 틀린그림찾기를 A4 PDF로 무료로 받으세요.','눈썰매장은 바탕이 밝아 다른 곳이 잘 보이고, 크리스마스 카페는 어두워서 조금 더 어렵습니다. 처음이라면 눈썰매장부터 해 보세요.',W,'겨울'),
 'hanok':(f'한옥·궁궐 틀린그림찾기 프린트 {len(H)}장 - 정답 포함 PDF','궁궐 마당, 한옥 골목, 대청마루를 배경으로 한 틀린그림찾기를 A4 PDF로 무료로 받으세요.','옹기, 고무신, 까치처럼 옛 풍경에 어울리는 물건이 숨어 있습니다. 찾은 물건의 이름을 함께 말해 보는 놀이로도 좋습니다.',H,'한옥·궁궐'),
 'travel':(f'한국 여행 틀린그림찾기 프린트 {len(V)}장 - 정답 포함 PDF','벚꽃 호숫길, 제주 시장, 귤밭, 해수욕장, 등대까지. 한국 여행 풍경 틀린그림찾기를 A4 PDF로 무료로 받으세요.','사람과 물건이 많은 항구와 산비탈 마을이 가장 어렵습니다. 귤밭과 해수욕장은 비교적 쉽습니다.',V,'한국 여행')},
 'en':{'':(f'{N} Free Printable Spot the Difference Puzzles with Answers (PDF)',f'{N} free spot the difference printables set in Korea: palaces, snowy villages, markets and beaches. A4 PDF, answer page included, no sign-up.','Page 1 of each file is the puzzle and page 2 is the answer key. To hand out the puzzle only, print page 1. On US Letter paper choose "Fit to page".',W+H+V,'All'),
 'winter':(f'{len(W)} Free Winter Spot the Difference Printables with Answers (PDF)','A sledding hill, a snowy Seoul alley, a winter street market and kimchi-making day. Free printable winter puzzles with answer keys.','The sledding hill has a bright background and is the easiest one to start with. The Christmas cafe is dark and a little harder.',W,'Winter'),
 'hanok':(f'{len(H)} Free Korean Palace & Hanok Spot the Difference Printables (PDF)','Palace courtyards, hanok alleys and wooden halls. Free printable puzzles of traditional Korea with answer keys.','Look for onggi clay jars, rubber shoes and magpies hidden in the scenes. They work well as a small introduction to traditional Korea.',H,'Palace & hanok'),
 'travel':(f'{len(V)} Free Korea Travel Spot the Difference Printables (PDF)','Cherry blossoms, a Jeju market, a tangerine farm, beaches and lighthouses. Free printable Korea travel puzzles with answer keys.','The harbor and the hillside village are the busiest and hardest scenes. The tangerine farm and the beach are easier.',V,'Korea travel')}}
L={'ko':dict(get='PDF 받기',n='다른 곳 {}군데 · 정답 포함',home='MG Commerce 게임',hh='/',root='틀린그림찾기 프린트',how='인쇄하는 방법',tips=['용지는 A4 세로, 배율은 「맞춤」이나 100%로 인쇄하세요.','흑백으로도 할 수 있지만 색으로 구별하는 곳이 있어 컬러 인쇄를 권합니다.'],lic='이용 안내',lict='가정, 수업, 모임에서 무료로 인쇄해 나눠 쓸 수 있습니다. 파일을 되팔거나 다른 사이트에 다시 올리는 것은 안 됩니다. 그림은 AI로 만들었고, 문제와 정답은 사람이 쓰는 게임에 들어간 것과 같은 자료입니다.',app='종이를 다 풀었다면 화면으로 이어서 해 보세요.',play='▶ 설치 없이 바로 하기',pu='/ko/play/dokkaebi/?from=print',inst='Google Play에서 받기',b='겨울 문제 한 번에 받기 (PDF {}쪽, 정답 포함)',bn='겨울',o='주제별로 보기'),
 'en':dict(get='Download PDF',n='{} differences · answers included',home='MG Commerce Games',hh='/en/',root='Printables',how='How to print',tips=['Print in portrait on A4 or US Letter with "Fit to page".','Black and white works, but some differences are easier to see in color.'],lic='Terms of use',lict='Free to print and share at home, in class or in a group. Please do not resell the files or re-upload them to other sites. The pictures were made with AI and come from our own game.',app='Finished the sheets? Keep going on screen.',play='▶ Play in your browser',pu='/play/dokkaebi/?from=print',inst='Get it on Google Play',b='Download all winter puzzles ({} pages, PDF)',o='Browse by theme')}
L['ko']['lict']='가정, 수업, 모임에서 무료로 인쇄해 나눠 쓸 수 있습니다. 파일을 되팔거나 다른 사이트에 다시 올리는 것은 안 됩니다. 그림은 AI로 만들었으며 저희 게임에 쓰는 그림입니다.'
CSS="body{word-break:keep-all;font-family:system-ui,'Malgun Gothic',sans-serif;max-width:860px;margin:0 auto;padding:20px 16px 40px;line-height:1.7;color:#111;background:#fff}a{color:#01875f}.top{font-size:14px;margin-bottom:10px}h1{font-size:25px;line-height:1.35;margin:0 0 6px}h2{font-size:19px;margin:28px 0 8px}.tabs a{display:inline-block;margin:4px 6px 4px 0;padding:8px 14px;border-radius:20px;border:1px solid #c9d8d2;text-decoration:none;font-weight:600}.tabs a.on{background:#01875f;color:#fff}.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}.c{border:1px solid #e2e2e2;border-radius:12px;overflow:hidden}.c img{width:100%;height:auto;display:block}.c div{padding:10px 12px 14px}.c h3{font-size:17px;margin:0}.c p{margin:2px 0 8px;color:#555;font-size:14px}.btn{display:inline-block;background:#01875f;color:#fff!important;text-decoration:none;padding:10px 16px;border-radius:10px;font-weight:700}.app{background:#f3f7f5;border-radius:14px;padding:16px;margin:26px 0}.app .btn{margin:8px 8px 0 0}small{color:#666}"
for lg in P:
    D=pymupdf.open()
    for k in W: D.insert_pdf(pymupdf.open(f'img/print/{lg}/{k}.pdf'))
    D.save(f'img/print/{lg}/winter_all.pdf',garbage=4,deflate=True); bp=len(D); D.close(); t=L[lg]
    for key,(T,desc,tip,ks,nm) in P[lg].items():
        path=f'{lg}/print'+(f'/{key}' if key else ''); u=f'{S}/{path}/'; os.makedirs(path,exist_ok=True)
        cards=''.join(f'<div class="c"><a href="/img/print/{lg}/{k}.pdf"><img src="/img/print/th/{k}.webp" width="640" height="240" alt="{e(I[k][lg])} {"틀린그림찾기" if lg=="ko" else "spot the difference puzzle"}"{" loading=lazy" if i>3 else ""}></a><div><h3>{e(I[k][lg])}</h3><p>{t["n"].format(I[k]["n"])}</p><a class="btn" href="/img/print/{lg}/{k}.pdf">{t["get"]}</a></div></div>' for i,k in enumerate(ks))
        tabs=''.join(f'<a href="/{lg}/print/{q+"/" if q else ""}"{" class=on" if q==key else ""}>{e(v[4])}</a>' for q,v in P[lg].items())
        ref=f'https://play.google.com/store/apps/details?id=com.mgcommerce.dokkaebi&amp;referrer=utm_source%3Dmgcommerce_web%26utm_medium%3Dprint%26utm_campaign%3Ddokkaebi_print_{lg}'
        ld={"@context":"https://schema.org","@type":"CollectionPage","name":T,"description":desc,"url":u,"inLanguage":lg,"isAccessibleForFree":True,"publisher":{"@type":"Organization","name":"MG Commerce","url":S+"/"}}
        alt=''.join(f'<link rel="alternate" hreflang="{x}" href="{S}/{x}/print/{key+"/" if key else ""}">' for x in P)
        bundle=f'<p><a class="btn" style="background:#1f2937" href="/img/print/{lg}/winter_all.pdf">{t["b"].format(bp)}</a></p>' if key=='winter' else ''
        crumb=f'<a href="{t["hh"]}">{t["home"]}</a> › '+(f'<a href="/{lg}/print/">{t["root"]}</a> › {e(nm)}' if key else t['root'])
        open(path+'/index.html','w',encoding='utf-8',newline='\n').write(f'''<!doctype html>
<html lang="{lg}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(T)}</title><meta name="description" content="{e(desc)}"><link rel="canonical" href="{u}">{alt}
<meta property="og:type" content="website"><meta property="og:url" content="{u}"><meta property="og:title" content="{e(T)}"><meta property="og:description" content="{e(desc)}"><meta property="og:image" content="{S}/img/print/th/{ks[0]}.webp"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{json.dumps(ld,ensure_ascii=False)}</script><style>{CSS}</style></head><body>
<div class="top">{crumb}</div><h1>{e(T)}</h1><p>{e(desc)}</p><p>{e(tip)}</p><div class="tabs" aria-label="{t["o"]}">{tabs}</div>{bundle}
<div class="g" style="margin-top:14px">{cards}</div>
<div class="app"><b>{t["app"]}</b><br><a class="btn" href="{t["pu"]}">{t["play"]}</a><a class="btn" style="background:#1f2937" href="{ref}">{t["inst"]}</a></div>
<h2>{t["how"]}</h2><ul>{"".join(f"<li>{e(x)}</li>" for x in t["tips"])}</ul><h2>{t["lic"]}</h2><p>{e(t["lict"])}</p>
<p><small>앰지커머스(MG Commerce) · <a href="mailto:contact@mgcommerce.net">contact@mgcommerce.net</a></small></p></body></html>
''')
def edit(f,fn):
    s=open(f,encoding='utf-8',newline='').read(); n=fn(s)
    if n!=s: open(f,'w',encoding='utf-8',newline='').write(n); print('고침',f)
def sm(s):
    for lg in P:
        for k in P[lg]:
            u=f'{S}/{lg}/print/'+(k+'/' if k else '')
            if f'<loc>{u}<' not in s: s=s.replace('</urlset>',f'  <url><loc>{u}</loc><lastmod>2026-12-31</lastmod></url>\n</urlset>')
    return s
edit('sitemap.xml',sm)
JS="<script>if(/from=print/.test(location.search))document.querySelectorAll('a[href*=\"referrer=\"]').forEach(function(a){a.href=a.href.replace(/utm_medium%3D[^%&]*/,'utm_medium%3Dprint_qr')})</script>"
def add(link,anchor): return lambda s: s if '/print/' in s else (s.replace('</body>',(JS if 'dokkaebi' in anchor else '')+'</body>',1).replace('<h2>',link+'<h2>',1))
KO='<p><a href="/ko/print/">🖨 종이로 하고 싶다면: 틀린그림찾기 무료 프린트 22장 (정답 포함)</a></p>'; EN='<p><a href="/en/print/">🖨 Prefer paper? 22 free printable puzzles with answers</a></p>'
edit('ko/play/dokkaebi/index.html',add(KO,'dokkaebi')); edit('play/dokkaebi/index.html',add(EN,'dokkaebi'))
def foot(link): return lambda s: s if '/print/' in s else s.replace('</body>',link+'</body>',1)
for f,l in (('games/dokkaebi/index.html',KO),('index.html',KO),('en/index.html',EN),('ko/play/index.html',KO)): edit(f,foot(l))
