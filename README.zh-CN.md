<p align="center">
  <img src="assets/icons/omnidown.png" alt="OmniDown Connect" width="112" />
</p>

<h1 align="center">OmniDown Connect</h1>

<p align="center">
  <a href="https://github.com/JordanQD/OmniDown"><strong>OmniDown</strong></a> 配套浏览器扩展——将浏览器下载任务与 HLS/DASH 流媒体一键推送到原生 WinUI 3 下载管理器。
</p>

<p align="center">
  <a href="README.md">English</a> · <strong>简体中文</strong>
</p>

<p align="center">
  <a href="https://github.com/JordanQD/OmniDown-Extension/releases"><img src="https://img.shields.io/github/v/release/JordanQD/OmniDown-Extension?include_prereleases&label=Release" alt="Release" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT" /></a>
  <img src="https://img.shields.io/badge/Manifest-V3-0078D6.svg" alt="Manifest V3" />
  <img src="https://img.shields.io/badge/Built%20with-WXT%20%2B%20Vue%203-42b883.svg" alt="WXT + Vue 3" />
  <a href="https://github.com/JordanQD/OmniDown"><img src="https://img.shields.io/badge/Desktop-OmniDown-512BD4.svg" alt="Desktop: OmniDown" /></a>
</p>

---

> **OmniDown Connect** 基于 [AnInsomniacy/rayburst-connect](https://github.com/AnInsomniacy/rayburst-connect) 适配，专为 Windows 端 **[OmniDown](https://github.com/JordanQD/OmniDown)** 打造。扩展仅与本机 `127.0.0.1`（默认端口 `16800`）上的 OmniDown 扩展 API 通信，**零遥测、不上传任何数据**。

## 界面预览

| 弹出面板 | 扩展设置 |
| --- | --- |
| ![OmniDown Connect 弹出面板](docs/assets/popup.png) | ![OmniDown Connect 设置页](docs/assets/settings.png) |

## 主要特性

- **浏览器下载接管**：自动捕获浏览器下载并交由 OmniDown 进行多线程加速。
- **网页媒体嗅探**：在不中断播放的情况下探测 HLS/DASH 点播流与直播流，可在嗅探标签页、侧边栏或全页工作区中选轨并推送至 OmniDown。
- **智能过滤与站点规则**：支持按住 Alt 临时跳过、URL 协议、通配符站点规则（如 `*.github.com`）、MIME 类型、文件扩展名与最小文件大小过滤。
- **磁力、种子与右键菜单**：支持捕获 `magnet:` 与 `.torrent` 链接，并在右键菜单中一键使用 OmniDown 下载链接、图片、音频或视频。
- **Cookie 与请求头转发**：默认转发必要 Cookie 与过滤后的请求头以支持需登录站点的下载，且数据仅发往本机 `127.0.0.1`。
- **实时弹出面板**：实时查看上下行速度、任务计数、进度列表，支持暂停/继续与打开所在文件夹。
- **Windows 外观与强调色适配**：OmniDown 运行时可同步系统深浅色与语言偏好，并采用 WinUI 风格的深浅色主题色映射。
- **27 种语言与诊断日志**：完整的多语言支持及隐私脱敏的诊断日志，支持一键导出。

---

## 安装方法

### 方式一：直接下载预构建压缩包（推荐，无需开发环境）

完整图文步骤与更新方法请参阅 **[安装教程](docs/INSTALL.md)**，也可按以下简要步骤操作：

1. 前往 [GitHub Releases](https://github.com/JordanQD/OmniDown-Extension/releases) 下载对应浏览器的压缩包：
   - **Chrome / Edge**：`OmniDown-Connect-*-chromium-mv3.zip`
   - **Firefox**：`OmniDown-Connect-*-firefox-mv3.zip`
2. 将压缩包**解压到一个固定文件夹**（加载后请勿删除该文件夹）。
3. 在浏览器中加载扩展：
   - **Chrome / Edge**：打开 `chrome://extensions`（或 `edge://extensions`）→ 开启**开发者模式** → 点击**加载已解压的扩展程序** → 选择刚才解压出的文件夹。
   - **Firefox**：打开 `about:debugging#/runtime/this-firefox` → 点击**临时载入附加组件…** → 选择解压目录中的 `manifest.json`。

### 方式二：从源码构建

```bash
git clone https://github.com/JordanQD/OmniDown-Extension.git
cd OmniDown-Extension
pnpm install

# Chrome / Edge → .output/chromium-mv3
pnpm build

# Firefox → .output/firefox-mv3
pnpm build:firefox
```

### 连接 OmniDown
1. 启动 **[OmniDown](https://github.com/JordanQD/OmniDown/releases)**，打开 **设置 → 高级 → 浏览器扩展 API**。
2. 复制其中的 **API 端口**（默认 `16800`）与 **API 密钥**。
3. 打开 **OmniDown Connect → 选项**，填入端口与密钥即可连接。

---

## 常见问题

<details>
<summary><strong>必须配合 OmniDown 桌面端使用吗？</strong></summary>

是的。扩展通过本机 `127.0.0.1:16800` 将下载和媒体任务推送给正在运行的 OmniDown。

</details>

<details>
<summary><strong>为什么扩展需要所有站点权限（<code>*://*/*</code>）？</strong></summary>

为了在任意站点上执行 Cookie 转发（`cookies`）与下载/流媒体请求识别（`webRequest`）。所有 Cookie 和请求元数据仅发送给本机 `127.0.0.1` 的 OmniDown 服务，且可随时在设置中关闭。

</details>

<details>
<summary><strong>扩展会收集用户数据吗？</strong></summary>

不会。所有设置、诊断日志与媒体状态均保存在本地，无任何分析或遥测。详见 [隐私政策](PRIVACY_POLICY.md)。

</details>

---

## 开发命令

| 命令 | 说明 |
| --- | --- |
| `pnpm dev` | 启动 Chrome 开发模式（热重载） |
| `pnpm dev:firefox` | 启动 Firefox 开发模式（热重载） |
| `pnpm build` | 生产构建 → `.output/chromium-mv3/` |
| `pnpm build:firefox` | 生产构建 → `.output/firefox-mv3/` |
| `pnpm zip` | 打包 Chromium `.zip` |
| `pnpm zip:firefox` | 打包 Firefox `.zip` |
| `pnpm test` | 运行单元测试与集成测试（Vitest） |
| `pnpm compile` | TypeScript 类型检查（`vue-tsc --noEmit`） |
| `pnpm lint` | 运行 ESLint |
| `pnpm lint:i18n` | 校验全部 27 种语言键一致性 |
| `pnpm format:check` | 校验 Prettier 代码格式 |

---

## 许可证与致谢

- 采用 [MIT License](LICENSE) 开源许可。
- 基于 [AnInsomniacy/rayburst-connect](https://github.com/AnInsomniacy/rayburst-connect)（Copyright © 2025-present AnInsomniacy）衍生适配。
- WinUI 网页组件与主题色参考：
  - [Furry-Xiyi/WinUIonWeb](https://github.com/Furry-Xiyi/WinUIonWeb)
  - [winuihub/winonweb](https://github.com/winuihub/winonweb)
