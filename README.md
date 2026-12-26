# YouTube Enhance Module (Surge / Shadowrocket)

純本地版 YouTube & YouTube Music 去廣告模組（已移除第三方 Cloudflare Worker 中轉與上游腳本依賴），**僅支援 iOS / iPadOS**，適用於 **[Surge](https://apps.apple.com/us/app/surge-6/id1442620678)** 與 **[Shadowrocket（小火箭）](https://apps.apple.com/us/app/shadowrocket/id932747118)**。

## 🎥 YouTube Enhance

- **功能**：去廣告、畫中畫、背景播放、字幕翻譯（全本地處理，無外部伺服器中轉）
- **支援系統**：僅支援 **iOS / iPadOS**（不支援 Android / Windows 等其他平台）
- **適用 App**：YouTube & YouTube Music
- **支援客戶端（App Store 下載）**：
  - [Surge（App Store）](https://apps.apple.com/us/app/surge-6/id1442620678)
  - [Shadowrocket 小火箭（App Store）](https://apps.apple.com/us/app/shadowrocket/id932747118)
- **安裝連結**：

```text
https://raw.githubusercontent.com/libertydragonn/youtube-adblock-module/master/YouTube.Enhance.sgmodule
```

- **直接連結**：[YouTube.Enhance.sgmodule](https://raw.githubusercontent.com/libertydragonn/youtube-adblock-module/master/YouTube.Enhance.sgmodule)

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

## 🔒 安全清理與移除項目說明

本倉庫由上游模組 fork 後進行過完整程式碼審核與淨化，已徹底移除以下第三方中轉、遠端依賴、冗餘腳本與無關內容，改採 **單一腳本（`youtube.response.js`）＋原生零 JS `[Map Local]`** 架構，確保所有流量與處理均只在本機代理客戶端內直接與 YouTube 官方伺服器（`youtubei.googleapis.com`、`*.googlevideo.com`）互動：

1. **移除第三方閉源 Cloudflare Worker 與冗餘腳本（`youtube.request.js`、`youtube.ump.js`）**
   - 原上游新版寫死第三方伺服器 `init-stream.maasea.workers.dev`，會將 `*.googlevideo.com/initplayback` 請求連同明文解密金鑰 `ck`（`clientKey`）轉送給原作者伺服器，存在解密帳號憑證／Cookie 與記錄觀看行為的隱私風險。
   - 現已徹底移除 `youtube.request.js` 與 `youtube.ump.js`（以及 `log_event`／`config` 攔截規則），改以客戶端原生零 JS `[Map Local]` 對 `initplayback.+&(oad|ack)` 直接回傳空 `200`，大幅減少 JS 引擎冷啟動與後台耗電。

2. **移除上游倉庫的遠端腳本依賴（`YouTube.Enhance.sgmodule`）**
   - 將原本指向原作者倉庫（`Maasea/sgmodule`）的 `script-path` 改為指向本倉庫 `libertydragonn/youtube-adblock-module`，避免上游變動或遭竄改時被動拉取執行未知程式碼。

3. **確保零主動外連請求（`Script/Youtube/youtube.response.js`）**
   - 保留的唯一腳本 `Script/Youtube/youtube.response.js` 經完整審核無任何外部伺服器連線或 `fetch` 上報，且不再包含舊版 `translate.google.com` 歌詞翻譯死碼。

4. **移除與 YouTube 無關的其他模組與腳本**
   - 刪除原倉庫中其餘 6 個非 YouTube 模組（`Alidns`、`Bilibili.Helper`、`KeepAds`、`SRSS`、`URLRewrite`、`WeRead`）及對應的 7 個腳本目錄（共 34 個檔案），僅保留 YouTube 去廣告核心檔案。

