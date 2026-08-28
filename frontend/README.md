# Mizuki Vue 3

这是对仓库中 `Mizuki` 原项目的 Vue 3 重构版本。实现前已完整盘点原项目的 Astro/Svelte 结构、公开路由、内容与配置数据、主题系统、响应式断点及交互组件；分析与映射记录见 [MIZUKI_SOURCE_ANALYSIS.md](./MIZUKI_SOURCE_ANALYSIS.md)。

## 技术栈

- Vue 3.5 + TypeScript
- Vue Router 4
- Vite 8
- Marked
- 原项目的本地图片、字体、音乐与 Live2D 资源

## 已实现

- 首页文章列表、分类筛选、置顶排序、列表/网格视图与数字分页
- 完整 Markdown 文章、目录跟随、代码复制、提示块、剧透、图片网格与灯箱
- PBKDF2 + AES-GCM 加密文章和加密相册（演示密码：`123456`）
- 归档、关于、友链、追番、日记、相册、设备、项目、技能、时间线、AI 工具
- 全文搜索、浅色/深色主题、主题色与四种壁纸模式
- Banner 轮播、打字机文案、波浪、全局音乐播放器与 Live2D 看板娘
- RSS、Atom、Sitemap、robots.txt、404 与 SPA 通配回退
- 桌面三栏、平板双栏、移动端单栏响应式布局
- 弹层焦点管理、键盘导航和与原项目兼容的偏好持久化

## 本地运行

```bash
pnpm install
pnpm dev
```

生产构建：

```bash
pnpm build
pnpm preview
```

单页应用的通配回退规则位于 `public/_redirects`。
