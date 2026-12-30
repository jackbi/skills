# 验证与交接

目录：

- [验证模型](#验证模型)
- [各模板命令门禁](#各模板命令门禁)
- [构建产物与部署检查](#构建产物与部署检查)
- [独立运行检查](#独立运行检查)
- [qiankun 嵌入检查](#qiankun-嵌入检查)
- [数据契约检查](#数据契约检查)
- [上传检查](#上传检查)
- [动态表单检查](#动态表单检查)
- [Dashboard 与 uni-app 检查](#dashboard-与-uni-app-检查)
- [安全与体验检查](#安全与体验检查)
- [最终汇报](#最终汇报)

## 验证模型

构建通过只证明所选模板的编译与类型检查通过，不代表平台宿主能加载插件、菜单与路由对应注册应用、`/child/...` 资源可访问、权限或上传正常、宿主事件载荷正确，也不代表小程序/App 与 H5 行为一致。

验证结果按三层汇报：

1. **已执行门禁**：精确命令及结果。
2. **手工观察的运行检查**：实际跑过的独立运行和嵌入行为。
3. **未验证项**：因宿主、后端、账号、设备或凭据不可用而没跑的流程。

当前 monorepo 没有配置自动化测试框架。不要把构建或手工检查描述为自动化测试通过。

## 各模板命令门禁

在生成项目根目录、安装依赖后执行。CLI 当前要求 Node.js 22+。生成项目的 `.npmrc` 已将 `@maguscloud` 包指向内部 registry。

| 模板 | 开发 | 类型检查 + 构建 | Lint |
| --- | --- | --- | --- |
| `vue3` | `pnpm dev` | `pnpm build`（`vue-tsc && vite build`） | `pnpm lint:eslint` |
| `vue2` | `pnpm serve` | `pnpm build`（`vue-cli-service build`） | `pnpm lint:eslint` |
| `dashboard` | `pnpm dev` | `pnpm build`（`vue-tsc && vite build`） | `pnpm lint:eslint` |
| `uniapp` | `pnpm dev:h5`、`pnpm dev:mp-weixin` 或其他 `dev:*` | `pnpm build:h5`、`pnpm build:mp-weixin` 或其他 `build:*`；另跑 `pnpm type-check` | `pnpm lint:eslint` |

说明：

- `pnpm lint:eslint` 和 `pnpm lint:format` 会直接写文件；执行后检查 diff，不要把无关格式化混入本次改动。
- 各模板的 Prettier/ESLint/TypeScript/UnoCSS 配置差异与编写约定见 [code-standards.md](code-standards.md)。
- Vue 2 没有类型检查脚本且使用 JavaScript；依赖构建、ESLint、浏览器控制台和运行验证。
- Vue 3 与 dashboard 的 `build` 已执行 `vue-tsc`；uni-app `build:*` 不会，必须额外运行 `pnpm type-check`。
- 交接前必须跑 `pnpm build`；开发服务器能启动不算构建通过。
- 修改 monorepo 子包而非生成项目时，执行子包自己的构建，例如 `pnpm -F @maguscloud/maguscloud-plus build` 或根目录 `pnpm build:maguscloud-plus`。子包库构建通过前不要声称修改已验证。

若使用 `scripts/create-maguscloud-project.mjs` 创建项目，还要确认 `.env.development`、`.env.production`、`package.json` 中回填的应用名称、编码、ID、端口、后端地址与平台应用管理登记一致；Vue 2 应同时存在 `REQUESTADDRESS` 与 `URLADDRESS`（脚本已补齐）。

## 构建产物与部署检查

### Vue 3 qiankun 模板

- 构建输出目录是 `VITE_APP_MAGUS_LOCAL_APP_NAME`（`app-<appCode>`），不是 `dist`。
- `base` 必须是 `/child/${VITE_APP_MAGUS_LOCAL_APP_NAME}`；检查产物 `index.html` 中 JS/CSS/字体 URL 是否以该路径开头。
- 嵌入时路由 base 必须是 `VITE_APP_MAGUS_LOCAL_APP_CODE`，独立运行时为 `BASE_URL`。直接刷新深层链接最容易发现 `appCode`、`appName`、资源 base 不一致。
- `build.outDir` 必须与宿主 `/child/<appName>/` 提供的目录一致，并确认宿主入口 URL 指向该目录。
- 检查生产包没有内嵌 `.env.development` 中的后端地址，也没有硬编码 `window.location.origin` 假设。
- 如果部署依赖 `vite-plugin-compression`，确认生成 `.gz` 且网关服务方式一致。
- 核对生成项目实际安装的 `maguscloud-plus`、`maguscloud-utils` 版本，模板可能比仓库基线旧。

### Vue 2 qiankun 模板

- 构建输出目录为 `VUE_APP_MAGUS_LOCAL_APP_NAME`；webpack 使用 UMD 输出（`library`、`libraryTarget: 'umd'`、独立 `chunkLoadingGlobal`）。
- `public-path.js` 必须在应用导入前执行，使嵌入模式能通过 `__INJECTED_PUBLIC_PATH_BY_QIANKUN__` 设置 `__webpack_public_path__`。
- `vue.config.js` 读取 `VUE_APP_MAGUS_LOCAL_APP_URLADDRESS`，而 `.env.*` 原本只写 `VUE_APP_MAGUS_LOCAL_APP_REQUESTADDRESS`；未使用创建脚本时需手动对齐，否则开发代理目标为 `undefined/api`。
- Vue 2 UI 依赖是外部包 `@maguscloud/maguscloud-ui`，不要假设存在 Vue 3 组件 props 或 Hook。

### Dashboard 模板

- 构建输出目录是 `main`。
- `vite.config.ts` 用 `env.VITE_PUBLIC_PATH` 作为 `base`，但模板 `.env.development`、`.env.production` 未定义该变量。部署到子路径时要显式设置 `VITE_PUBLIC_PATH`、重新构建并检查资源 URL。
- 与其他 Element Plus 实例共用页面或样式时，保持 `ElConfigProvider` 的 `namespace="dashboardMain"`。
- 消息 WebSocket 必须在 `onBeforeUnmount` 中断开；离开或销毁应用后确认没有残留 Socket。

### uni-app 模板

- 每个目标平台分别构建（`h5`、小程序、App），检查对应 `manifest.json` 权限和 `pages.json` 路由。
- 确认目标环境的 `VITE_SERVER_BASEURL`、`VITE_UPLOAD_BASEURL` 正确，共享代码没有引入 `window`、`document`、`localForage` 或 `maguscloud-utils` 浏览器工具。
- 当前模板强制登录跳转只在 H5 编译；开启 `VITE_APP_FORCED_LOGIN` 时要在实际目标验证登录流程。
- 核对 `manifest.json` 应用标识和平台设置；H5 构建成功不代表小程序或原生打包通过。

## 独立运行检查

用对应开发命令启动，不经过宿主验证：

- 首次加载没有未捕获控制台错误、失败资源请求或缺字图标。确认加载 `@maguscloud/maguscloud-icons/lib/style.css` 与 `@maguscloud/maguscloud-plus/lib/style.css`。
- 登录和 token 流程正常。Vue 3 独立模式模板会从 URL 读取 `secretKey` 写入 `TOKEN` Cookie；验证后端会话以及退出/重定向。
- 系统信息、用户信息、菜单、字典、参数按预期顺序初始化；`DICT_INFO` 填充前不要渲染 `MagusDictLabel`、`$dictFormat` 或同步字典工具。
- 首次进入、刷新、直接输入 URL 时，侧边栏/菜单激活态和面包屑正确；`MagusDefaultSidebarLayout` 用 `breadcrumbList`，`MagusSearch` 用 `defultModel`。
- 表格查询、重置、分页、切页大小、排序、清除排序、删除、删除最后一页最后一行符合所选分页契约。
- 表单校验、消息提示、取消/确认正常，不残留 loading 遮罩。
- 带 query 与路径参数刷新路由；生产环境网关需配置 history fallback。

手工覆盖有数据/空数据、慢网络、请求失败和长列表/宽表格场景，确认 loading 能结束、错误提示可理解。

## qiankun 嵌入检查

使用真实麦杰云宿主和与插件 `.env.production` 匹配的后端/网关。本地起静态服务不等价于宿主集成。

### 加载与路由

- 在平台应用管理中注册的应用编码必须等于 `VITE_APP_MAGUS_LOCAL_APP_CODE`；确认宿主菜单能打开插件路由。
- 从平台菜单进入插件，不要只测试直接输入插件 URL。
- 确认宿主从预期 `/child/<appName>/` 加载入口，懒加载 chunk、CSS、字体、图片全部 200。
- 嵌入路由 base 为 `appCode`，资源前缀为 `appName`；测试宿主内深层链接与浏览器刷新。
- 验证宿主菜单高亮、面包屑/标题、标签页行为；需要时发送 `changeActiveMenu` / `changeRouteData`，不要假设宿主共享插件 Pinia。
- 插件路由内没有重复侧边栏、头部、面包屑或页面外壳。
- 插件填满宿主容器（`sonApp` 或全尺寸根节点），无异常裁切、滚动条或弹窗/下拉 z-index 冲突。

### 宿主状态与事件

- 从 `@ice/stark-data` 的 `store` 读取 `systemInfo`、`userInfo`，确认嵌入时没有重复执行独立初始化请求。
- 逐一触发插件发送的事件并验证宿主反应：`changeUserInfo(true/false)`、`changeTaskList`、`changeSystemInfo(true/false)`、`changeRouter(path)`、`changeActiveMenu`、`changeRouteData(payload)`。
- 在真实宿主验证 401 处理、token 刷新/跳转和 202 长任务弹窗。
- 验证宿主主题/语言切换能同步，或插件已为活动语言键（`zh_CN`、`zh`、`'zh-CN'`、`en`、`ja`、`ru` 等）注册自己的命名空间。`i18n.setTranslations` 对每个 locale 对象只做浅合并，写入 `global` 会覆盖公共文案。

### 卸载与再次挂载

- 从插件切到其他宿主应用，再切回，至少重复 3 次。
- 确认 `unmount()` 销毁 Vue 实例，并释放插件创建的 interval、timer、全局监听、`store.on`/`event.on` 订阅、WebSocket 和在途异步任务。
- 检查 Network：再次挂载不能累积重复轮询、字典请求、Socket 或事件处理器。
- 请求在途时触发宿主路由切换，确认过期响应不会更新已销毁应用或抛未捕获异常。
- 二次挂载不能出现重复 Element Plus 弹窗、toast 或全局样式。

开发与生产模式都要覆盖：开发模式需要跨域响应头（`Access-Control-Allow-Origin: *`）和 `/api` 代理；生产模式需要网关正确路由 `/child/...` 资源和平台 API 前缀。

## 数据契约检查

### 分页

按后端契约选择 Hook，并检查真实请求/响应：

| 契约 | Hook | 请求页码 / 页大小 | 总数读取 |
| --- | --- | --- | --- |
| V1 旧版扁平 | `useTablePaging` | `page`（从 1 开始）/ `limit`；独立 `sort` + `dir` | `res.totalElements` |
| V2 新版扁平 | `useTablePagingV2` | `page - 1` / `size`；`sort=prop,order` | `res.totalElements` |
| V3 新版嵌套 | `useTablePagingV3` | `page - 1` / `size`；`sort=prop,order` | `res.page.totalElements` |

- 检查第 1 页和第 2 页的请求参数；V2/V3 对 UI 第 1 页发送 `page=0` 是正常的，出现 `NaN` 说明调用方漏传 `page`。
- 检查 `count` 与响应字段一致，分页组件显示正确。
- 删除最后一页唯一一行，确认 Hook 的回退请求避免停留在空列表。
- 查询/重置回到第 1 页；切换页大小回到第 1 页；清除排序不发送 `sort` 中的 `undefined`。
- 确认 `apiConfig` 的旧版 `response.data.page` 展平没有掩盖分页 Hook 选错问题；按真实响应结构验证，不只看展平后的对象。

### 平台状态与 HTTP

- 请求头为 `Authorization: Bearer ...`；`Accept-Language` 跟随语言；空字符串在非 `PUT` 时被清理；数组按 comma 序列化。
- 401 触发退出逻辑；非 401 显示可读错误；Blob 错误响应不会让拦截器内部抛异常。
- 202 响应写入/更新 `mlinkData` 并发送 `changeTaskList`；任务弹窗和任务列表状态一致。
- 字典和参数工具只在缓存键填充后调用；清空 storage 后直接进入页面测试，同步工具可能在缓存缺失时抛异常。
- 测试未知字典/参数编码，页面不崩溃。

## 上传检查

- `MagusUploadFile`、`MagusUploadToDoc` 的 `accept` 必须是精确 MIME；测试只写扩展名（如 `.xlsx`）会被拒绝。
- 测试大小恰好等于限制 MB 的文件；当前比较为严格小于，会拒绝。确认产品接受该行为。
- 测试单选、取消、上传失败、重试、删除。多选需检查 `v-model` / `changeFileList` 在已安装版本是否同步；当前源码存在缺口。
- `MagusUploadFile` 验证 `methods`（`get`/`post`/`put`/`deletes`）、`action`、`formDataFileName`、`formDataValue`；不要把 `FormData` 用于 `get`。
- `MagusUploadToDoc` 验证 `/api/docCenter/upload` 是否真的直接返回文件 ID；不是则先适配组件。
- 实际验证预览（`/api/docCenter/files/previewUrl/:id`）、鉴权下载（`/api/docCenter/files/download/:id`）、删除（`DELETE /api/docCenter/files/:id`）。
- 确认 `doccenter.preview`、`doccenter.down_load` 显示翻译文案而不是原始 key。
- `MagusImageUpload` 验证裁剪返回 `File`、父组件上传并保存返回 ID、失败恢复旧值、删除同时清空预览和持久状态。
- 在目标浏览器验证下载/预览；弹窗拦截和 blob URL 行为无法通过 `pnpm build` 验证。

## 动态表单检查

使用真实平台 schema 覆盖：

- 只接收可信 schema；确认没有任何入口允许终端用户编写 `cascadeRules`。
- 新增与编辑模式均调用 `init({ dynamicFormData, currentId, responseData })`。
- 假值（`0`、`false`、`''`）、缺失 key、`responseData` 为 `undefined` 或 `{}`。
- 切换 schema/记录重建预览（`:key` 变化），旧校验规则不残留。
- 空分区提交前已拦截，不触发空表单崩溃。
- `cascadeRules` 隐藏字段仍会校验；确认产品接受此行为或修复包。隐藏字段与必填规则必须在服务端强制执行。
- 远程选项 `get`/`post`：确认适配器把 `header`/`params` 数组转对象、把 `body` JSON 转对象；检查错误、loading、过期响应覆盖。
- 文件字段返回 `FormData`，空文件字段已清理，后端能接收 multipart boundary。
- `dass` 模式验证已有密文解密与再提交；不要宣称强加密，因为密钥和 IV 编译在客户端。
- `cloud` 模式分别验证新增与编辑；不要与任何文件字段组合，因为哨兵会被写入 FormData。
- `dynamicData` 增改删；当前源码删除逻辑有 bug，暂时不要验收该功能，除非已修复。
- `titleText` 未实现，不要出现在可选 schema 中。

## Dashboard 与 uni-app 检查

### Dashboard

- 独立模式的鉴权、token、系统信息、菜单、用户、字典、参数、按钮权限（`authcode`）、消息 WebSocket、202 任务列表都能初始化。
- 权限元素默认隐藏，仅授权编码显示；记住这只是 UI 控制，不是服务端授权。
- 部署路径对应的 `VITE_PUBLIC_PATH` 已设置，产物资源 URL 可访问；输出目录为 `main`。
- `namespace="dashboardMain"` 能避免 Element Plus 样式冲突。
- 卸载时断开 WebSocket，不残留重连循环。

### uni-app

- 逐一测试产品要求的实际目标：H5、指定小程序、App；不要把 H5 结果当成小程序或真机验证。
- `$get`/`$post`/`$put`/`$delete`/`$upload` 使用 `VITE_SERVER_BASEURL`，请求带 uni storage 中的 bearer token，H5 下 401 能跳转登录。
- 拦截器的 60 秒超时与 wrapper 自身超时设置最终应统一为一致策略，验证实际生效超时。
- `usePaging` 默认与 `queryType=true` 请求参数符合后端；确认后端返回总页数还是总条数（模板用 `res.totalPages` 给 `count` 赋值）。
- 空文件列表调用 `$upload` 不能静默成功；先在调用侧校验。
- 强制登录行为符合目标平台；非 H5 如需强制登录要单独实现并验证。
- 触及布局/导航时，在真机或模拟器验证安全区、滚动、tabBar 和页面生命周期。

## 安全与体验检查

- 绝不把不可信 JSON 传给动态表单 `cascadeRules`；`eval` 是代码执行边界。只接受可信后端 schema，或替换为白名单解释器。
- 不要把 token、凭据或敏感个人信息放入 `queryCatch`；它使用客户端内置密钥编码。使用平台 token/语言/缓存工具和 TLS。
- `MagusValidateCode` / `MagusValidateCodeDialog` 只是客户端视觉校验，不是安全控制。
- `cyptoEvent` 和动态表单密钥/哨兵都是随客户端分发的兼容机制，不能当作安全密钥存储或凭据保护。
- 权限隐藏（`authcode`、`v-if`）只是体验控制；验证后端拒绝未授权请求。
- 对 API/用户内容使用 `v-html` 要避免；检查 URL 参数、文件名、错误消息是否存在不安全渲染或注入。
- 检查 loading、空态、错误态、无权限态；UI 改动时验证弹窗键盘/焦点、长表格和窄屏布局。

## 最终汇报

交接插件改动时按以下结构：

```text
已完成：
- <用户可见行为与改动文件>

已验证：
- `pnpm build`（或目标构建）：通过
- `pnpm type-check`（uni-app，如执行）：通过
- `pnpm lint:eslint`：通过 / 剩余问题
- 独立运行：<实际跑过的路由/流程>
- 嵌入宿主：<实际跑过的宿主路由、挂载/卸载、事件>
- 目标平台：<实际验证的 H5/小程序/真机/浏览器>

未验证：
- <未跑的宿主/后端/设备流程及原因>

风险与后续：
- <已知包缺陷、国际化缺口、后端契约假设>
```

相关时写明包版本和生成模板。没有实际执行并观察过的内容，不要写“已测试”或“平台可用”。
