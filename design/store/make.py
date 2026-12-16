import base64,os,re,sys
from playwright.sync_api import sync_playwright
sys.path.insert(0,'/home/claude/diary'); os.chdir('/home/claude/diary')
ns={}; src=open('v2.py').read(); exec(src[:src.index("L=dict(")],ns); import icons
mood=ns['mood']; C=ns['C']; os.chdir('/home/claude/mood-diary/design/store')
N='/home/claude/mood-diary/node_modules/'
b64=lambda p:base64.b64encode(open(p,'rb').read()).decode()
css=re.sub(r'url\(\.?/?(files/[^)]+?)\)',lambda m:f"url(file://{N}@fontsource-variable/chiron-goround-tc/{m.group(1)})",open(N+'@fontsource-variable/chiron-goround-tc/wght.css').read())
ja=f"@font-face{{font-family:'Maru JA';font-weight:400 900;src:url(file://{N}@fontsource/zen-maru-gothic/files/zen-maru-gothic-japanese-700-normal.woff2)}}"
F={'zh':"'Chiron GoRound TC Variable'",'en':"'Chiron GoRound TC Variable'",'ja':"'Maru JA','Chiron GoRound TC Variable'"}
S=[(3,dict(zh=('選狀態','今天是哪一種？'),en=('Pick a mood','How was today?'),ja=('気分を選ぶ','今日はどんな日？'))),
(4,dict(zh=('每月綜觀','一個月，一眼看完'),en=('Overview','Your month at a glance'),ja=('ふりかえり','ひと月をひと目で'))),
(1,dict(zh=('對照','以前的你，現在的你'),en=('Then and now','Same mood, a month apart'),ja=('くらべる','前の自分と、今の自分'))),
(0,dict(zh=('日記','照片和心情放在一起'),en=('Diary','Photos next to your words'),ja=('日記','写真と気分をいっしょに'))),
(3,dict(zh=('寫一點','想寫再寫，不寫也可以'),en=('Write a little','Write only if you want to'),ja=('書く','書くのは、気が向いたら'))),
(1,dict(zh=('煩的時候','倒完就好，不用留著'),en=('Annoyed?','Let it out, then let it go'),ja=('イライラの日','吐き出したら、残さない'))),
(4,dict(zh=('指紋鎖','鎖起來，安心寫'),en=('App lock','Locked, just for you'),ja=('アプリロック','ロックして、安心して書く'))),
(2,dict(zh=('深色','睡前寫，也不刺眼'),en=('Dark mode','Easy on the eyes at night'),ja=('ダークモード','寝る前でも、まぶしくない')))]
T=dict(zh=('心情日記','大多數日子都很平常，那也很好'),en=('Mood Diary','Most days are okay. That’s okay.'),ja=('こころ日記','ふつうの日も、いい日。'))
with sync_playwright() as p:
    b=p.chromium.launch()
    def shot(html,w,h,out):
        open('t.html','w').write(f'<meta charset=utf-8><style>{css}{ja}*{{box-sizing:border-box}}body{{margin:0}}</style>'+html)
        g=b.new_page(viewport=dict(width=w,height=h)); g.goto('file:///home/claude/mood-diary/design/store/t.html'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(250); m=g.evaluate("Math.max(0,...[...document.querySelectorAll('div')].filter(x=>x.style.whiteSpace).map(x=>x.getBoundingClientRect().width))"); assert m<=984,(out,m); g.screenshot(path=out); g.close()
    for l in F:
        os.makedirs(l,exist_ok=True)
        for n,(c,t) in enumerate(S,1):
            a,z=t[l]; im=b64(f'/tmp/shots/{l}-{n}.png')
            shot(f'''<div style="width:1080px;height:1920px;background:#1f1d2b;color:#f3f2f7;font-family:{F[l]},sans-serif;display:flex;flex-direction:column;align-items:center;padding-top:96px"><div style="background:{C[c]};color:#1a1826;border-radius:40px;padding:12px 32px;font-size:36px;line-height:48px;font-weight:700">{a}</div><div style="font-size:72px;line-height:96px;font-weight:700;margin-top:24px;white-space:nowrap">{z}</div><div style="margin-top:56px;padding:16px;border-radius:72px;background:#3a3848"><img src="data:image/png;base64,{im}" style="display:block;width:700px;height:1400px;border-radius:56px"></div></div>''',1080,1920,f'{l}/{n}.png')
        n,s=T[l]; row=''.join(mood(k,112) for k in (1,2,3,4,5))
        shot(f'''<div style="width:1024px;height:500px;background:#f6c344;color:#1f1d2b;font-family:{F[l]},sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center"><div style="display:flex;align-items:center;gap:8px">{icons.svg('heart',150,0)}<span style="font-size:80px;font-weight:700;line-height:100px">{n}</span></div><div style="font-size:34px;line-height:48px;font-weight:700;margin-top:4px">{s}</div><div style="display:flex;gap:24px;margin-top:32px;background:#fff;border-radius:80px;padding:20px 40px">{row}</div></div>''',1024,500,f'{l}/feature.png')
    shot(icons.svg('heart',512,0),512,512,'icon-512.png')
os.remove('t.html')
