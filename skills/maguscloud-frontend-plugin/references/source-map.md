# 源码映射与维护

目录：

- [优先级与基线](#优先级与基线)
- [权威源码](#权威源码)
- [CLI 与模板映射](#cli-与模板映射)
- [已知偏差登记](#已知偏差登记)
- [技能文件职责](#技能文件职责)
- [维护流程](#维护流程)
- [排除范围](#排除范围)

## 优先级与基线

本技能基于麦杰云平台 monorepo 源码整理，不基于通用 Vue 文档或单独的 `docs/`。

来源冲突时的优先级：

1. 正在开发项目实际安装包的运行时导出、组件源码与类型声明。
2. 本仓库运行时源码与包入口。
3. CLI 源码与模板源码/配置。
4. 生成项目的 manifest 与 lockfile。
5. `docs/` 页面与 README 示例。

对于消费平台包的项目，实际安装版本优先于本仓库基线。创建技能时的仓库基线：

| 包或区域 | 基线 |
| --- | --- |
| CLI | `create-maguscloud-app@1.1.11`（`packages/maguscloud-cli/package.json`） |
| Vue 3 UI | `@maguscloud/maguscloud-plus@2.0.6-beta7` |
| 工具集 | `@maguscloud/maguscloud-utils@1.0.34-beta7` |
| 动态表单 | `@maguscloud/dynamic-form@2.0.1` |
| 图标 | `@maguscloud/maguscloud-icons@1.0.0` |
| 国际化 | `@maguscloud/maguscloud-locale@1.0.7` |
| 类型 | `@maguscloud/maguscloud-types@1.0.1` |

模板 manifest 不一定锁定仓库基线。创建技能时：

- `vue3` 锁定 `@maguscloud/maguscloud-plus@2.0.5`、`@maguscloud/maguscloud-utils@1.0.33`。
- `vue2` 锁定外部包 `@maguscloud/maguscloud-ui@2.0.8`（不在本仓库）和 `maguscloud-utils@1.0.33`。
- `dashboard` 锁定 `maguscloud-utils@1.0.33`。
- `uniapp` 不依赖浏览器版 `maguscloud-utils`，使用自己的 `uni.request` 封装。
- 模板 devDependencies 还锁定旧版 `@maguscloud/maguscloud-locale`。

版本变化时，同时更新 `platform-project.md`、`maguscloud-plus-hooks.md`、`maguscloud-utils.md`、`dynamic-form.md`、`icons-locale-types.md` 中的基线。

## 权威源码

以下路径均相对麦杰云平台 monorepo 根目录。

### `@maguscloud/maguscloud-plus`

| 区域 | 权威来源 |
| --- | --- |
| 入口、注册、全局属性、命名导出 | `packages/maguscloud-plus/packages/index.ts` |
| 全局格式化/助手实现 | `packages/maguscloud-plus/utils/index.ts` |
| 组件源码 | `packages/maguscloud-plus/packages/*/src/index.vue`（Tree 使用 `magusTree/src/tree.vue`；布局包含 `magusDefaultSidebarLayout/index.vue`、`magusDefaultSidebarLayout/silder.vue`、`magusSelectedLayout/index.vue`） |
| 组件包装/安装器 | `packages/maguscloud-plus/packages/*/index.ts`、`packages/maguscloud-plus/packages/withInstall.ts` |
| Hooks | `packages/maguscloud-plus/hooks/*.ts` |
| 公开声明 | `packages/maguscloud-plus/types/custom.d.ts`、`common.d.ts`、`app.d.ts`、`use*.d.ts` |
| 样式 | `packages/maguscloud-plus/style/*.scss`、构建产物 `lib/style.css` |
| 包元数据 | `packages/maguscloud-plus/package.json` |

审计导出或组件时同时检查四层：源码入口、全局 install 注册、`types/custom.d.ts`、`lib/` 构建产物。构建产物可能落后于源码；不要仅因 `lib/` 中存在未声明符号就当作支持 API。

### `@maguscloud/maguscloud-utils`

| 区域 | 权威来源 |
| --- | --- |
| 入口导出 | `packages/maguscloud-utils/index.ts` |
| HTTP 客户端与拦截器 | `packages/maguscloud-utils/api/{index,config,http,status202,error,type,dialog}.ts` |
| 缓存、字典、参数、token/语言 | `packages/maguscloud-utils/utils/catch.ts` |
| 通用助手 | `packages/maguscloud-utils/utils/common.ts` |
| 判断助手 | `packages/maguscloud-utils/utils/judge.ts` |
| 校验正则 | `packages/maguscloud-utils/utils/validate.ts` |
| 路由助手 | `packages/maguscloud-utils/utils/router.ts` |
| i18n 实现 | `packages/maguscloud-utils/utils/i8n.ts`（文件名拼写错误是真实的） |
| 消息/SweetAlert 封装 | `packages/maguscloud-utils/toast/message.ts` |
| 日期助手 | `packages/maguscloud-utils/utils/day.ts` |
| 加密助手 | `packages/maguscloud-utils/utils/crypto.ts` |
| 类型声明 | `packages/maguscloud-utils/types/*.d.ts` |
| 包元数据 | `packages/maguscloud-utils/package.json` |

### `@maguscloud/dynamic-form`

| 区域 | 权威来源 |
| --- | --- |
| 入口与注册组件 | `packages/maguscloud-dynamic-form/packages/index.ts` |
| 预览生命周期与提交 | `packages/maguscloud-dynamic-form/packages/dynamicFormPreview/src/index.vue` |
| 历史 DASS 加密 | `packages/maguscloud-dynamic-form/packages/dynamicFormPreview/aes.ts` |
| 字段渲染组件 | `packages/maguscloud-dynamic-form/packages/dynamicForm*/src/index.vue` |
| 远程选项助手 | `packages/maguscloud-dynamic-form/packages/useForm.ts` |
| 编辑器字段定义/配置 | `packages/maguscloud-dynamic-form/src/common/config/index.ts`、`src/components/config/*`、`src/store/useDynamicForm.ts` |
| 类型 | `packages/maguscloud-dynamic-form/types/{field,remote,custom,app}.d.ts` |
| 包元数据 | `packages/maguscloud-dynamic-form/package.json` |

### 图标、国际化与类型

| 区域 | 权威来源 |
| --- | --- |
| 图标入口 | `packages/maguscloud-icons/index.js` |
| 图标类清单 | `packages/maguscloud-icons/fonts/iconfont.json`（`css_prefix_text`、`glyphs[].font_class`） |
| 图标 CSS/字体 | `packages/maguscloud-icons/fonts/iconfont.css`、`fonts/iconfont.{woff2,woff,ttf}`、构建产物 `lib/style.css` |
| 语言入口与语言包 | `packages/maguscloud-locale/index.ts`、`lang/{zh-cn,en,ja,ru}.ts` |
| 语言类型声明 | `packages/maguscloud-locale/types/index.d.ts` |
| 全局类型 | `packages/maguscloud-types/index.d.ts` |
| 包元数据 | `packages/maguscloud-{icons,locale,types}/package.json` |

### 工程配置与样式

| 区域 | 权威来源 |
| --- | --- |
| Prettier 基线 | `prettier.config.cjs`、`packages/maguscloud-cli/templates/{vue3,vue2,dashboard,uniapp}/prettier.config.*` |
| ESLint 基线 | `eslint.config.js`、`packages/maguscloud-cli/templates/{vue3,dashboard,uniapp}/eslint.config.js`、`templates/vue2/.eslintrc.js` |
| TypeScript 基线 | `tsconfig.base.json`、`tsconfig.json`、`packages/maguscloud-cli/templates/{vue3,dashboard,uniapp}/tsconfig.json` |
| UnoCSS 基线 | `uno.config.ts`、`packages/maguscloud-cli/templates/{vue3,dashboard,uniapp}/uno.config.ts`、`vite.config.ts`/各模板 `vite.config.ts` 与 `src/main.ts` 中的 UnoCSS 接入 |
| 命令脚本 | 各模板 `package.json` 的 `dev`、`build`、`type-check`、`lint:eslint`、`lint:format` |

模板差异（以当前源码为准）：`vue2` 使用 `.eslintrc.js`、JavaScript、无 UnoCSS；`vue3`/`dashboard` 使用 `presetWind3`；`uniapp` 非小程序使用 `presetUno`，小程序使用 `presetApplet` + `presetRemRpx` 并带 `fg` 前缀的 attributify transformer；`vue2`/`uniapp` 的 `htmlWhitespaceSensitivity` 为 `css`，`vue3`/`dashboard` 为 `ignore`。

### 文档交叉核对

`docs/` 可用于了解设计意图与示例，但与源码冲突时不作权威：

- `docs/MaguscloudPlus/*.md`：组件与 Hook。
- `docs/MaguscloudUtils/*.md`：API/cache/common/crypto/day/i18n/judge/message/router/validate。
- `docs/MaguscloudIcons/`、`docs/MaguscloudLocale/`、`docs/MaguscloudTypes/`：包概览。
- `docs/project/{cli,main,sub}.md`：项目/CLI/嵌入指南。
- `docs/CloudsisPlus/`：CloudSIS 文档，本技能排除。

## CLI 与模板映射

### CLI 源码

| 区域 | 来源 |
| --- | --- |
| CLI 元数据/版本 | `packages/maguscloud-cli/package.json` |
| 交互提示、模板选项、占位符替换、`.npmrc`、非交互默认值 | `packages/maguscloud-cli/bin/create-app.js` |
| 模板根目录 | `packages/maguscloud-cli/templates/{vue3,vue2,dashboard,uniapp,sis}` |

CLI 当前提供 `vue3`、`vue2`、`dashboard`、`uniapp`、`sis`。本技能覆盖前四个，排除 `sis`。非交互模式（`--template <name> <projectName>`）推导 `appCode = toCamelCase(projectName)`、`VITE_APP_MAGUS_LOCAL_APP_NAME = app-<appCode>`、`VITE_APP_MAGUS_LOCAL_APP_ID = 短横线小写 appCode`，端口固定 `40000`，后端固定 `http://192.168.20.30`。交互模式会分别询问应用名称、应用编码、端口、后端地址。

`skills/maguscloud-frontend-plugin/scripts/create-maguscloud-project.mjs` 是对 CLI 的薄封装：校验参数与目标空目录、选择本地/全局/`--dlx` CLI、在临时目录调用非交互 CLI、回填 `.env.*` 与 `package.json`、补齐 Vue 2 的 `URLADDRESS` 变量，最后移入目标目录。它不覆盖非空目录。

### Vue 3 qiankun 模板

| 关注点 | 文件 |
| --- | --- |
| 构建、base、代理、qiankun 插件 | `templates/vue3/vite.config.ts` |
| 初始化、插件注册、挂载/卸载 | `templates/vue3/src/main.ts` |
| 独立布局 vs 嵌入 router-view | `templates/vue3/src/App.vue` |
| 路由 base 与示例路由 | `templates/vue3/src/router/index.ts` |
| 字典/参数/API 封装 | `templates/vue3/src/api/initials.ts` |
| 国际化初始化 | `templates/vue3/src/lang/*` |
| 环境变量 | `templates/vue3/.env.{development,production}` |
| 命令与锁定版本 | `templates/vue3/package.json` |

### Vue 2 qiankun 模板

| 关注点 | 文件 |
| --- | --- |
| webpack 输出、public path、代理 | `templates/vue2/vue.config.js` |
| 生命周期与挂载容器 | `templates/vue2/src/main.js` |
| 运行时 webpack public path | `templates/vue2/src/public-path.js` |
| 路由 base | `templates/vue2/src/router/index.js` |
| 环境变量 | `templates/vue2/.env.{development,production}` |
| 命令与锁定版本 | `templates/vue2/package.json` |

### Dashboard 模板

| 关注点 | 文件 |
| --- | --- |
| base/输出/代理 | `templates/dashboard/vite.config.ts` |
| 鉴权/菜单/字典/WebSocket 初始化与 `ElConfigProvider` namespace | `templates/dashboard/src/App.vue` |
| 大屏布局 props（`breadcrumbData`） | `templates/dashboard/src/components/dashboardLayout/index.vue` |
| 消息 WebSocket 与销毁 | `templates/dashboard/src/common/websocket/{socket,message}.ts` |
| 权限助手 | `templates/dashboard/src/common/auth/index.ts` |
| 环境变量 | `templates/dashboard/.env.{development,production}` |
| 命令与锁定版本 | `templates/dashboard/package.json` |

### uni-app 模板

| 关注点 | 文件 |
| --- | --- |
| 请求/上传封装（`$get`、`$post`、`$put`、`$delete`、`$upload`） | `templates/uniapp/src/http/index.ts` |
| `uni.request`/`uni.uploadFile` 拦截器、token、超时 | `templates/uniapp/src/http/interceptors.ts` |
| 分页 Hook 与 z-paging 集成 | `templates/uniapp/src/hooks/usePaging.ts` |
| Socket/消息/鉴权 Hook | `templates/uniapp/src/hooks/{useSocket,useMessage,useAuth,useBack}.ts` |
| 存储键/token 配置 | `templates/uniapp/src/static/config/AppConfig.ts` |
| 目标权限与路由 | `templates/uniapp/src/manifest.json`、`src/pages.json` |
| 环境变量 | `templates/uniapp/.env.{development,production}` |
| 命令与锁定版本 | `templates/uniapp/package.json` |

## 已知偏差登记

以下是给技能使用者和维护者的明确警告。移除警告前必须先对照源码重新验证。

### 包入口与组件偏差

| # | 源码事实 | 文档或声明偏差 | 技能处理 |
| --- | --- | --- | --- |
| 1 | `useFileCallback`、`useSelected` 有 `hooks/*.ts` 实现和 `.d.ts`，且 `types/custom.d.ts` 重新导出，但 `packages/maguscloud-plus/packages/index.ts` 运行时未导出。 | 根路径导入可通过类型检查，运行时值为 `undefined`。 | 禁止从包根导入；写本地类型化逻辑或修复包导出。 |
| 2 | 运行时导出 `useTablePagingV3`，但 `types/useTablePagingV3.d.ts` 声明的是 `useTablePagingV2`。 | TS 消费方可能报缺失导出或拿到错误签名。 | 本地声明补充或修包；见 `maguscloud-plus-hooks.md`。 |
| 3 | `packages/maguscloud-plus/packages/magusAuthResource` 存在源码。 | 未在 `packages/index.ts` 导入或注册。 | 不要把 `MagusAuthResource` 列为可用组件。 |
| 4 | `MagusSelectedLayout` 在 `packages/index.ts` 被导入并全局注册，且在 `types/custom.d.ts` 的 `GlobalComponents` 中。 | 不在运行时命名导出列表，`types/custom.d.ts` 也没有导出其组件常量声明。 | 通过 `app.use(magusPlus)` 全局模板使用；不要依赖根路径命名导入。 |
| 5 | `MagusTree` 入口使用 `magusTree/src/tree.vue`。默认插槽属性有 `treeMore`；真实命名插槽是 `treeButton`、`customButton`、`treeFooter`、`empty`。 | `docs/MaguscloudPlus/MagusTree.md` 展示的命名 `#treeMore` 插槽源码不存在。 | 使用 `#default="{ node, data, treeMore }"` 或真实命名插槽。 |
| 6 | `MagusDataOrder` prop 是 `nodeKey`，模板却硬编码 `node-key="id"`；`getPostData()` 把 `nodeKey` 映成 `id` 并删除其他字段。 | prop 名会让人误以为 `nodeKey` 控制树节点身份，但拖拽仍依赖 `id`。 | 数据行提供稳定 `id`；仅在需要 `{ id, children }` 时调用 `getPostData()`。 |
| 7 | `MagusSearch` 使用拼写错误 `defultModel`，且未使用 `onlySearchCondition`。 | 文档/示例可能拼错或误以为该 prop 控制布局。 | 保留 `defultModel`；把 `onlySearchCondition` 当无效 prop。 |
| 8 | `MagusImageUpload` 只裁剪并发出 `File` 与 base64，不发上传请求。 | 命名和文档容易暗示会上传。 | 父组件负责上传、失败恢复、权限和保存返回 ID。 |
| 9 | `MagusUploadToDoc` 把上传响应体当文件 ID，并使用 `doccenter.preview` / `doccenter.down_load`；语言包没有 `doccenter` 分组。 | 缺 key 时显示原始 key；后端响应格式可能不同。 | 核对响应契约；为活动语言键补 `doccenter` 命名空间。 |
| 10 | `MagusUploadFile` 多选时 `v-model`/`changeFileList` 同步不可靠；`accept` 精确比较 MIME；大小比较是严格 `<`。 | 文档容易让人以为支持扩展名过滤或包含边界值。 | 使用精确 MIME；验证已安装版本多选行为；测试边界大小。 |
| 11 | `MagusDefaultSidebarLayout` 面包屑 prop 是 `breadcrumbList`；dashboard 布局用 `breadcrumbData`。 | 把 dashboard props 复制到 qiankun 插件会导致面包屑为空。 | 按模板区分 prop 名，见 `platform-project.md` 和 `recipes.md`。 |
| 12 | `elConfig` 在模块求值时从缓存计算一次。 | 启动后再改缓存不会更新导出的 `elConfig`。 | 明确重新计算/刷新；`catchUtil.getElConfig` 是调用时读取。 |
| 13 | `packages/maguscloud-plus/types/custom.d.ts` 多数组件声明为 `DefineComponent<AnyObject>`。 | 错误 props 可能通过 `vue-tsc`。 | 复杂组件增加显式本地 props/包装；对照源码。 |
| 14 | 当前工作区构建产物 `lib/maguscloud-plus.es.js` 含有源码入口不存在的内部导出 `useTablePagingNext`。 | 把构建产物当 API 会发明不受支持的导出。 | 以源码入口为准；不要使用未声明导出。 |

### Hook 与工具偏差

| # | 源码事实 | 风险 | 技能处理 |
| --- | --- | --- | --- |
| 15 | V1（`page/limit`、`totalElements`）、V2（`page/size`、请求 `page-1`、`totalElements`）、V3（`page/size`、请求 `page-1`、`page.totalElements`）契约不同。 | 混用字段或总数路径导致空表/`NaN`。 | 按后端契约选择，见 Hooks 参考。 |
| 16 | `sortChange` 只映射 `ascending`/`descending`；Element Plus 清除排序传 `null`。 | 发送 `prop,undefined`。 | 调用方显式清除排序。 |
| 17 | `deleteFun`/`batchDeleteFun` 在 `showLoading=true` 时显示 loading 弹窗，但失败分支不关闭。 | 失败后遮罩卡死。 | 保持 `showLoading` 为 false，或失败时关闭。 |
| 18 | `useQueryCatch` 直接访问 `catchData[pageName]` 无空保护；`queryCatch` computed 读取时删除缓存。 | 直达 `readFromCatch=true` 会崩溃；重复读取可能丢失状态。 | 启动时把 `queryCatch` 缓存初始化为 `{}`；computed 只读一次。 |
| 19 | `useDateConfig` 类型声明提到 `shortcuts` 且没有 `getShortcuts`。 | 类型与运行时不一致。 | 按 Hooks 参考中的运行时返回使用。 |
| 20 | `useTree` 即使自定义 `nodeKey` 仍检查 `nodeData.value.nodeId`。 | 自定义节点键会导致选中异常跳转。 | 保持默认 `entityId`/`nodeId` 字段或自行实现选中逻辑。 |
| 21 | 同步字典/参数工具在缓存缺失时抛异常；异步工具可能 reject。 | 启动初始化前渲染会崩溃。 | 用 loading/启动顺序保护，见 utils 参考。 |
| 22 | `cyptoEvent` 是 class 而不是实例；没有 `aesDecrypt`；密钥材料编译在客户端。 | 直接调用 class 方法会抛错；加密只是混淆，不是密钥存储。 | 使用 `new cyptoEvent()`；不要存敏感信息。 |
| 23 | `i18n.setTranslations` 只按传入 locale key 浅合并；`i18n.t` 忽略声明的插值参数。 | 覆盖 `global` 会破坏平台文案；`{name}` 不会替换。 | 用独立命名空间并覆盖语言别名；调用方自行格式化字符串。 |
| 24 | `magusRouter` 导入时 patch 全局 history 与 `window.onpopstate`；`commonUtils.queryParams` 不 URL 编码；`validateUtils` 除 `phone()` 外返回正则字符串。 | 与 Vue Router 冲突、query 编码错误、RegExp 使用错误。 | 优先 Vue Router、`URLSearchParams`/`qs`，并显式 `new RegExp(...)`。 |
| 25 | `apiConfig` 把 `response.data.page` 展平到顶层；清理空字符串但 `PUT` 例外；202 通过 DOM 弹窗和 `mlinkData` 处理。 | 可能掩盖 V2/V3 响应差异；202 依赖宿主事件环境。 | 按真实接口契约验证；测试 202 与 PUT 行为。 |
| 26 | `magusMessage.magusAlert` 取消/关闭时 reject `false`；`download` 文件名解析简单；`previewPdf` 仅 `mode == 0` 打开。 | 未捕获 rejection、文件名异常、预览静默无效果。 | 使用 try/catch，并在浏览器验证下载/预览。 |

### 动态表单偏差与缺陷

| # | 源码行为 | 风险 / 处理 |
| --- | --- | --- |
| 27 | `cascadeRules` 拼接字符串并调用 `eval`。 | 任意用户 schema 可执行 JS；只接受可信后端 schema 或替换为白名单解释器。 |
| 28 | 隐藏字段通过 `v-show` 仍挂载、校验、提交。 | 必填隐藏字段阻塞提交，隐藏值仍发送；服务端强制校验或修包。 |
| 29 | 初始化使用 `responseData[key] \|\| item.value`。 | `0`、`false`、`''` 被默认值覆盖；预规范化或修包。 |
| 30 | `init()` 不清空 `formRules`。 | 旧 schema 规则残留；用 `:key` 重建组件。 |
| 31 | 空字段列表时 `getFormUpLoadData()` resolve 后仍执行校验。 | 空分区崩溃；调用前拦截。 |
| 32 | `dynamicData` 删除后把被删的 `spliceData` 赋回模型。 | 删除会把表格替换成被删行；修复前不要使用。 |
| 33 | 远程选项把编辑器键值数组和 JSON 字符串直接传给 Axios。 | query/header/body 结构错误；规范化 dataSource 或修 `useForm.ts`。 |
| 34 | `cloud` 占位哨兵只在普通对象分支移除，FormData 分支加密哨兵。 | 修复前不要把 `cloud` 模式与文件字段组合。 |
| 35 | 空文件字段可能把 `[]` 或 `undefined` 写入 FormData。 | 提交前清理空文件键。 |
| 36 | DASS 使用硬编码 key/IV；`cloud` 使用内嵌材料的 `cyptoEvent`；`titleText` 只有配置没有组件。 | 加密只当历史兼容；不要把 `titleText` 当支持类型。 |

### CLI 与模板偏差

| # | 源码事实 | 文档/模板偏差 | 技能处理 |
| --- | --- | --- | --- |
| 37 | CLI 版本 `1.1.11`，提供 `vue3`、`vue2`、`dashboard`、`uniapp`、`sis`。 | `docs/project/cli.md` 写的是 `1.0.5`、只列 3 个模板且没有 `uniapp`；`--agent`/`--no-agent` 只影响 `sis`。 | 以 CLI 源码为准，排除 `sis`，命令见 `validation.md`。 |
| 38 | Vue 2 `.env.*` 定义 `VUE_APP_MAGUS_LOCAL_APP_REQUESTADDRESS`，`vue2/vue.config.js` 读取 `VUE_APP_MAGUS_LOCAL_APP_URLADDRESS`。 | 对齐前代理目标是 `undefined/api`。 | 生成 Vue 2 项目时对齐变量/配置；创建脚本会自动补 `URLADDRESS`。 |
| 39 | Dashboard `vite.config.ts` 读取 `env.VITE_PUBLIC_PATH`，但模板 `.env.*` 未定义；输出目录为 `main`。 | 子路径部署可能用默认 base 构建导致资源失败。 | 显式设置 `VITE_PUBLIC_PATH` 并检查构建 URL。 |
| 40 | Dashboard 独立运行（无 qiankun），使用 `namespace="dashboardMain"` 和 `breadcrumbData`；uni-app 独立运行且有自己 HTTP/存储层。 | 把 dashboard 初始化或浏览器 utils 复制到 qiankun/uni-app 会破坏假设。 | 按 `platform-project.md`、`recipes.md` 保持模式边界。 |
| 41 | uni-app `usePaging` 把 `res.totalPages` 存为 `count` 并调用 z-paging `complete(res.content)`；原始封装超时为 300s/600s，拦截器设 60s；`axiosUpload` 空文件时 resolve。 | 分页计数含义、有效超时和空上传行为容易误判。 | 确认后端计数语义和最终超时；`$upload` 前校验文件。 |
| 42 | uni-app 强制登录跳转只在 H5 编译。 | 小程序/App 可能 401 后不跳转。 | 逐目标测试并补充实现。 |
| 43 | `create-app.js` 写入 `VITE_APP_MAGUS_LOCAL_APP = appName`、`VITE_APP_MAGUS_LOCAL_APP_NAME = app-<appCode>`；交互式 `appName` 可不同于目录名。 | “应用名称”一词可能指显示名或输出目录。 | 按 `platform-project.md` 区分项目名、应用名称、应用编码、应用 ID、输出目录。 |

### 元数据与文档缺口

| # | 事实 | 技能处理 |
| --- | --- | --- |
| 44 | 图标入口默认导出 `{ fontJson }`，部分文档描述为直接导入 `fontJson`。 | 使用 `icons.fontJson.glyphs`；核对已安装版本。 |
| 45 | `maguscloud-locale/types/index.d.ts` 声明 `_default` 而不是常规 default。 | 使用运行时 `i18n`，必要时加本地 shim。 |
| 46 | `MagusIconSvg` 仍导出/注册，但文档标注已弃用/删除。 | 新代码使用字体图标/`MagusIcon`。 |
| 47 | `MagusUploadFileDialog` 文档标注不推荐/不稳定。 | 自定义弹窗组合 `MagusDialog` + `MagusUploadFile`。 |
| 48 | 多份 `docs/MaguscloudPlus/*.md` 的默认值或 props 与 `.vue` 源码不一致（如 `MagusImageCropper` 默认值、`MagusTree` slots）。 | 以 `maguscloud-plus-components.md` 记录的源码默认为准；源码变化时更新。 |

## 技能文件职责

| 技能文件 | 负责内容 |
| --- | --- |
| `SKILL.md` | 触发、范围、模式选择、参考路由、平台不变量、创建脚本、实施流程、最终汇报要求 |
| `scripts/create-maguscloud-project.mjs` | 调用平台 CLI 创建模板、校验空目录、回填身份/端口/后端、可选安装依赖 |
| `references/architecture-and-usage.md` | 整理 `docs/` 中的主/子应用架构、目录职责、依赖分层、初始化、开发流程、五种页面模式、平台能力地图与阅读顺序 |
| `references/platform-project.md` | CLI 脚手架、模板选择/身份/环境变量、Vue 3/Vue 2 qiankun、宿主契约、API 前缀/缓存键、dashboard/uni-app 边界、模板陷阱 |
| `references/maguscloud-plus-hooks.md` | 安装、全局注册/属性、导出映射、分页 Hook、tree/dialog/form/menu/date/message/query-cache、仅源码 Hook |
| `references/maguscloud-plus-components.md` | 各组件 props/events/slots/暴露方法及组件缺陷 |
| `references/maguscloud-utils.md` | HTTP、缓存/字典/参数、common/judge/validate、router/i18n/message/day/crypto、工具陷阱 |
| `references/dynamic-form.md` | schema/字段模型、预览生命周期、字段类型、远程选项、校验/显示、加密/文件提交、缺陷、可信 schema 示例 |
| `references/icons-locale-types.md` | 图标清单/用法、国际化行为与配置、Element Plus 语言、i18n Ally、全局类型/tsconfig |
| `references/code-standards.md` | Prettier/ESLint、TypeScript、Vue、UnoCSS、文件组织、页面状态与验证边界 |
| `references/recipes.md` | 列表、详情/查询恢复、图片/文件上传、动态表单、布局、宿主清理、dashboard/uni-app 端到端配方 |
| `references/validation.md` | 模板命令、产物检查、独立/嵌入/手工验收矩阵、安全/体验检查、交接报告 |
| `references/source-map.md` | 维护映射、优先级、偏差登记、维护流程 |
| `agents/openai.yaml` | Codex UI 元数据（`display_name`、`short_description`、`default_prompt`） |

细节放在所属参考文件中，其他文件用链接引用，不要重复。组件或 Hook 变化时先改所属参考，再检查 recipes/validation 中依赖它的示例。

## 维护流程

当 CLI、模板、`maguscloud-plus`、`maguscloud-utils`、`dynamic-form`、icons、locale、types 变化时执行：

1. **确认版本与变更范围**

   ```bash
   git log --oneline -20 -- packages/maguscloud-cli packages/maguscloud-plus packages/maguscloud-utils packages/maguscloud-dynamic-form packages/maguscloud-icons packages/maguscloud-locale packages/maguscloud-types
   for f in packages/maguscloud-plus packages/maguscloud-utils packages/maguscloud-dynamic-form packages/maguscloud-icons packages/maguscloud-locale packages/maguscloud-types packages/maguscloud-cli; do node -e "const p=require('./$f/package.json'); console.log(p.name, p.version)"; done
   ```

2. **审计运行时导出、声明与注册**

   阅读 `packages/maguscloud-plus/packages/index.ts`，比较：

   - installer 注册表里的组件；
   - 入口底部命名导出；
   - `packages/maguscloud-plus/types/custom.d.ts` 声明；
   - `lib` 构建导出仅作辅助信号。

   更新偏差登记 1–4、13–14。

3. **按源码审计变更的组件和 Hook**

   检查 `defineProps`、`defineEmits`、`defineExpose`、命名/默认插槽和模板默认值；Hook 检查返回对象和 d.ts。不要只看 `docs/`。更新 `maguscloud-plus-components.md` 或 `maguscloud-plus-hooks.md`，再搜索 recipes/validation 中受影响示例。

4. **按实现审计工具**

   检查 `packages/maguscloud-utils/index.ts`、变更的 `api/` 与 `utils/` 文件及 `types/*.d.ts`。重点关注缓存空值、i18n 合并、拦截器、响应展平、导出函数/类形态。更新 `maguscloud-utils.md` 与相关配方。

5. **审计动态表单缺陷**

   阅读 `dynamicFormPreview/src/index.vue`、`dynamicFormDynamicData/src/index.vue`、`packages/useForm.ts`、`aes.ts`。逐条核对登记 27–36；只有源码和测试证明修复后才移除警告。

6. **审计 CLI 与模板**

   阅读 `packages/maguscloud-cli/bin/create-app.js`、各模板 `package.json`、`.env.*` 和入口/配置。确认提示项、非交互默认值、身份替换、`.npmrc`、命令、输出目录、路由 base、代理变量和宿主接入。检查各模板的 `prettier.config.*`、`eslint.config.*`/`.eslintrc.js`、`tsconfig*.json`、`uno.config.ts` 与 `vite.config.ts`，确认工程规范摘要仍与源码一致。同步更新 `platform-project.md`、`validation.md`、`recipes.md`、`code-standards.md`，并检查 `scripts/create-maguscloud-project.mjs` 的回填规则。

7. **审计图标、国际化与类型**

   ```bash
   node -e "const j=require('./packages/maguscloud-icons/fonts/iconfont.json'); console.log('glyphs', j.glyphs.length, 'prefix', j.css_prefix_text)"
   rg -n 'doccenter|global|errMsg_' packages/maguscloud-locale/lang packages/maguscloud-utils/utils/i8n.ts | head -80
   ```

   确认示例图标类仍存在；必要时更新 `icons-locale-types.md` 的数量/示例和语言键。

8. **重新校验示例与技能结构**

   - 确认所有代码示例只导入已导出运行时符号（文档明确说明的类型导入除外）。
   - 确认 `SKILL.md` 链接到每个参考且文件存在。
   - 运行官方校验器：

     ```bash
     python3 /Users/jiangwenbin/.codex/skills/.system/skill-creator/scripts/quick_validate.py skills/maguscloud-frontend-plugin
     ```

     校验器依赖 PyYAML；本机 Python 没有时，可用 Ruby 的 `yaml` 校验 frontmatter 和 `agents/openai.yaml`，并在交接中记录替代方式。
   - 校验 `agents/openai.yaml` 为合法 YAML、所有字符串带引号、`short_description` 在 25–64 字符。
   - 修改创建脚本后执行 `--help`、`--dry-run`，并在临时目录实测至少一个模板；不要在工作区生成测试项目。
   - 搜索未完成占位和过期术语：

     ```bash
     rg -n 'TODO|TBD|placeholder|cloudsis-plus' skills/maguscloud-frontend-plugin
     ```

     `cloudsis-plus` 只应出现在明确排除说明中。

9. **不自动注册全局技能**

   本技能位于仓库 `skills/maguscloud-frontend-plugin/`。是否安装或软链到 `~/.codex/skills/` 由用户单独决定；仓库维护不要修改全局技能目录。

## 排除范围

`packages/cloudsis-plus`、`@cloudsis/cloudsis-plus`、`docs/CloudsisPlus` 和 CLI 的 `sis` 模板（包括其 Magus Agent 提示）明确不在本技能范围。不要把 CloudSIS 的组件、Hook、依赖、环境约定或脚手架说明复制进麦杰云插件指南。
