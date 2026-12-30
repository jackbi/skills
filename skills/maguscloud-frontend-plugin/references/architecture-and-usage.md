# 麦杰云前端架构与插件用法总览

本文把 `docs/project/main.md`、`docs/project/sub.md`、`docs/MaguscloudPlus/`、`docs/MaguscloudUtils/` 中的平台说明整理成开发前的统一心智模型。文档落后于源码的地方，以运行时源码、CLI 模板和 `source-map.md` 的登记为准。

目录：

- [一套心智模型](#一套心智模型)
- [插件从注册到挂载](#插件从注册到挂载)
- [模板工程与目录职责](#模板工程与目录职责)
- [技术栈与依赖分层](#技术栈与依赖分层)
- [应用初始化](#应用初始化)
- [一次页面开发的标准流程](#一次页面开发的标准流程)
- [五种常用页面模式](#五种常用页面模式)
- [平台能力地图](#平台能力地图)
- [常用组件与 Hook 速查](#常用组件与-hook-速查)
- [反模式与阅读顺序](#反模式与阅读顺序)

## 一套心智模型

麦杰云前端由主应用（宿主）和前端插件（qiankun 子应用）组成：

```text
麦杰云主应用（宿主）
├─ 菜单展示、菜单跳转、子应用注册
├─ 权限判定、站内信、202 长任务
├─ 基础信息：字典、参数、用户、菜单、系统信息
└─ qiankun 容器
   └─ 前端插件（对应一个后端业务服务）
      ├─ 业务页面（src/views）
      ├─ 平台 UI 组件（@maguscloud/maguscloud-plus）
      ├─ 平台工具（@maguscloud/maguscloud-utils）
      └─ 业务接口（src/api）→ /api/...
```

主应用负责“壳”和平台级状态；插件只负责业务页面与业务接口。插件在本地可以独立启动，在远程环境由宿主加载；嵌入时宿主已经提供菜单和侧边栏，插件不能再渲染一层平台导航壳。

宿主与子应用通过 `@ice/stark-data` 协作：

- 读取宿主状态：`store.get('systemInfo')`、`store.get('userInfo')`。
- 通知宿主：`event.emit(...)`，事件包括 `changeUserInfo`、`changeTaskList`、`changeSystemInfo`、`changeRouter`、`changeActiveMenu`、`changeRouteData`。
- 不要假设子应用与宿主共享 Pinia/Vuex 实例。

完整事件载荷见 [platform-project.md](platform-project.md) 的“宿主/子应用契约”。

## 插件从注册到挂载

1. 在平台应用管理里注册应用，确定应用名称、应用编码、应用地址等身份字段，并让项目 `.env.*` 与平台保持一致。
2. CLI 生成的 Vue 3 模板通过 `VITE_APP_MAGUS_LOCAL_APP_CODE` 注册 `vite-plugin-qiankun`，通过 `VITE_APP_MAGUS_LOCAL_APP_NAME` 决定构建产物目录。
3. 宿主从 `/child/<应用名目录>/` 加载插件静态资源；qiankun 挂载时传入 `container`，插件把 Vue 应用挂到容器内的 `#app`。
4. 插件导出 `bootstrap`、`mount`、`unmount` 生命周期；`unmount` 必须清理 Vue 实例、定时器、订阅、WebSocket 和全局监听。
5. 独立访问时走 `render()` 分支，渲染 `MagusDefaultSidebarLayout` 并自行初始化 token、字典、用户、系统信息和菜单；嵌入时不重复初始化宿主状态。

最容易混淆的两个路径：

| 配置 | 作用 |
| --- | --- |
| Vite `base: /child/${APP_NAME}` | 浏览器加载 JS/CSS/字体等静态资源的前缀 |
| `build.outDir: APP_NAME` | 构建产物输出目录；`APP_NAME` 通常是 `app-<应用编码>` |
| 路由 `createWebHistory(APP_CODE)`（嵌入时） | 插件在宿主中的路由 base |
| 路由 `createWebHistory(BASE_URL)`（独立时） | 本地独立运行的路由 base |

应用名称、应用编码、应用 ID、资源目录和端口不能混用，具体映射见 [platform-project.md](platform-project.md)。

## 模板工程与目录职责

以当前 CLI 的 `vue3` 模板为基准（旧文档 `docs/project/sub.md` 的目录清单较老，实际生成的目录以项目为准）：

| 路径 | 职责 |
| --- | --- |
| `src/main.ts` | 注册路由、`magusPlus`、Element Plus（含语言包）、Pinia，引入平台样式，按 qiankun 条件挂载 |
| `src/App.vue` | 独立/嵌入布局边界；独立模式下初始化 token、字典、用户、系统信息、菜单和 `provide('getActiveMenu')` |
| `src/router/` | 业务路由；页面路由习惯带 `meta.isNeedLayout`、`meta.title` |
| `src/views/` | 业务页面 |
| `src/components/` | 业务公共组件（平台通用组件优先用 `maguscloud-plus`） |
| `src/api/` | 接口模块，统一走 `apiConfig`；环境变量存服务前缀 |
| `src/common/dicts/` | 字典编码常量，避免在页面里散写字符串 |
| `src/common/params/` | 参数编码常量 |
| `src/common/authCode/` | 权限编码等鉴权相关维护 |
| `src/common/websocket/` | WebSocket 连接与业务消息处理 |
| `src/common/pinia/` | 插件自己的状态；不要把它当宿主状态 |
| `src/common/type/`、`src/types/` | 业务与全局类型 |
| `src/lang/` | 项目语言包，启动时通过 `i18n.setTranslations` 合并到平台 `i18n` |
| `src/mock/` | 独立运行所需的本地 mock（如菜单） |
| `vite.config.ts`、`.env.*`、`uno.config.ts` | 构建、身份/后端地址和样式配置 |

目录职责只是默认约定：已有项目有自己清晰的分层时，沿用项目现状，不要为了“对齐模板”大面积搬迁文件。

## 技术栈与依赖分层

标准 Vue 3 插件使用：

- Vue 3 + TypeScript + Vite + Vue Router + Pinia + Element Plus + UnoCSS。
- `vite-plugin-qiankun` 负责微前端生命周期。
- `@maguscloud/maguscloud-plus`：平台组件、全局注册、Hooks、`i18n`、`elConfig`。
- `@maguscloud/maguscloud-utils`：`apiConfig`、`catchUtil`、通用/判断/校验/路由/消息/日期/加密工具。
- `@maguscloud/maguscloud-icons`：平台图标字体。
- `@maguscloud/maguscloud-locale`、`@maguscloud/maguscloud-types`：公共语言包与全局类型。
- `@maguscloud/dynamic-form`：仅在确实需要动态表单时接入。

依赖方向：

```text
views / components
  ├─ 页面框架：MagusMainLayout / MagusAddTemplate / MagusDialog
  ├─ 数据展示：MagusSearch / MagusPaging / MagusFieldManage / MagusTree / MagusTab / el-table
  ├─ Hooks：useTablePaging* / useTree / useForm / useDialog / useMenu / useQueryCatch
  ├─ UI 基础：Element Plus + UnoCSS
  └─ src/api → apiConfig（maguscloud-utils）→ /api/*
平台状态：catchUtil（缓存/字典/参数）+ @ice/stark-data（宿主 systemInfo/userInfo）
```

规则：

- 不要重新封装一套请求、缓存、字典或消息提示，优先用平台工具。
- 不要用 Element Plus 重写平台已有组件；确有能力缺口时才局部包装。
- Vue 3 项目不要引入 Vue 2 的 `@maguscloud/maguscloud-ui`、旧的 `$magusCloudApi` 或 mixin 写法。

## 应用初始化

标准初始化顺序（当前 Vue 3 模板）：

```ts
import magusPlus, { i18n, elConfig } from '@maguscloud/maguscloud-plus';
import langData from '@/lang/index';
import 'element-plus/dist/index.css';
import '@maguscloud/maguscloud-icons/lib/style.css';
import '@maguscloud/maguscloud-plus/lib/style.css';

i18n.setTranslations(langData);

const app = createApp(App);
app
  .use(router)
  .use(magusPlus)
  .use(ElementPlus, { ...elConfig, locale: localeMap[language] })
  .use(createPinia());
```

关键点：

- 必须注册 `magusPlus` 并引入其样式，否则 `<MagusMainLayout>` 等全局组件与主题样式不存在。
- 使用平台图标时必须引入 `@maguscloud/maguscloud-icons/lib/style.css`。
- `elConfig` 在模块求值时从缓存计算一次；需要动态刷新时参考 [icons-locale-types.md](icons-locale-types.md)。
- 嵌入时不执行独立模式的字典/用户/系统信息请求；这些数据由宿主提供。

## 一次页面开发的标准流程

1. **确认运行模式**：这是 qiankun 嵌入插件、独立 dashboard，还是 uni-app？不要跨模式复制初始化代码。
2. **确认项目现状**：读 `package.json`、lockfile、`.env.*`、路由和已有页面，核对已安装的 `maguscloud-plus` / `maguscloud-utils` 版本。
3. **选择页面模式**：从下方五种模式里选最接近的一种，避免自由拼接布局。
4. **注册路由**：页面组件、路由名称与 `meta` 写清楚；使用 `useTree` 的页面必须有 `entityId` 路由参数，使用 `useQueryCatch` 的列表页依赖稳定路由名。
5. **搭建页面骨架**：`MagusMainLayout` / `MagusAddTemplate` / `MagusDialog` 作为外层，内容区使用平台搜索、表格、分页、树、字典组件。
6. **接业务数据**：接口放在 `src/api`，通过 `apiConfig` 请求；分页 Hook 按后端返回结构选择 V1/V2/V3，不能凭名字猜。
7. **接平台能力**：字典用 `MagusDictLabel` / `MagusDictSelect` 与 `catchUtil`，文案用 `i18n`，图标用真实图标类名，权限与宿主状态按项目既有约定同步。
8. **验证**：先跑类型检查和构建，再分别验证独立运行与嵌入宿主：路由、资源路径、菜单激活、面包屑、卸载重挂载。

## 五种常用页面模式

| 模式 | 推荐组合 | 适用场景 | 详细骨架 |
| --- | --- | --- | --- |
| 分页查询 | `MagusMainLayout` + `MagusSearch` + `MagusFieldManage` + `el-table` + `MagusPaging` + `useTablePaging*` | 后端分页的标准列表页 | [recipes.md 列表页](recipes.md#vue-3-qiankun-列表页) |
| 无分页查询 | `MagusMainLayout` + `MagusSearch` + `el-table` | 数据量小、固定列表或一次返回全部数据 | [recipes.md 页面骨架](recipes.md#常用页面模式与骨架) |
| 左侧树 + 列表 | `MagusMainLayout`（`layoutLeft` + `layoutTab` + `layoutMain`）+ `MagusTree` + `MagusTab` + `router-view` + `useTree` | 组织/设备/区域树，右侧是选中节点详情或列表 | [recipes.md 页面骨架](recipes.md#常用页面模式与骨架) |
| 新增/编辑 | `MagusAddTemplate` + `el-form` + `useForm` + `useMessageConfig` | 整页表单，需要顶部标题和底部固定操作栏 | [recipes.md 页面骨架](recipes.md#常用页面模式与骨架) |
| 弹窗表单 | `MagusDialog` + `el-form` + `useDialog` + `useForm` | 字段较少的快速新增、编辑、确认或选择 | [recipes.md 页面骨架](recipes.md#常用页面模式与骨架) |

注意：

- 当前运行时组件名是 `MagusMainLayout` / `MagusDefaultSidebarLayout`，不存在 `MagusLayout`；旧代码块里的 `<magus-main-layout>` 是它的 kebab-case 写法。
- Handsontable 报表属于 CloudSIS 侧能力，不是麦杰云 `maguscloud-plus` 的页面模式。
- 五种模式可以组合：例如左侧树页面的右侧 `router-view` 内继续使用分页查询模式；新增/编辑页也可以放在弹窗里。

## 平台能力地图

| 需求 | 首选实现 | 说明与参考 |
| --- | --- | --- |
| 读取宿主系统/用户信息 | `store.get('systemInfo')` / `store.get('userInfo')` | 只读；清理订阅，见 [platform-project.md](platform-project.md) |
| 通知宿主刷新或跳转 | `event.emit('changeUserInfo' \| 'changeTaskList' \| 'changeRouter' \| ...)` | 载荷不能自造，见 [platform-project.md](platform-project.md) |
| 业务 HTTP 请求 | `apiConfig.get/post/put/delete` | 自动处理 token、语言、空字符串、错误提示、401、202，见 [maguscloud-utils.md](maguscloud-utils.md) |
| 服务前缀 | `VITE_APP_MAGUS_PLATFORM_API` 等环境变量 | `/api/platform`、`/api/authCenter`、`/api/msgCenter`、`/api/docCenter` |
| 缓存、字典、参数 | `catchUtil` 标准键与字典/参数方法 | 缓存未就绪前不要渲染依赖字典的页面，见 [maguscloud-utils.md](maguscloud-utils.md) |
| 字典展示与选择 | `MagusDictLabel`、`MagusDictSelect` | 组件读缓存，不负责请求；字典编码放 `common/dicts` |
| 表格内字典翻译 | `MagusDictLabel` 或 `$dictFormat` | 先加载字典缓存，不要猜 `$dictFormat` 的全局设置时机 |
| 搜索、分页、动态列 | `MagusSearch`、`MagusPaging`、`MagusFieldManage` | `MagusSearch` 的 `defultModel` 是真实拼写；分页 Hook 按后端契约选择 |
| 页面跳转保留筛选 | `useQueryCatch` | 依赖稳定 `route.name` 和 `queryCatch` 缓存初始化，见 [maguscloud-plus-hooks.md](maguscloud-plus-hooks.md) |
| 菜单跳转与面包屑 | `useMenu`、宿主事件 | 宿主负责导航状态；插件调用 `routeHopAction` 等前先读 [maguscloud-plus-hooks.md](maguscloud-plus-hooks.md) |
| 消息提示 | `useMessageConfig` 或 `magusMessage` | 不要复制一套 `ElMessage` 样式；注意警告/失败提示约定 |
| 日期范围与格式化 | `useDateConfig`、`dayUtils` | 注意 `useDateConfig` 的运行时返回与类型声明差异 |
| 图标 | `MagusIcon` + `@maguscloud/maguscloud-icons` | 图标类名必须来自字体清单，不要猜后缀 |
| 国际化 | 平台 `i18n` + `src/lang` | 启动时 `i18n.setTranslations(langData)`；覆盖语言别名，避免整段覆盖 `global` |
| 权限 | 宿主/模板已有机制 | `authcode` 样式注入是 dashboard 独立模板行为，不要假定 qiankun 插件自动生效 |
| 图片选择/裁剪 | `MagusImageUpload` + `MagusImageCropper` | 只产生 File/base64，不会自动上传；父组件负责上传与回显 |
| 文件上传/导入文档中心 | `MagusUploadFile`、`MagusUploadToDoc`、`MagusImportCallback` | 核对 response 约定、MIME、大小边界和语言包 key |
| 动态表单 | `@maguscloud/dynamic-form` | 只接受可信配置；生命周期与已知缺陷见 [dynamic-form.md](dynamic-form.md) |

## 常用组件与 Hook 速查

| 分类 | 名称 | 用途 |
| --- | --- | --- |
| 页面框架 | `MagusMainLayout` | 内容页六槽框架：`layoutLeft`、`layoutTab`、`layoutSearch`、`mainButton`、`layoutMain`、`mainPagebar` |
| 页面框架 | `MagusAddTemplate` | 全高新增/编辑页：`title`、`header`、`main`、`footer` |
| 页面框架 | `MagusDialog`、`MagusLoadingDialog` | 表单/选择弹窗与加载弹窗 |
| 搜索表格 | `MagusSearch`、`MagusPaging`、`MagusFieldManage` | 主/更多搜索表单、分页器、动态列显隐 |
| 字典 | `MagusDictLabel`、`MagusDictSelect` | 字典项展示与下拉 |
| 树与标签 | `MagusTree`、`MagusSelectTree`、`MagusDataOrder`、`MagusTab` | 树、下拉树、拖拽排序、页面标签 |
| 上传与校验 | `MagusImageUpload`、`MagusImageCropper`、`MagusUploadFile`、`MagusUploadToDoc`、`MagusImportCallback`、`MagusValidateCode` | 图片、文件、文档中心、导入回调和客户端验证码 |
| 分页 Hooks | `useTablePaging`、`useTablePagingV2`、`useTablePagingV3` | 对应三种后端分页契约，不能混用 |
| 页面 Hooks | `useTree`、`useDialog`、`useForm`、`useMenu`、`useQueryCatch`、`useMessageConfig`、`useDateConfig` | 树路由联动、弹窗、表单校验、菜单、筛选缓存、消息、日期 |

完整 props、slots、事件和源码缺陷以 [maguscloud-plus-components.md](maguscloud-plus-components.md)、[maguscloud-plus-hooks.md](maguscloud-plus-hooks.md) 为准。

## 反模式与阅读顺序

反模式：

- 在 qiankun 路由内再渲染 `MagusDefaultSidebarLayout` / `MagusSidebarLayout`，出现双层侧边栏。
- 把 `VITE_APP_MAGUS_LOCAL_APP_NAME` 当路由 base，或把 `APP_CODE` 当静态资源目录。
- 在插件里重复请求宿主已经提供的字典、用户、系统信息，或假设宿主 Pinia 可读。
- 用 `useTablePagingV2` 处理 V1 的 `page/limit` 响应，或漏传 `page` 导致 `NaN`。
- 用 Vue 2 样板、旧 `$magusCloudApi`、`pagingTableMixin`、`treeMixin`、旧 `@maguscloud/maguscloud-ui` 拼 Vue 3 插件。
- 使用 `MagusIconSvg`、`MagusAuthResource`、`useFileCallback`、`useSelected` 等未注册或未导出的 API。
- 猜字典编码、图标类名、后端分页字段或宿主事件载荷。

推荐阅读顺序：

1. 新建/接入项目：先读本文，再读 [platform-project.md](platform-project.md)。
2. 写页面：本文“五种常用页面模式” → [recipes.md](recipes.md) 对应骨架 → [maguscloud-plus-components.md](maguscloud-plus-components.md) / [maguscloud-plus-hooks.md](maguscloud-plus-hooks.md)。
3. 写接口、缓存、字典、国际化、图标：读 [maguscloud-utils.md](maguscloud-utils.md)、[icons-locale-types.md](icons-locale-types.md)。
4. 遇到文档与实现不一致：以 [source-map.md](source-map.md) 的偏差登记为准，并回源码确认。
5. 交付前：按 [validation.md](validation.md) 做独立运行、嵌入宿主和手工验收。
