# Chrome Cookie Recorder

一个智能的 Chrome 扩展，用于自动记录和保存特定网站的 Cookie。

## 功能特性

- ✅ 自动监听指定 URL 和 API 请求
- ✅ 支持通配符匹配（如 `https://example.com/*`）
- ✅ 基于 Cookie 前缀触发记录（如包含 `GID` 开头的 Cookie）
- ✅ 记录所有 Cookie 到本地文件
- ✅ 智能去重，只保存最新的 Cookie
- ✅ 内存缓存，避免重复写入
- ✅ 支持本地服务模式和浏览器下载模式

## 工作原理

当用户访问**目标网址**并触发**目标接口**，且请求中包含以**目标 Cookie 前缀**开头的 Cookie 时，扩展会自动记录该请求的**所有 Cookie**。

**示例配置**：
- 目标网址：`https://www.google.com/*`
- 目标接口：`https://www.google.com/api/*`
- 目标 Cookie：`SID`（触发条件）
- 输出文件：`recorded-cookies.txt`

**注意**：目标 Cookie 只是触发条件，一旦匹配成功，会记录该请求的所有 Cookie。

## 快速开始

### 1. 安装 Chrome 扩展

```bash
# 克隆仓库
git clone https://github.com/yourusername/chrome-cookie-recorder.git
cd chrome-cookie-recorder
```

1. 打开 Chrome 浏览器，访问 `chrome://extensions/`
2. 开启右上角的"开发者模式"
3. 点击"加载已解压的扩展程序"
4. 选择 `cookie_plugin` 文件夹
5. 扩展安装完成 ✅

### 2. 启动本地服务（推荐）

为了将 Cookie 保存到指定位置，需要启动本地服务：

```bash
# 在项目根目录运行
node cookie_plugin/local-server.js

# 或指定端口
node cookie_plugin/local-server.js 3456
```

服务启动后会显示：
```
Cookie Recorder Local Server running on http://localhost:3456
Saving cookies to: /path/to/cookie_plugin/recorded-cookies.txt
Press Ctrl+C to stop
```

**可选：使用 PM2 管理服务**

```bash
# 安装 PM2
npm install -g pm2

# 启动服务
pm2 start cookie_plugin/local-server.js --name cookie-recorder

# 设置开机自启
pm2 save
pm2 startup
```

## 使用说明

### 配置扩展

1. 点击扩展图标
2. 选择 "Open Settings" 进入设置页面
3. 配置以下参数：

| 参数 | 说明 | 示例 |
|------|------|------|
| **Target URL** | 目标网址（支持通配符 `*`） | `https://www.google.com/*` |
| **Target API** | 目标接口（支持通配符 `*`） | `https://www.google.com/api/*` |
| **Target Cookie Prefix** | Cookie 触发条件（前缀匹配） | `SID` |
| **Output File Name** | 输出文件名 | `recorded-cookies.txt` |

4. 点击 "Save Configuration" 保存配置

### 开始使用

1. 确保本地服务正在运行
2. 访问目标网址（如 `https://www.google.com/`）
3. 触发目标接口（如访问页面自动调用 API）
4. Cookie 自动保存到 `chrome-cookie-recorder/recorded-cookies.txt`

### 输出格式

Cookie 以标准格式保存，每行一条完整的 Cookie 字符串：

```
SID=xxx; HSID=yyy; SSID=zzz; ...
```

可以直接复制使用，例如在 curl 命令中：

```bash
curl 'https://example.com/api' \
  -H 'Cookie: GID=xxx; SESSION=yyy; ...'
```

## 工作模式

### 本地服务模式（推荐）
- ✅ Cookie 保存到指定位置（`cookie_plugin/recorded-cookies.txt`）
- ✅ 自动覆盖，只保留最新的 Cookie
- ✅ 智能去重，相同 Cookie 不重复写入

### 下载模式（备用）
- 当本地服务未运行时自动启用
- Cookie 下载到浏览器下载文件夹
- 每次触发会创建新文件

## 调试与故障排除

### 查看扩展日志

1. 打开 `chrome://extensions/`
2. 找到 "Cookie Recorder" 扩展
3. 点击 "Service Worker" 查看后台日志
4. 日志会显示详细的匹配和提取过程：
   - 请求 URL 匹配结果
   - Cookie 提取结果
   - 保存状态

### 常见问题

**Q: Cookie 没有被记录？**
- 检查本地服务是否运行（`http://localhost:3456/health`）
- 检查配置是否正确（URL、API、Cookie 前缀）
- 查看 Service Worker 日志确认匹配情况

**Q: 文件没有更新？**
- 确认 Cookie 是否真的变化了（相同 Cookie 不会重复写入）
- 检查文件权限

**Q: 想要保存到其他位置？**
- 修改 `local-server.js` 中的 `OUTPUT_FILE` 路径
- 重启本地服务

## 技术架构

```
┌─────────────────┐
│  Chrome Browser │
│                 │
│  ┌───────────┐  │
│  │ Extension │  │
│  │ (监听请求) │  │
│  └─────┬─────┘  │
└────────┼────────┘
         │ HTTP POST
         ▼
┌─────────────────┐
│  Local Server   │
│  (localhost:3456)│
│                 │
│  ┌───────────┐  │
│  │ 保存 Cookie│  │
│  └─────┬─────┘  │
└────────┼────────┘
         ▼
   recorded-cookies.txt
```

### 核心组件

- **background.js**: 监听 webRequest 事件，提取 Cookie
- **local-server.js**: 接收 Cookie 数据，写入本地文件
- **popup.js**: 显示缓存的 Cookie
- **options.js**: 配置管理

## 项目结构

```
cookie_plugin/
├── manifest.json           # Chrome 扩展配置
├── background.js           # 后台服务（监听请求）
├── local-server.js         # 本地 HTTP 服务
├── popup.html/js/css       # 弹出窗口
├── options.html/js/css     # 设置页面
├── icons/                  # 扩展图标
│   ├── icon16.svg
│   ├── icon32.svg
│   ├── icon48.svg
│   └── icon128.svg
└── recorded-cookies.txt    # Cookie 输出文件
```

## 许可证

MIT License

## 贡献

欢迎提交 Issue 和 Pull Request！

## 常见问题 FAQ

### Q: 如何测试扩展是否正常工作？
运行测试脚本：
```bash
./test-extension.sh
```

### Q: Cookie 没有被记录怎么办？
1. 检查本地服务是否运行：`curl http://localhost:3456/health`
2. 检查配置是否正确（URL、API、Cookie 前缀）
3. 查看 Service Worker 日志确认匹配情况

### Q: 如何修改保存路径？
在设置页面修改 "Output File Name"，支持：
- 相对路径：`cookies/my-cookies.txt`
- 绝对路径：`/Users/xxx/data/cookies.txt`

### Q: 如何使用自定义服务器？
在设置页面修改 "Server URL"，例如：
- 不同端口：`http://localhost:8080/save-cookies`
- 远程服务器：`https://your-server.com/api/cookies`

## 更新日志

### v1.1.0 (2026-01-20)
- ✨ 添加自定义服务器 URL 配置
- ✨ Cookie 格式优化为字符串
- ✨ 支持动态输出路径（相对/绝对）
- ✨ 添加测试脚本
- 🐛 修复 background.js 语法错误
- 🐛 修复 popup 显示问题
- ⚡ 优化缓存机制

### v1.0.0 (2026-01-20)
- ✨ 初始版本发布
- ✅ 支持通配符匹配 URL 和 API
- ✅ 支持 Cookie 前缀触发
- ✅ 本地服务模式
- ✅ 智能去重和缓存