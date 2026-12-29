"""iPhone 版隱私權政策：版型和共用段落沿用 mood-diary/privacy.html，只換掉和 Android 不同的段落。
跑法：python3 site/build_ios.py。改了 privacy.html 之後要重跑。"""
import os, re
here = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'mood-diary')
page = open(os.path.join(here, 'privacy.html'), encoding='utf-8').read()
# 每種語言：日期、摘要第二句、[段落編號: 內文]
NEW = {
 'zh': ('最後更新：2026 年 12 月 29 日', '照片還是在你的相簿，App 只會讀你放進日記的那幾張。', {
  1: ['每天選的狀態、寫的文字、日期和設定。有放照片的話，還會記下是相簿裡的哪一張、檔名和拍攝時間。這些都存在你的 iPhone 裡，我們沒有伺服器，也沒有使用任何分析工具。',
      '打開 App 或按「檢查更新」時，會問 App Store 有沒有新版，只送出 App 的代號和 iPhone 設定的地區，不含日記內容。'],
  2: ['第一次加照片時，iPhone 會問你要不要讓 App 讀取照片。你可以只開放挑選的幾張，也可以開放全部；就算開放全部，App 也只會讀你放進日記的照片。之後可以在 iPhone 的「設定」裡更改。',
      '原始照片不會被修改，也不會上傳給我們。為了顯示照片，App 會在 iPhone 的暫存空間產生尺寸較小的預覽圖。如果原圖只存在你的 iCloud 照片，iPhone 會先把它下載回來。'],
  3: ['App 不會自己另外存備份檔。如果你開了 iCloud 備份，或用電腦備份 iPhone，日記會包含在裡面，換手機時可以還原。iCloud 備份屬於你、由 Apple 管理，我們無法存取。',
      '你自己匯出的檔案，會存到你選擇的地方。匯出的檔案沒有加密，也不含照片，拿得到檔案的人就看得到內容。'],
  4: ['打開 App 鎖後，由 iPhone 用 Face ID、Touch ID 或密碼確認是不是你。App 只會知道有沒有通過，拿不到你的臉部資料、指紋或密碼。'],
  5: ['打開「晚上提醒我」才會有通知，時間由 iPhone 自己計算。'],
  6: ['任何一天的日記都可以在 App 裡刪掉。刪除 App 後，日記也會一起刪除；你匯出的檔案和 iCloud 備份裡的內容要自己刪。相簿裡的照片不會動到。'],
 }),
 'en': ('Last updated: December 29, 2026', 'Photos stay in your library. The app only reads the ones you add.', {
  1: ['On your iPhone, Mood Diary keeps the mood you pick each day, what you write, the dates and your settings. If you add photos, it also keeps a reference to each one in your library, its file name and the time it was taken. We have no servers and use no analytics tools, so none of it reaches us.',
      'When you open the app or tap “Check for updates”, it asks the App Store whether there is a newer version. Only the app’s ID and your iPhone’s region are sent, never anything from your diary.'],
  2: ['The first time you add a photo, your iPhone asks whether the app may read your photos. You can share only the ones you choose, or all of them. Even with full access, the app only reads photos you add to your diary. You can change this later in iPhone Settings.',
      'Your original photos are not changed or uploaded to us. To show them, the app creates smaller previews in temporary storage on your iPhone. If an original is only in your iCloud Photos, your iPhone downloads it first.'],
  3: ['The app does not make backup files on its own. If you use iCloud Backup, or back up your iPhone to a computer, your diary is included and can be restored on a new phone. Your iCloud backup belongs to you and is managed by Apple; we have no access to it.',
      'Files you export are saved wherever you choose. They are not encrypted and don’t include photos, so anyone who has the file can read it.'],
  4: ['If you turn on the app lock, your iPhone checks that it’s you with Face ID, Touch ID or your passcode. The app only learns whether it passed. It never receives your face data, fingerprint or passcode.'],
  5: ['You only get notifications if you turn on the evening reminder. They are scheduled on your iPhone.'],
  6: ['You can delete any day in the app. Deleting the app deletes your diary too. Files you exported and anything in your iCloud backup stay until you delete them. Photos in your library are not affected.'],
 }),
 'ja': ('最終更新日：2026年12月29日', '写真はアルバムに残ったまま。アプリが読むのは日記に入れた写真だけです。', {
  1: ['こころ日記は、毎日選んだ気分、書いた文章、日付、設定を iPhone に保存します。写真を入れた場合は、アルバムのどの写真か、ファイル名、撮影日時も保存します。サーバーも分析ツールも使っていないため、私たちに届くことはありません。',
      'アプリを開いたときと「アップデートを確認」を押したときに、新しいバージョンがあるか App Store に問い合わせます。送るのはアプリのIDと iPhone の地域だけで、日記の内容は含みません。'],
  2: ['はじめて写真を追加するとき、アプリに写真の読み取りを許可するか iPhone がたずねます。選んだ写真だけを許可することも、すべてを許可することもできます。すべてを許可した場合も、アプリが読むのは日記に入れた写真だけです。あとから iPhone の「設定」で変更できます。',
      '元の写真を変更したり、私たちにアップロードしたりすることはありません。表示のために、小さなプレビュー画像を iPhone の一時領域に作ります。元の写真が iCloud 写真にしかない場合は、iPhone が先にダウンロードします。'],
  3: ['アプリが自動でバックアップファイルを作ることはありません。iCloudバックアップやパソコンでのバックアップを使っている場合、日記もその中に含まれ、新しい iPhone で復元できます。iCloudバックアップはご自身のもので、Apple が管理します。私たちはアクセスできません。',
      '書き出したファイルは、ご自身が選んだ場所に保存されます。暗号化はされず、写真は含まれません。ファイルを持っている人は内容を読めます。'],
  4: ['アプリロックをオンにすると、Face ID、Touch ID、またはパスコードで iPhone が本人確認を行います。アプリにわかるのは認証できたかどうかだけで、顔のデータ、指紋、パスコードを受け取ることはありません。'],
  5: ['「夜にお知らせ」をオンにしたときだけ通知します。iPhone の中で予約するため、サーバーは使いません。'],
  6: ['アプリの中で、どの日の日記も削除できます。アプリを削除すると日記も消えます。書き出したファイルや iCloudバックアップの中の内容は、ご自身で削除してください。アルバムの写真には影響しません。'],
 }),
}
def once(pattern, text, s):
    s, n = re.subn(pattern, lambda m: m.group(1) + text + m.group(2), s, count=1, flags=re.S)
    assert n == 1, pattern
    return s
for lang, (date, line, parts) in NEW.items():
    i = page.index(f'id="{lang}">'); j = page.find('<div class="doc"', i); j = j if j > 0 else page.index('</main>')
    doc = page[i:j]
    doc = once(r'(<p class="meta">).*?(</p>)', date, doc)
    doc = once(r'(<li>.*?</li>\s*<li>.*?<span>).*?(</span></li>)', line, doc)
    for n, ps in parts.items():
        doc = once(rf'(<h2 id="{lang}-{n}">[^<]*</h2>\n).*?(\n<h2|</article>)', '\n'.join(f'<p>{p}</p>' for p in ps), doc)
    page = page[:i] + doc + page[j:]
text = re.sub(r'<(style|script).*?</\1>|<[^>]+>', ' ', page, flags=re.S)
bad = re.findall(r'Android|Google|MoodDiary|文件／|gallery|指紋鎖', text)
assert not bad, bad
assert 'href="../' not in page  # 各 App 網頁不連回工作室首頁
open(os.path.join(here, 'privacy-ios.html'), 'w', encoding='utf-8').write(page)
print('ok', len(page))
