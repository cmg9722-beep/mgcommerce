# 261230 해와 달의 전장 「나는 어떤 직업?」 테스트. ko /test/ (+/test/0..5/ 친구 공유), en /en/test/. 공개되면 LIVE=True 로 다시 실행
import os, json, html, itertools, collections
from PIL import Image, ImageDraw, ImageFont, ImageFilter
LIVE = False
S = 'https://mgcommerce.net'; e = html.escape
H = 'C:/Users/cmg97/Desktop/_신작_공용/홍보_자료/haedal/직업별/영웅_%d.png'
SUN = [1,1,0,1,0,0]
# 0검사 1수호기사 2그림자 3사냥꾼 4술사 5무녀. 문항마다 (문구, 2점 직업, 1점 직업)
P = [[(0,3),(1,4),(5,1)],[(2,0),(4,3),(1,5)],[(0,1),(2,3),(3,4)],[(1,5),(5,2),(4,3)],[(0,5),(2,3),(4,2)],[(3,1),(2,4),(5,0)],[(0,2),(3,0),(4,1)],[(1,0),(5,4),(3,2)]]
M = {(0,1):96,(0,3):88,(1,3):92,(2,4):88,(2,5):92,(4,5):96,(0,2):97,(0,4):85,(0,5):74,(1,2):82,(1,4):90,(1,5):78,(2,3):88,(3,4):95,(3,5):81}
T = dict(
ko=dict(path='test', lang='ko', title='나는 어떤 영웅일까? 1분 성격 테스트', h='나는 어떤 영웅일까?', desc='질문 8개, 1분이면 끝. 검사·수호기사·그림자·사냥꾼·술사·무녀 중 내 성격에 맞는 영웅과, 친구와 같은 편인지 적인지까지 알려 드립니다.',
 sub='질문 8개로 보는 내 전투 성격. 친구와 나는 같은 편일까, 적일까?', go='시작하기', fr='친구는 「%s」 나왔습니다. 당신은 같은 편일까요, 적일까요?',
 n=['검사','수호기사','그림자','사냥꾼','술사','무녀'], side=['달그림','해솔'],
 tag=['일단 부딪히고 보는 정면승부형','내 사람은 내가 지키는 버팀목형','말없이 해치우는 조용한 해결사형','하나만 노리는 집중력형','판을 읽고 움직이는 전략가형','모두를 살리는 다정한 강자형'],
 d=['고민할 시간에 먼저 움직입니다. 솔직하고 빨라서 막힌 일이 당신 손에서 뚫립니다. 대신 한 박자 쉬는 법을 아는 친구가 곁에 있으면 훨씬 강해집니다.',
    '힘든 자리에 말없이 서 있는 사람입니다. 약속을 지키고 끝까지 남아서 다들 당신을 믿습니다. 가끔은 당신도 누군가의 뒤에 서서 쉬어도 됩니다.',
    '티 내지 않지만 할 일은 이미 끝나 있습니다. 남들이 못 본 길을 찾는 눈이 있습니다. 가끔은 「내가 했다」고 말해도 괜찮습니다.',
    '목표가 정해지면 다른 소리는 들리지 않습니다. 기다릴 줄 알고, 쏠 때는 망설이지 않습니다. 가까운 사람의 신호도 한 번씩 봐 주세요.',
    '움직이기 전에 이미 세 수 앞을 봅니다. 차분해 보이지만 터질 때는 판 전체가 바뀝니다. 준비가 80%면 시작해도 충분합니다.',
    '사람의 표정을 먼저 읽습니다. 부드러워 보여서 얕보이지만 마지막까지 서 있는 건 당신입니다. 남을 챙긴 만큼 자신도 챙기세요.'],
 g=['대검을 휘둘러 적 한가운데를 뚫는 근접 영웅','방패로 동료를 지키며 앞줄을 버티는 영웅','뒤로 파고들어 순식간에 끝내는 암살 영웅','멀리서 화살을 퍼붓는 원거리 영웅','얼음과 눈보라로 전장을 멈추는 마법 영웅','치유와 보호막으로 전투를 뒤집는 영웅'],
 q=[('친구가 약속에 30분 늦는다. 나는?',['「왜 늦었어?」 만나자마자 묻는다','먼저 들어가서 자리를 맡아 둔다','「괜찮아, 밥은 먹었어?」']),
    ('여럿이 하는 일의 첫날, 나는?',['어려운 부분을 말없이 가져간다','자료를 모아 계획표부터 짠다','흐지부지되지 않게 끝까지 챙긴다']),
    ('이겼을 때 가장 짜릿한 순간은?',['정면에서 맞붙어 이겼을 때','아무도 못 본 틈을 찾아냈을 때','한 번도 안 맞고 이겼을 때']),
    ('단톡방에서 싸움이 났다.',['바로 나서서 말린다','한 명씩 따로 연락해 달랜다','지켜보다가 결정적인 한마디를 한다']),
    ('갑자기 하루가 통째로 비었다!',['일단 나가서 누구든 만난다','혼자 가 보고 싶던 곳에 간다','궁금했던 것을 하루 종일 파고든다']),
    ('유명한 맛집, 앞에 40명이 서 있다.',['먹기로 했으면 먹는다. 기다린다','옆 골목의 숨은 맛집을 찾아낸다','같이 온 사람이 힘든지부터 본다']),
    ('꼭 이루고 싶은 목표가 생기면?',['될 때까지 부딪힌다','다른 건 접고 그것 하나만 본다','준비를 다 갖춘 뒤에 움직인다']),
    ('친구들은 언제 나를 찾을까?',['든든한 내 편이 필요할 때','위로가 필요할 때','솔직한 답이 필요할 때'])],
 mine='당신은', sidel='%s 진영', best='최고의 동료', riv='숙명의 적수', ingame='게임에서는', again='다시 하기', share='친구에게 보내기', save='결과 그림 저장',
 same='둘 다 %s! 같은 편이지만 누가 더 센지는 붙어 봐야 압니다.', ally='같은 편입니다! 함께 서면 쉽게 지지 않는 조합입니다.', foe='적입니다! 전장에서 만나면 양보는 없습니다.', al='동료 점수', fl='적수 점수', pt='점', me='나', yo='친구',
 msg='나는 「%s」 나왔어. 너는 내 편이야, 적이야?', copied='복사했습니다. 대화창에 붙여넣어 주세요.', card='너는 어떤 영웅?  mgcommerce.net/test',
 gt='이 영웅으로 싸우는 게임', gd='<b>해와 달의 전장</b>은 해솔과 달그림이 3분 동안 맞붙는 3D 액션 게임입니다.', soon='구글 플레이 곧 출시', get='Google Play에서 무료로 받기', watch='예고편 보기', yt='https://www.youtube.com/watch?v=3Gct5m9-dpA',
 more='기다리는 동안 설치 없이 바로 해 보기', ml=[('/play/dokkaebi/','도깨비'),('/play/ssireum/','로봇씨름'),('/play/fusionace/','FUSION ACE')], foot='재미로 보는 테스트입니다. 답변은 저장하거나 전송하지 않습니다.', home='/', homel='MG Commerce 게임', other=('English','/en/test/'), info='/games/haedal/', infol='게임 소개'),
en=dict(path='en/test', lang='en', title='Which hero are you? 1-minute personality quiz', h='Which hero are you?', desc='8 questions, 1 minute. Find out which of six heroes matches you, and whether your friend is your ally or your enemy.',
 sub='8 quick questions. Are you and your friend allies, or enemies?', go='Start', fr='Your friend is the %s. Are you an ally, or an enemy?',
 n=['Swordsman','Warden','Shadow','Hunter','Sorcerer','Priestess'], side=['Dalgrim','Haesol'],
 tag=['Charges in first, thinks later','The rock everyone leans on','Quietly gets it done','Locks on and never lets go','Three moves ahead','Kind, and stronger than they look'],
 d=['You move while others are still deciding. Honest and fast, you break through whatever is stuck. Keep a friend nearby who knows when to pause.',
    'You stand where it is hardest, without a word. You keep promises and stay to the end, so people trust you. You are allowed to rest behind someone too.',
    'No announcement, the job is simply done. You spot paths nobody else sees. It is fine to say "that was me" once in a while.',
    'Once you have a target, the noise disappears. You can wait, and you never hesitate when it counts. Check on the people close by, too.',
    'You see three moves ahead before you take one. Calm outside, but when you act the whole board changes. 80% ready is ready enough.',
    'You read faces first. People underestimate you, yet you are the last one standing. Take care of yourself as well as you do others.'],
 g=['A melee hero who cleaves through the enemy line','A shield hero who holds the front for the team','An assassin who strikes from behind and vanishes','A ranged hero who rains arrows from afar','A mage who freezes the battlefield','A healer whose shields turn lost fights around'],
 q=[('Your friend is 30 minutes late. You...',['Ask "What took you so long?" right away','Go in first and save the table','Say "No worries, have you eaten?"']),
    ('Day one of a group project. You...',['Quietly take the hardest part','Gather info and draw up a plan','Make sure nobody gives up halfway']),
    ('The best kind of win is...',['Head-on, face to face','Finding the gap nobody noticed','Winning without taking a hit']),
    ('A fight breaks out in the group chat.',['Step in and stop it','Message each person privately','Watch, then say the one line that ends it']),
    ('Suddenly you have a whole day off!',['Go out and meet someone, anyone','Go alone to that place on your list','Dive deep into something all day']),
    ('Famous restaurant, 40 people in line.',['We came to eat here. We wait','Find a hidden gem around the corner','Check if your friend is tired first']),
    ('When you really want something...',['Keep charging until it works','Drop everything else and focus','Move once everything is ready']),
    ('When do friends call you?',['When they need someone on their side','When they need comfort','When they need an honest answer'])],
 mine='You are the', sidel='%s faction', best='Best ally', riv='Fated rival', ingame='In the game', again='Try again', share='Challenge a friend', save='Save result image',
 same='Both %s! Same side, but who is stronger? Only one way to know.', ally='You are allies! Side by side, you are hard to beat.', foe='You are enemies! No mercy on the battlefield.', al='Ally score', fl='Rival score', pt='', me='You', yo='Friend',
 msg='I got the %s. Are you my ally or my enemy?', copied='Copied! Paste it into your chat.', card='Which hero are you?  mgcommerce.net/en/test',
 gt='Play as this hero', gd='<b>Sun &amp; Moon Battlefield</b> is a 3D action game where two factions clash for three minutes.', soon='Coming soon to Google Play', get='Get it free on Google Play', watch='Watch the trailer', yt='https://www.youtube.com/watch?v=3Gct5m9-dpA',
 more='Play now in your browser, no install', ml=[('/play/dokkaebi/','Dokkaebi'),('/play/fusionace/','FUSION ACE')], foot='Just for fun. Your answers are not stored or sent anywhere.', home='/en/', homel='MG Commerce Games', other=('한국어','/test/'), info='/en/haedal/', infol='About the game'),
ja=dict(path='ja/test', lang='ja', title='あなたはどの英雄?1分性格診断', h='あなたはどの英雄?', desc='質問は8つ、1分で終わる無料の性格診断。6人の英雄からあなたに合う1人を診断し、友だちが味方か敵かもわかります。',
 sub='8つの質問でわかる戦い方の性格。友だちは味方?それとも敵?', go='はじめる', fr='友だちは「%s」でした。あなたは味方?それとも敵?',
 n=['剣士','守護騎士','影','狩人','術士','巫女'], side=['ダルグリム','ヘソル'],
 tag=['まずぶつかる真っ向勝負タイプ','仲間を守る大黒柱タイプ','黙って片づける静かな仕事人タイプ','一つを狙い抜く集中タイプ','先を読んで動く戦略家タイプ','みんなを救うやさしい強者タイプ'],
 d=['悩む時間があれば先に動く人です。素直で速く、行き詰まったこともあなたの手で道が開けます。一呼吸おける友だちがそばにいると、もっと強くなれます。',
    'つらい場所に黙って立っている人です。約束を守り、最後まで残るので、みんなに信頼されています。たまには誰かの後ろで休んでも大丈夫です。',
    '目立たないけれど、やるべきことはもう終わっています。人が気づかない道を見つける目があります。たまには「私がやった」と言ってもいいのです。',
    '目標が決まると、ほかの音は聞こえません。待つことができ、いざという時は迷いません。近くの人のサインも時々見てあげてください。',
    '動く前に、もう三手先が見えています。落ち着いて見えても、動けば流れが一気に変わります。準備は80%で十分です。',
    'まず人の表情に気づく人です。やさしそうに見られますが、最後まで立っているのはあなたです。人を気づかう分、自分も大切に。'],
 g=['大剣で敵陣を切り開く近接の英雄','盾で仲間を守り前線を支える英雄','背後に回り一瞬で決める暗殺の英雄','遠くから矢を放つ遠距離の英雄','氷と吹雪で戦場を止める魔法の英雄','癒やしと守りの光で戦いを覆す英雄'],
 q=[('友だちが約束に30分遅刻。あなたは?',['「どうして遅れたの?」とすぐ聞く','先にお店に入って席を取っておく','「大丈夫、ごはん食べた?」']),
    ('グループ作業の初日、あなたは?',['難しいところを黙って引き受ける','資料を集めて計画表から作る','途中で終わらないよう最後まで面倒を見る']),
    ('いちばんしびれる勝ち方は?',['正面からぶつかって勝つ','誰も気づかないすきを見つける','一度も攻撃を受けずに勝つ']),
    ('グループチャットでけんかが始まった。',['すぐ間に入って止める','一人ずつ個別に声をかける','見守って、決め手の一言を言う']),
    ('急に一日まるごと空いた!',['とりあえず出かけて誰かに会う','行きたかった場所へ一人で行く','気になっていたことを一日中調べる']),
    ('人気のお店に40人の行列。',['食べると決めたら待つ','路地裏の隠れた名店を探す','一緒に来た人が疲れていないか見る']),
    ('どうしてもかなえたい目標ができたら?',['できるまでぶつかる','ほかは置いて、それだけを見る','準備を整えてから動く']),
    ('友だちがあなたを呼ぶのはどんな時?',['心強い味方がほしい時','なぐさめてほしい時','正直な答えがほしい時'])],
 mine='あなたは', sidel='%s陣営', best='最高の仲間', riv='宿命のライバル', ingame='ゲームでは', again='もう一度', share='友だちに送る', save='結果画像を保存',
 same='二人とも%s!同じ陣営でも、どちらが強いかは戦ってみないとわかりません。', ally='味方です!並んで立てば簡単には負けない組み合わせです。', foe='敵です!戦場で会ったら手加減はなし。', al='仲間度', fl='ライバル度', pt='点', me='あなた', yo='友だち',
 msg='私は「%s」でした。あなたは味方?それとも敵?', copied='コピーしました。チャットに貼り付けてください。', card='あなたはどの英雄?  mgcommerce.net/ja/test',
 gt='この英雄で戦うゲーム', gd='<b>日と月の戦場</b>は、二つの陣営が3分間ぶつかり合う3Dアクションゲームです。', soon='Google Playで近日公開', get='Google Playで無料ダウンロード', watch='予告編を見る', yt='https://www.youtube.com/watch?v=3Gct5m9-dpA',
 more='', ml=[], foot='楽しむための診断です。回答は保存も送信もしません。', home='/ja/haedal/', homel='日と月の戦場', other=('English','/en/test/'), info='/ja/haedal/', infol='ゲーム紹介'))

def score(a):
    s=[0]*6
    for q,i in enumerate(a): x,y=P[q][i]; s[x]+=2.01+q*.001; s[y]+=1
    return s.index(max(s))
c=collections.Counter(score(a) for a in itertools.product(range(3),repeat=8)); print('직업별 나올 비율', {T['ko']['n'][k]:round(v/65.61,1) for k,v in sorted(c.items())})
def m(a,b): return 80 if a==b else M[(min(a,b),max(a,b))]
def best(i): return max((j for j in range(6) if j!=i and SUN[j]==SUN[i]), key=lambda j:m(i,j))
def riv(i): return max((j for j in range(6) if SUN[j]!=SUN[i]), key=lambda j:m(i,j))

X=[110,220,180,200,350,350]
os.makedirs('img/test',exist_ok=True)
F=lambda z,b=True: ImageFont.truetype('C:/Windows/Fonts/malgunbd.ttf' if b else 'C:/Windows/Fonts/malgun.ttf', z)
J=lambda z: ImageFont.truetype('C:/Windows/Fonts/YuGothB.ttc',z)
def fit(d,t,w,z,G=None):
    G=G or F
    while d.textlength(t,font=G(z))>w: z-=2
    return G(z)
TOP=[520,430,180,480,650,560]
for i in range(6):
    im=Image.open(H%i).convert('RGB'); im.crop((0,TOP[i],1080,TOP[i]+1080)).resize((760,760),Image.LANCZOS).save(f'img/test/h{i}.jpg',quality=84)
for k,t in T.items():
    G=J if k=='ja' else F
    for i in range(-1,6):
        o=Image.new('RGB',(1200,630),(11,13,28))
        if i<0:
            for j in range(6):
                a=Image.open(H%j).convert('RGB').crop((X[j],TOP[j]-60,X[j]+600,TOP[j]+1200)).resize((200,420),Image.LANCZOS); o.paste(a,(j*200,0))
        else:
            a=Image.open(H%i).convert('RGB').crop((0,TOP[i],1080,TOP[i]+1080)).resize((630,630),Image.LANCZOS); o.paste(a,(570,0))
            g=Image.linear_gradient('L').rotate(-90).resize((200,630)); o.paste((11,13,28),(570,0,770,630),g)
        d=ImageDraw.Draw(o)
        if i<0:
            f=fit(d,t['h'],1100,92,G); d.text((600,490),t['h'],font=f,fill='#ffd277',anchor='mm'); f=fit(d,t['sub'],1080,34,G); d.text((600,575),t['sub'],font=f,fill='#eef0fa',anchor='mm')
        else:
            d.text((56,150),dict(ko='친구가 나온 영웅',en='Your friend is the',ja='友だちの英雄は')[k],font=G(40),fill='#c9cee6',anchor='lm')
            d.text((56,250),t['n'][i],font=fit(d,t['n'][i],560,112,G),fill='#ffd277' if SUN[i] else '#a9b8ff',anchor='lm')
            s1,s2=dict(ko=('너는 내 편일까,','적일까?'),en=('Ally or enemy?','Take the quiz'),ja=('あなたは味方?','それとも敵?'))[k]
            d.text((56,400),s1,font=G(56),fill='#fff',anchor='lm'); d.text((56,475),s2,font=G(56),fill='#fff',anchor='lm')
        o.save(f'img/test/og_{k}{"" if i<0 else i}.jpg',quality=86)

CSS="""*{box-sizing:border-box}body{margin:0;font-family:system-ui,'Malgun Gothic','Yu Gothic',sans-serif;background:#0b0d1c;color:#eef0fa;line-height:1.65;word-break:keep-all}:lang(ja){font-family:'Hiragino Sans','Yu Gothic','Noto Sans JP',Meiryo,sans-serif;word-break:normal;line-break:strict}a{color:#ffd277}[hidden]{display:none!important}
.w{max-width:560px;margin:0 auto;padding:10px 18px 44px}.top{display:flex;justify-content:space-between;font-size:14px;padding:4px 0 12px}
h1{font-size:clamp(32px,9vw,46px);line-height:1.2;margin:18px 0 8px;color:#ffd277;text-align:center}.sub{text-align:center;color:#c9cee6;margin:0 0 18px}
.six{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.six img{width:100%;height:auto;display:block;border-radius:10px}
.fr{background:#263a7d;border-radius:12px;padding:12px 16px;margin:14px 0;text-align:center;font-weight:700}
button,.b{display:block;width:100%;border:0;border-radius:12px;padding:15px 18px;font:inherit;font-weight:800;font-size:18px;cursor:pointer;text-align:center;text-decoration:none;margin:12px 0;background:#ffc54d;color:#22140a}
.o{background:#1c2145;color:#eef0fa;text-align:left;font-weight:600;font-size:17px;border:1px solid #39407a}.o:active,.o:focus-visible{background:#2c3570;outline:2px solid #ffc54d}.b2{background:#263a7d;color:#fff}
.bar{height:8px;border-radius:4px;background:#1c2145;overflow:hidden;margin:20px 0}.bar i{display:block;height:100%;background:#ffc54d;transition:width .25s}
h2{font-size:24px;line-height:1.35;margin:10px 0 18px}#res{text-align:center}#res .im{width:100%;height:auto;border-radius:16px;display:block}
.nm{font-size:44px;font-weight:900;line-height:1.2;margin:14px 0 0;color:#ffd277}.moon .nm{color:#a9b8ff}.tg{font-size:19px;font-weight:700;margin:4px 0 12px}
.ds{text-align:left}.two{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:18px 0}.two div{background:#161a36;border-radius:12px;padding:10px}.two img{width:100%;height:auto;border-radius:8px;display:block}.two b{display:block;font-size:18px}.two span{font-size:14px;color:#c9cee6}
.vs{background:#161a36;border-radius:14px;padding:16px;margin:16px 0}.vs b{font-size:40px;color:#ffc54d;display:block;line-height:1.2}
.gm{border-top:1px solid #2a2f58;margin-top:26px;padding-top:18px}footer{font-size:13px;color:#9aa1c4;text-align:center;margin-top:28px}.ml a{display:inline-block;margin:4px 8px}"""
JS=r"""var $=function(i){return document.getElementById(i)},a=[],me=-1;
function m(x,y){return x===y?80:M[Math.min(x,y)+','+Math.max(x,y)]}
function pick(x,f){var b=-1;for(var j=0;j<6;j++)if(j!==x&&f(j)&&(b<0||m(x,j)>m(x,b)))b=j;return b}
function im(i){return'/img/test/h'+i+'.jpg'}
if(F>=0){$('fr').hidden=false;$('fr').textContent=T.fr.replace('%s',T.n[F])}
function show(x){['in','qz','res'].forEach(function(i){$(i).hidden=i!==x});scrollTo(0,0)}
function ask(){var k=a.length;if(k===8){fin();return}$('bi').style.width=(k/8*100)+'%';$('qn').textContent=(k+1)+' / 8';$('qt').textContent=T.q[k][0];$('os').innerHTML='';T.q[k][1].forEach(function(s,i){var b=document.createElement('button');b.className='o';b.textContent=s;b.onclick=function(){if(a.length!==k)return;a.push(i);ask()};$('os').appendChild(b)})}
function fin(){var s=[0,0,0,0,0,0];a.forEach(function(i,q){s[P[q][i][0]]+=2.01+q*.001;s[P[q][i][1]]+=1});me=s.indexOf(Math.max.apply(null,s));
$('res').className=U[me]?'':'moon';$('ri').src=im(me);$('ri').alt=T.n[me];$('rn').textContent=T.n[me];$('rs').textContent=T.sidel.replace('%s',T.side[U[me]]);$('rt').textContent=T.tag[me];$('rd').textContent=T.d[me];$('rg').textContent=T.g[me];
var b=pick(me,function(j){return U[j]===U[me]}),r=pick(me,function(j){return U[j]!==U[me]});$('bi1').src=im(b);$('bn').textContent=T.n[b];$('bi2').src=im(r);$('vn').textContent=T.n[r];
if(F>=0){var al=U[F]===U[me];$('vs').hidden=false;$('vt').textContent=T.me+' '+T.n[me]+' × '+T.yo+' '+T.n[F];$('vp').textContent=(al?T.al:T.fl)+' '+m(me,F)+T.pt;$('vd').textContent=me===F?T.same.replace('%s',T.n[me]):al?T.ally:T.foe}
show('res')}
$('go').onclick=function(){a=[];show('qz');ask()};$('ag').onclick=function(){a=[];show('qz');ask()};
if($('pl'))$('pl').href='https://play.google.com/store/apps/details?id=com.mgcommerce.haedal&referrer='+encodeURIComponent('utm_source=herotest&utm_medium='+(F>=0?'friend':'direct')+'&utm_campaign=hd_test_'+L);
$('sh').onclick=function(){var u=B+me+'/',x=T.msg.replace('%s',T.n[me]);if(navigator.share){navigator.share({title:T.h,text:x,url:u}).catch(function(){});return}
var s=x+'\n'+u;function ok(){$('cp').hidden=false}function old(){var e=document.createElement('textarea');e.value=s;document.body.appendChild(e);e.select();var k=false;try{k=document.execCommand('copy')}catch(z){}e.remove();k?ok():prompt('',u)}navigator.clipboard?navigator.clipboard.writeText(s).then(ok,old):old()};
$('sv').onclick=function(){var c=document.createElement('canvas');c.width=1080;c.height=1350;var g=c.getContext('2d'),i=new Image();i.onload=function(){g.fillStyle='#0b0d1c';g.fillRect(0,0,1080,1350);g.drawImage(i,90,30,900,900);var r=g.createLinearGradient(0,760,0,932);r.addColorStop(0,'rgba(11,13,28,0)');r.addColorStop(1,'#0b0d1c');g.fillStyle=r;g.fillRect(0,760,1080,172);
g.textAlign='center';function t(s,z,w,y,l){do{g.font=w+' '+z+'px system-ui,"Malgun Gothic",sans-serif';z-=2}while(g.measureText(s).width>980);g.fillStyle=l;g.fillText(s,540,y)}
t(T.sidel.replace('%s',T.side[U[me]]),44,700,960,'#c9cee6');t(T.n[me],120,900,1080,U[me]?'#ffd277':'#a9b8ff');t(T.tag[me],50,700,1165,'#eef0fa');t(T.card,42,700,1290,'#ffc54d');
c.toBlob(function(b){var f;try{f=new File([b],'hero.jpg',{type:'image/jpeg'})}catch(z){}if(f&&navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f]}).catch(function(){});return}var l=document.createElement('a');l.href=URL.createObjectURL(b);l.download='hero.jpg';l.click()},'image/jpeg',.9)};i.src=im(me)};"""
for k,t in T.items():
    for f in range(-1,6):
        u=f'{S}/{t["path"]}/'; p=t['path']+('' if f<0 else f'/{f}')
        ti=t['title'] if f<0 else t['msg']%t['n'][f]
        alt=''.join(f'<link rel="alternate" hreflang="{x}" href="{S}/{T[x]["path"]}/">' for x in T)
        cta=f'<a class="b" id="pl" rel="noopener">{t["get"]}</a>' if LIVE else f'<p><b>{t["soon"]}</b></p>'
        js={x:t[x] for x in ('n','side','tag','d','g','q','sidel','fr','same','ally','foe','al','fl','pt','me','yo','msg','card','h')}
        o=f'''<!doctype html>
<html lang="{t['lang']}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{e(ti)}</title><meta name="description" content="{e(t['desc'])}">
<link rel="canonical" href="{u}">{alt}<meta property="og:type" content="website"><meta property="og:url" content="{S}/{p}/"><meta property="og:title" content="{e(ti)}"><meta property="og:description" content="{e(t['desc'])}"><meta property="og:image" content="{S}/img/test/og_{k}{'' if f<0 else f}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/img/haedal/icon.png"><style>{CSS}</style></head><body><div class="w"><div class="top"><a href="{t['home']}">{t['homel']}</a><a href="{t['other'][1]}">{t['other'][0]}</a></div>
<div id="in"><h1>{e(t['h'])}</h1><p class="sub">{e(t['sub'])}</p><div class="fr" id="fr" hidden></div><div class="six">{''.join(f'<img src="/img/test/h{i}.jpg" width="760" height="760" alt="{e(t["n"][i])}">' for i in range(6))}</div><button id="go">{t['go']}</button></div>
<div id="qz" hidden><div class="bar"><i id="bi" style="width:0"></i></div><div id="qn"></div><h2 id="qt"></h2><div id="os"></div></div>
<div id="res" hidden><img class="im" id="ri" width="760" height="760" alt=""><p style="margin:14px 0 0">{t['mine']}</p><p class="nm" id="rn" style="margin-top:0"></p><div id="rs"></div><p class="tg" id="rt"></p>
<div class="vs" id="vs" hidden><span id="vt"></span><b id="vp"></b><span id="vd"></span></div><p class="ds" id="rd"></p>
<button id="sh">{t['share']}</button><p id="cp" hidden>{t['copied']}</p><button class="b2" id="sv">{t['save']}</button>
<div class="two"><div><img id="bi1" width="760" height="760" alt=""><span>{t['best']}</span><b id="bn"></b></div><div><img id="bi2" width="760" height="760" alt=""><span>{t['riv']}</span><b id="vn"></b></div></div>
<div class="gm"><h2>{t['gt']}</h2><p>{t['ingame']}: <span id="rg"></span></p><p>{t['gd']}</p>{cta}<a class="b b2" href="{t['yt']}">▶ {t['watch']}</a>{('<p class="ml">'+t['more']+'<br>'+''.join(f'<a href="{x}">{y}</a>' for x,y in t['ml'])+'</p>') if t['ml'] else ''}</div><button class="o" style="text-align:center" id="ag">{t['again']}</button></div>
<footer>{t['foot']}<br><a href="{t['info']}">{t['infol']}</a> · <a href="mailto:contact@mgcommerce.net">contact@mgcommerce.net</a> · MG Commerce(앰지커머스)</footer></div>
<script>var F={f},L='{k}',B='{u}',U={json.dumps(SUN)},P={json.dumps(P)},M={json.dumps({f"{x},{y}":v for (x,y),v in M.items()})},T={json.dumps(js,ensure_ascii=False)};
{JS}</script></body></html>
'''
        os.makedirs(p,exist_ok=True); open(p+'/index.html','w',encoding='utf-8',newline='\n').write(o)
