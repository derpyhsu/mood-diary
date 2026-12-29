import { computed, ref } from 'vue'
import { parse } from './days.ts'
import { platform } from './platform.ts'
export type Lang = 'zh' | 'en' | 'ja'
export type LangSetting = 'system' | Lang
type P = Record<string, any>
type V = string | ((p: P) => string)
const d = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`
const ph = (n: number) => `${n} ${n === 1 ? 'photo' : 'photos'}`
// 三種語言各自照母語的說法寫，不逐字對翻。順序：中、英、日。
const M: Record<string, [V, V, V]> = {
  app: ['心情日記', 'Mood Diary', 'こころ日記'],
  m1: ['低落', 'Low', '落ち込み'], m2: ['煩', 'Annoyed', 'イライラ'], m3: ['平常', 'Okay', 'ふつう'], m4: ['滿足', 'Content', '満足'], m5: ['開心', 'Happy', 'うれしい'],
  h1: ['幾個字就好，寫不出來也沒關係', 'A few words is plenty. None is fine too.', 'ひとことで大丈夫。書けなくても大丈夫。'],
  h2: ['全部倒出來，寫完可以不留', 'Let it all out. You don’t have to keep it.', 'ぜんぶ吐き出そう。残さなくてもいい。'],
  h3: ['平平的一天，記一句就好', 'An ordinary day. One line will do.', 'いつもの一日。ひとことだけ残そう。'],
  h4: ['哪一件事，讓今天沒有白過？', 'What made today worth it?', '今日、よかったことは何だった？'],
  h5: ['趁現在快記下來，以後翻到會笑', 'Write it down now. You’ll smile at it later.', '今のうちに書いておこう。あとで笑顔になれる。'],
  today: ['今天', 'Today', '今日'], overview: ['綜觀', 'Overview', 'ふりかえり'], diary: ['日記', 'Diary', '日記'], settings: ['設定', 'Settings', '設定'], back: ['返回', 'Back', '戻る'],
  askToday: ['今天是哪一種？', 'How was today?', '今日はどんな日？'], askThen: ['那天是哪一種？', 'How was that day?', 'その日はどんな日？'],
  askHint: ['選一個最像的就好', 'Pick the closest one', 'いちばん近いものを選ぼう'], state: ['狀態', 'Mood', '気分'],
  write: ['寫一點', 'Write a little', '少し書く'], writeMore: ['接著寫', 'Keep writing', '続きを書く'], enough: ['這樣就好', 'That’s enough', 'これでOK'],
  save: ['存起來', 'Save', '保存'], saved: ['存好了', 'Saved', '保存しました'], placeholder: ['想到什麼就寫什麼', 'Whatever comes to mind', '思いついたことをそのまま'], entry: ['日記內容', 'Entry', '日記の本文'],
  changeMood: ['換一個狀態', 'Change mood', '気分を変える'], moodTap: [(p) => `${p.m}，換一個狀態`, (p) => `${p.m}. Change mood`, (p) => `${p.m}。気分を変える`],
  drop: ['倒完了，不留文字', 'Done, don’t keep it', '書いたけど残さない'], dropQ: ['不留文字？', 'Let the words go?', '文章を残さない？'],
  dropP: ['這天寫的字會清掉，找不回來。還是會記得這天是「煩」。', 'What you wrote will be erased for good. The day still counts as “Annoyed”.', '書いた文章は消えて、元に戻せません。「イライラ」の記録は残ります。'],
  dropY: ['清掉文字', 'Erase the words', '文章を消す'], dropN: ['先留著', 'Keep it', '残しておく'], dropped: ['文字沒有留下來', 'Gone', '文章は残していません'],
  delDay: ['刪掉這天', 'Delete this day', 'この日を削除'], delQ: [(p) => `刪掉 ${p.d}？`, (p) => `Delete ${p.d}?`, (p) => `${p.d}を削除しますか？`],
  delP: ['這天的狀態和寫的字都會刪掉。相簿裡的照片不會動。', 'The mood and the words will be deleted. Your photos stay in your gallery.', '気分と文章が削除されます。アルバムの写真はそのままです。'], del: ['刪掉', 'Delete', '削除'], cancel: ['取消', 'Cancel', 'キャンセル'], deleted: ['刪掉了', 'Deleted', '削除しました'],
  soFar: [(p) => `${p.m}，到今天`, (p) => `${p.m}, so far`, (p) => `${p.m}、今日まで`], prevMonth: ['上個月', 'Previous month', '前の月'], nextMonth: ['下個月', 'Next month', '次の月'],
  notYet: ['還沒到', 'not yet', 'まだ'], missing: ['沒有記，點一下補上', 'nothing yet, tap to add', '記録なし、タップして追加'], comma: ['，', ', ', '、'],
  hNone: [(p) => `${p.m}還沒有紀錄`, (p) => `Nothing in ${p.m} yet`, (p) => `${p.m}の記録はまだありません`], hFew: [(p) => `記了 ${p.n} 天`, (p) => `${d(p.n)} so far`, (p) => `${p.n}日分の記録`],
  hMix: ['各種日子都有', 'A bit of everything', 'いろいろな日がありました'], hMost: [(p) => `多半是${p.m}的日子`, (p) => `Mostly ${p.m.toLowerCase()} days`, (p) => `「${p.m}」の日が多め`], hTop: [(p) => `最常是${p.m}的日子`, (p) => `${p.m} came up most`, (p) => `いちばん多いのは「${p.m}」`],
  cWait: ['滿 7 天之後，就會跟上個月比比看', 'After 7 days, you’ll see how it compares with last month', '7日分たまると、先月と比べられます'],
  cNoPrev: [(p) => `${p.pm}的紀錄不夠多，先不比較`, (p) => `Not enough days in ${p.pm} to compare`, (p) => `${p.pm}の記録が少ないので、比較はまだです`],
  cLowLess: [(p) => `低落和煩的日子，比例比 ${p.pm}少`, (p) => `A smaller share of hard days than ${p.pm}`, (p) => `つらい日の割合は、${p.pm}より少なめ`], cLowMore: [(p) => `低落和煩的日子，比例比 ${p.pm}多`, (p) => `A larger share of hard days than ${p.pm}`, (p) => `つらい日の割合は、${p.pm}より多め`],
  cHiMore: [(p) => `滿足和開心的日子，比例比 ${p.pm}多`, (p) => `A larger share of good days than ${p.pm}`, (p) => `よかった日の割合は、${p.pm}より多め`], cHiLess: [(p) => `滿足和開心的日子，比例比 ${p.pm}少`, (p) => `A smaller share of good days than ${p.pm}`, (p) => `よかった日の割合は、${p.pm}より少なめ`],
  cSame: [(p) => `跟 ${p.pm}差不多，穩穩的`, (p) => `About the same as ${p.pm}. Steady.`, (p) => `${p.pm}とだいたい同じ。安定しています`],
  nDays: [(p) => `${p.m} ${p.n} 天`, (p) => `${p.m}: ${d(p.n)}`, (p) => `${p.m} ${p.n}日`], goCompare: [(p) => `看看${p.m}的時候，以前和現在各寫了什麼`, (p) => `${p.m} days: what you wrote then and now`, (p) => `「${p.m}」の日、前と今で何を書いた？`],
  same: [(p) => `同樣是${p.m}的日子`, (p) => `${p.m} days`, (p) => `「${p.m}」の日`], cmpLine: [(p) => `${p.a}有 ${p.x} 天，${p.b}到今天 ${p.y} 天`, (p) => `${d(p.x)} in ${p.a}, ${d(p.y)} so far in ${p.b}`, (p) => `${p.a}は${p.x}日、${p.b}は今日まで${p.y}日`],
  otherMood: ['換一種狀態', 'Switch mood', '気分を切り替える'], before: ['以前', 'Back then', '以前'], recent: ['最近', 'Recently', '最近'],
  diff: [(p) => `一樣是${p.m}，有什麼不一樣嗎？`, () => 'Same mood. Has anything changed?', (p) => `同じ「${p.m}」でも、何か変わった？`], later: ['再過一陣子，這裡會多一篇以前的，讓你對照。', 'In a while, an older entry will show up here to compare with.', 'しばらくすると、ここに前の日記が並んで比べられます。'],
  others: [(p) => `其他${p.m}的日子`, (p) => `More ${p.m.toLowerCase()} days`, (p) => `ほかの「${p.m}」の日`], noWords: [(p) => `${p.m}的日子還沒寫過字。`, (p) => `No words on ${p.m.toLowerCase()} days yet.`, (p) => `「${p.m}」の日の文章はまだありません。`],
  empty: ['還沒有日記', 'No entries yet', 'まだ日記がありません'], addToday: ['記今天', 'Add today', '今日を記録'],
  gDaily: ['每天', 'Daily', '毎日'], remind: ['晚上提醒我', 'Evening reminder', '夜にお知らせ'], time: ['時間', 'Time', '時刻'], remindP: ['今天記過就不會再提醒。', 'No reminder on days you’ve already logged.', '記録した日はお知らせしません。'],
  gLook: ['外觀', 'Appearance', '表示'], theme: ['主題', 'Theme', 'テーマ'], size: ['文字大小', 'Text size', '文字サイズ'], lang: ['語言', 'Language', '言語'], sys: ['跟隨系統', 'System', '端末に合わせる'], light: ['淺色', 'Light', 'ライト'], dark: ['深色', 'Dark', 'ダーク'], szm: ['標準', 'Standard', '標準'], szl: ['大', 'Large', '大'], szxl: ['特大', 'Extra large', '特大'],
  gAbout: ['關於', 'About', 'このアプリについて'], privacy: ['隱私權政策', 'Privacy policy', 'プライバシーポリシー'],
  gKeep: ['保管', 'Safekeeping', '保管'], lock: ['指紋鎖', 'App lock', 'アプリロック'], backup: ['自動備份', 'Auto backup', '自動バックアップ'], export: ['匯出全部日記', 'Export everything', 'すべて書き出す'], restore: ['從備份放回來', 'Restore from backup', 'バックアップから復元'],
  bOff: ['自動備份關著。', 'Auto backup is off.', '自動バックアップはオフです。'], bFail: ['剛剛沒備份成功，請先匯出一份放到別的地方。', 'The last backup didn’t work. Please export a copy somewhere safe.', 'バックアップできませんでした。書き出して別の場所に保存してください。'], bNone: ['記下第一天之後就會開始備份。', 'Backups start after your first day.', '最初の記録のあとに始まります。'], bAt: [(p) => `上次備份：${p.t}`, (p) => `Last backup: ${p.t}`, (p) => `前回のバックアップ：${p.t}`],
  bWhere: ['備份在手機的「文件／MoodDiary」，留最近 14 份，沒有加密，也不含照片。偶爾匯出一份到雲端硬碟，手機掉了也不怕。', 'Backups are in Documents/MoodDiary on this phone. The latest 14 are kept, unencrypted and without photos. Export a copy to your cloud drive now and then, in case you lose your phone.', 'バックアップは端末の「Documents/MoodDiary」に最新14件まで保存されます。暗号化はされず、写真は含まれません。ときどきクラウドにも書き出しておくと安心です。'],
  xJson: ['備份檔，之後可以放回來', 'Backup file (can be restored)', 'バックアップ（復元できます）'], xTxt: ['文字檔，直接打開就能讀', 'Text file (easy to read)', 'テキスト（そのまま読めます）'], xFail: ['匯出失敗，再試一次', 'Export failed. Please try again.', '書き出せませんでした。もう一度お試しください'],
  restored: [(p) => `放回 ${p.n} 天`, (p) => `${d(p.n)} restored`, (p) => `${p.n}日分を復元しました`], already: ['都已經在裡面了', 'Everything’s already here', 'すべて入っています'], badFile: ['這個檔案不是心情日記的備份', 'This isn’t a Mood Diary backup', 'こころ日記のバックアップではありません'],
  needNotify: ['要先在手機設定允許通知', 'Allow notifications in your phone’s settings first', '先に端末の設定で通知を許可してください'], needLock: ['手機要先設好螢幕鎖', 'Set up a screen lock on your phone first', '先に端末の画面ロックを設定してください'], lockOn: ['打開指紋鎖', 'Turn on app lock', 'アプリロックをオンにする'], lockOff: ['關掉指紋鎖', 'Turn off app lock', 'アプリロックをオフにする'], lockAsk: ['打開你的日記', 'Open your diary', '日記をひらく'], unlock: ['解鎖', 'Unlock', 'ロック解除'],
  nBody: ['點一下就好，想寫再寫。', 'One tap is enough. Write only if you want to.', 'タップするだけ。書くのは気が向いたらで。'],
  saveFail: ['剛剛寫的沒存進去，手機空間可能滿了。', 'That didn’t save. Your phone may be full.', '保存できませんでした。空き容量が足りないかもしれません。'], exportNow: ['先匯出', 'Export', '書き出す'],
  broken: ['日記檔案讀不出來', 'Your diary can’t be read', '日記を読み込めません'], brokenP: ['原本的檔案還在，沒有被動過。手機的「文件／MoodDiary」裡有每天的備份，選最新的一份放回來就好。', 'The original file is untouched. There are daily backups in Documents/MoodDiary. Pick the latest one to restore.', '元のファイルはそのまま残っています。「Documents/MoodDiary」に毎日のバックアップがあるので、最新のものを選んでください。'], pickBackup: ['選備份檔', 'Choose a backup', 'バックアップを選ぶ'],
  // 照片
  pAdd: ['加照片', 'Add photos', '写真を追加'],
    pFail: ['照片讀不到，再試一次', 'Couldn’t load photos. Please try again.', '写真を読み込めませんでした。もう一度お試しください'],
  pDenied: ['要先到手機的「設定」，讓心情日記看得到照片', 'Allow photo access in your phone’s Settings first', '先に端末の「設定」で写真へのアクセスを許可してください'],
  pNone: ['沒有挑到新的照片', 'No new photos picked', '新しい写真は選ばれていません'],
  pRemove: ['拿掉這張', 'Remove', 'この写真を外す'], pRemoved: ['拿掉了，相簿裡的還在', 'Removed here. It’s still in your gallery.', '外しました。アルバムには残っています'], pOpen: [(p) => `第 ${p.n} 張照片`, (p) => `Photo ${p.n}`, (p) => `写真 ${p.n}`], pMax: [(p) => `一天最多 ${p.n} 張`, (p) => `Up to ${p.n} a day`, (p) => `1日${p.n}枚までです`],
  version: ['版本', 'Version', 'バージョン'], upCheck: ['檢查更新', 'Check for updates', 'アップデートを確認'], upNow: ['查詢中…', 'Checking…', '確認中…'],
  upLatest: ['已經是最新的了', 'You’re up to date', '最新の状態です'], upFail: ['現在查不到，晚點再試試', 'Couldn’t check. Try again later.', '今は確認できません。あとで試してください'],
  upNew: ['有新版可以換了', 'A new version is here', '新しいバージョンがあります'], upNewP: ['換成新版，寫過的日記都還在。', 'Your diary stays just as it is.', 'アップデートしても、日記はそのまま残ります。'], upGo: ['去更新', 'Update', 'アップデート'], upLater: ['先不用', 'Not now', 'あとで'],
  upReady: ['新版下載好了', 'The new version is ready', '新しいバージョンの準備ができました'], upReadyP: ['重新打開就會換成新版，日記都還在。', 'Reopen the app to switch. Your diary stays just as it is.', '開き直すと新しくなります。日記はそのままです。'], upRestart: ['現在重開', 'Reopen now', '今すぐ開き直す'],
}
// iPhone 版說法不同的地方：沒有「文件／MoodDiary」的備份，鎖是 Face ID 或密碼，照片要相簿權限
const I: typeof M = {
  lock: ['App 鎖', 'App lock', 'アプリロック'], lockOn: ['打開 App 鎖', 'Turn on app lock', 'アプリロックをオンにする'], lockOff: ['關掉 App 鎖', 'Turn off app lock', 'アプリロックをオフにする'],
  needLock: ['iPhone 要先設好密碼', 'Set up a passcode on your iPhone first', '先に iPhone のパスコードを設定してください'],
  needNotify: ['要先到 iPhone 的「設定」允許通知', 'Allow notifications in iPhone Settings first', '先に iPhone の「設定」で通知を許可してください'],
  bWhere: ['有開 iCloud 備份的話，日記會跟著 iPhone 一起備份。刪掉 App，日記也會不見，偶爾匯出一份放到別的地方比較安心。備份檔沒有加密，也不含照片。', 'If iCloud Backup is on, your diary is backed up with your iPhone. Deleting the app deletes your diary too, so export a copy now and then. Exported files are not encrypted and don’t include photos.', 'iCloudバックアップがオンなら、日記も iPhone と一緒にバックアップされます。アプリを削除すると日記も消えるので、ときどき書き出しておくと安心です。書き出したファイルは暗号化されず、写真は含まれません。'],
  brokenP: ['原本的檔案還在，沒有被動過。之前有匯出過備份的話，選最新的一份放回來就好。', 'The original file is untouched. If you’ve exported a backup before, pick the latest one to restore.', '元のファイルはそのまま残っています。以前に書き出したバックアップがあれば、最新のものを選んでください。'],
  saveFail: ['剛剛寫的沒存進去，iPhone 空間可能滿了。', 'That didn’t save. Your iPhone may be full.', '保存できませんでした。iPhone の空き容量が足りないかもしれません。'],
  delP: ['這天的狀態和寫的字都會刪掉。相簿裡的照片不會動。', 'The mood and the words will be deleted. Your photos stay in the Photos app.', '気分と文章が削除されます。「写真」アプリの写真はそのままです。'],
  pRemoved: ['拿掉了，相簿裡的還在', 'Removed here. It’s still in the Photos app.', '外しました。「写真」アプリには残っています'],
}
export const setting = ref<LangSetting>('system')
const sysLang = (): Lang => { for (const l of navigator.languages ?? [navigator.language]) { const s = l.slice(0, 2).toLowerCase(); if (s === 'zh' || s === 'en' || s === 'ja') return s as Lang } return 'en' }
export const lang = computed<Lang>(() => (setting.value === 'system' ? sysLang() : setting.value))
export const LOCALE = { zh: 'zh-TW', en: 'en-US', ja: 'ja-JP' }
export function t(k: string, p: P = {}): string { const v = ((platform.ios && I[k]) || M[k])[{ zh: 0, en: 1, ja: 2 }[lang.value]]; return typeof v === 'function' ? v(p) : v }
export const moodName = (m: number) => t('m' + m)
export const moodHint = (m: number) => t('h' + m)
const fmt = (k: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LOCALE[lang.value], o).format(parse(k))
const WZ = '日一二三四五六', WJ = '日月火水木金土'
export const week = computed(() => (lang.value === 'zh' ? [...WZ] : lang.value === 'ja' ? [...WJ] : ['S', 'M', 'T', 'W', 'T', 'F', 'S']))
export function label(k: string) { const x = parse(k), m = x.getMonth() + 1, n = x.getDate(), w = x.getDay(); return lang.value === 'zh' ? `${m} 月 ${n} 日 星期${WZ[w]}` : lang.value === 'ja' ? `${m}月${n}日（${WJ[w]}）` : fmt(k, { weekday: 'long', month: 'short', day: 'numeric' }) }
export function short(k: string) { const x = parse(k), m = x.getMonth() + 1, n = x.getDate(); return lang.value === 'zh' ? `${m} 月 ${n} 日` : lang.value === 'ja' ? `${m}月${n}日` : fmt(k, { month: 'short', day: 'numeric' }) }
export function dayLine(k: string) { const x = parse(k), n = x.getDate(), w = x.getDay(); return lang.value === 'zh' ? `${n} 日 星期${WZ[w]}` : lang.value === 'ja' ? `${n}日（${WJ[w]}）` : fmt(k, { weekday: 'short', day: 'numeric' }) }
export const monthName = (m: string) => (lang.value === 'zh' ? `${Number(m.slice(5))} 月` : lang.value === 'ja' ? `${Number(m.slice(5))}月` : fmt(m + '-01', { month: 'long' }))
export const monthShort = (m: string) => (lang.value === 'en' ? fmt(m + '-01', { month: 'short' }) : monthName(m))
export const year = (m: string) => (lang.value === 'zh' ? `${m.slice(0, 4)} 年` : lang.value === 'ja' ? `${m.slice(0, 4)}年` : m.slice(0, 4))
export const yearMonth = (m: string) => (lang.value === 'en' ? `${monthName(m)} ${year(m)}` : lang.value === 'zh' ? `${year(m)} ${monthName(m)}` : year(m) + monthName(m))
export const when = (ms: number) => new Intl.DateTimeFormat(LOCALE[lang.value], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(ms)
export const _M = M, _I = I
