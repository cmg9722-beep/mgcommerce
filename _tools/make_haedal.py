# 261230 해와 달의 전장 「곧 출시」 소개 페이지(ko /games/haedal/, en /en/haedal/). 공개되면 LIVE=True 로 바꾸고 다시 실행
import os, json, html, sys
LIVE = False
YT = {'ko': '3Gct5m9-dpA', 'en': '3Gct5m9-dpA', 'ja': '3Gct5m9-dpA'}   # 유튜브 영상 번호(올린 뒤 넣음)
S = 'https://mgcommerce.net'; e = html.escape
T = dict(
 ko=dict(path='games/haedal', title='해와 달의 전장 — 3분 진영 액션 게임', name='해와 달의 전장', lang='ko',
  desc='해솔과 달그림, 두 진영의 3분 전쟁. 여섯 영웅 중 하나를 골라 수호신을 더 많이 때린 쪽이 이기는 3D 액션 게임입니다. 구글 플레이 곧 출시.',
  tag='해가 뜨면 해솔이, 달이 뜨면 달그림이 강해진다', q='당신은 어느 편에 서겠습니까?', soon='구글 플레이 곧 출시', get='Google Play에서 무료로 받기', watch='유튜브에서 예고편 보기',
  pts=[('한 판 약 3분','3대3부터 6대6까지. 상대와 동료는 AI가 맡아 기다림 없이 바로 시작합니다.'),('더 때린 쪽이 이긴다','탑의 수호자를 넘고 꼭대기에서 해달 수호신과 결전. 막판까지 역전이 열려 있습니다.'),('여섯 직업, 두 진영','검사·수호기사·그림자·사냥꾼·술사·무녀. 진영마다 모습과 이야기가 다릅니다.'),('강화할수록 빛난다','빛나는 무기, 날개·망토·말·오라. 충전 상품은 외형과 편의용이고 능력치는 팔지 않습니다.')],
  shots='게임 화면', foot='안드로이드 · 무료(광고와 인앱 구매 있음) · 한국어·영어·일본어', priv='개인정보처리방침', home='MG Commerce 게임', homeu='/', other=('English','/en/haedal/')),
 en=dict(path='en/haedal', title='Sun & Moon Battlefield — 3-minute faction action game', name='Sun & Moon Battlefield', lang='en',
  desc='Two factions, three-minute wars. Pick one of six heroes and out-damage your rivals on the Guardian in this 3D action game. Coming soon to Google Play.',
  tag='Sunrise empowers Haesol. Moonrise empowers Dalgrim.', q='Which side will you fight for?', soon='Coming soon to Google Play', get='Get it free on Google Play', watch='Watch the trailer on YouTube',
  pts=[('About 3 minutes a match','From 3v3 to 6v6. Teammates and opponents are AI, so you start right away.'),('Hit harder to win','Get past the Tower Keepers and face the Sun-Moon Guardian. The last moment can still turn it.'),('Six classes, two factions','Swordsman, Warden, Shadow, Hunter, Sorcerer, Priestess. Each faction has its own look and story.'),('Gear that glows','Enhanced weapons, wings, capes, mounts and auras. Paid items are cosmetic or for convenience. We do not sell stats.')],
  shots='Screenshots', foot='Android · Free (contains ads and in-app purchases) · English, Korean, Japanese', priv='Privacy policy', home='MG Commerce Games', homeu='/en/', other=('한국어','/games/haedal/')),
 ja=dict(path='ja/haedal', title='日と月の戦場 — 3分で決着、陣営アクションゲーム', name='日と月の戦場', lang='ja',
  desc='ヘソルとダルグリム、二つの陣営の3分間の戦い。6人の英雄から1人を選び、守護神により多くのダメージを与えた陣営が勝つ3Dアクションゲーム。Google Playで近日公開。',
  tag='日が昇ればヘソルが、月が昇ればダルグリムが強くなる', q='あなたはどちらの陣営で戦いますか?', soon='Google Playで近日公開', get='Google Playで無料ダウンロード', watch='YouTubeで予告編を見る',
  pts=[('1戦およそ3分','3対3から6対6まで。仲間も相手もAIなので、待たずにすぐ始められます。'),('より多く攻めた側の勝ち','塔の守護者を倒し、頂上で日月の守護神と決戦。最後まで逆転を狙えます。'),('6つの職業、2つの陣営','剣士、守護騎士、影、狩人、術士、巫女。陣営ごとに姿と物語が異なります。'),('強化するほど輝く','武器と鎧、翼、マント、馬、オーラ。有料アイテムは見た目と便利機能だけで、能力値は販売しません。')],
  shots='ゲーム画面', foot='Android · 無料(広告とアプリ内課金あり) · 日本語・韓国語・英語対応', priv='プライバシーポリシー', home='1分性格診断', homeu='/ja/test/', other=('English','/en/haedal/')))
CSS = """*{box-sizing:border-box}body{margin:0;font-family:system-ui,'Malgun Gothic',sans-serif;background:#0b0d1c;color:#eef0fa;line-height:1.7;word-break:keep-all}:lang(ja){font-family:'Hiragino Sans','Yu Gothic','Noto Sans JP',Meiryo,sans-serif;word-break:normal;line-break:strict}a{color:#ffd277}
.top{display:flex;justify-content:space-between;padding:12px 18px;font-size:14px}
.hero{position:relative;min-height:min(86vh,760px);display:flex;align-items:flex-end;justify-content:center;overflow:hidden;background:#0b0d1c url(/img/haedal/key.webp) center/cover}
.hero video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.hero:after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(11,13,28,.15) 35%,rgba(11,13,28,.96) 96%),linear-gradient(90deg,rgba(190,95,10,.28),transparent 45%,transparent 55%,rgba(30,80,190,.3))}
.in{position:relative;z-index:1;text-align:center;padding:24px 18px 40px;max-width:820px}
h1{font-size:clamp(38px,9vw,84px);line-height:1.1;margin:0;font-weight:900;color:#ffc54d;text-shadow:0 3px 22px #000}
.tag{font-size:clamp(16px,2.6vw,22px);margin:12px 0 0;text-shadow:0 2px 8px #000}.q{font-weight:700;margin:2px 0 18px;text-shadow:0 2px 8px #000}
.btn{display:inline-block;padding:13px 26px;border-radius:12px;background:#ffc54d;color:#22140a;font-weight:800;text-decoration:none;margin:4px}.btn.b{background:#263a7d;color:#fff}
main{max-width:1040px;margin:0 auto;padding:10px 18px 50px}.pts{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:26px;margin:26px 0 40px}
.pts h2{font-size:20px;margin:0 0 4px;color:#ffd277}.pts p{margin:0;color:#c9cee6;font-size:15px}
h3{font-size:22px;margin:0 0 12px}.sh{display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:12px}.sh img{width:100%;height:auto;border-radius:10px;display:block}
footer{color:#9aa1c4;font-size:14px;margin-top:34px}@media (prefers-reduced-motion:reduce){.hero video{display:none}}"""
play = 'https://play.google.com/store/apps/details?id=com.mgcommerce.haedal&referrer=utm_source%3Dmgcommerce_web%26utm_medium%3Dweb%26utm_campaign%3Dhaedal_2612'
for k, t in T.items():
    u = f'{S}/{t["path"]}/'; ld = {"@context":"https://schema.org","@type":"VideoGame","name":t['name'],"description":t['desc'],"url":u,"image":f'{S}/img/haedal/key.webp',"gamePlatform":"Android","operatingSystem":"ANDROID","applicationCategory":"GameApplication","inLanguage":["ko","en","ja"],"publisher":{"@type":"Organization","name":"MG Commerce(앰지커머스)","url":S+'/'}}
    cta = f'<a class="btn" href="{e(play)}">{t["get"]}</a>' if LIVE else f'<span class="btn">{t["soon"]}</span>'
    if YT[k]: cta += f'<a class="btn b" href="https://www.youtube.com/watch?v={YT[k]}">▶ {t["watch"]}</a>'
    cta += {'ko':'<a class="btn b" href="/test/">나는 어떤 직업? 1분 테스트</a>','en':'<a class="btn b" href="/en/test/">Which hero are you? Take the quiz</a>','ja':'<a class="btn b" href="/ja/test/">あなたはどの英雄?1分性格診断</a>'}[k]
    order = (1,3,2,4,7,8)
    h = f'''<!doctype html>
<html lang="{t['lang']}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(t['title'])}</title><meta name="description" content="{e(t['desc'])}">
<link rel="canonical" href="{u}"><link rel="alternate" hreflang="ko" href="{S}/games/haedal/"><link rel="alternate" hreflang="en" href="{S}/en/haedal/"><link rel="alternate" hreflang="ja" href="{S}/ja/haedal/">
<meta property="og:type" content="website"><meta property="og:url" content="{u}"><meta property="og:title" content="{e(t['title'])}"><meta property="og:description" content="{e(t['desc'])}"><meta property="og:image" content="{S}/img/haedal/og_{k}.jpg"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/img/haedal/icon.png"><script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script><style>{CSS}</style></head><body>
<div class="top"><a href="{t['homeu']}">{t['home']}</a><a href="{t['other'][1]}">{t['other'][0]}</a></div>
<section class="hero"><video autoplay muted loop playsinline preload="metadata" poster="/img/haedal/key.webp" src="/img/haedal/loop.mp4"></video>
<div class="in"><h1>{e(t['name'])}</h1><p class="tag">{e(t['tag'])}</p><p class="q">{e(t['q'])}</p>{cta}</div></section>
<main><div class="pts">{''.join(f'<div><h2>{e(a)}</h2><p>{e(b)}</p></div>' for a,b in t['pts'])}</div>
<h3>{t['shots']}</h3><div class="sh">{''.join(f'<img src="/img/haedal/{k}_{i}.webp" width="960" height="540" loading="lazy" alt="{e(t["name"])} {i}">' for i in order)}</div>
<footer>{e(t['foot'])}<br><a href="/haedal.html">{t['priv']}</a> · <a href="mailto:contact@mgcommerce.net">contact@mgcommerce.net</a> · MG Commerce(앰지커머스)</footer></main></body></html>
'''
    os.makedirs(t['path'], exist_ok=True); open(t['path']+'/index.html','w',encoding='utf-8',newline='\n').write(h); print(t['path'])
