# YouTube Enhance Module (Surge / Shadowrocket / Loon / Stash / Quantumult X)

YouTube & YouTube Music 去廣告模組／插件／覆寫／重寫集合（已移除第三方 Cloudflare Worker 中轉與上游腳本依賴，所有客戶端共用同一份鎖定至固定 commit SHA 的 [`Script/Youtube/youtube.response.js`](Script/Youtube/youtube.response.js)），**僅支援 iOS / iPadOS**。

## 🎥 支援客戶端與安裝連結

- **功能**：去廣告、畫中畫、背景播放（本機改寫 Protobuf 回應，無第三方伺服器中轉）、字幕自動翻譯（**於字幕網址附加 `&tlang=`，實際翻譯由 YouTube 官方伺服器完成，非離線／本機翻譯**）
- **支援系統**：僅支援 **iOS / iPadOS**（不支援 Android；若在 **Windows / macOS** 上使用 **Chrome** 或 **Firefox** 瀏覽器，直接安裝 **AdGuard** 或 **uBlock Origin** 瀏覽器插件即可去廣告，無需使用本模組）
- **適用 App**：YouTube & YouTube Music
- **版本鎖定說明（重要威脅模型）**：
  - 四份設定檔內的腳本網址皆已鎖定至不可變 commit SHA（[`f5b5eb9`](https://github.com/libertydragonn/youtube-adblock-module/commit/f5b5eb9bfc010252e6b94c7211192e749ed4fdde)）。
  - 但**只有同時使用下方「含完整 40 碼 commit SHA 的設定檔連結」，才能真正鎖定設定檔內容**。`master` 分支與 Git tag（如 `v1.0.0`、`v1.0.1`）本身都是可變動的——若倉庫帳號遭盜用，攻擊者仍可直接修改分支或移動 tag，將設定檔改指向其他腳本。

### 不可變完整 commit SHA 連結（最安全，建議使用）

| 客戶端（App Store 下載） | 設定檔 | 互動參數 | 內嵌 QUIC 封鎖 | 不可變安裝連結（SHA：`5f4bb1e`） |
| :--- | :--- | :---: | :---: | :--- |
| [Surge](https://apps.apple.com/us/app/surge-6/id1442620678) / [Shadowrocket（小火箭）](https://apps.apple.com/us/app/shadowrocket/id932747118) | [YouTube.Enhance.sgmodule](YouTube.Enhance.sgmodule) | 支援 | 支援 | `https://raw.githubusercontent.com/libertydragonn/youtube-adblock-module/5f4bb1e06ad5c482f19e485121d78101e75e0b8d/YouTube.Enhance.sgmodule` |
| [Loon](https://apps.apple.com/us/app/loon/id1373567447) | [YouTube.Enhance.plugin](YouTube.Enhance.plugin) | 支援 | 支援 | `https://raw.githubusercontent.com/libertydragonn/youtube-adblock-module/5f4bb1e06ad5c482f19e485121d78101e75e0b8d/YouTube.Enhance.plugin` |
| [Stash](https://apps.apple.com/us/app/stash-rule-based-proxy/id1596063349) | [YouTube.Enhance.stoverride](YouTube.Enhance.stoverride) | 預設 JSON | 支援 | `https://raw.githubusercontent.com/libertydragonn/youtube-adblock-module/5f4bb1e06ad5c482f19e485121d78101e75e0b8d/YouTube.Enhance.stoverride` |
| [Quantumult X](https://apps.apple.com/us/app/quantumult-x/id1443988620) | [YouTube.Enhance.snippet](YouTube.Enhance.snippet) | 不支援 | **需手動設定** | `https://raw.githubusercontent.com/libertydragonn/youtube-adblock-module/5f4bb1e06ad5c482f19e485121d78101e75e0b8d/YouTube.Enhance.snippet` |

### 可變動連結（便利追蹤更新，但不防帳號被盜改寫設定檔）

- **Surge / Shadowrocket**：`https://raw.githubusercontent.com/libertydragonn/youtube-adblock-module/master/YouTube.Enhance.sgmodule`
- **Loon**：`https://raw.githubusercontent.com/libertydragonn/youtube-adblock-module/master/YouTube.Enhance.plugin`
- **Stash**：`https://raw.githubusercontent.com/libertydragonn/youtube-adblock-module/master/YouTube.Enhance.stoverride`
- **Quantumult X**：`https://raw.githubusercontent.com/libertydragonn/youtube-adblock-module/master/YouTube.Enhance.snippet`
- **版本發布頁**：[GitHub Releases](https://github.com/libertydragonn/youtube-adblock-module/releases)（註：Git tag 亦可被移動，若追求完全不可變，請優先使用上方含 40 碼 commit SHA 的 Raw 連結）。

## ⚠️ 使用前必看

- **僅支援 iOS / iPadOS**：需在 iPhone 或 iPad 上安裝上述 App Store 代理客戶端使用。**Windows / macOS** 使用者若透過 **Chrome** 或 **Firefox** 瀏覽，直接安裝 **AdGuard** 或 **uBlock Origin** 瀏覽器插件即可去廣告，無需使用本模組。
- **必須連接代理節點（例如 VLESS、WireGuard 等）**：使用時需先在代理客戶端連接可用節點：
  - **自行搭建**：可在 VPS 上部署 [3x-ui](https://github.com/MHSanaei/3x-ui) 等面板建立 VLESS 節點。
  - **沒有 VPS 的替代方案**：可前往 [Proton VPN](https://protonvpn.com/) 註冊帳號，於官網後台下載 **WireGuard 配置檔**，再匯入客戶端連線使用。
- **必須開啟 MITM（HTTPS 解密）** 並安裝且在系統設定中完全信任對應的 CA 憑證，去廣告與增強功能才能正常生效：
  - **Surge**：開啟 `MITM`（並啟用 CA 憑證與系統信任），在「模組」匯入 `.sgmodule` 連結。
  - **Shadowrocket**：前往「設定 → HTTPS 解密」，開啟 **HTTPS 解密** 並產生／安裝／信任 CA 憑證，再到「配置 → 模組」貼上 `.sgmodule` 連結。
  - **Loon**：前往「設定 → MitM」開啟解密並安裝／信任 CA 憑證，在「插件 → ＋」貼上 `.plugin` 連結並依需求調整 `[Argument]` 參數開關。
  - **Stash**：開啟「HTTPS 解密」與「腳本」並安裝／信任 CA 憑證，在「覆寫 → ＋」貼上 `.stoverride` 連結。為相容各版本 Stash，參數採預設 JSON 字串（隱藏上傳／選段按鈕、保留 Shorts、關閉字幕翻譯與除錯模式）；如需自訂，可直接編輯覆寫檔內的 `argument` 欄位。
  - **Quantumult X**：開啟「重寫」與「MitM」並安裝／信任 CA 憑證，在「重寫 → 資源」貼上 `.snippet` 連結。**請留意兩項原生限制**：
    1. 遠端重寫不支援互動參數開關，將套用預設選項（屏蔽上傳／選段按鈕、保留 Shorts、關閉字幕翻譯與除錯模式）。
    2. 遠端重寫無法內嵌分流規則，請務必在主設定 `[general]` 中手動加入或取消註解 `udp_drop_list = ..., QUIC`，避免 YouTube 走 QUIC/UDP 443 繞過 MITM。
- 安裝或更新設定後，請在客戶端更新外部資源，並將 YouTube App 完全劃掉後重新開啟。

## 🔋 省電與發熱優化建議

1. **關閉詳細日誌與調試模式**：日常使用務必關閉客戶端詳細日誌（Shadowrocket：「資料 → 代理 → 關閉日誌記錄」；Surge：`loglevel = notify`），並確保模組參數「啟用調試模式」保持 `false`，避免持續寫入大量日誌造成耗電與發熱。
2. **調整畫質與適時開關模組**：因 YouTube 將 `/initplayback` 與影片串流 `/videoplayback` 放在同一域名（`*.googlevideo.com`），MITM 開啟期間所有影片流量都會經由本機 CPU 解密與重新加密；看片建議選 **1080p**（大幅降低碼率與 MITM 運算負擔），不看 YouTube 時可暫時關閉模組。
3. **選擇較省電的代理協議**：優先使用 **VLESS + Reality (TCP/Vision)** 或 **WireGuard**，比 XHTTP + HTTP/2 Mux 更省電且發熱更低。
4. **避免不必要的 MITM 與 `0.0.0.0` DNS 封鎖**：減少同時開啟多個 App 的 MITM（如非必要可關閉其他 App 解密），並避免使用會回傳 `0.0.0.0` 的廣告過濾 DNS 封鎖 `metrics.icloud.com` 等系統域名，否則 iOS 會頻繁重試喚醒網路。

## 🔒 安全清理、驗證與邊界說明

本倉庫由 [`Maasea/sgmodule`](https://github.com/Maasea/sgmodule) fork（基線 commit `65075cd`）後進行修改與清理，所有客戶端皆採 **單一腳本（`youtube.response.js`）＋原生零 JS 空 `200` 攔截** 架構：

### 已移除項目
1. **移除第三方閉源 Cloudflare Worker 與冗餘腳本（`youtube.request.js`、`youtube.ump.js`）**
   - 上游新版寫死第三方伺服器 `init-stream.maasea.workers.dev`，會將 `*.googlevideo.com/initplayback` 請求連同明文解密金鑰 `ck`（`clientKey`）轉送給原作者伺服器，存在解密帳號憑證／Cookie 與記錄觀看行為的隱私風險。
   - 本倉庫已移除上述腳本與 `log_event`／`config` 攔截規則，改以客戶端原生空 `200` 規則（`[Map Local]` / `reject-200`）處理 `initplayback.+&(oad|ack)`。
2. **移除 `youtube.response.js` 內未使用的敏感與外連程式碼**
   - 移除 `youtube.response.config.*` / `youtube.ump.encrypted.*` Protobuf 類別、`onesieHotConfig`（`clientKey`/`encryptKey`）提取與 `YouTubeConfig` 寫入，以及未使用的 `$httpClient` / `$task.fetch` 方法。
   - 將檔案內 **Section 2（全部自訂回應處理邏輯與客戶端適配層）** 格式化為易讀多行 JS 並補上空值防護。
3. **鎖定腳本路徑與提供完整 SHA 設定檔連結**
   - 四份客戶端設定檔（`.sgmodule`、`.plugin`、`.stoverride`、`.snippet`）的腳本網址皆鎖定於固定 commit SHA `f5b5eb9bfc010252e6b94c7211192e749ed4fdde`，並在 `README.md` 列出四份設定檔對應的完整 40 碼 commit SHA 安裝連結（`5f4bb1e06ad5c482f19e485121d78101e75e0b8d`）。
4. **統一四份設定檔的 MITM 排除規則**
   - 四份設定檔皆排除 `-redirector*.googlevideo.com`，僅解密 `*.googlevideo.com` 與 `youtubei.googleapis.com`。
5. **移除與 YouTube 無關的其他模組與腳本**
   - 刪除原倉庫中其餘 6 個非 YouTube 模組（`Alidns`、`Bilibili.Helper`、`KeepAds`、`SRSS`、`URLRewrite`、`WeRead`）及對應的 7 個腳本目錄（共 34 個檔案）。

### 自動化驗證
本倉庫附帶零外部依賴的驗證腳本 [`tests/verify.mjs`](tests/verify.mjs)，並透過 GitHub Actions CI（[`.github/workflows/ci.yml`](.github/workflows/ci.yml)）於每次 push / PR 自動執行：

```bash
node tests/verify.mjs
```

涵蓋項目：
- **Check 1**：JS 語法檢查與五個已修改檔案的 Apache 2.0 聲明檢查。
- **Check 2**：可執行程式碼與四份設定檔的靜態安全掃描（禁止第三方網址、`$httpClient`/`$task.fetch`/`eval`/`clientKey`/`log_event`）。
- **Check 3 / 3b / 3c**：四份設定檔內腳本 URL 的 SHA 鎖定檢查、`README.md` 中四份設定檔 40 碼 commit SHA 連結與磁碟檔案的逐位元組比對，以及 Loon／Stash 自託管圖標 URL 的 40 碼 SHA 鎖定與有效 PNG 逐位元組比對。
- **Check 4**：規則正則一致性、四份設定檔 `-redirector*.googlevideo.com` MITM 排除一致性與客戶端語法結構檢查。
- **Check 5**：自行構造的二進位 Protobuf 沙盒測試，涵蓋全部 8 個攔截端點（`browse`、`next`、`player`、`search`、`reel/reel_watch_sequence`、`guide`、`account/get_setting`、`get_watch`）與 **Surge / Shadowrocket / Stash**、**Loon**、**Quantumult X** 三套適配層。
- **Check 6**：與上游未修改基線（`65075cd`）的修改前後逐位元組輸出比對（共 12 組案例，覆蓋全部 8/8 個攔截端點與 Surge／Loon／Quantumult X 三套適配層；確認在這些人工構造樣本上輸出位元組完全一致，且僅移除 `YouTubeConfig` 寫入）。

### 已知限制與邊界（請如實評估）
1. **無上游原始碼、非專業安全稽核**：上游僅發布編譯後的 JS（未公開 TypeScript 與 `.proto` 原始碼）。[youtube.response.js](Script/Youtube/youtube.response.js) 的 Section 1 仍保留上游編譯的 `fast-text-encoding`、`@protobuf-ts/runtime` 與 YouTube Protobuf 類別定義（經靜態搜尋未發現寫死的外部回傳伺服器或 `eval`，但靜態掃描不等於第三方專業安全稽核）。若未來 YouTube 變更 Protobuf 介面，因缺乏 `.proto` 原始碼，維護與除錯成本較高。
2. **目前版本尚未完成實機驗證（無實機日誌可核實）**：倉庫中不包含實機抓包日誌；先前檢視的 Shadowrocket 日誌採集於 `2026-12-26 19:34`（早於改用 `[Map Local]` 空 `200` 的 `a8da418` 與清理腳本的 `f5b5eb9`，當時實際執行的是舊版 `youtube.request.js`）。因此，舊版 README 曾誤稱 `[Map Local]` 空 `200` 已獲實機佐證並不準確——目前版本（原生空 `200`＋`f5b5eb9` 清理後腳本＋五款客戶端設定檔）對起播速度、畫中畫與播放穩定性的實際表現，皆尚未完成實機驗證。
3. **`*.googlevideo.com` MITM 解密範圍與耗電**：因 `/initplayback` 與影片串流 `/videoplayback` 共用 `*.googlevideo.com`，開啟 MITM 期間影片流量仍會經手機本機加解密，會帶來額外耗電與發熱（請參考上方省電建議）。
4. **字幕翻譯非本機離線**：模組僅在字幕網址加上 `&tlang=<語言>`，實際翻譯仍由 YouTube 官方伺服器提供。
5. **自動化測試僅使用自行構造的最小測試資料**：`tests/verify.mjs` 的 Check 6 雖已覆蓋全部 8/8 個攔截端點（共 12 組案例），但只能說明在這些自行構造的最小 Protobuf 樣本上，清理前後的輸出與上游未修改基線（`65075cd`）完全相同；它並不能證明上游或本倉庫的解析邏輯能正確處理所有真實的 YouTube API 回應或未來介面改動。

## 📜 授權與致謝

- 本專案沿用 **[Apache License 2.0](LICENSE)**。
- **原始作者與出處**：本倉庫衍生自 **Maasea** 的 [`Maasea/sgmodule`](https://github.com/Maasea/sgmodule)（並包含上游整合之 `fast-text-encoding` 與 `@protobuf-ts/runtime`）。
- 依 Apache License 2.0 第 4(b) 條規定，已修改的檔案（[YouTube.Enhance.sgmodule](YouTube.Enhance.sgmodule)、[YouTube.Enhance.plugin](YouTube.Enhance.plugin)、[YouTube.Enhance.stoverride](YouTube.Enhance.stoverride)、[YouTube.Enhance.snippet](YouTube.Enhance.snippet) 與 [Script/Youtube/youtube.response.js](Script/Youtube/youtube.response.js)）皆已於檔頭明確註明原作者、授權條款與修改內容。
