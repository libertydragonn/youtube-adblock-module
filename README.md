# YouTube Enhance Module (Surge / Shadowrocket)

純本地版 YouTube & YouTube Music 去廣告模組（已移除第三方 Cloudflare Worker 中轉與上游腳本依賴），支援 **Surge** 與 **Shadowrocket（小火箭）**。

## 🎥 YouTube Enhance

- **功能**：去廣告、畫中畫、背景播放、字幕翻譯（全本地處理，無外部伺服器中轉）
- **適用 App**：YouTube & YouTube Music
- **支援客戶端**：Surge、Shadowrocket（小火箭）
- **安裝連結**：

```text
https://raw.githubusercontent.com/libertydragonn/youtube-adblock-module/master/YouTube.Enhance.sgmodule
```

- **直接連結**：[YouTube.Enhance.sgmodule](https://raw.githubusercontent.com/libertydragonn/youtube-adblock-module/master/YouTube.Enhance.sgmodule)

## ⚠️ 使用前必看

- **必須連接代理節點（例如 VLESS 等）**：使用時需先在 Surge / Shadowrocket 連接可用的代理節點；若想自行搭建，可在 VPS 上部署 [3x-ui](https://github.com/MHSanaei/3x-ui) 等面板建立 VLESS 節點。
- **必須開啟 MITM（HTTPS 解密）** 並安裝且在系統設定中完全信任對應的 CA 憑證，去廣告與增強功能才能正常生效：
  - **Surge**：開啟 `MITM`（並啟用 CA 憑證與系統信任）。
  - **Shadowrocket**：前往「設定 → HTTPS 解密」，開啟 **HTTPS 解密** 並產生／安裝／信任 CA 憑證，再到「配置 → 模組」貼上上方連結新增模組。
- 安裝或更新模組後，請在客戶端更新外部資源，並將 YouTube App 完全劃掉後重新開啟。
