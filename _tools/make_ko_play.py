# 261230 홍보팀: 한국어 「설치 없이 바로 하기」 쪽 /ko/play/<slug>/ + 모음 /ko/play/
# 게임 판은 /play/<slug>/game/ 를 그대로 띄운다(브라우저 언어가 한국어면 한국어로 나옴).
import os, re, json, html, sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
S = 'https://mgcommerce.net'; e = html.escape
G = [
 ('dokkaebi', '도깨비 여행', '틀린그림찾기 무료 게임 - 설치 없이 바로 하기', '틀린그림찾기', 'l',
  '설치도 회원가입도 없이 브라우저에서 바로 하는 무료 틀린그림찾기입니다. 두 그림에서 다른 곳 다섯 군데를 찾아 보세요.',
  '장난꾸러기 도깨비가 전국 여행 사진에 몰래 장난을 쳐 놓았습니다. 서울 궁궐, 전주 한옥, 부산 바다, 제주 귤밭, 경주를 돌며 바뀐 곳 다섯 군데를 찾아 되돌려 놓으세요.',
  ['두 그림 중 어느 쪽이든 다른 곳을 누르면 됩니다.', '틀린 곳을 누르면 3초가 줄어듭니다.', '막히면 돋보기를 쓰세요. 음악과 효과음은 설정에서 끌 수 있습니다.'],
  '틀린그림찾기, 틀린그림찾기 무료, 틀린그림찾기 온라인, 다른그림찾기, 숨은그림찾기, 설치 없는 게임'),
 ('cheonki', '천기누설', '사주 오행 매치3 퍼즐 RPG - 설치 없이 바로 하기', '사주 오행 퍼즐', 'p',
  '태어난 해로 정해지는 나의 오행으로 요괴를 봉인하는 무료 매치3 퍼즐 RPG입니다. 설치와 회원가입 없이 브라우저에서 바로 시작합니다.',
  '같은 색 타일 셋을 맞춰 구미호, 저승사자, 청룡, 백호 같은 한국 설화 속 요괴와 신수를 봉인하세요. 보스마다 약한 오행이 달라서 어떤 색을 노릴지 고르는 재미가 있습니다.',
  ['타일을 옆 칸으로 끌어 자리를 바꿉니다.', '같은 색 셋 이상을 맞추면 보스를 공격합니다.', '게이지가 차면 필살기를 쓸 수 있습니다. 소리는 오른쪽 위에서 끕니다.'],
  '매치3 게임, 퍼즐 RPG, 사주 게임, 오행 게임, 3매치 퍼즐, 웹게임, 설치 없는 게임'),
 ('donggeul', '동글분식', '한국 음식 만들기 게임 - 설치 없이 바로 하기', '한식 합치기', 'p',
  '떨어뜨리고 합쳐서 떡볶이와 비빔밥을 만드는 무료 한국 음식 합치기 게임입니다. 설치와 회원가입 없이 브라우저에서 바로 할 수 있습니다.',
  '같은 음식 둘이 닿으면 한 단계 큰 음식이 됩니다. 꼬마김밥, 호떡, 떡볶이, 비빔밥을 차례로 만들며 할머니의 분식집을 다시 열어 보세요.',
  ['화면을 누르면 음식이 떨어집니다. 끌어서 자리를 맞춘 뒤 놓아도 됩니다.', '키보드는 좌우 화살표로 옮기고 스페이스로 떨어뜨립니다.', '손님이 주문한 음식을 만들면 성공입니다.'],
  '합치기 게임, 머지 게임, 과일 합치기, 음식 게임, 떡볶이 게임, 웹게임, 설치 없는 게임'),
 ('ssireum', '로봇씨름', '로봇 씨름 게임 - 설치 없이 바로 하기', '로봇 씨름', 'p',
  '버튼 셋으로 로봇을 모래판에 넘어뜨리는 무료 씨름 게임입니다. 설치와 회원가입 없이 브라우저에서 바로 한 판 하세요.',
  '무릎 위 몸이 모래에 먼저 닿으면 지는 한국 씨름, 이번에는 로봇이 샅바를 잡았습니다. 버티고, 밀고, 상대가 흔들릴 때 기술을 거세요.',
  ['왼쪽 버티기, 가운데 기술, 오른쪽 밀기 버튼을 씁니다.', '밀어서 중심을 흔들고, 기술 버튼이 빛날 때 누르면 넘어갑니다.', '키보드는 A 버티기, S 기술, D 밀기입니다.'],
  '씨름 게임, 로봇 게임, 로봇 싸움 게임, 대전 게임, 웹게임, 설치 없는 게임'),
 ('fusionace', 'FUSION ACE', '비행기 슈팅 게임 - 설치 없이 바로 하기', '비행기 슈팅', 'p',
  '보스를 잡으면 전투기가 합체해 진화하는 무료 비행기 슈팅 게임입니다. 설치와 회원가입 없이 브라우저에서 바로 할 수 있습니다.',
  '보스를 쓰러뜨리면 하늘에서 합체기가 내려옵니다. 받아 내는 순간 전투기가 한 단계 진화합니다. 옛날 오락실 비행기 게임을 좋아했다면 한 판 해 보세요.',
  ['마우스나 손가락으로 끌어 움직입니다. 사격은 자동입니다.', '키보드는 화살표나 WASD로 움직입니다.', '위험할 때 폭탄 버튼이나 스페이스를 누르세요.'],
  '비행기 게임, 슈팅 게임, 오락실 비행기 게임, 탄막 게임, 웹게임, 설치 없는 게임'),
 ('jeongsi', '정시 퇴근', '직장인 칼퇴 서바이벌 게임 - 설치 없이 바로 하기', '칼퇴 서바이벌', 'p',
  '9시에 출근해 6시 정문까지 뚫고 나가는 무료 직장인 서바이벌 게임입니다. 설치와 회원가입 없이 브라우저에서 바로 할 수 있습니다.',
  '움직이기만 하면 공격은 저절로 나갑니다. 붙잡으려는 사람들을 피하고 카드를 골라 강해지면서 오늘은 꼭 6시에 나가세요.',
  ['손가락이나 마우스로 끌어 움직입니다. 키보드는 WASD나 화살표입니다.', '레벨이 오르면 카드 한 장을 고릅니다.', '소리는 오른쪽 위 버튼으로 끕니다.'],
  '직장인 게임, 서바이벌 게임, 뱀서류, 칼퇴 게임, 웹게임, 설치 없는 게임'),
]
# 웹판은 포털 심사용이라 처음 언어가 영어로 고정돼 있다. 게임이 저장값을 먼저 읽으므로, 한국어 쪽에서 처음 시작할 때 한 번만 한국어를 넣는다(이후 손님이 바꾼 언어는 존중).
def one(k): return f"try{{if(!localStorage.getItem('mgko_{k}')){{localStorage.setItem('{k}','ko');localStorage.setItem('mgko_{k}','1');}}}}catch(e){{}}"
def obj(k): return f"try{{if(!localStorage.getItem('mgko_{k}')){{var o=JSON.parse(localStorage.getItem('{k}')||'{{}}')||{{}};o.lang='ko';localStorage.setItem('{k}',JSON.stringify(o));localStorage.setItem('mgko_{k}','1');}}}}catch(e){{}}"
KOSET = dict(cheonki=one('cheonki.lang'), jeongsi=one('jeongsi.lang'), fusionace=one('fusionace.lang'), dokkaebi=obj('sd6_save_v1'), donggeul=obj('donggeul.v1'), ssireum=obj('robotssireum_v1'))
def play(slug, med): return f'https://play.google.com/store/apps/details?id=com.mgcommerce.{"robotssireum" if slug=="ssireum" else slug}&amp;referrer=utm_source%3Dmgcommerce_web%26utm_medium%3D{med}%26utm_campaign%3D{slug}_koplay'
CSS = re.search(r'<style>(.*?)</style>', open('play/dokkaebi/index.html', encoding='utf-8').read(), re.S).group(1).replace("font-family:system-ui", "word-break:keep-all;font-family:system-ui,'Malgun Gothic'") + '.after{background:#fff;border:1px solid #e6e2d8;border-radius:14px;padding:14px 16px;margin:14px 0}@media(max-width:640px) and (orientation:portrait){.frame.l{aspect-ratio:9/16;height:min(82vh,880px);width:auto;max-width:100%}}'
def page(path, title, desc, kw, img, ld, body, en):
    os.makedirs(path, exist_ok=True); u = f'{S}/{path}/'
    open(path + '/index.html', 'w', encoding='utf-8', newline='\n').write(f'''<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title><meta name="description" content="{e(desc)}"><meta name="keywords" content="{e(kw)}">
<link rel="canonical" href="{u}">{en}
<meta property="og:type" content="website"><meta property="og:url" content="{u}"><meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}"><meta property="og:image" content="{S}{img}"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script><style>{CSS}</style></head><body>{body}</body></html>
''')
FOOT = '<p><small>앰지커머스(MG Commerce) · 문의 <a href="mailto:contact@mgcommerce.net">contact@mgcommerce.net</a> · <a href="/">게임 전체 보기</a></small></p>'
for slug, name, h1, short, ratio, desc, story, how, kw in G:
    others = ''.join(f'<div class="card"><a href="/ko/play/{g[0]}/"><img src="/play/{g[0]}/cover.webp" alt="{e(g[1])}" loading="lazy"></a><div><h3><a href="/ko/play/{g[0]}/">{e(g[1])}</a></h3><p>{e(g[3])}</p></div></div>' for g in G if g[0] != slug)
    ld = {"@context": "https://schema.org", "@type": "VideoGame", "name": name, "description": desc, "url": f"{S}/ko/play/{slug}/", "inLanguage": "ko", "gamePlatform": ["Web browser", "Android"], "image": f"{S}/play/{slug}/cover.jpg", "applicationCategory": "Game", "operatingSystem": "Android, Web", "offers": {"@type": "Offer", "price": "0", "priceCurrency": "KRW"}, "publisher": {"@type": "Organization", "name": "MG Commerce", "url": S + "/"}}
    body = f'''
<div class="top"><a href="/">MG Commerce 게임</a> › <a href="/ko/play/">설치 없이 하기</a> › {e(name)}</div>
<h1>{e(h1)}</h1><div class="genre">{e(name)} · 무료 · 회원가입 없음</div>
<div class="stage" id="play"><div class="frame {ratio}" id="fr" style="background-image:url(/play/{slug}/cover.webp)"><button class="start" id="st" type="button"><b>▶ 바로 시작</b><span>무료 · 설치 없음 · 웹판은 광고 없음</span></button></div></div>
<div class="tools"><button type="button" id="fs" style="color:#333">전체 화면으로 하기</button> <span style="color:#666">진행 내용은 이 브라우저에 저장됩니다.</span></div>
<div class="after"><b>재미있었다면 폰에서 이어 즐겨 보세요.</b><br>안드로이드 앱도 무료입니다.<br><a class="btn" href="{play(slug,'koplay')}">Google Play에서 받기</a> <a href="/games/{slug}/">게임 소개 보기</a></div>
<h2>어떤 게임인가요?</h2><p>{e(story)}</p>
<h2>하는 방법</h2><ul>{''.join(f'<li>{e(x)}</li>' for x in how)}</ul>
<h2>설치 없이 할 수 있는 다른 게임</h2><div class="grid">{others}</div>{FOOT}
<script>var fr=document.getElementById('fr');document.getElementById('st').onclick=function(){{{KOSET[slug]}fr.innerHTML='<iframe src="/play/{slug}/game/index.html" allow="autoplay; fullscreen; gamepad" allowfullscreen title="{e(name)}"></iframe>';fr.querySelector('iframe').focus();}};
document.getElementById('fs').onclick=function(){{if(!fr.querySelector('iframe'))document.getElementById('st').click();(fr.requestFullscreen||fr.webkitRequestFullscreen||function(){{}}).call(fr);}};</script>'''
    alt = f'<link rel="alternate" hreflang="ko" href="{S}/ko/play/{slug}/"><link rel="alternate" hreflang="en" href="{S}/play/{slug}/">'
    page(f'ko/play/{slug}', f'{h1} | {name}', desc, kw, f'/play/{slug}/cover.jpg', ld, body, alt)
    # 기존 쪽 연결: 영어 쪽의 한국어 짝, 소개 쪽의 「바로 해 보기」 단추
    f = f'play/{slug}/index.html'; s = open(f, encoding='utf-8', newline='').read()
    s = s.replace(f'hreflang="ko" href="{S}/games/{slug}/"', f'hreflang="ko" href="{S}/ko/play/{slug}/"').replace(f'<a href="/games/{slug}/">한국어</a>', f'<a href="/ko/play/{slug}/">한국어</a>')
    open(f, 'w', encoding='utf-8', newline='').write(s)
    f = f'games/{slug}/index.html'; s = open(f, encoding='utf-8', newline='').read()
    s = s.replace(f'href="/play/{slug}/">▶', f'href="/ko/play/{slug}/">▶'); s = re.sub(r'<link rel="alternate" hreflang="[a-z]+" [^>]*>\r?\n', '', s)
    open(f, 'w', encoding='utf-8', newline='').write(s)
cards = ''.join(f'<div class="card"><a href="/ko/play/{g[0]}/"><img src="/play/{g[0]}/cover.webp" alt="{e(g[1])}"></a><div><h3><a href="/ko/play/{g[0]}/">{e(g[1])}</a></h3><p>{e(g[5].split(". ")[0].rstrip("."))}.</p><a class="btn" href="/ko/play/{g[0]}/">▶ 바로 하기</a></div></div>' for g in G)
T = '설치 없이 바로 하는 무료 웹게임 6종 - 회원가입 없음'; D = '틀린그림찾기, 매치3 퍼즐, 합치기, 로봇 씨름, 비행기 슈팅, 칼퇴 서바이벌을 브라우저에서 바로 즐기세요. 설치도 회원가입도 필요 없습니다.'
ld = {"@context": "https://schema.org", "@type": "ItemList", "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": g[1], "url": f"{S}/ko/play/{g[0]}/"} for i, g in enumerate(G)]}
page('ko/play', T, D, '무료 웹게임, 설치 없는 게임, 회원가입 없는 게임, 틀린그림찾기, 심심할 때 하는 게임', '/play/dokkaebi/cover.jpg', ld,
     f'<div class="top"><a href="/">MG Commerce 게임</a> › 설치 없이 하기</div><h1>설치 없이 바로 하는 무료 게임</h1><p>{D}</p><div class="grid">{cards}</div><p><a href="/test/">나는 어떤 영웅일까? 1분 성격 테스트</a> · <a href="/unse/">2027년 무료 신년운세</a></p>{FOOT}', '')
s = open('sitemap.xml', encoding='utf-8', newline='').read()
for p in ['ko/play'] + [f'ko/play/{g[0]}' for g in G]:
    if f'{S}/{p}/<' not in s: s = s.replace('</urlset>', f'  <url><loc>{S}/{p}/</loc><lastmod>2026-12-30</lastmod></url>\n</urlset>')
open('sitemap.xml', 'w', encoding='utf-8', newline='').write(s)
f = 'index.html'; s = open(f, encoding='utf-8', newline='').read()
if '/ko/play/' not in s:
    a = '<p>짧게 한 판, 시원하게 끝나는 게임을 만듭니다. 모두 무료, 회원가입 없이 바로 시작합니다.</p>'; assert s.count(a) == 1
    s = s.replace(a, a + '\n<p><a href="/ko/play/" style="display:block;background:#1f2937;color:#fff;border-radius:14px;padding:14px 16px;text-align:center;text-decoration:none;font-weight:700">▶ 설치 없이 지금 바로 하기 (6종)</a></p>')
open(f, 'w', encoding='utf-8', newline='').write(s)
