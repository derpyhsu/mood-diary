import re,os,sys
sys.path.insert(0,'/home/claude/store'); sys.path.insert(0,'/home/claude/diary')
cwd=os.getcwd(); os.chdir('/home/claude/diary'); ns={}; s=open('v2.py').read(); exec(s[:s.index("L=dict(")],ns); os.chdir(cwd)
mood=lambda k,n:ns['mood'](k,n).replace('style="display:block;flex:none;"','').replace(' stroke="%s" stroke-width="0"'%ns['C'][k-1],'') if k!=2 else ns['mood'](k,n)
HEART='<g transform="translate(14 -20)"><path d="M172 246C168 342 214 392 292 392C356 392 388 366 384 312M112 292L96 344" fill="none" stroke="{c}" stroke-width="46" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="252" cy="186" rx="25" ry="38" fill="{c}"/><ellipse cx="366" cy="200" rx="25" ry="38" fill="{c}"/></g>'
D={
'zh':dict(hl='zh-Hant',app='心情日記',t='心情日記 隱私權政策',m='最後更新：2026 年 12 月 16 日',st='先講重點',toc='目錄',sum=['你的日記只存在你的手機，我們沒有伺服器，收不到也看不到。','照片留在你的相簿，App 只讀得到你挑的那幾張。','沒有帳號、沒有廣告，也沒有分析追蹤。'],s=[
('存了哪些資料','心情日記在你的手機上存放：每天選的狀態、寫的文字、日期和你的設定；如果你放了照片，還有那些照片在相簿裡的位置、檔名、大小和拍攝時間。我們看不到這些資料。'),
('照片','照片由 Android 系統的選照片畫面挑選，App 不會要求讀取整個相簿。原始照片不會被修改或上傳。為了顯示照片，App 會在手機的暫存空間產生尺寸較小的預覽圖。'),
('備份','App 預設每天在手機的「文件／MoodDiary」存一份備份，保留最近 14 份，不含照片。備份沒有加密，能讀取這個資料夾的人或 App 都可能看到內容，你可以在設定裡關掉。','如果你的手機開了 Android 備份，Android 可能會把日記放進你自己的 Google 帳號備份，換手機時可以還原。這份備份屬於你、由 Google 管理，我們無法存取。','你自己匯出或分享的檔案，會存到你選擇的地方。'),
('App 鎖','打開指紋鎖後，驗證由 Android 系統完成。App 只會知道有沒有通過，拿不到你的指紋、臉部資料或密碼。'),
('通知','只有你打開「晚上提醒我」才會發通知，由手機自己排程，不經過任何伺服器。'),
('你的選擇','你可以在 App 裡刪除任何一天的日記。移除 App 會刪掉 App 內的資料，但「文件／MoodDiary」裡的備份會留著，要自己刪除。相簿裡的照片不會受影響。'),
('兒童','本 App 不是為 13 歲以下兒童設計，也不會刻意收集兒童的資料。'),
('聯絡我們','有問題請寫信到 <a href="mailto:hsuderpy@gmail.com">hsuderpy@gmail.com</a>。政策有修改時會更新本頁和上方日期。')]),
'en':dict(hl='en',app='Mood Diary',t='Mood Diary Privacy Policy',m='Last updated: December 16, 2026',st='The short version',toc='Contents',sum=['Your diary stays on your phone. We run no servers, so we never receive or see it.','Photos stay in your gallery. The app can only read the ones you pick.','There is no account, no ads and no analytics.'],s=[
('What is stored','On your phone, Mood Diary keeps the mood you pick each day, what you write, the dates and your settings. If you add photos, it also keeps their location in your gallery, file name, size and the time they were taken. We cannot see any of this.'),
('Photos','You choose photos with Android’s own photo picker, and the app never asks to read your whole gallery. Your original photos are not changed or uploaded. To show them, the app creates smaller previews in its temporary storage on your phone.'),
('Backups','By default, the app saves one backup a day in Documents/MoodDiary on your phone. It keeps the latest 14 and does not include photos. Backups are not encrypted, so anyone or any app that can read that folder may see them. You can turn this off in Settings.','If Android backup is on for your phone, Android may include your diary in your own Google account backup, so it can be restored on a new phone. That backup belongs to you and is managed by Google; we have no access to it.','Files you export or share are saved wherever you choose to send them.'),
('App lock','If you turn on the app lock, Android does the checking. The app only learns whether it passed. It never receives your fingerprint, face data or PIN.'),
('Notifications','The app sends notifications only if you turn on the evening reminder. Your phone schedules them itself, without any server.'),
('Your choices','You can delete any day in the app. Uninstalling deletes the app’s own data, but backups in Documents/MoodDiary stay until you delete them. Photos in your gallery are not affected.'),
('Children','Mood Diary is not directed at children under 13 and does not knowingly collect their data.'),
('Contact','Questions? Email <a href="mailto:hsuderpy@gmail.com">hsuderpy@gmail.com</a>. If this policy changes, this page and the date above will be updated.')]),
'ja':dict(hl='ja',app='こころ日記',t='こころ日記 プライバシーポリシー',m='最終更新日：2026年12月16日',st='はじめに、大切なこと',toc='目次',sum=['日記はあなたの端末の中だけにあります。サーバーはないので、私たちが受け取ることも、見ることもありません。','写真はアルバムに残ったまま。アプリが読めるのは、選んだ写真だけです。','アカウントも、広告も、分析ツールもありません。'],s=[
('保存するデータ','こころ日記は、毎日選んだ気分、書いた文章、日付、設定を端末に保存します。写真を入れた場合は、その写真のアルバム内の場所、ファイル名、サイズ、撮影日時も保存します。私たちがこれらを見ることはできません。'),
('写真','写真は Android の写真選択画面で選びます。アルバム全体の読み取りは求めません。元の写真を変更したり、アップロードしたりすることもありません。表示のために、小さなプレビュー画像を端末の一時領域に作ります。'),
('バックアップ','初期設定では、1日1回、端末の「Documents/MoodDiary」にバックアップを保存します。最新の14件を残し、写真は含みません。暗号化されていないため、このフォルダを読める人やアプリは内容を見られる可能性があります。設定でオフにできます。','端末の Android バックアップがオンの場合、日記がご自身の Google アカウントのバックアップに含まれ、新しい端末で復元できることがあります。このバックアップはご自身のもので、Google が管理します。私たちはアクセスできません。','書き出したり共有したりしたファイルは、ご自身が選んだ場所に保存されます。'),
('アプリロック','アプリロックをオンにすると、確認は Android が行います。アプリにわかるのは認証できたかどうかだけで、指紋、顔のデータ、暗証番号を受け取ることはありません。'),
('通知','「夜にお知らせ」をオンにしたときだけ通知します。端末の中で予約するため、サーバーは使いません。'),
('データの削除','アプリの中で、どの日の日記も削除できます。アンインストールするとアプリ内のデータは消えますが、「Documents/MoodDiary」のバックアップは残るので、ご自身で削除してください。アルバムの写真には影響しません。'),
('お子さまについて','本アプリは13歳未満のお子さまを対象としておらず、意図的にデータを収集することもありません。'),
('お問い合わせ','ご質問は <a href="mailto:hsuderpy@gmail.com">hsuderpy@gmail.com</a> までメールでお送りください。内容を変更したときは、このページと上の日付を更新します。')])}
docs=''
for l in('en','zh','ja'):
    d=D[l]
    docs+=f'''
<div class="doc" lang="{d['hl']}" id="{l}">
  <div class="head"><div class="wrap">
    <h1>{d['t']}</h1>
    <p class="meta">{d['m']}</p>
    <div class="summary"><h2 class="st">{d['st']}</h2><ul>
{chr(10).join(f'      <li>{mood(k,36)}<span>{x}</span></li>' for k,x in zip((4,3,5),d['sum']))}</ul></div>
  </div></div>
  <div class="wrap body">
    <nav class="toc" aria-label="{d['toc']}"><p>{d['toc']}</p><ol>{''.join(f'<li><a href="#{l}-{i}">{h[0]}</a></li>' for i,h in enumerate(d['s'],1))}</ol></nav>
    <article>{chr(10).join(f'<h2 id="{l}-{i}">{h[0]}</h2>'+chr(10)+chr(10).join(f'<p>{p}</p>' for p in h[1:]) for i,h in enumerate(d['s'],1))}</article>
  </div>
</div>
'''
import urllib.parse
ico=urllib.parse.quote('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="115" fill="#f6c344"/>'+HEART.format(c='#1f1d2b')+'</svg>',safe="/:='\" ").replace('"',"'")
ref=open('ref/pawtale/privacy.html').read(); js=ref[ref.index('<script>\n(()'):ref.index('</script>',ref.index('<script>\n(()'))+9]
hide=re.search(r'html\[data-lang=zh\] \.doc:not.*?\{display:none\}',ref,re.S).group(0)
page=f'''<!DOCTYPE html>
<html lang="en" data-lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Mood Diary Privacy Policy 心情日記 隱私權政策 こころ日記 プライバシーポリシー</title>
<meta name="description" content="Privacy policy for Mood Diary. 心情日記 隱私權政策。こころ日記 プライバシーポリシー。">
<meta name="theme-color" content="#F5F5F8" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#16151D" media="(prefers-color-scheme: dark)">
<link rel="icon" href="data:image/svg+xml,{ico}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Chiron+GoRound+TC:wght@400;500;700&family=Zen+Maru+Gothic:wght@500;700&display=swap" rel="stylesheet">
<style>
:root{{--paper:#F5F5F8;--card:#FFFFFF;--soft:#EBEBF1;--ink:#1F1D2B;--muted:#615F70;--line:#E2E2EA;--head:#FDEBB8;--meta:#5A4A1E;--on:#FFFFFF;
  --body:"Chiron GoRound TC",system-ui,sans-serif}}
@media (prefers-color-scheme:dark){{:root{{--paper:#16151D;--card:#2E2D3A;--soft:#33323F;--ink:#F3F2F7;--muted:#AAA8B8;--line:#33323F;--head:#22212C;--meta:#AAA8B8;--on:#1F1D2B}}}}
html[data-lang=ja]{{--body:"Zen Maru Gothic",system-ui,sans-serif}}
*{{box-sizing:border-box}}
html{{color-scheme:light dark;scroll-padding-top:84px}}
body{{margin:0;overflow-x:clip;background:var(--paper);color:var(--ink);font:400 17px/1.8 var(--body);-webkit-font-smoothing:antialiased}}
a{{color:var(--ink);text-underline-offset:3px}}
:focus-visible{{outline:3px solid var(--ink);outline-offset:3px;border-radius:6px}}
{hide}
.wrap{{max-width:1000px;margin:0 auto;padding:0 clamp(20px,5vw,48px)}}
.top{{position:sticky;top:0;z-index:5;background:color-mix(in srgb,var(--paper) 94%,transparent);backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}}
.top .wrap{{display:flex;align-items:center;gap:12px;min-height:64px}}
.brand{{display:flex;align-items:center;gap:8px;font-weight:700;font-size:20px;line-height:1;white-space:nowrap}}
.brand svg{{width:36px;height:36px;flex:none}}
.langs{{margin-left:auto;display:flex;gap:4px;background:var(--soft);border-radius:999px;padding:4px}}
.langs button{{all:unset;cursor:pointer;min-width:44px;min-height:36px;padding:0 12px;box-sizing:border-box;display:grid;place-items:center;border-radius:999px;font:500 15px/1 var(--body);color:var(--muted);white-space:nowrap}}
.langs button[aria-pressed=true]{{background:var(--ink);color:var(--on)}}
.langs button:focus-visible{{outline:3px solid var(--ink);outline-offset:2px}}
.head{{background:var(--head);padding:clamp(36px,6vw,64px) 0 clamp(28px,4vw,40px)}}
h1{{font-size:clamp(28px,5vw,44px);line-height:1.25;font-weight:700;margin:0 0 8px;text-wrap:balance}}
html[data-lang=zh] h1,html[data-lang=ja] h1{{word-break:keep-all;overflow-wrap:anywhere}}
.meta{{color:var(--meta);font-size:15px;margin:0 0 28px}}
.summary{{background:var(--card);border-radius:28px;padding:24px;max-width:680px}}
.summary .st{{font-size:19px;line-height:1.4;margin:0 0 14px}}
.summary ul{{margin:0;padding:0;list-style:none;display:grid;gap:14px}}
.summary li{{display:flex;gap:14px;align-items:flex-start;line-height:1.6}}
.summary li svg{{flex:none;margin-top:-4px}}
.body{{display:grid;grid-template-columns:200px minmax(0,680px);gap:48px;padding-top:40px;padding-bottom:72px}}
.toc{{position:sticky;top:88px;align-self:start;font-size:15px}}
.toc p{{margin:0 0 8px;color:var(--muted);font-weight:500}}
.toc ol{{margin:0 0 0 -12px;padding:0;list-style:none}}
.toc a{{display:block;padding:6px 12px;border-radius:12px;text-decoration:none;line-height:1.5}}
.toc a:hover{{background:var(--soft)}}
article h2{{font-size:22px;line-height:1.35;margin:40px 0 10px}}
article h2:first-child{{margin-top:0}}
article p{{margin:0 0 14px;max-width:36em;text-wrap:pretty}}
footer{{border-top:1px solid var(--line);padding:28px 0 36px;font-size:15px}}
footer .wrap{{display:flex;flex-wrap:wrap;gap:4px 28px}}
footer a{{min-height:44px;display:inline-flex;align-items:center}}
@media (max-width:820px){{.body{{grid-template-columns:1fr;gap:28px}} .toc{{position:static}} .toc a{{min-height:44px;display:flex;align-items:center}}}}
@media (max-width:420px){{.brand{{font-size:18px}} .langs button{{padding:0 8px;font-size:14px;min-width:40px;min-height:40px}} .summary{{padding:20px}}}}
</style>
</head>
<body>
<header class="top"><div class="wrap">
  <div class="brand"><svg viewBox="0 0 512 512" aria-hidden="true"><rect width="512" height="512" rx="115" fill="#F6C344"/>{HEART.format(c='#1F1D2B')}</svg><span lang="en">Mood Diary</span><span lang="zh-Hant">心情日記</span><span lang="ja">こころ日記</span></div>
  <nav class="langs" aria-label="Language"><button type="button" data-set="en">EN</button><button type="button" data-set="zh">中文</button><button type="button" data-set="ja">日本語</button></nav>
</div></header>
<main>
{docs}
</main>
<footer><div class="wrap">
  <a href="mailto:hsuderpy@gmail.com">hsuderpy@gmail.com</a>
  <a href="../">Derpy Studio</a>
</div></footer>
{js}
</body>
</html>
'''
os.makedirs('mood-diary',exist_ok=True); open('mood-diary/privacy.html','w').write(page); print(len(page))
