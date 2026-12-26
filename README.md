# 插画个人作品集

原生 HTML、CSS 和 JavaScript 静态网站，可部署到 GitHub Pages。

## 本地预览和编辑

运行 `npm run dev`，打开 http://127.0.0.1:5173/ 。

本人编辑时打开 http://127.0.0.1:5173/.local-editor/ 。编辑器只保存在本机，已加入 Git 忽略列表，不随网站发布。公开网站没有编辑入口。简历页面从首页按钮进入，初始显示准备中。在本地编辑器上传一张简历图片后即可预览。

## 更新与发布

在编辑器修改内容，点击「预览修改」检查效果。保存到本机的数据仅在当前浏览器有效。确认后点击「导出发布内容」，将下载的 portfolio-content.json 替换项目根目录同名文件。图片和音频随内容一同保存。公开网站读取该文件。

每次更新先检查本地预览，获得本人同意后再同步 GitHub。公开发布后，邮箱、作品和音频均可被访问。

## 交互

点击花朵播放循环背景音乐，再次点击暂停。眼球跟随全页鼠标。悬停 Copy email 显示邮箱，点击复制。作品管理支持持续添加、排序和展示作品。每个作品可分别上传独立首页封面和完整详情图，互不覆盖。保存后返回网站会读取当前浏览器的本地修改。首页展示图按原始比例显示，已有作品在未设置展示图时沿用原详情图。

## 项目文件

- index.html、resume.html、styles.css、app.js 和 resume.js 是公开页面及交互。
- portfolio-content.json 保存公开内容和图片、音频。
- .local-editor/ 是本地编辑器，需在本机保留。
- assets/hero-lettering.png 和 assets/hero-flower.png 来自 banner.psd 的透明图层。
- 可用 `node tools/extract-banner.mjs /path/to/banner.psd assets` 重新提取文字与花朵图层。

重新提取花朵后，可运行 `node tools/clean-flower-matte.mjs assets/hero-flower.png /tmp/flower-clean.png` 清理浅色外缘，再将结果替换为 assets/hero-flower.png。
