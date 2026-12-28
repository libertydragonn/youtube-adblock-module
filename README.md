# YouTube Enhance Module (Surge / Shadowrocket)

YouTube & YouTube Music 去廣告模組（已移除第三方 Cloudflare Worker 中轉與上游腳本依賴，並將腳本鎖定至固定 commit SHA），**僅支援 iOS / iPadOS**，適用於 **[Surge](https://apps.apple.com/us/app/surge-6/id1442620678)** 與 **[Shadowrocket（小火箭）](https://apps.apple.com/us/app/shadowrocket/id932747118)**。

## 🎥 YouTube Enhance

- **功能**：去廣告、畫中畫、背景播放（本機改寫 Protobuf 回應，無第三方伺服器中轉）、字幕自動翻譯（**於字幕網址附加 `&tlang=`，實際翻譯由 YouTube 官方伺服器完成，非離線／本機翻譯**）
- **支援系統**：僅支援 **iOS / iPadOS**（不支援 Android / Windows 等其他平台）
- **適用 App**：YouTube & YouTube Music
- **支援客戶端（App Store 下載）**：
  - [Surge（App Store）](https://apps.apple.com/us/app/surge-6/id1442620678)
  - [Shadowrocket 小火箭（App Store）](https://apps.apple.com/us/app/shadowrocket/id932747118)
- **安裝連結**：
  - 模組內 `script-path` 已鎖定至不可變的固定 commit SHA（[`f5b5eb9`](https://github.com/libertydragonn/youtube-adblock-module/commit/f5b5eb9bfc010252e6b94c7211192e749ed4fdde)），不會因為後續 `master` 變動而在背景靜默替換客戶端執行的 JS 腳本。
  - 一般安裝連結（會取得最新模組檔，但其內 `script-path` 仍鎖定於固定 commit）：

```text
https://raw.githubusercontent.com/libertydragonn/youtube-adblock-module/master/YouTube.Enhance.sgmodule
```

- **直接連結**：[YouTube.Enhance.sgmodule](https://raw.githubusercontent.com/libertydragonn/youtube-adblock-module/master/YouTube.Enhance.sgmodule)
- **若連 `.sgmodule` 檔也想完全固定版本**：可從 GitHub 點開特定 commit 的 `YouTube.Enhance.sgmodule` → **Raw** 取得該 commit 的安裝連結。

## ⚠️ 使用前必看

- **僅支援 iOS / iPadOS**：需在 iPhone 或 iPad 上安裝上述 App Store 代理客戶端使用。
- **必須連接代理節點（例如 VLESS、WireGuard 等）**：使用時需先在 Surge / Shadowrocket 連接可用的代理節點：
  - **自行搭建**：可在 VPS 上部署 [3x-ui](https://github.com/MHSanaei/3x-ui) 等面板建立 VLESS 節點。
  - **沒有 VPS 的替代方案**：可前往 [Proton VPN](https://protonvpn.com/) 註冊帳號，於官網後台下載 **WireGuard 配置檔**，再匯入 Surge / Shadowrocket 連線使用。
- **必須開啟 MITM（HTTPS 解密）** 並安裝且在系統設定中完全信任對應的 CA 憑證，去廣告與增強功能才能正常生效：
  - **Surge**：開啟 `MITM`（並啟用 CA 憑證與系統信任）。
  - **Shadowrocket**：前往「設定 → HTTPS 解密」，開啟 **HTTPS 解密** 並產生／安裝／信任 CA 憑證，再到「配置 → 模組」貼上上方連結新增模組。
- 安裝或更新模組後，請在客戶端更新外部資源，並將 YouTube App 完全劃掉後重新開啟。

## 🔋 省電與發熱優化建議

1. **關閉詳細日誌與調試模式**：日常使用務必關閉客戶端詳細日誌（Shadowrocket：「資料 → 代理 → 關閉日誌記錄」；Surge：`loglevel = notify`），並確保模組參數「啟用調試模式」保持 `false`，避免持續寫入大量日誌造成耗電與發熱。
2. **調整畫質與適時開關模組**：因 YouTube 將 `/initplayback` 與影片串流 `/videoplayback` 放在同一域名（`*.googlevideo.com`），MITM 開啟期間所有影片流量都會經由本機 CPU 解密與重新加密；看片建議選 **1080p**（大幅降低碼率與 MITM 運算負擔），不看 YouTube 時可暫時關閉模組。
3. **選擇較省電的代理協議**：優先使用 **VLESS + Reality (TCP/Vision)** 或 **WireGuard**，比 XHTTP + HTTP/2 Mux 更省電且發熱更低。
4. **避免不必要的 MITM 與 `0.0.0.0` DNS 封鎖**：減少同時開啟多個 App 的 MITM（如非必要可關閉其他 App 解密），並避免使用會回傳 `0.0.0.0` 的廣告過濾 DNS 封鎖 `metrics.icloud.com` 等系統域名，否則 iOS 會頻繁重試喚醒網路。

## 🔒 安全清理、驗證與邊界說明

本倉庫由 [`Maasea/sgmodule`](https://github.com/Maasea/sgmodule) fork 後進行修改與清理，採 **單一腳本（`youtube.response.js`）＋原生零 JS `[Map Local]`** 架構：

### 已移除項目
1. **移除第三方閉源 Cloudflare Worker 與冗餘腳本（`youtube.request.js`、`youtube.ump.js`）**
   - 上游新版寫死第三方伺服器 `init-stream.maasea.workers.dev`，會將 `*.googlevideo.com/initplayback` 請求連同明文解密金鑰 `ck`（`clientKey`）轉送給原作者伺服器，存在解密帳號憑證／Cookie 與記錄觀看行為的隱私風險。
   - 本倉庫已移除上述腳本與 `log_event`／`config` 攔截規則（包含舊版殘留的 `translate.google.com` 歌詞翻譯死碼），改以客戶端原生 `[Map Local]` 對 `initplayback.+&(oad|ack)` 直接回傳空 `200`。
2. **移除 `youtube.response.js` 內未使用的敏感與外連程式碼**
   - 移除 `youtube.response.config.*` / `youtube.ump.encrypted.*` Protobuf 類別、`onesieHotConfig`（`clientKey`/`encryptKey`）提取與 `YouTubeConfig` 寫入，以及未使用的 `$httpClient` / `$task.fetch` 方法。
   - 將檔案內 **Section 2（全部自訂回應處理邏輯與客戶端適配層）** 格式化為易讀多行 JS 並補上空值防護。
3. **鎖定 `script-path` 為不可變 commit SHA**
   - [YouTube.Enhance.sgmodule](YouTube.Enhance.sgmodule) 的 `script-path` 已從原本的浮動 `master`（且原指向上游 `Maasea/sgmodule`）改為鎖定固定 commit SHA `f5b5eb9bfc010252e6b94c7211192e749ed4fdde`。
4. **移除與 YouTube 無關的其他模組與腳本**
   - 刪除原倉庫中其餘 6 個非 YouTube 模組（`Alidns`、`Bilibili.Helper`、`KeepAds`、`SRSS`、`URLRewrite`、`WeRead`）及對應的 7 個腳本目錄（共 34 個檔案）。

### 自動化驗證
本倉庫附帶零外部依賴的驗證腳本 [`tests/verify.mjs`](tests/verify.mjs)，可使用 Node.js 執行：

```bash
node tests/verify.mjs
```

涵蓋項目：JS 語法檢查、Apache 2.0 修改聲明檢查、可執行程式碼靜態安全掃描（禁止第三方網址、`$httpClient`/`$task.fetch`/`eval`/`clientKey`/`log_event`）、`script-path` SHA 鎖定與 `git show` 逐位元組比對、`[Map Local]` / `[Script]` 正則邊界測試，以及真實二進位 Protobuf 沙盒測試（`player`、`reel_watch_sequence`、`guide`、`account/get_setting`、`get_watch`、`browse`）。

### 已知限制與邊界（請如實評估）
1. **無上游原始碼、非專業安全稽核**：上游僅發布編譯後的 JS（未公開 TypeScript 與 `.proto` 原始碼）。[youtube.response.js](Script/Youtube/youtube.response.js) 的 Section 1 仍保留上游編譯的 `fast-text-encoding`、`@protobuf-ts/runtime` 與 YouTube Protobuf 類別定義（經靜態搜尋未發現寫死的外部回傳伺服器或 `eval`，但靜態掃描不等於第三方專業安全稽核）。若未來 YouTube 變更 Protobuf 介面，因缺乏 `.proto` 原始碼，維護與除錯成本較高。
2. **`initplayback` `[Map Local]` 需持續實機觀察**：改以 `[Map Local]` 對 `initplayback.+&(oad|ack)` 回傳空 `200` 後，已於 iOS Shadowrocket（YouTube `21.51.1`）抓包日誌確認會退回 `get_watch`，但是否影響不同 iOS／YouTube 版本的起播速度、畫中畫或自動連播穩定性，仍建議實機對照測試。
3. **`*.googlevideo.com` MITM 解密範圍與耗電**：因 `/initplayback` 與影片串流 `/videoplayback` 共用 `*.googlevideo.com`，開啟 MITM 期間影片流量仍會經手機本機加解密，會帶來額外耗電與發熱（請參考上方省電建議）。
4. **字幕翻譯非本機離線**：模組僅在字幕網址加上 `&tlang=<語言>`，實際翻譯仍由 YouTube 官方伺服器提供。

## 📜 授權與致謝

- 本專案沿用 **[Apache License 2.0](LICENSE)**。
- **原始作者與出處**：本倉庫衍生自 **Maasea** 的 [`Maasea/sgmodule`](https://github.com/Maasea/sgmodule)（並包含上游整合之 `fast-text-encoding` 與 `@protobuf-ts/runtime`）。
- 依 Apache License 2.0 第 4(b) 條規定，已修改的檔案（[YouTube.Enhance.sgmodule](YouTube.Enhance.sgmodule) 與 [Script/Youtube/youtube.response.js](Script/Youtube/youtube.response.js)）皆已於檔頭明確註明原作者、授權條款與修改內容。
