# 安装教程

无需应用商店或 Node.js 开发环境，直接从 [GitHub Releases](../../releases) 下载预构建压缩包即可安装。

## 第一步：下载并解压扩展包

前往 [GitHub Releases](../../releases) 下载对应浏览器的压缩包：

- **Chrome / Edge（Chromium 内核）**：下载 `OmniDown-Connect-*-chromium-mv3.zip`
- **Firefox**：下载 `OmniDown-Connect-*-firefox-mv3.zip`

将压缩包**解压到一个固定文件夹**（例如 `D:\Tools\OmniDown-Connect`）。

> ⚠️ **注意**：加载后请勿删除或移动该解压文件夹，否则浏览器重启后扩展会失效。

## 第二步：在浏览器中加载扩展

### Chrome / Edge

1. 在浏览器地址栏输入 `chrome://extensions`（Edge 为 `edge://extensions`）并回车。
2. 打开页面右上角（或左侧边栏）的 **开发者模式** 开关。
3. 点击左上角的 **加载已解压的扩展程序** 按钮。
4. 选择刚才解压出来的文件夹（包含 `manifest.json` 的那一层目录）即可完成安装。

### Firefox

1. 在浏览器地址栏输入 `about:debugging#/runtime/this-firefox` 并回车。
2. 点击 **临时载入附加组件…**。
3. 选择解压文件夹中的 `manifest.json` 文件即可。

## 第三步：连接 OmniDown 桌面端

1. 启动 **[OmniDown](https://github.com/JordanQD/OmniDown/releases)** 桌面端。
2. 打开 **设置 → 高级 → 浏览器扩展 API**，查看 **API 端口**（默认 `16800`）和 **API 密钥**。
3. 点击浏览器工具栏上的 **OmniDown Connect** 图标，进入扩展设置页面，填入上述端口和密钥并保存，即可完成连接。

## 更新扩展

1. 从 [GitHub Releases](../../releases) 下载新版 `.zip` 压缩包，解压并**覆盖**原有的扩展文件夹。
2. 打开浏览器的扩展管理页面（`chrome://extensions` / `edge://extensions`），点击 OmniDown Connect 卡片上的 **刷新** 按钮即可完成更新，原有配置会自动保留。
