# Lattice Website 设计规范

Lattice 服务于两类开发任务。初次接触的人需要判断库能做什么，下载并跑通一个模组。已有项目的开发者需要迅速查到 API、复制正确版本的代码，再回到原来的上下文。首页先呈现实机效果和入门动作，文档、模块及 Javadoc 优先保证定位速度与阅读宽度。

## 设计依据

采用 **Fluent 2** 作为布局、设计变量和组件状态的主体系。现有 React 19、React Router、Vite、原生 HTML 和分层 CSS 可以直接表达这些规则。保留 Lattice 黑白字标、实机素材与 Cascadia Code，无需引入整套组件库。以下尺寸为本项目取值。

| 官方依据 | 对 Lattice 的取舍 |
| --- | --- |
| [Fluent 2 布局](https://fluent2.microsoft.design/layout)、[变量](https://fluent2.microsoft.design/design-tokens)、[动效](https://fluent2.microsoft.design/motion) | 基础尺度与语义角色分离。4px 为主单位，组件内间距小于组间距。导航、输入、菜单在不同页面保持相同尺寸和反馈。 |
| [Apple HIG 布局](https://developer.apple.com/design/human-interface-guidelines/layout)、[字体](https://developer.apple.com/design/human-interface-guidelines/typography)、[动效](https://developer.apple.com/design/human-interface-guidelines/motion) | 主内容在阅读起点，字号和留白体现主次。次级信息按需展开。运动简短、可关闭，状态也能由文字、图标和位置辨认。 |
| [Material 3 标准布局](https://m3.material.io/foundations/layout/canonical-layouts)、[Google 自适应布局](https://developer.android.com/develop/ui/compose/layouts/adaptive/canonical-layouts)、[主题角色](https://developer.android.com/develop/ui/compose/designsystems/material3) | 文档正文配目录、视频配选集，窄屏折叠辅助区域。保留筛选、当前条目和返回位置。前景与表面成对定义。 |
| [Carbon 间距](https://carbondesignsystem.com/building-blocks/foundations/spacing/overview)、[排版](https://carbondesignsystem.com/building-blocks/foundations/typography/overview/)、[数据表](https://www.carbondesignsystem.com/building-blocks/core/components/data-table/guidelines) | 展示页可使用流动大标题。检索区使用稳定的小字号、对齐列、等高筛选控件与清晰分页。用分隔线组织连续记录，长签名可换行或局部滚动。 |

## Design Tokens

[样式变量](src/styles/tokens.css) 定义基础值、语义与主题。[断点](src/styles/breakpoints.mjs) 同时供 JS 和 Vite 的 CSS 媒体查询使用。改动角色时在源文件统一维护，组件引用语义变量。代码的语法色使用 [code.css](src/styles/code.css)。

| 范畴 | 规则 |
| --- | --- |
| 字体 | `--font-sans` 系统无衬线配苹方、微软雅黑。代码、坐标、时长用 `--font-mono`。正文 16px，行高 1.65，中文 1.8。标签 13px，列表 14–15px，副标题 20px，章节 28–44px，展示标题 36–64px，阅读标题 28–40px。字号用 rem，中文标题不压字距，英文略收紧。 |
| 色彩 | `--bg-canvas`、`--bg-elevated`、`--bg-subtle` 区分背景、浮层和分组。`--text-primary`、`--text-secondary`、`--text-muted` 表达三级信息。展示区使用固定深色搭配白字。正文链接保留可识别的下划线。一般文本对比度目标 4.5∶1，控件和焦点 3∶1。状态增加图标、文字或描边。 |
| 间距 | `--space-1` 至 `--space-24` 按 4px 倍数取值。图标到标签 4–8px，表单项 12–16px，分组 24–32px，章节 48–96px。细线 1px，焦点环 2px。 |
| 栅格 | 共同容器最大 1200px，文档正文上限 760px。小屏 4 列、平板 8 列、桌面 12 列，列距 16/20/24px。允许主辅栏用固定宽度和 `minmax(0, 1fr)`。页面保留安全边距，不嵌套缩进容器。 |
| 形状与阴影 | 行内代码 4px，输入和小控件 8px，代码与媒体 12px，弹窗 16px。圆形用于播放和方向键。主行动可用胶囊形。内容区用留白和细线，`--shadow-popover`、`--shadow-dialog` 仅用于浮层。 |
| 尺寸 | 导航 56/64px，控件 36/44/48px，触控点击区至少 44px。常规图标 16–20px。保持长标题、包名和窄屏按钮可读，允许高度随内容增长。 |
| 动效 | `--duration-fast` 140ms、`--duration-ui` 220ms、`--duration-enter` 360ms、`--duration-reveal` 460ms。分组入场间隔 `--stagger` 48ms。导航和标签的指示线跟随选择，卡片按行首次进入视口时渐显。位移限制在 8–16px 内，阅读区仅淡入。列表输入时不重复播放。减少动态效果时停用过渡、自动播放与平滑滚动，保留手动播放和状态提示。 |

| 断点 | 进入该宽度后的行为 |
| --- | --- |
| 基础至 23rem | 320px 可用，收紧边距，优先保留文案、主操作和触控尺寸 |
| xs · 23rem | 标准手机间距 |
| sm · 40rem | 平板栅格，显示搜索提示，允许并排的短字段 |
| md · 48rem | 双栏内容和列表列对齐 |
| lg · 64rem | 桌面栅格，文档常驻左栏，配置与预览并排 |
| xl · 70rem | 完整中英文导航 |
| wide · 80rem | 文档右侧章节目录 |

CSS 使用 `@media (--from-lg)` 或 `@media (--below-lg)`。断点依据可用宽度。窄屏只允许代码、宽表格、图表和明确可横滑的组件局部溢出。触控、减少动态效果和高对比偏好独立于宽度。

## 组件和验收

- 全站不用眉题（eyebrow），标题上方不添加装饰性小字、分类、序号或短横线。版本和平台信息写进标题下方的介绍。保留有导航用途的面包屑。
- 首页的字标、平台版本、主行动和演示分章形成一个首屏。实机素材提供细节，避免装饰插画。演示可暂停和重播，离屏暂停，手动停播优先。
- 输入、按钮、筛选、标签页检查默认、悬停、键盘焦点、按压、选中、禁用、加载、空结果、出错和重试等适用状态。切换不改动邻近控件的位置。下载版本、代码、源码和 JAR 保持一致。
- 文档和 Javadoc 先给出阅读路径。保证深链接、返回、同页锚点、语言切换与粘性导航互不遮挡。长代码保留复制能力，表格保留表头关系。404 提供返回与查找入口。
- 每轮开发与修复前运行 `npm run design:read`。执行全局 `$frontend-design-review` 的渲染、截图、人工审查、修复与复测流程。用正常动效检查滚动、连续切换与焦点，再用减少动态效果模式截图。桌面 1440×900、平板 820×1180、手机 390×844 为主，补查 320px、断点两侧、英文、深色、键盘、正常与减少动态效果。
