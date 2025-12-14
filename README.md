# Yahboom Page to Markdown 浏览器扩展

将 Yahboom 网站的教程内容转换为 Markdown 格式。

## 安装方法

1. 打开 Chrome 浏览器，进入 `chrome://extensions/`
2. 开启右上角的 **"开发者模式"**
3. 点击 **"加载已解压的扩展程序"**
4. 选择 `extension` 文件夹

## 使用方法

1. 打开 Yahboom 网站的教程页面（如 `https://www.yahboom.com/build.html?id=xxx`）
2. 等待页面完全加载
3. 点击浏览器工具栏上的扩展图标
4. 点击 **"转换并下载 Markdown"** 按钮
5. Markdown 文件将自动下载

## 注意事项

- 仅支持 yahboom.com 网站
- 页面内容在 iframe 中，扩展会自动搜索所有框架
- 如果提示未找到内容，请确保页面已完全加载

## 图标文件

Chrome 需要 PNG 格式的图标。请将 SVG 图标转换为 PNG：

1. 使用在线工具如 https://cloudconvert.com/svg-to-png
2. 分别生成 16x16、48x48、128x128 的 PNG 文件
3. 命名为 `icon16.png`、`icon48.png`、`icon128.png`

或者直接使用以下 PowerShell 命令生成简单图标：

```powershell
# 需要安装 ImageMagick
magick convert -size 16x16 xc:#4CAF50 icon16.png
magick convert -size 48x48 xc:#4CAF50 icon48.png
magick convert -size 128x128 xc:#4CAF50 icon128.png
```
