---
name: maguscloud-frontend-plugin
description: 按麦杰云平台（MagusCloud）真实包与 CLI 模板创建、修改、接入和验收前端插件。只要任务涉及 create-maguscloud-app、MagusCloud 的 vue3/vue2 qiankun 子应用、dashboard 或 uniapp 模板、@maguscloud/maguscloud-plus、@maguscloud/maguscloud-utils、@maguscloud/dynamic-form、MagusCloud 图标/国际化/类型、平台菜单、字典、权限、上传、分页或 qiankun 集成，都应使用本技能，即使用户没有明确说“插件”。不要用于 CloudSIS、@cloudsis/cloudsis-plus 或 CLI 的 sis 模板。
---

# 麦杰云平台前端插件开发

围绕麦杰云平台真实包 API 和应用契约开发前端插件。本技能的价值不是通用 Vue 建议，而是避免模型臆造平台 API、选错模板或分页契约、重复宿主布局，以及写出只在独立运行时正常、嵌入宿主后失败的代码。

## 适用范围

本技能覆盖：

- `packages/maguscloud-cli` 及其 `vue3`、`vue2`、`dashboard`、`uniapp` 模板。
- `@maguscloud/maguscloud-plus`、`@maguscloud/maguscloud-utils`、`@maguscloud/dynamic-form`、`@maguscloud/maguscloud-icons`、`@maguscloud/maguscloud-locale`、`@maguscloud/maguscloud-types`。
- 通过 qiankun 和 `@ice/stark-data` 完成主应用/子应用集成。

完全排除 CloudSIS：麦杰云插件开发不要使用 `packages/cloudsis-plus`、`@cloudsis/cloudsis-plus` 或 CLI 的 `sis` 模板。

## 第一步：判断工作模式

1. **新建插件**：优先使用 `create-maguscloud-app` 或本技能自带的 `scripts/create-maguscloud-project.mjs` 创建项目，不要从零手写平台壳。
2. **已有插件**：先检查 `package.json`、lockfile、Vite/Vue CLI 配置、路由、入口和已有组件用法，再开始修改。遵循项目已安装版本和本地约定，除非任务明确要求，不要迁移框架或升级依赖。
3. **消费平台包的项目**：先确认项目已安装版本实际导出了什么 API。本技能参考文档描述的是当前仓库基线，目标项目可能锁定更旧版本。

## 使用方式：在对话中直接提出需求

用户不需要自己拼脚本命令，加载本技能后直接用自然语言提出需求即可：

- `$maguscloud-frontend-plugin 创建一个 vue3 项目`
- `$maguscloud-frontend-plugin 在当前空目录创建一个 vue3 项目，叫 device-center`
- `$maguscloud-frontend-plugin 用 vue2 模板创建一个项目 iot-center，端口 4100，后端 http://192.168.20.30`
- `$maguscloud-frontend-plugin 创建一个 dashboard 项目放到 ./apps/overview`
- `$maguscloud-frontend-plugin 给当前项目加一个设备列表页`

代理收到请求后按意图执行，不要要求用户手动运行脚本：

1. **解析参数**：从自然语言中提取模板、项目目录/名称、应用名称、应用编码、应用 ID、端口、后端地址和是否需要安装依赖。用户没说的参数使用默认值，不要追问已经明确的信息。
2. **确定目标目录**：用户明确给出目录时使用该目录；未给出时，如果当前目录为空就直接在当前目录创建，否则简短询问一个项目目录名，绝不覆盖非空目录。
3. **调用创建脚本**：执行本技能目录下的 `scripts/create-maguscloud-project.mjs`。在真实安装环境中要用技能目录的绝对路径，不要硬编码本仓库路径；不要绕过脚本直接手写平台壳。
4. **创建后汇报**：说明生成目录、模板、应用名称/编码/ID、资源目录、端口、后端地址和下一步启动命令。默认不安装依赖；只有用户要求或确认后才加 `--install`。
5. **继续开发**：如果用户接着说“加一个列表页”“接入字典”“改成 qiankun 嵌入”等，按下面的参考文档在已生成项目中继续实现。

创建脚本位于 `scripts/create-maguscloud-project.mjs`，内部会调用平台 CLI、校验模板与参数、在空目录内生成项目，并把应用名称、应用编码、应用 ID、端口和后端地址准确写回 `.env.*` 和 `package.json`。代理执行时可使用以下选项：

- 位置参数 `<项目目录名>`，或 `--dir <已有空目录>`；都不传且当前目录为空时直接在当前目录创建。
- `--template vue3|vue2|dashboard|uniapp`，默认 `vue3`；明确不支持 `sis`。
- `--name`、`--app-code`、`--app-id`、`--port`、`--backend`；未提供时由目录名和默认值推导。
- `--install` 创建后执行 `pnpm install`（或 `--package-manager npm`）；默认不安装依赖。
- `--dry-run` 仅打印创建计划。
- `--cli <path>` 指定 `create-app.js`；未指定时依次查找当前目录/脚本目录上层的 monorepo CLI、PATH 中的 `create-maguscloud-app`。
- `--dlx` 在未找到本地 CLI 时改用 `pnpm dlx create-maguscloud-app@1.1.11`；`--cli-version` 可改版本。
- 脚本拒绝覆盖非空目录；目标目录必须不存在或为空。

## 按需加载参考文档

只阅读当前任务需要的参考文件，再按其中列出的权威源码核对：

- 云平台前端架构、主应用/插件职责、依赖分层、页面模式与能力地图：[references/architecture-and-usage.md](references/architecture-and-usage.md)
- 启动项目、选择模板、配置 qiankun、平台数据/事件、鉴权、API 前缀：[references/platform-project.md](references/platform-project.md)
- 选择与配置 UI 组件：[references/maguscloud-plus-components.md](references/maguscloud-plus-components.md)
- 插件注册、全局属性、分页 Hook 与组合式函数：[references/maguscloud-plus-hooks.md](references/maguscloud-plus-hooks.md)
- 请求、缓存、字典、参数、路由、消息、日期、校验、加密：[references/maguscloud-utils.md](references/maguscloud-utils.md)
- 动态表单 JSON、预览生命周期、远程选项、文件与加密：[references/dynamic-form.md](references/dynamic-form.md)
- 图标、国际化与全局 TypeScript 类型：[references/icons-locale-types.md](references/icons-locale-types.md)
- Prettier/ESLint、TypeScript、Vue、UnoCSS 与工程规范：[references/code-standards.md](references/code-standards.md)
- 端到端实现配方：[references/recipes.md](references/recipes.md)
- 命令、平台接入检查与最终验收：[references/validation.md](references/validation.md)
- 对照上游包维护和审计本技能：[references/source-map.md](references/source-map.md)

## 平台核心不变量

### 先建立主应用/插件分工的心智模型

- 主应用（宿主）负责菜单、路由跳转、子应用注册、权限、站内信、202 任务，以及系统信息、用户信息、字典、参数等基础数据。
- 前端插件是 qiankun 子应用，对应一个业务服务；本地可独立运行，生产由宿主加载。插件写业务页面和接口，不重造平台壳。
- 宿主状态通过 `@ice/stark-data` 的 `store`/`event` 协作，不假设共享 Pinia/Vuex；宿主事件载荷和缓存键不要自造。
- 页面优先套用五种标准模式：分页查询、无分页查询、左侧树 + 列表、新增/编辑、弹窗表单；具体组件、Hook 和骨架见 `references/architecture-and-usage.md` 与 `references/recipes.md`。
- 数据链路是 `views/components → 平台组件与 Hooks → apiConfig（maguscloud-utils）/ catchUtil / stark-data`；API 前缀来自 `.env.*`，不要硬编码后端地址。
- 页面框架真实名称是 `MagusMainLayout` / `MagusDefaultSidebarLayout` / `MagusAddTemplate` / `MagusDialog`，不要使用不存在的 `MagusLayout`。

### 区分独立运行与 qiankun 嵌入

- qiankun 子应用同时可能独立运行和嵌入宿主。嵌入时宿主拥有菜单与页面外壳，插件只渲染业务内容；独立布局必须放在 qiankun 判断之后。
- Vue 3 使用 `vite-plugin-qiankun` 和 `qiankunWindow.__POWERED_BY_QIANKUN__`；Vue 2 使用 webpack UMD、`window.__POWERED_BY_QIANKUN__` 和 `public-path.js`。
- 严格区分 `APP_CODE`、`APP_NAME`、`APP_ID`：路由 base、资源 public path、产物目录、容器选择器、平台注册应用编码、平台应用名称不能混用。CLI 的精确映射见 `references/platform-project.md`。
- `unmount` 必须释放 Vue 实例、订阅、定时器、WebSocket 连接和插件创建的全局监听；嵌入挂载可能反复发生。

### 使用平台状态和 API，不另起一套

- 通过 `@ice/stark-data` 的 `store` 读取宿主提供的 `systemInfo`、`userInfo`，通过文档约定的事件通知宿主。不要假设 qiankun 应用之间共享 Pinia store。
- 平台 HTTP 调用优先使用 `apiConfig`，它已处理 `Authorization: Bearer ...`、`Accept-Language`、空字符串清理、错误提示、401 退出和 202 长任务。
- 使用 `catchUtil.getCatchConfig()` 中的键和平台缓存工具，不要自造存储名。调用同步字典/参数方法前先读 `references/maguscloud-utils.md` 的缓存限制。
- 使用宿主事件同步路由、菜单、用户和任务状态，事件名与载荷见 `references/platform-project.md`。

### 优先使用已有平台能力

- 优先使用 `MagusSearch`、`MagusPaging`、`MagusDialog`、`MagusTree`、上传组件、字典组件和配套表格 Hook，而不是从零包装 Element Plus。
- 根据后端响应结构选择分页 Hook：V1（`page/limit`，扁平 `totalElements`）、V2（`page/size`，请求页码减一，扁平 `totalElements`）、V3（`page/size`，请求页码减一，嵌套 `page.totalElements`）。三者不可互换。
- 图标必须使用 `@maguscloud/maguscloud-icons` 中真实存在的类名，不要猜后缀。
- 判断导出以包入口文件为准：有些源码和类型声明存在但运行时入口未导出（例如 `useFileCallback`、`useSelected`），有些源码组件未注册（例如 `MagusAuthResource`）。

### 动态表单数据只按半可信配置处理

`@maguscloud/dynamic-form` 会用 `eval` 执行显示条件，并内置历史加密材料。它只适用于后端/平台管理的可信配置，不能接受任意终端用户编写的 JSON。接入前必须遵守 `references/dynamic-form.md` 中的安全说明与已知缺陷。

## 实施流程

1. 确定模板/项目类型，并核对实际安装的包版本。
2. 阅读受影响领域的参考文档。
3. 修改前先检查项目已有文件，保留本地模式和无关改动。
4. 优先用平台现有组件和工具实现；业务类型明确声明，不要把所有数据都写成 `Any`。
5. 运行项目真实检查命令；涉及启动、路由、样式、鉴权或平台事件时，同时验证独立运行和嵌入行为。
6. 最终报告中明确说明已验证什么、未验证什么。构建通过不代表 qiankun 挂载、宿主菜单路由、资源路径、权限、上传或真机行为通过。

## 常用约定

- 以目标项目现有工程配置为准；生成项目已自带 Prettier、ESLint、`tsconfig` 和 UnoCSS 配置，不要重写或复制。默认风格为 2 空格缩进、单引号、分号、尾逗号、100 列；各模板差异见 `references/code-standards.md`。
- 向 `maguscloud-plus` 贡献组件时使用 `Magus` 前缀和 PascalCase 目录/文件；动态表单组件使用 `DynamicForm`，包名使用 `maguscloud-`。
- 新 Vue 3 代码使用 Composition API 和 `<script setup lang="ts">`；Vue 2 模板代码保持 Options API/Vue 2.7 风格。
- 不要添加 CloudSIS 的导入、组件、Hook 或 `sis` 脚手架。
