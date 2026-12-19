# FLOATAIL 浮日

**A little company for your day.**  
不必完成什麼，只是一起度過片刻。

FLOATAIL 是一款 Windows 桌面寵物與療癒陪伴應用程式，透過小動物、桌面互動、環境音及選用的 AI 功能，為工作與學習提供輕鬆的陪伴。

目前版本：**v0.9.1** · Windows x64

<p align="center">
  <img src="assets/mori/idle.png" alt="Mori" width="150">
  <img src="assets/haru/idle.png" alt="Haru" width="150">
  <img src="assets/mochi/idle.png" alt="Mochi" width="150">
</p>

## 主要功能

- 三位桌面夥伴：Mori、Haru、Mochi，自由走動、互動與休息。
- 桌面玩具與遊戲：毛線球、睡窩、追光、探索及收藏。
- 療癒時光：混合雨聲、海浪、森林及壁爐環境音，搭配專注計時、呼吸引導與休息提醒。
- 智慧陪伴：免 API 的本機規則模式，以及選用的 Gemini 生成式 AI。
- 日常旅程：新手互動教學、任務、收藏、造型與生活日誌。
- 個人化設定：角色大小、速度、活動頻率、滑鼠穿透、資料備份與桌面位置修復。

## 下載與使用

在 [GitHub Releases](../../releases) 查看已發布版本。若尚無發布項目，可依下方開發者指引由原始碼啟動。

| 檔案 | 用途 |
| --- | --- |
| `FLOATAIL-Setup-0.9.1.exe` | Windows 安裝版 |
| `FLOATAIL-Portable-0.9.1.exe` | Windows 免安裝版 |

一般使用者不需安裝 Node.js。請先完全退出舊版，再執行新版。兩種版本共用相同本機存檔，建議升級前備份。

目前 Windows 執行檔未經程式碼簽章，因此可能顯示未知發行者。請只從可信來源取得檔案、核對發布者提供的 SHA-256；若不信任檔案，請勿執行。

### 快捷鍵

| 快捷鍵 | 功能 |
| --- | --- |
| Ctrl + Alt + M | 開啟控制中心 |
| Ctrl + Alt + P | 切換滑鼠互動／穿透 |
| Ctrl + Alt + G | 停止桌面遊戲 |
| Ctrl + Alt + R | 停止療癒活動 |

## 開發者快速開始

需求：Windows x64、Node.js 22.12 或更新的相容版本、npm。

在專案根目錄執行：

```bash
npm ci
npm test
npm start
```

建立 Windows 安裝版及免安裝版：

```bash
npm run dist:win
```

輸出位置為 `dist/`。此指令使用 electron-builder，與既有固定路徑的獨立 NSIS 安裝包生成方式不同；詳見[發布技術說明](docs/RELEASE-0.9.1.md)。

## 專案架構

| 模組 | 職責 |
| --- | --- |
| `main.js` | Electron 主程序、透明視窗、桌面互動 |
| `control.html / control.js / control.css` | 控制中心介面 |
| `companions.js / motion.js / display-geometry.js` | 角色行為、移動與螢幕邊界 |
| `agent.js / credential-store.js` | 本機規則、Gemini 串接與金鑰保存 |
| `world.js / missions.js / toys.js` | 世界進度、任務與玩具 |
| `wellness.js / soundscape.js` | 療癒計時與環境音 |
| `first-encounter.js / tutorial-ui.js` | 新手教學 |
| `assets/ / soundscape/ / game-art/ / toy-art/` | 角色、音效及遊戲素材 |
| `*.test.js` | 自動化測試 |

## 隱私與 API Key

本機規則模式不需要 API Key。Gemini 為選用功能，需使用者自行提供金鑰並明確同意傳送對話或指定日誌計數。雲端請求可能產生費用。
如選擇記住金鑰，程式透過系統安全加密保存；匯出備份不包含金鑰及聊天內容。聊天僅保留於本次執行期間。
請勿將個人金鑰、存檔、私人日誌或診斷紀錄提交到 GitHub。

詳細資訊與操作：[發布技術說明](docs/RELEASE-0.9.1.md)。

## 測試與版本紀錄

v0.9.1 主要修正 Windows 高 DPI 顯示縮放時的視窗尺寸漂移、桌面物件越界及多螢幕座標問題。Node.js 自動化測試共 102 項通過；實機相容性仍以實際環境驗證為準。
- [版本紀錄](CHANGELOG.md)
- [自動化測試結果](TEST_RESULT.txt)
- [問題回報](../../issues)

## 授權

本儲存庫公開用於展示與查閱。尚未指定開源授權條款。
第三方套件及素材的權利依其各自適用條款；公開可見不等於授權重製或再散布。
