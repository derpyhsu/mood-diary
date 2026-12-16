# 心情日記
日記 App（Capacitor＋Vue，Android）。中、英、日三語，文案都在 `src/core/i18n.ts`。每天選一個狀態，想寫再寫，回頭看自己有沒有變。

- `npm install && npm run dev`：瀏覽器預覽，資料存在 localStorage
- `npm test`：日期、統計、匯入的測試
- 推到 `main` 會由 GitHub Actions 編 APK；只改文件時 commit 訊息加 `[skip ci]`

## 資料
- `diary.json` 和 `diary.bak.json` 在 App 私有空間，先寫主檔再寫備份檔
- 每天一份備份在手機「文件／MoodDiary」，留 14 份，沒有加密，不含照片
- 凌晨 4 點前算前一天

## 素材
Logo 母檔在 `design/`，設計稿連結在專案文件。
- 照片只記相簿位置＋拍攝時間、檔名、大小，不複製；相簿刪掉就不顯示，紀錄留著
