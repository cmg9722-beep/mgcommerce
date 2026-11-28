# 261128 홍보팀: 영어 게임 페이지 /play/<slug>/ (브라우저에서 바로 하기 + Google Play 링크), /en/ 목록, /presskit/
# 게임 판은 각 게임의 웹 포털판(광고·결제·외부 링크 없음)을 /play/<slug>/game/ 에 그대로 둔다.
# 사용: python _tools/make_en_pages.py  (저장소 맨 위에서)
import os, json, html

SITE = 'https://mgcommerce.net'
e = html.escape


def play_url(pkg, slug, src='mgcommerce_web', med='web'):
    ref = f'utm_source%3D{src}%26utm_medium%3D{med}%26utm_campaign%3D{slug}_2611'
    return f'https://play.google.com/store/apps/details?id={pkg}&referrer={ref}&hl=en'


G = [
 dict(slug='cheonki', pkg='com.mgcommerce.cheonki', name='Cheonki', full='Cheonki: Five Elements Match-3 RPG',
      store='Cheonki: Match 3 Puzzle RPG', genre='Match-3 puzzle RPG · Korean folklore', ratio='9/16', ko='천기누설',
      kw='match 3 RPG, match-3 puzzle RPG, Korean folklore game, five elements game, saju game, roguelite puzzle, gumiho game',
      short='Heaven hid one line in your fate. Match Wood, Fire, Earth, Metal and Water tiles to defeat 18 bosses from Korean myth.',
      desc=['Cheonki is a match-3 puzzle RPG inspired by Korean folklore and Saju, the traditional Korean "Four Pillars" fortune reading. Enter your birth year to get your Guardian Element — tiles of that color hit 120% harder.',
            'Every boss is weak to one element: Metal cuts Wood, Fire melts Metal, Wood breaks Earth, Earth dams Water, Water puts out Fire. Chain combos, make special tiles from 4- and 5-matches, and unleash an Ultimate with a magic circle of your own element.'],
      feats=['18 bosses from Korean myth — the Fire Dragon King, the Nine-Tailed Fox Gumiho, the Grim Reaper, the Four Guardians, Imugi, Haetae and the Five-Element Emperor',
             'Roguelite runs: pick 1 of 18 Seals after each boss and build a new strategy every time',
             'Spirit Beast Codex, Sage ranks, Ascension, achievements, a daily Fortune Boss and an endless tower',
             'A one-minute guide to Saju and the Five Elements on the home screen (just for fun — not real fortune-telling)'],
      controls=['Mouse / touch: drag a tile onto a neighbor to swap (or click one tile, then a neighbor).', 'Line up 3 or more of the same color to attack the boss.',
                'Ultimate button when the gauge is full; Bomb button blasts a random 3x3 area.', 'Speaker button (top right): sound on/off. Pause: menu, low-graphics mode, language.'],
      cover='cover_1920x1080.jpg', shorts=['aPjMKr5TkHE']),
 dict(slug='ssireum', pkg='com.mgcommerce.robotssireum', name='Robo Ssireum', full='Robo Ssireum: Down to the Sand!',
      store='Robo Ssireum', genre='Robot wrestling action · Korean ssireum', ratio='9/16', ko='로봇씨름',
      kw='robot wrestling game, ssireum game, Korean wrestling game, robot fighting game, sumo style game, family game',
      short='Grab the satba belt and knock robots down to the sand in quick Korean ssireum wrestling bouts!',
      desc=['In Korean ssireum, whoever touches the sand above the knee first loses. This time, the robots have grabbed the satba belts!',
            'Start at the Dano village ring, fight through the market-day ring and the seaside sand, all the way to the Grand Final. Team up with Kkangsuni, a little tin-can robot, and ride the flower palanquin as Grand Champion.'],
      feats=['Just three buttons: Brace, Tech, Push. When your rival loses balance, hit the shining Tech button and down they go.',
             '12 real ssireum techniques — inner leg trip, belt lift, twist pull and more',
             '33 robot pals: crock robots, cauldron chiefs, stone haetae, turtle-shell generals',
             'Dress up and grow: belts, hats, gloves, shoes and glowing auras',
             'Daily check-in rewards and a new sand ring every day. Family friendly: no blood, no injuries.'],
      controls=['Mouse / touch: tap BRACE (left), TECH (middle), PUSH (right).', 'Keyboard: A = Brace, S or Up = Tech, D or Right = Push.',
                'Push to break balance. When the red ! ring closes, press BRACE. Then press TECH while it glows.'],
      cover='cover_1920x1080.jpg', shorts=[]),
 dict(slug='dokkaebi', pkg='com.mgcommerce.dokkaebi', name='Dokkaebi Trip', full='Spot the Difference: Dokkaebi Trip',
      store='Spot the Difference: Dokkaebi', genre='Spot the difference · Find the differences puzzle', ratio='16/9', ko='도깨비 여행',
      kw='spot the difference, find the difference, differences game, hidden differences puzzle, Korea travel game, brain game',
      short='A mischievous dokkaebi has been pranking travel photos all over Korea. Find the five differences and catch him in the act!',
      desc=['Travel across Korea — Seoul palaces, Jeonju hanok rooftops, Busan harbors, Jeju tangerine farms, Gyeongju and a snowy winter trip — in 30 hand-checked, semi-realistic scenes.',
            'A little dokkaebi (Korean goblin) keeps sneaking changes into the pictures. Spot all five differences before time runs out!'],
      feats=['Every play is different: differences are drawn from a large pool, mirrored and swapped',
             'Combos, "Dokkaebi is fuming!" fever time and live changes you can catch as they happen',
             'Boss stages, transform stages and night mode',
             'Collect postcards, Korean food cards and little dokkaebi friends',
             '2-player versus and co-op on one device · Korean traditional music (National Gugak Center, KOGL Type 1)'],
      controls=['Mouse / touch: click or tap a difference in either picture.', 'Wrong taps cost 3 seconds. Use the magnifier, hourglass and club charm when stuck.',
                'Settings: music, sound effects and vibration can each be turned off.'],
      cover='cover_1920x1080.jpg', shorts=['qMV49s_kVNc', 'sFWbbrSNl9c', 'VdUosE4b1C0']),
 dict(slug='fusionace', pkg='com.mgcommerce.fusionace', name='FUSION ACE', full='FUSION ACE: Arcade Airplane Shooter',
      store='FUSION ACE: Airplane Shooter', genre='Vertical arcade shooter · Shoot \'em up', ratio='9/16', ko='FUSION ACE',
      kw='airplane shooter, shoot em up, arcade shooter, plane shooting game, bullet hell, jet fighter game',
      short='Beat the boss, catch the merge ship, and evolve your jet — seven forms up to OMEGA.',
      desc=['Defeat a boss and a merge ship drops from the sky. Catch it, and your fighter evolves on the spot.',
            'FUSION ACE is a vertical arcade shooter built around one idea: merging. Start as Eagle-1, fuse with your wingmen and climb all the way to the seventh form, OMEGA.'],
      feats=['7-stage fusion: Eagle-1 → Falcon-2 → Hawk-3 → Valkyrie-4 → Phoenix-5 → Thunder-6 → OMEGA',
             '5 continents, 5 bosses with three phases: Dragon God, Valkyrie, Frost, Scorpion and Void',
             'A run with an ending — about 6–7 minutes on Easy, then a tougher loop',
             '45 stars to collect, hangar upgrades, modules crafted from blueprints',
             'Daily missions, a 7-day login streak and a weekly event'],
      controls=['PC: move with the mouse (hold and drag) or WASD / arrow keys. Fire is automatic.', 'Space = bomb. Esc / P = pause.', 'Mobile: drag anywhere to move; tap the bomb button.'],
      cover='cover-landscape-1920x1080.png', shorts=['gP2WIk1RmXg']),
 dict(slug='jeongsi', pkg='com.mgcommerce.jeongsi', name='On-Time Departure', full='On-Time Departure: Office Survivor',
      store='On-Time Departure: Survivor', genre='Office survivor action · Auto-attack roguelite', ratio='9/16', ko='정시 퇴근',
      kw='survivor game, bullet heaven, auto attack game, office game, roguelite action, leave work on time game',
      short='Clock in at 9. Fight your way out the front door by 6 — an office survivor action game.',
      desc=['Today is different. You\'re leaving at six.',
            'Clock in at the parking garage at 09:00 and reach the main entrance by 18:00. In between: nine zones of an office building, and everyone who wants "just a minute" of your time.'],
      feats=['Just move — attacks fire automatically. Your job is dodging.',
             'Every level-up, pick a card: Rejection Stamp, CC Mail, Spilled Coffee, Corporate Card… 39 weapons, 18 evolutions, 6 slots',
             'Three bosses — the Division Head, the Audit Team and the CEO. Stamp them APPROVED.',
             'Every zone has its own rule: lunch break, the presentation, the jammed printer',
             'Five jobs, seven ranks, a 30-day story with an ending, and a daily attendance stamp streak'],
      controls=['PC: WASD or arrow keys to move. Attacks are automatic. Click cards to choose upgrades. Esc / P to pause.', 'Mobile: drag anywhere to move.', 'Sound: M key or the mute button at the top right.'],
      cover='cover-landscape-1920x1080.png', shorts=['u6Sw7icqph4']),
 dict(slug='donggeul', pkg='com.mgcommerce.donggeul', name='Donggle Bunsik', full='Donggle Bunsik: Korean Food Merge',
      store='Donggle Bunsik: K-Food Merge', genre='Merge physics puzzle · Korean food', ratio='9/16', ko='동글분식',
      kw='merge game, drop and merge, food merge puzzle, Korean food game, physics puzzle, tteokbokki game, cozy game',
      short='Drop and merge Korean food into bigger dishes in Grandma\'s cozy snack shop!',
      desc=['Reopen Grandma\'s little snack shop, Donggle Bunsik!',
            'Drop food into the bowl. When two matching foods touch, they merge into a bigger dish — pickled radish becomes rice-cake balls, then mini gimbap, hotteok, dumplings, tteokbokki and bibimbap. Make the dish your customer ordered before you run out of drops.'],
      feats=['33 Korean foods across three menus: snacks, market food and feast dishes',
             'A 35-stage story in 7 chapters with 9 regular guests and Grandma\'s secret notebook',
             'Three stage types: cook-to-order, two-drop puzzles and timed rush hours',
             'Decorate your shop, collect rare shiny foods, play the daily order or endless mode',
             'Daily check-in rewards'],
      controls=['Mouse: click to drop (or hold and move to aim, release to drop).', 'Touch: tap to drop (or drag to aim, release).', 'Keyboard: Left/Right or A/D to aim, Space / Enter / Down to drop, Esc or P to pause.'],
      cover='cover_landscape_1920x1080.png', shorts=[]),
]

CSS = """*{box-sizing:border-box}body{font-family:system-ui,-apple-system,'Segoe UI',sans-serif;max-width:980px;margin:0 auto;padding:18px 16px 48px;line-height:1.65;color:#14161a;background:#fbfaf7}
a{color:#01875f}.top{font-size:14px;margin-bottom:12px}.top a{margin-right:6px}
h1{font-size:28px;line-height:1.25;margin:6px 0 4px}.genre{color:#555;font-size:15px;margin-bottom:10px}
.btn{display:inline-block;background:#01875f;color:#fff!important;text-decoration:none;padding:11px 20px;border-radius:10px;font-weight:700;margin:6px 8px 6px 0}
.btn.alt{background:#1f2937}
.stage{background:#111;border-radius:14px;padding:10px;display:flex;justify-content:center;align-items:center;margin:14px 0}
.frame{position:relative;width:100%;background:#000 center/cover no-repeat;border-radius:8px;overflow:hidden}
.frame.p{aspect-ratio:9/16;height:min(82vh,880px);width:auto;max-width:100%}
.frame.l{aspect-ratio:16/9}
.frame iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.start{position:absolute;inset:0;display:flex;flex-direction:column;gap:10px;align-items:center;justify-content:center;background:rgba(0,0,0,.45);color:#fff;font-size:15px;border:0;cursor:pointer;width:100%}
.start b{font-size:22px;background:#01875f;padding:14px 28px;border-radius:12px}
.tools{text-align:center;font-size:13px;color:#ccc;margin-top:-6px}
.tools button{background:none;border:1px solid #888;color:#ddd;border-radius:6px;padding:4px 10px;cursor:pointer}
h2{font-size:20px;margin:28px 0 8px}ul{padding-left:20px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px}
.card{background:#fff;border:1px solid #e6e2d8;border-radius:14px;overflow:hidden}
.card img{width:100%;aspect-ratio:16/9;object-fit:cover;display:block}
.card div{padding:10px 14px 14px}.card h3{margin:0 0 4px;font-size:17px}.card p{margin:0 0 8px;font-size:14px;color:#444}
.vid{display:flex;gap:10px;flex-wrap:wrap}.vid iframe{width:240px;height:426px;border:0;border-radius:10px}
small{color:#666}table{border-collapse:collapse}td,th{border:1px solid #ddd;padding:6px 10px;text-align:left;vertical-align:top;font-size:14px}"""

FOOT = '''<p><small>MG Commerce (앰지커머스) · Republic of Korea · <a href="mailto:contact@mgcommerce.net">contact@mgcommerce.net</a> · <a href="/presskit/">Press kit</a> · <a href="/en/">All games</a> · <a href="/">한국어</a></small></p>'''


def game_page(g):
    url = f'{SITE}/play/{g["slug"]}/'
    play = play_url(g['pkg'], g['slug'])
    portrait = g['ratio'] == '9/16'
    title = f'{g["full"]} — Play free in your browser or on Android'
    desc = f'{g["short"]} Play {g["name"]} free online in your browser, no download, or get it free on Google Play.'
    ld = {"@context": "https://schema.org", "@type": "VideoGame", "name": g["full"], "alternateName": [g["store"], g["ko"]],
          "description": g["short"], "url": url, "genre": g["genre"], "inLanguage": ["en", "ko"],
          "gamePlatform": ["Web browser", "Android"], "playMode": "SinglePlayer", "applicationCategory": "Game",
          "operatingSystem": "Android, Web", "image": f'{SITE}/play/{g["slug"]}/cover.webp',
          "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"}, "installUrl": play,
          "author": {"@type": "Organization", "name": "MG Commerce", "url": SITE + '/en/'},
          "publisher": {"@type": "Organization", "name": "MG Commerce", "url": SITE + '/en/'}}
    feats = ''.join(f'<li>{e(f)}</li>' for f in g['feats'])
    ctr = ''.join(f'<li>{e(c)}</li>' for c in g['controls'])
    descp = ''.join(f'<p>{e(p)}</p>' for p in g['desc'])
    vids = ''
    if g['shorts']:
        vids = '<h2>Videos</h2><div class="vid">' + ''.join(
            f'<iframe loading="lazy" src="https://www.youtube-nocookie.com/embed/{v}" title="{e(g["name"])} gameplay short" allowfullscreen></iframe>' for v in g['shorts']) + '</div>'
    others = ''.join(f'<a href="/play/{o["slug"]}/">{e(o["name"])}</a> · ' for o in G if o is not g).rstrip(' · ')
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<meta name="keywords" content="{e(g["kw"])}">
<link rel="canonical" href="{url}">
<link rel="alternate" hreflang="en" href="{url}">
<link rel="alternate" hreflang="ko" href="{SITE}/games/{g["slug"]}/">
<meta property="og:type" content="website"><meta property="og:url" content="{url}">
<meta property="og:title" content="{e(g["full"])}"><meta property="og:description" content="{e(g["short"])}">
<meta property="og:image" content="{SITE}/play/{g["slug"]}/cover.jpg"><meta name="twitter:card" content="summary_large_image">
<meta name="google-play-app" content="app-id={g["pkg"]}">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
<style>{CSS}</style>
</head>
<body>
<div class="top"><a href="/en/">MG Commerce Games</a> › {e(g["name"])} <span style="float:right"><a href="/games/{g["slug"]}/">한국어</a></span></div>
<h1>{e(g["full"])}</h1>
<div class="genre">{e(g["genre"])} · Free · Web &amp; Android</div>
<a class="btn" href="#play">▶ Play now in your browser</a><a class="btn alt" href="{play}">Get it on Google Play</a>
<div class="stage" id="play"><div class="frame {'p' if portrait else 'l'}" id="fr" style="background-image:url(cover.webp)">
<button class="start" id="st" type="button"><b>▶ PLAY</b><span>Free · no download · no ads in the web version</span></button></div></div>
<div class="tools"><button type="button" id="fs">Fullscreen</button> · Progress is saved in your browser.</div>
<p><b>{e(g["short"])}</b></p>
{descp}
<h2>Features</h2><ul>{feats}</ul>
<h2>How to play</h2><ul>{ctr}</ul>
{vids}
<h2>Get the full Android app</h2>
<p>The Android version adds daily rewards and notifications and keeps your progress on your phone. Free on Google Play.</p>
<a class="btn" href="{play}">Get {e(g["name"])} on Google Play</a>
<h2>More games from MG Commerce</h2><p>{others}</p>
{FOOT}
<script>
var fr=document.getElementById('fr');
document.getElementById('st').onclick=function(){{fr.innerHTML='<iframe src="game/index.html" allow="autoplay; fullscreen; gamepad" allowfullscreen title="{e(g["name"])}"></iframe>';fr.querySelector('iframe').focus();}};
document.getElementById('fs').onclick=function(){{if(!fr.querySelector('iframe'))document.getElementById('st').click();(fr.requestFullscreen||fr.webkitRequestFullscreen||function(){{}}).call(fr);}};
</script>
</body>
</html>
'''


def en_index():
    cards = ''.join(f'''<div class="card"><a href="/play/{g["slug"]}/"><img src="/play/{g["slug"]}/cover.webp" alt="{e(g["full"])}" loading="lazy"></a>
<div><h3><a href="/play/{g["slug"]}/">{e(g["full"])}</a></h3><p>{e(g["short"])}</p>
<a class="btn" href="/play/{g["slug"]}/">▶ Play in browser</a><a class="btn alt" href="{play_url(g["pkg"], g["slug"])}">Google Play</a></div></div>''' for g in G)
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>MG Commerce Games — free Korean-themed browser and Android games</title>
<meta name="description" content="Free games from MG Commerce, a small studio in Korea: match-3 RPG, robot ssireum wrestling, spot the difference, arcade shooter, office survivor and Korean food merge. Play in your browser or on Android.">
<link rel="canonical" href="{SITE}/en/"><link rel="alternate" hreflang="ko" href="{SITE}/"><link rel="alternate" hreflang="en" href="{SITE}/en/">
<style>{CSS}</style></head><body>
<div class="top"><a href="/en/">MG Commerce Games</a> <span style="float:right"><a href="/">한국어</a></span></div>
<h1>Free games inspired by Korea</h1>
<p>We are MG Commerce, a one-person studio in Korea. Our games bring Korean folklore, food, travel and everyday life into short, friendly sessions. Every game below runs right in your browser — no download, no ads in the web version — and is also free on Google Play.</p>
<div class="grid">{cards}</div>
{FOOT}
</body></html>
'''


def presskit():
    rows = ''
    for g in G:
        yt = ', '.join(f'<a href="https://youtube.com/shorts/{v}">{v}</a>' for v in g['shorts']) or '—'
        rows += f'''<h2 id="{g["slug"]}">{e(g["full"])}</h2>
<table><tr><th>Store name</th><td>{e(g["store"])} (Korean: {e(g["ko"])})</td></tr>
<tr><th>Genre</th><td>{e(g["genre"])}</td></tr>
<tr><th>Platforms</th><td>Android (Google Play, free with optional ads / purchases) · Web browser (free, no ads)</td></tr>
<tr><th>Languages</th><td>English, Korean</td></tr>
<tr><th>Links</th><td><a href="{play_url(g["pkg"], g["slug"], "presskit", "press")}">Google Play</a> · <a href="/play/{g["slug"]}/">Play in browser</a> · Package <code>{g["pkg"]}</code></td></tr>
<tr><th>Short description</th><td>{e(g["short"])}</td></tr>
<tr><th>Description</th><td>{''.join('<p>' + e(p) + '</p>' for p in g["desc"])}<ul>{''.join('<li>' + e(f) + '</li>' for f in g["feats"])}</ul></td></tr>
<tr><th>Assets</th><td><a href="/presskit/{g["slug"]}/cover_1920x1080.jpg">Cover 1920×1080</a> · <a href="/presskit/{g["slug"]}/cover_800x1200.jpg">Portrait 800×1200</a> · <a href="/presskit/{g["slug"]}/cover_800x800.jpg">Square 800×800</a> · <a href="/img/{g["slug"]}.png">App icon</a>{' · <a href="/presskit/' + g["slug"] + '/trailer.mp4">Gameplay video (MP4, no sound)</a>' if os.path.exists(f'presskit/{g["slug"]}/trailer.mp4') else ''}</td></tr>
<tr><th>Videos</th><td>{yt}</td></tr></table>
'''
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>MG Commerce press kit — game facts, descriptions, covers and videos</title>
<meta name="description" content="Press kit for MG Commerce games: Cheonki, Robo Ssireum, Spot the Difference: Dokkaebi Trip, FUSION ACE, On-Time Departure and Donggle Bunsik. Facts, descriptions, cover art and gameplay videos.">
<link rel="canonical" href="{SITE}/presskit/"><style>{CSS}</style></head><body>
<div class="top"><a href="/en/">MG Commerce Games</a> › Press kit</div>
<h1>Press kit</h1>
<table><tr><th>Developer / publisher</th><td>MG Commerce (앰지커머스), sole proprietorship, Republic of Korea</td></tr>
<tr><th>Team</th><td>One person, with AI-assisted development and AI-generated art (local FLUX.1 schnell, Apache-2.0) checked by hand</td></tr>
<tr><th>Games</th><td>6 released on Google Play in 2026, all also playable in the browser</td></tr>
<tr><th>Website</th><td><a href="{SITE}/en/">{SITE}/en/</a></td></tr>
<tr><th>Press / business contact</th><td><a href="mailto:contact@mgcommerce.net">contact@mgcommerce.net</a></td></tr>
<tr><th>YouTube</th><td><a href="https://www.youtube.com/channel/UCz8ghzrZIXxYzn6pR-fZegA">MG Commerce channel</a></td></tr>
<tr><th>Usage</th><td>You may use the text, cover art, icons and videos on this page to write about or stream our games. Streaming and video monetization are welcome.</td></tr></table>
{rows}
{FOOT}
</body></html>
'''


if __name__ == '__main__':
    for g in G:
        d = os.path.join('play', g['slug'])
        os.makedirs(d, exist_ok=True)
        open(os.path.join(d, 'index.html'), 'w', encoding='utf-8', newline='\n').write(game_page(g))
    os.makedirs('en', exist_ok=True)
    open('en/index.html', 'w', encoding='utf-8', newline='\n').write(en_index())
    os.makedirs('presskit', exist_ok=True)
    open('presskit/index.html', 'w', encoding='utf-8', newline='\n').write(presskit())
    print('done')
