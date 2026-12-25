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

## 🔒 安全清理與移除項目說明

本倉庫由上游模組 fork 後進行過完整程式碼審核與淨化，已徹底移除以下第三方中轉、遠端依賴與無關內容，確保所有流量與解密均只在本機代理客戶端內直接與 YouTube 官方伺服器（`youtubei.googleapis.com`、`*.googlevideo.com`）互動：

1. **移除第三方閉源 Cloudflare Worker 中轉伺服器（`Script/Youtube/youtube.request.js`）**
   - 移除寫死的第三方伺服器 `init-stream.maasea.workers.dev`、URL 拼接函式與請求重定向邏輯。
   - **原風險**：上游新版在攔截 `*.googlevideo.com/initplayback` 請求時，會將整個播放請求（含加密的 Innertube 內容與標頭）連同明文解密金鑰 `ck`（`clientKey`）重定向至原作者控制的閉源伺服器，存在解密帳號憑證／Cookie 與記錄觀看行為的隱私風險。
   - **替代方案**：改為命中本地金鑰時直接放行給 Google 官方 `*.googlevideo.com`，並恢復純本地 UMP 處理腳本 `Script/Youtube/youtube.ump.js`，在 Surge / Shadowrocket 本機完成 AES/HMAC 解密、去廣告與重新加密。

2. **移除上游倉庫的遠端腳本依賴（`YouTube.Enhance.sgmodule`）**
   - 將原本指向原作者倉庫（`Maasea/sgmodule`）的全部 `script-path` 改為指向本倉庫 `libertydragonn/youtube-adblock-module`，避免上游變動或遭竄改時被動拉取執行未知程式碼。

3. **移除殘留的外部 Google 翻譯請求死碼（`Script/Youtube/youtube.ump.js`）**
   - 移除舊版殘留的 `translate.google.com` 歌詞翻譯請求函式與 `fetch` 呼叫，確保全部 3 支腳本零主動外連請求。

4. **移除與 YouTube 無關的其他模組與腳本**
   - 刪除原倉庫中其餘 6 個非 YouTube 模組（`Alidns`、`Bilibili.Helper`、`KeepAds`、`SRSS`、`URLRewrite`、`WeRead`）及對應的 7 個腳本目錄（共 34 個檔案），僅保留 YouTube 去廣告核心檔案。
