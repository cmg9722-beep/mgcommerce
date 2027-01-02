# 영어 첫 화면 보강(공유 그림·검색 정보·고르는 안내). make_en_pages.py 를 다시 돌린 뒤에는 이것도 돌릴 것. 여러 번 돌려도 한 번만 들어감
import json, re
p = 'en/index.html'; s = open(p, encoding='utf-8').read()
T = 'Free Korean Games Online — Play in Your Browser, No Download'
D = 'Play 6 free Korean games in your browser with no download: match-3 RPG with Korean myths, spot the difference in Korea, Korean food merge, robot ssireum wrestling and more.'
G = [('cheonki', 'Cheonki: Five Elements Match-3 RPG'), ('ssireum', 'Robo Ssireum: Down to the Sand!'), ('dokkaebi', 'Spot the Difference: Dokkaebi Trip'),
     ('fusionace', 'FUSION ACE: Arcade Airplane Shooter'), ('jeongsi', 'On-Time Departure: Office Survivor'), ('donggeul', 'Donggle Bunsik: Korean Food Merge')]
if 'og:image' not in s:
    s = re.sub(r'<title>.*?</title>', lambda m: f'<title>{T}</title>', s)
    s = re.sub(r'<meta name="description"[^>]*>', lambda m: f'<meta name="description" content="{D}">', s)
    ld = {"@context": "https://schema.org", "@type": "ItemList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "url": f"https://mgcommerce.net/play/{k}/"} for i, (k, n) in enumerate(G)]}
    s = s.replace('<style>', f'''<meta property="og:type" content="website"><meta property="og:url" content="https://mgcommerce.net/en/"><meta property="og:title" content="{T}"><meta property="og:description" content="{D}"><meta property="og:image" content="https://mgcommerce.net/play/dokkaebi/cover.jpg"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
<style>''', 1)
    s = s.replace('<h1>Free games inspired by Korea</h1>', '<h1>Free Korean games you can play right now</h1>', 1)
    g = '''<h2>Which one should you try first?</h2>
<ul><li><b>Got one minute?</b> <a href="/play/dokkaebi/">Find five differences</a> in a Korean travel scene.</li>
<li><b>Love Korean food?</b> <a href="/play/donggeul/">Merge your way</a> from pickled radish to gimbap, tteokbokki, ramyeon and bibimbap.</li>
<li><b>Into Korean myths?</b> <a href="/play/cheonki/">Battle</a> the nine-tailed fox Gumiho and the Grim Reaper in a match-3 RPG.</li>
<li><b>Want a quick fight?</b> <a href="/play/ssireum/">Throw robots</a> in ssireum, Korea\'s traditional belt wrestling.</li></ul>
'''
    i = s.index('<div class="grid">'); s = s[:i] + g + s[i:]
    # 바로 할 수 있는 게임을 앞으로, 퀴즈·출시 전 게임은 뒤로
    j = s.index('<div class="grid">') + len('<div class="grid">'); k = s.index('<div class="card"><a href="/play/cheonki/">'); m = s.index('</div>\n<p><small>')
    s = s[:j] + s[k:m] + s[j:k] + s[m:]
    open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')
