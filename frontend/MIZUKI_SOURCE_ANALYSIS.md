# Mizuki 源码分析与 Vue 3 映射

## 1. 分析范围与原项目结构

分析覆盖 `Mizuki` 的页面、布局、组件、交互岛、内容集合、配置、数据模块、样式和 `public` 静态资源，而不只是首页截图。原项目以 Astro 7 负责页面和内容构建，Svelte 5 负责交互岛，Tailwind CSS 4 提供样式能力，并组合 Swup、Pagefind、Markdown 扩展和本地配置生成静态博客。

源码约有 620 个文件，其中包含 115 个 Astro、53 个 Svelte 和约 200 个 TypeScript 文件。分析按以下依赖链展开：

1. 路由页面与动态参数
2. 页面布局和桌面/平板/移动断点
3. 全局配置、文章 frontmatter 与各功能页数据
4. 导航、搜索、设置、音乐、文章和相册等交互
5. 图片、字体、音频、Live2D 模型与文章附件

## 2. 路由与页面模型

原项目公开路由与 Vue 实现的对应关系如下：

| 页面族 | 路由 | Vue 页面 |
| --- | --- | --- |
| 首页与分页 | `/`、`/[page]` | `HomePage.vue` |
| 文章 | `/posts/[slug]` 及永久链接 | `PostPage.vue` |
| 内容索引 | `/archive/` | `ArchivePage.vue` |
| 独立页面 | `/about/`、`/friends/`、`/anime/`、`/diary/` | 对应独立页面组件 |
| 作品与资料 | `/devices/`、`/projects/`、`/skills/`、`/timeline/`、`/ai-tools/` | 对应独立页面组件 |
| 相册 | `/albums/`、`/albums/[name]/` | `GalleryPage.vue`、`AlbumPage.vue` |
| 订阅与异常 | `/rss`、`/atom`、404 | `FeedPage.vue`、`NotFoundPage.vue` |

静态输出同时提供 `rss.xml`、`atom.xml`、`sitemap.xml`、`sitemap-index.xml`、`robots.txt` 和部署用 SPA 回退规则。

## 3. 页面骨架与响应式规则

- 内容最大宽度为 `90rem`。
- 宽屏采用 `17.5rem / 1fr / 17.5rem` 三栏结构。
- 中等宽度隐藏右栏、保留左栏；移动端变为单栏并重新安排侧栏内容。
- 首页 Banner 默认约 `65vh`，内页 Banner 约 `35vh`；移动端内页收起大图以保留阅读空间。
- 壁纸系统有 Banner、Fullscreen、Overlay、None 四种模式。
- 圆角玻璃卡片、可调主题色、蓝灰背景、本地日系字体和插画构成主要视觉语言。
- 关键复核断点包括 767/768、1100/1101、1279/1280 和文章目录出现宽度。

## 4. 全局交互与状态

原项目核心体验均建立了 Vue 3 对应实现：

- 桌面下拉导航、移动菜单、滚动状态和返回顶部
- 全文搜索、键盘选择、结果跳转、焦点圈定与关闭后焦点恢复
- 浅色/深色主题、色相、卡片透明度、壁纸模糊度和显示开关
- Banner 轮播、移动图、打字机副标题与波浪动画
- 左栏资料/公告/标签，右栏统计/日历/分类/音乐
- 跨路由音乐播放、播放列表、进度、音量、静音和持久化
- Live2D 看板娘加载、欢迎提示、回首页和返回顶部动作
- 文章目录、相邻文章、相关推荐、代码复制、剧透、Mermaid 和媒体嵌入
- 文章图片网格与相册灯箱的方向键、Escape、焦点圈定和恢复

主题、外观和播放器优先复用原项目 localStorage 键；加密解锁只保留在 sessionStorage，避免长期保存明文状态。

## 5. 内容与静态资源盘点

内容来源包括 Markdown frontmatter、站点配置和数据模块。重构核对并迁移了：

- 7 篇公开文章及其完整 Markdown 正文
- 5 条追番、2 台设备、1 组日记
- 8 个友链、5 个项目、55 项技能、9 条可见时间线
- 2 个可见相册；ACG 相册 22 张图片，加密示例相册 4 张图片
- 文章图片网格示例中的 62 张图片
- 原项目插画、头像、字体、音乐、favicon 和约 6.7 MB Live2D 资源

Markdown 渲染层补充了标题锚点与目录、代码块复制、提示块、剧透、GitHub 仓库卡片、视频、图片网格和 Mermaid。公开 Markdown 作为源码内容参与构建；加密文章只以密文进入产物。

## 6. Vue 3 架构映射

- `src/App.vue`：全局壳层、三栏布局、页脚、浮动操作和弹层挂载点。
- `src/router.ts`：公开路由、别名、数字分页、滚动行为和 SPA 404。
- `src/state.ts`：主题、色相、壁纸、Banner 与界面开关的响应式状态。
- `src/music.ts`：跨路由共享的音频实例及播放器状态。
- `src/markdown.ts`：原 Markdown 扩展到安全文章 HTML 的转换。
- `src/data/content.ts`：文章元数据和功能页数据模型。
- `src/components`：导航、Banner、左右侧栏、文章卡片、搜索、设置、播放器与 Live2D。
- `src/pages`：首页、文章以及所有独立功能页面。

重构使用 Vue Router 保留原 URL 结构，并通过组件化页面替代 Astro 页面/布局、Composition API 替代 Svelte store 和交互岛。没有照搬框架实现细节，但保留用户可感知的行为和数据。

## 7. 加密内容策略

加密文章的完整 Markdown 先在本地渲染，再通过 PBKDF2 派生密钥与 AES-GCM 加密；构建产物中只包含盐、IV 和密文。密码失败时不泄露部分正文，成功解密的 HTML 只存在于当前浏览器会话。

加密相册采用同样的会话级解锁体验，并在错误格式、错误密码、正确密码和刷新后恢复等路径上分别验证。演示密码为 `123456`。

## 8. 验证结果

- `vue-tsc -b && vite build` 类型检查和生产构建通过。
- 使用真实 Chromium 检查了全部页面族、404、桌面和真实移动视口。
- Live2D iframe、消息握手和 Canvas 渲染成功。
- 文章图片网格 62 张图片全部加载，无破图。
- 加密文章解密后正文、加密相册 4 张图片和会话恢复均通过。
- 全文搜索结果、上下键/Enter、弹层 inert 状态和焦点恢复通过。
- RSS、Atom、Sitemap XML 均可解析并具有正确根节点。
