# 平台项目与集成

目录：

- [基线与权威来源](#基线与权威来源)
- [用 create-maguscloud-app 创建项目](#用-create-maguscloud-app-创建项目)
- [模板选择](#模板选择)
- [生成后的身份字段与环境变量](#生成后的身份字段与环境变量)
- [Vue 3 qiankun 子应用](#vue-3-qiankun-子应用)
- [Vue 2 qiankun 子应用](#vue-2-qiankun-子应用)
- [宿主/子应用契约](#宿主子应用契约)
- [平台 API 与缓存约定](#平台-api-与缓存约定)
- [Dashboard 模板](#dashboard-模板)
- [uni-app 模板](#uni-app-模板)
- [已知模板与文档陷阱](#已知模板与文档陷阱)

## 基线与权威来源

创建本技能时的仓库基线：

| 包或区域 | 版本 / 来源 |
| --- | --- |
| CLI | `create-maguscloud-app@1.1.11` |
| Vue 3 UI 包 | `@maguscloud/maguscloud-plus@2.0.6-beta7` |
| 工具集 | `@maguscloud/maguscloud-utils@1.0.34-beta7` |
| 动态表单 | `@maguscloud/dynamic-form@2.0.1` |
| 图标 | `@maguscloud/maguscloud-icons@1.0.0` |
| 国际化 | `@maguscloud/maguscloud-locale@1.0.7` |
| 类型 | `@maguscloud/maguscloud-types@1.0.1` |

CLI 模板不一定锁定这些精确版本；例如当前生成的 Vue 3 模板仍锁定较旧的 `maguscloud-plus`、`maguscloud-utils` 版本。使用较新 API 前，必须确认生成项目实际安装的版本。

权威来源顺序：运行时源码与包入口导出 > 模板源码 > 生成项目的 package manifest > `docs/`。仓库多份文档落后于源码，主要冲突集中在 `source-map.md`。

## 用 create-maguscloud-app 创建项目

### 推荐：使用随技能提供的创建脚本

```bash
node skills/maguscloud-frontend-plugin/scripts/create-maguscloud-project.mjs demo-center \
  --template vue3 \
  --name 设备中心 \
  --app-code demoCenter \
  --port 40000 \
  --backend http://192.168.20.30
```

脚本会调用平台 CLI 生成模板，再按参数统一回填 `.env.development`、`.env.production` 和 `package.json`；目标目录已存在时必须是空目录，否则拒绝覆盖。`--dry-run` 可预览配置，`--install` 可在创建后安装依赖，`--cli` 可指定本地 CLI，`--dlx` 可在无本地/全局 CLI 时通过 pnpm 远程调用。

在当前空目录内直接创建（省略项目目录名）：

```bash
cd /path/to/empty-folder
node /path/to/skills/maguscloud-frontend-plugin/scripts/create-maguscloud-project.mjs \
  --template vue3 \
  --app-code demoCenter \
  --name 设备中心
```

### 直接调用 CLI

交互式：

```bash
pnpm create maguscloud-app
# 或全局安装 CLI 后：
create-maguscloud-app
```

CLI 会询问项目目录名、模板、应用名称、应用编码、端口、后端地址以及是否安装依赖。当前 CLI 要求 Node.js 22+，其交互依赖和 ESM 配置面向现代 Node。

非交互式：

```bash
node packages/maguscloud-cli/bin/create-app.js my-center --template vue3
# 已安装 CLI 的等价调用：
create-maguscloud-app my-center --template vue3
```

非交互模式根据项目名推导全部答案，不提示，也不安装依赖：

```text
projectName                              = my-center
application name (VITE_..._LOCAL_APP)    = my-center
appCode (VITE_..._LOCAL_APP_CODE)        = myCenter
app folder (VITE_..._LOCAL_APP_NAME)     = app-myCenter
appId (VITE_..._LOCAL_APP_ID)            = my-center
port                                     = 40000
backend                                  = http://192.168.20.30
```

`--agent` / `--no-agent` 只对已排除的 `sis` 模板有效，不要用于麦杰云模板。

创建后，用项目所用包管理器安装依赖，并核对生成 `.env.*` 与 `package.json` 中的应用名称/编码是否与平台应用管理里注册的一致。生成项目包含指向 `@maguscloud` 内部 registry 的 `.npmrc`。

## 模板选择

| 需求 | 模板 | 特性 |
| --- | --- | --- |
| 标准浏览器 Vue 3 子应用 | `vue3` | Vue 3 + TypeScript + Vite + qiankun；使用 `@maguscloud/maguscloud-plus` 和 `@maguscloud/maguscloud-utils` |
| 已有 Vue 2 子应用 | `vue2` | Vue 2.7 + JavaScript + Vue CLI/webpack + UMD qiankun；使用外部 `@maguscloud/maguscloud-ui` |
| 大屏/独立可视化应用 | `dashboard` | Vue 3 + TypeScript + Vite；独立运行，非 qiankun；自带鉴权/菜单/消息初始化 |
| 移动端/H5/小程序/App | `uniapp` | Vue 3 + TypeScript + uni-app；独立运行，非 qiankun；自带 `uni.request` HTTP 层 |
| CloudSIS 相关 | 无 | 本技能明确排除；不要使用 `sis` |

选择满足部署目标的最小模板。普通宿主嵌入模块不要用 `dashboard`，浏览器插件不要引入 uni-app 依赖。

## 生成后的身份字段与环境变量

CLI 替换 `.env.development`、`.env.production`、`package.json` 中的 `__PROJECT_NAME__`、`__APP_CODE__`、`__APP_NAME__`、`__APP_ID__`、`__APP_PORT__`、`__APP_URLADDRESS__`。其中 `__PROJECT_NAME__` 写入的是交互式“应用名称”答案（非交互模式默认为项目目录名），不一定等于目录名本身。

| 值 | 示例 | 含义 |
| --- | --- | --- |
| 项目/应用名称 | `demo-center` | 本地目录名；交互模式另行询问应用名称，写入 `VITE_APP_MAGUS_LOCAL_APP` |
| 应用编码 | `demoCenter` | 平台应用编码；同时是 qiankun 路由 base，也常用作 package name |
| 应用名/资源目录 | `app-demoCenter` | `/child/...` 下的构建资源目录；由 `app-` + 应用编码组成 |
| 应用 ID | `demo-center` | DOM/应用标识；由 camelCase 编码转为短横线小写 |
| 端口 | `40000` | 本地开发服务端口 |
| 后端 | `http://192.168.20.30` | 开发代理目标/鉴权 origin |

Vue 3 与 dashboard 使用 `VITE_` 变量：

```dotenv
VITE_APP_MAGUS_LOCAL_APP=__PROJECT_NAME__
VITE_APP_MAGUS_LOCAL_APP_NAME=__APP_NAME__
VITE_APP_MAGUS_LOCAL_APP_ID=__APP_ID__
VITE_APP_MAGUS_LOCAL_APP_CODE=__APP_CODE__
VITE_APP_MAGUS_LOCAL_APP_PORT=__APP_PORT__
VITE_APP_MAGUS_LOCAL_APP_REQUESTADDRESS=__APP_URLADDRESS__
VITE_APP_MAGUS_PLATFORM_API=/api/platform
VITE_APP_MAGUS_AUTHCENTER_API=/api/authCenter
VITE_APP_MAGUS_MSGCENTER_API=/api/msgCenter
VITE_APP_MAGUS_DOCCENTER_API=/api/docCenter
```

Vue 2 使用同名 `VUE_APP_` 变量，当前 env 文件只定义了 `VUE_APP_MAGUS_PLATFORM_API`。

uni-app 使用：

```dotenv
VITE_UPLOAD_BASEURL=...
VITE_SERVER_BASEURL=...
VITE_APP_LOCAL_APP_PORT=...
VITE_APP_MAGUS_PLATFORM_API=/api/platform
VITE_APP_MAGUS_AUTHCENTER_API=/api/authCenter
VITE_APP_MAGUS_MSGCENTER_API=/api/msgCenter
VITE_APP_MAGUS_DOCCENTER_API=/api/docCenter
VITE_APP_MAGUS_OPENPLANT_ALARM_API=/api/opAlarm
VITE_APP_FORCED_LOGIN='false'
```

## Vue 3 qiankun 子应用

### 构建与开发服务器

模板用应用编码注册 `vite-plugin-qiankun`：

```ts
qiankun(env.VITE_APP_MAGUS_LOCAL_APP_CODE, { useDevMode: true })
```

关键构建配置：

- `base: /child/${VITE_APP_MAGUS_LOCAL_APP_NAME}`：生成资源 URL 的前缀。
- `build.outDir: VITE_APP_MAGUS_LOCAL_APP_NAME`：产物直接输出到部署目录名。
- 开发服务器响应头 `Access-Control-Allow-Origin: *`、`cors: true`。
- `/api/*` 代理到 `${VITE_APP_MAGUS_LOCAL_APP_REQUESTADDRESS}/api`，转发前去掉开头的 `/api`。

不要把上述值压成一个“public path”。宿主在 `/child/<app-name>/` 加载资源，而应用内路由使用应用编码。

### 入口与生命周期

模板按是否嵌入条件挂载：

```ts
const render = (container?: Any) => {
  app = createApp(App);
  if (container) container.className = 'sonApp';
  app
    .use(router)
    .use(magusPlus)
    .use(ElementPlus, { ...elConfig, locale })
    .use(createPinia())
    .mount(container ? container.querySelector('#app') : '#app');
};

qiankunWindow.__POWERED_BY_QIANKUN__ ? initQianKun() : render();
```

`renderWithQiankun` 中，`mount(props)` 接收宿主 `container`；`unmount()` 卸载 Vue 应用。模板的 `update` 当前为空实现。在 `unmount` 中补充清理插件自有的定时器、订阅、WebSocket 和监听器。

### 路由

嵌入时用应用编码，独立运行时用独立 base：

```ts
createWebHistory(
  qiankunWindow.__POWERED_BY_QIANKUN__
    ? import.meta.env.VITE_APP_MAGUS_LOCAL_APP_CODE
    : import.meta.env.BASE_URL,
)
```

### 仅独立模式的布局与初始化

`App.vue` 只在 `$route.meta.isNeedLayout && !poweredByQiankun` 时渲染 `MagusDefaultSidebarLayout`；嵌入模式仅在全尺寸容器内渲染 `<router-view>`。新增页面时保持这个边界。

独立模式初始化当前会：

- 从 URL 读取 `secretKey`，没有 token 时写入 `TOKEN` Cookie；
- 开发环境把 `window.authUrl` 设为请求地址；
- 通过 `/api/platform/...` 获取字典、用户和系统信息；
- 根据菜单数据计算当前/顶级菜单；
- 通过 `provide('getActiveMenu', getActiveMenu)` 供侧边栏刷新。

嵌入模式的鉴权/菜单状态由宿主提供，应通过 `@ice/stark-data` 读取，而不是重复执行独立初始化。

## Vue 2 qiankun 子应用

Vue 2 模板使用 Vue CLI/webpack：

- `src/public-path.js`：嵌入时用 `__INJECTED_PUBLIC_PATH_BY_QIANKUN__` 设置 `__webpack_public_path__`。
- `main.js`：引入 `public-path`，在挂载时创建 Vue 实例，导出 `bootstrap`、`mount`、`unmount`，卸载时销毁并清空实例。
- 路由 base：嵌入时 `VUE_APP_MAGUS_LOCAL_APP_CODE`，独立时 `BASE_URL`。
- `vue.config.js`：`outputDir` 为 `VUE_APP_MAGUS_LOCAL_APP_NAME`，`publicPath` 为 `/child/${appName}/`，webpack 输出为 UMD（`library`、`libraryTarget: 'umd'`、`chunkLoadingGlobal`）。
- 开发服务器需允许跨域，并把 `/api` 代理到后端。

Vue 2 模板依赖外部包 `@maguscloud/maguscloud-ui@2.0.8`，它不在本仓库中。本技能记录的是 Vue 3 `maguscloud-plus` 组件 API；不要假设 Vue 3 的每个 prop 或 Hook 在 Vue 2 UI 包中都存在。

## 宿主/子应用契约

宿主通过 `@ice/stark-data` 提供访问：

```ts
import { store, event } from '@ice/stark-data';

store.get('systemInfo');
store.get('userInfo');
```

子应用可向宿主发送的事件：

| 事件 | 载荷 | 含义 |
| --- | --- | --- |
| `changeUserInfo` | `boolean` | `true` 请求宿主重新加载用户信息，`false` 不加载 |
| `changeTaskList` | 无 | 请求宿主刷新 202/长任务列表 |
| `changeSystemInfo` | `boolean` | `true` 请求宿主重新加载系统信息，`false` 不加载 |
| `changeRouter` | 路由路径 | 请求宿主跳转到其他子应用/路径 |
| `changeActiveMenu` | 无 | 请求宿主重新计算选中菜单 |
| `changeRouteData` | 路由/面包屑数据 | 更新当前路由元数据/面包屑 |

宿主拥有菜单、应用注册、权限、消息、202 任务和共享租户/用户/系统状态。子应用必须通过该契约同步，不要直接修改宿主状态。

qiankun 应用共享数据优先用 `store.get(...)`，不要假设共享 Pinia/Vuex 实例。`@ice/stark-data` 提供 `store.on(key, callback, force)` / `store.off(key, callback)` 和 `event.on(key, callback)` / `event.off(key, callback)`；每个订阅都要在 `unmount` 时配对 `off`。

## 平台 API 与缓存约定

模板统一了服务前缀：

- `/api/platform`：初始化、个人信息、菜单、字典、参数、权限、动态表头
- `/api/authCenter`：登录/退出
- `/api/msgCenter`：消息/WebSocket
- `/api/docCenter`：文件上传/下载/预览

开发环境由 Vite/Vue CLI 代理 `/api/*`；生产环境遵循部署网关约定，不要在业务代码里硬编码开发后端地址。

`apiConfig` 自动处理：

- 存在 token 时添加 `Authorization: Bearer <token>`（也检查 URL 的 `secretKey` 和 `secretKey` 缓存兜底）；
- 添加 `Accept-Language`；
- 清理 params/body 中的空字符串，`PUT` 除外；
- 查询数组使用 `arrayFormat: 'comma'`；
- 展示错误消息，401 时退出登录；
- 处理 HTTP 202 任务响应并更新 `mlinkData`；
- 把旧版 `response.data.page` 展平到响应顶层。

`catchUtil.getCatchConfig()` 的标准缓存键：

| 常量 | 存储键 |
| --- | --- |
| `SYSTEM_INFO` | `systemInfo` |
| `PARAMS_INFO` | `parameter` |
| `DICT_INFO` | `dictionary` |
| `USER_INFO` | `userInfo` |
| `MENU_DATA` | `menu` |
| `APP_DATA` | `app` |
| `TOKEN` | `auth_token` |
| `LANGUAGE` | `language` |
| `TENANT` | `tenant` |
| `MLINKDATA` | `mlinkData` |
| `EL_UI_CONFIG` | `elUIConfig` |
| `EL_PLUS_CONFIG` | `elPlusConfig` |

使用常量，不要复制字符串字面量。

## Dashboard 模板

`dashboard` 是独立运行的 Vue 3 大屏应用，不是 qiankun 子应用。

- Vite 配置未使用 qiankun 插件，用 `env.VITE_PUBLIC_PATH` 作为 base，输出目录为 `main`。模板 `.env.*` 没有定义 `VITE_PUBLIC_PATH`；部署到子路径时要显式设置并检查构建后的资源 URL。
- `App.vue` 初始化 token、系统信息、菜单、用户信息、字典、参数、按钮权限、消息 WebSocket 和 202 任务列表。
- 按钮权限从 `/api/platform/auths/authApp/permissions` 获取。模板注入样式默认隐藏 `[authcode]` 元素，仅展示授权编码对应的元素。在权限控制元素上使用 `authcode="..."`。
- 共享布局组件接收 `sysInfo`、`menuInfo`、`userInfo`、`topMenu`、`currentMenu` 和 `breadcrumbData`。
- 在 `ElConfigProvider` 上使用 `namespace="dashboardMain"`，避免 Element Plus 样式与宿主冲突。
- 在 `onBeforeUnmount` 中断开消息 WebSocket。

不要把 dashboard 的独立鉴权/菜单初始化复制到 qiankun 子应用。

## uni-app 模板

`uniapp` 模板独立运行，不使用 qiankun，也不使用仅浏览器可用的 `@maguscloud/maguscloud-utils` 缓存/HTTP 层。

- HTTP 请求使用模板 `src/http` 中基于 `uni.request` 和 `uni.uploadFile` 的封装。它们拼接 `VITE_SERVER_BASEURL`、发送 JSON、从 uni 存储附加 `Authorization: Bearer <token>`，并集中处理 401。
- `src/http/interceptors.ts` 清理空字符串字段、序列化 GET query，并设置 60 秒超时；但 `http/index.ts` 直接封装里也有自己的超时设置，扩展时保持一致策略。
- 登录态保存在 Pinia 持久化状态和 `src/static/config/AppConfig` 的 `token` 存储键中。
- `VITE_APP_FORCED_LOGIN === 'true'` 启用登录校验/跳转。当前模板的重定向代码只在 `#ifdef H5` 下编译；其他目标平台若需要强制登录，要显式适配。
- `src/hooks/usePaging.ts` 支持 `page/limit` 和 `pageIndex/pageSize` 两种模式，独立于 `maguscloud-plus` 的 Vue 3 浏览器 Hook。
- `manifest.json` 和 `pages.json` 控制目标平台能力与路由，必须逐个目标构建和验证。

不要把 `localForage`、`window`、`document` 或仅浏览器可用的包工具引入跨平台模块，优先使用 `uni.*` API 和模板自带平台 Hook。

## 已知模板与文档陷阱

1. **Vue 2 后端变量不一致**：`vue2/.env.*` 写入 `VUE_APP_MAGUS_LOCAL_APP_REQUESTADDRESS`，但 `vue2/vue.config.js` 读取 `VUE_APP_MAGUS_LOCAL_APP_URLADDRESS`。使用生成项目时需对齐变量名或配置；本技能创建脚本会同时补齐 `URLADDRESS`。
2. **文档漏模板**：`docs/project/cli.md` 只列 vue3/vue2/dashboard 且版本较旧，而 CLI 还提供 `uniapp` 和 `sis`。以 CLI 源码为准，并排除 `sis`。
3. **面包屑 prop 不同**：`MagusDefaultSidebarLayout` 使用 `breadcrumbList`；dashboard 布局组件使用 `breadcrumbData`。
4. **嵌入时不要嵌套布局**：qiankun 路由内渲染 `MagusDefaultSidebarLayout` 或 `MagusSidebarLayout` 会重复宿主外壳。
5. **输出目录与路由 base 不同**：`app-[appCode]` 是构建目录名，`[appCode]` 是嵌入路由 base；混用会破坏直达链接或资源加载。
6. **仅独立模式请求**：嵌入页面不要盲目重复请求字典/系统/用户/菜单数据，应根据数据归属和宿主契约决定。
7. **卸载清理**：仅调用 Vue 3 `app.unmount()` 不会清除组件外创建的定时器、监听器和 WebSocket 客户端。
8. **Dashboard base 变量**：`dashboard/vite.config.ts` 读取 `VITE_PUBLIC_PATH`，但模板 `.env.*` 未定义。部署到非根路径前设置并重新构建，检查 JS/CSS/字体 URL。
9. **uni-app 分页计数**：`uniapp/src/hooks/usePaging.ts` 把 `res.totalPages` 存入 `count`，并调用 z-paging 的 `complete(res.content)`。复用前确认后端返回总页数还是总条数，并保持 z-paging ref 正确绑定；详见 `recipes.md` 和 `validation.md`。
