# 工程规范与样式约定

目录：

- [适用范围与优先级](#适用范围与优先级)
- [Prettier 与 ESLint](#prettier-与-eslint)
- [TypeScript 规范](#typescript-规范)
- [Vue 组件规范](#vue-组件规范)
- [UnoCSS 与样式规范](#unocss-与样式规范)
- [文件组织与命名](#文件组织与命名)
- [页面状态与交互约定](#页面状态与交互约定)
- [验证命令与修改边界](#验证命令与修改边界)

## 适用范围与优先级

本规范面向 `vue3`、`vue2`、`dashboard`、`uniapp` 四个 CLI 模板生成的项目，以及本仓库 `@maguscloud/*` 子包。

配置文件冲突时按以下优先级处理：

1. **目标项目现有配置与既有代码**：先读取项目根目录的 `package.json`、`prettier.config.*`、`eslint.config.*`/`.eslintrc.*`、`tsconfig*.json`、`uno.config.ts` 和已有页面写法。
2. **本仓库当前模板与根配置**：`packages/maguscloud-cli/templates/<template>/` 和仓库根配置。
3. **本参考的摘要**：只用于快速理解默认约定，不能替代实际配置文件。

由 CLI 模板生成的项目已经自带 Prettier、ESLint、`tsconfig` 和 UnoCSS 配置。不要在插件业务开发中顺带重写这些配置文件；确实需要调整工程配置时，作为独立变更说明原因并重新验证构建。

本文中的约束分两类：

- **工具已约束**：由 Prettier、ESLint、`vue-tsc` 或构建命令自动检查。
- **团队约定**：需要人和代理自觉遵守，当前 ESLint 配置不会自动拦截。

## Prettier 与 ESLint

### 模板配置差异

| 模板 | Prettier 配置 | ESLint 配置 | TypeScript 配置 | UnoCSS |
| --- | --- | --- | --- | --- |
| `vue3` | `prettier.config.cjs` | `eslint.config.js`（flat） | `tsconfig.json` | 有 |
| `vue2` | `prettier.config.js` | `.eslintrc.js`（旧版） | 无（模板为 JavaScript） | 无 |
| `dashboard` | `prettier.config.cjs` | `eslint.config.js`（flat） | `tsconfig.json` | 有 |
| `uniapp` | `prettier.config.cjs` | `eslint.config.js`（flat） | `tsconfig.json` | 有 |

不要在未确认模板的情况下假设所有项目都有 TypeScript 或 UnoCSS；尤其不要给 `vue2` 模板套用 Vue 3 的 flat ESLint 配置或 UnoCSS 写法。

### Prettier 默认规则

根配置与 `vue3`、`dashboard`、`uniapp` 的配置共有：

- `singleQuote: true`，JavaScript/TypeScript 和 CSS 属性选择器优先单引号。
- `semi: true`。
- `trailingComma: 'all'`。
- `printWidth: 100`。
- `tabWidth: 2`、`useTabs: false`。
- `bracketSpacing: true`、`arrowParens: 'always'`、`quoteProps: 'as-needed'`。
- `proseWrap: 'never'`、`vueIndentScriptAndStyle: false`、`endOfLine: 'auto'`。
- 对 `*.ejs` 使用 HTML 解析器，对 `*.json` 使用 JSON 解析器。

模板差异：

- `vue3`、`dashboard` 和仓库根配置的 `htmlWhitespaceSensitivity: 'ignore'`。
- `vue2`、`uniapp` 的 `htmlWhitespaceSensitivity: 'css'`。

不要手工“美化”成其他风格；代码生成后执行项目的 Prettier 脚本，或按上述配置书写。

### ESLint 实际行为

`vue3`、`dashboard`、`uniapp` 的 flat 配置：

- 使用 `eslint-plugin-vue` 的 `flat/recommended`。
- 通过 `eslint-plugin-prettier/recommended` 集成 Prettier。
- 对 `**/*.ts`、`**/*.tsx`、`**/*.vue` 使用 `vue-eslint-parser` 与 `@typescript-eslint/parser`。
- 规则 `prettier/prettier: ['error', {}, { usePrettierrc: true }]`，格式以项目 Prettier 配置为准。
- 这套配置主要是 Vue recommended 与 Prettier 集成，**没有完整启用 `@typescript-eslint` 推荐规则集**；类型问题必须依赖 `vue-tsc`，不能只看 ESLint 是否通过。

`vue2` 的旧版 `.eslintrc.js`：

- 继承 `plugin:vue/essential`、`eslint:recommended`、`plugin:prettier/recommended`。
- 使用 `@babel/eslint-parser`，面向 `.js`/`.vue`。
- 生产环境 `no-console`、`no-debugger` 为 `warn`，关闭 `vue/multi-word-component-names`。

### Lint 与格式化命令

```bash
pnpm lint:eslint
pnpm lint:format
```

- 两个脚本都会**直接写文件**：`lint:eslint` 会带 `--fix`，`lint:format` 使用 `prettier --write`。
- 只检查而不改文件时，使用不带 `--fix` 的 `pnpm exec eslint ...`，或 `pnpm exec prettier --check ...`。
- 执行后检查 `git diff`，不要把无关文件的格式化混入本次改动。
- 不要在代码中新增 `eslint-disable` 或 `prettier-ignore` 来逃避规则；确需豁免时缩到最小范围并在交接中说明。

## TypeScript 规范

### 各模板的真实类型配置

`vue3`、`dashboard` 的 `tsconfig.json`：

- `strict: true`。
- `noUnusedLocals: true`、`noUnusedParameters: true`、`noFallthroughCasesInSwitch: true`。
- `isolatedModules: true`、`noEmit: true`、`jsx: 'preserve'`、`moduleResolution: 'bundler'`。
- `types` 包含 `element-plus/global` 和 `@maguscloud/maguscloud-types`。
- `paths` 配置 `@/* -> ./src/*`。
- `pnpm build` 为 `vue-tsc && vite build`。

`uniapp` 的 `tsconfig.json`：

- 同样启用 `strict`、`noUnusedLocals`、`noUnusedParameters`、`noFallthroughCasesInSwitch`、`isolatedModules` 和 `noEmit`，另有 `noImplicitThis`。
- `moduleResolution: 'Node'`、`target: 'ESNext'`，并配置 `@uni-helper/uni-types/volar-plugin`。
- `types` 包含 `vite/client`、`@dcloudio/types`、`miniprogram-api-typings`、`@uni-helper/uni-types` 和 `./src/types/current.d.ts`。
- `build:*` 不会执行类型检查，必须单独运行 `pnpm type-check`（`vue-tsc --noEmit`）。

`vue2` 模板是 JavaScript 项目，没有 `tsconfig` 和类型检查脚本；不要在 Vue 2 插件里默认引入 TypeScript，除非项目本身已经启用 TS。

仓库根目录的 `tsconfig.base.json` 和 `tsconfig.json` 也启用 `strict`、`noUnusedLocals`、`noUnusedParameters`、`noFallthroughCasesInSwitch`，根项目 `types` 还包含 `node`。向平台子包贡献代码时以子包/根 `tsconfig` 为准。

### 编写约定

1. **给真实数据定义类型**：按后端接口/Swagger 契约声明请求参数和响应结构，为每个接口提供类型化封装，避免在模板和组件中散落裸字符串和无类型数据。
2. **业务代码避免 `any`**：真正未知的数据先用 `unknown`，通过类型守卫或运行时校验后再收窄。`@maguscloud/maguscloud-types` 提供的全局 `Any`/`AnyObject` 用于平台无类型边界（动态表单 schema、window 扩展、旧接口数据、通用表格插槽等），不要把它们扩散到业务模型和组件 props 中。
3. **类型导入使用 `import type`**：类型与值分开导入；在 `isolatedModules` 下，仅用于类型的重新导出使用 `export type`。
4. **空值处理明确**：使用可选链 `?.` 和空值合并 `??`。注意 `||` 会把 `0`、`false`、`''` 当成空值，不能替代 `??`。
5. **导出接口写清返回类型（团队约定）**：API 封装、Composable、导出的工具函数建议显式声明返回类型，内部简单回调可依赖推断。当前配置不会自动强制所有函数写返回类型。
6. **谨慎断言**：避免 `as any`、双重断言和 `@ts-ignore`。确实比编译器更了解 DOM 或已校验响应时，局部断言后立即按目标类型使用，并把边界收在封装层。
7. **组件 props/emits 类型化**：优先使用类型化的 `defineProps`/`defineEmits` 或项目已有写法。`maguscloud-plus` 多数组件声明为 `DefineComponent<AnyObject>`，`vue-tsc` 可能放过错误 props；使用平台组件前仍要核对 `maguscloud-plus-components.md` 与源码。
8. **清理未使用符号**：`noUnusedLocals`/`noUnusedParameters` 会阻止未使用的导入、变量和参数；不要靠关闭这些选项通过构建，确需保留的参数使用下划线前缀并说明意图。
9. **不要缩减现有 `types` 配置**：显式 `compilerOptions.types` 会限制自动引入的全局类型包；新增类型包时同步维护 `types` 列表。

关于平台全局类型、`tsconfig` 与 `vue-tsc` 的更多细节见 [icons-locale-types.md](icons-locale-types.md)。

## Vue 组件规范

### Vue 3 与 Vue 2 的边界

- **Vue 3**（`vue3`、`dashboard`、部分 `uniapp` 页面）：使用 Composition API 和 `<script setup lang="ts">`；页面/业务逻辑优先 `ref`、`computed`、`watch`、生命周期函数，不写 Options API 大对象。
- **Vue 2**（`vue2` 模板）：业务页面保持 Options API（`data`、`computed`、`watch`、`created`、`mounted`、`methods`），入口和 qiankun 生命周期在 `src/main.js`；不要混入 Vue 3 的 `setup` 语法或 `import.meta.env`，使用 `process.env.VUE_APP_*`。
- `uniapp` 使用 Vue 3 写法，但页面生命周期优先使用 `@dcloudio/uni-app` 的 `onLoad`、`onShow`、`onUnload` 等，不要假设浏览器 DOM API 可用。

### 组件与页面写法

- SFC 常见顺序为 `<template>` → `<script setup lang="ts">` → `<style scoped>`；沿用项目现有顺序和模板结构。
- Vue 3/dashboard 的页面组件模板使用 `defineOptions({ name: 'XxxView' })`；新增页面继承这种写法，组件名使用 PascalCase 且具有语义。
- 组件文件名使用 PascalCase（如 `DeviceTable.vue`、`DeviceFormDialog.vue`）；Composable 使用 `useXxx.ts`；API 模块和类型文件沿用项目已有目录与命名，不强行改造成其他规范。
- 向 `@maguscloud/maguscloud-plus` 贡献组件时使用 `MagusXxx` PascalCase 目录和文件名，并同步检查入口注册、命名导出和类型声明；业务项目中使用平台组件时保留 `MagusXxx` 原名，不要重命名。
- 页面组件负责页面编排，通用交互抽取到 `components/` 或 Composable；不要把复杂请求、数据转换和 DOM 操作全部堆在模板内。
- 样式默认加 `scoped`；只有应用壳（如 `.sonApp`）或明确的宿主集成需要时才写全局样式。不要大面积覆写 `.el-*` 或 `*`，避免污染宿主和其他插件。
- 不要在插件内重复渲染宿主侧边栏、头部、面包屑或标签页；独立运行布局必须放在 qiankun 判断之后。qiankun 挂载/卸载、路由 base 和清理要求见 [platform-project.md](platform-project.md)。
- 插件只读取宿主通过约定共享的状态（`@ice/stark-data`），不要把宿主数据假设为共享 Pinia store；卸载时释放定时器、监听、订阅、WebSocket 和在途请求回调。

## UnoCSS 与样式规范

### 哪些模板有 UnoCSS

`vue3`、`dashboard`、`uniapp` 和仓库根应用都配置了 UnoCSS，并在入口导入 `virtual:uno.css`、在 Vite 配置中启用 `UnoCSS()` 插件。`vue2` 模板没有 UnoCSS，使用 Sass/Vue 2 既有样式体系。

因此：

- 修改 `vue3`、`dashboard`、`uniapp` 项目时，可以使用当前项目 `uno.config.ts` 中已配置的工具类、快捷类和规则。
- 修改 `vue2` 或未配置 UnoCSS 的存量项目时，不要凭空写 UnoCSS 类名；使用项目已有 CSS/Sass/scoped 样式。

### 各模板配置要点

| 项目 | presets | shortcuts | rules | transformers |
| --- | --- | --- | --- | --- |
| `vue3`、`dashboard` | `presetWind3`、`presetAttributify`、`presetIcons`、`presetLegacyCompat` | `center` | `p-safe`、`pt-safe`、`pb-safe` | `transformerDirectives`、`transformerVariantGroup` |
| `uniapp` | 非小程序：`presetUno`、`presetAttributify`；小程序：`presetApplet`、`presetRemRpx`；另含 `presetIcons`、`presetLegacyCompat` | `center`、`status-bar` | `p-safe`、`pt-safe`、`pb-safe` | `transformerDirectives`、`transformerVariantGroup`、`transformerAttributify({ prefixedOnly: true, prefix: 'fg' })` |
| 仓库根 `uno.config.ts` | 非小程序：`presetWind3`、`presetAttributify`；小程序：`presetApplet`、`presetRemRpx`；另含 `presetIcons`、`presetLegacyCompat` | `center` | `p-safe`、`pt-safe`、`pb-safe` | `transformerDirectives`、`transformerVariantGroup`、`transformerAttributify({ prefixedOnly: true, prefix: 'fg' })` |

注意：

- `vue3`/`dashboard` 使用 `presetWind3`，不要误以为 `uniapp` 也使用 `presetWind3`；`uniapp` 非小程序分支是 `presetUno`，并包含 `uniapp-applet` 条件预设。
- `presetAttributify` 与 `transformerAttributify` 不是同一件事：Web 模板靠 `presetAttributify` 支持属性化；`uniapp`/根配置还额外使用 `fg` 前缀的 `transformerAttributify`，属性化写法必须符合该前缀约束。
- `presetIcons` 只提供图标预设，具体图标集合仍需安装对应的 `@iconify-json/*` 或项目图标依赖；平台业务图标优先使用 `@maguscloud/maguscloud-icons` 的 `MagusIcon`/字体类名，见 [icons-locale-types.md](icons-locale-types.md)。

### 使用约定

1. 先读目标项目的 `uno.config.ts`，只使用实际启用的 preset、shortcut、rule 和 transformer；不要假设存在 Tailwind 配置或 Tailwind 指令。
2. 优先复用快捷类与现有工具类，例如 `center`、`p-safe`、`pt-safe`、`pb-safe`；需要新增 shortcut/rule 时同步修改 `uno.config.ts` 并验证构建。
3. 类名尽量静态可被扫描。通过字符串拼接动态生成的类名可能不会被 UnoCSS 提取，必要时使用静态映射或显式 safelist，而不是在运行时拼出未知类名。
4. 使用 `@apply` 前确认样式文件经过 UnoCSS 的 `transformerDirectives` 处理；需要复杂样式或跨端兼容时，使用 `scoped` SCSS/CSS 更稳妥。
5. `uniapp` 小程序分支使用 `presetApplet`/`presetRemRpx`，避免依赖浏览器专有的选择器、行为和单位；每新增一种样式写法都要验证 H5 和小程序构建。
6. 不把 Tailwind 的 `tailwind.config.*`、`@tailwind` 或任意第三方 UI 框架的样式体系引入麦杰云模板；也不要把其他产品线的主色/主题硬编码到麦杰云插件中。
7. 样式尽量覆盖组件局部并使用项目主题/Element Plus token；不要覆盖宿主全局样式。dashboard 使用 `ElConfigProvider namespace="dashboardMain"`，涉及 Element Plus 样式覆盖时要尊重该命名空间。

## 文件组织与命名

优先遵循生成项目已有目录，不要为了“看起来规范”整体迁移目录。模板中的常见职责：

| 目录/文件 | 常见职责 |
| --- | --- |
| `src/views/` | 路由页面与页面级布局 |
| `src/components/` | 可复用业务组件；平台组件从 `@maguscloud/maguscloud-plus` 导入 |
| `src/api/` | 接口封装、初始化请求（模板已有 `initials.ts` 等） |
| `src/router/` | 路由配置；base 与 qiankun 规则见 `platform-project.md` |
| `src/lang/` | 插件自己的语言命名空间与 `i18n` 初始化 |
| `src/types/` | 项目局部类型、环境变量声明和全局 `.d.ts` |
| `src/mock/` | 本地模拟数据，不要当作生产接口实现 |
| `src/hooks/`、`src/http/`、`src/store/`（`uniapp`） | uni-app 自己的请求、状态和组合式逻辑；不要引入浏览器版 `maguscloud-utils` |
| `src/common/`（`dashboard`） | 鉴权、WebSocket、工具等大屏公共逻辑 |

命名约定：

- Vue 组件文件 PascalCase；Composable 使用 `useXxx.ts`；类型/接口使用 PascalCase 名称，不加 `I` 前缀。
- 业务类型、API、字典、权限等命名沿用项目已有约定；如果项目采用 `xxx.api.ts`、`xxx.types.ts` 等分层方式，可以继续沿用，但不要在一个已有项目里混用两套命名体系。
- 字典、参数、菜单和用户状态不要自造缓存键，统一使用 `catchUtil.getCatchConfig()` 中的常量。

## 页面状态与交互约定

- 每个数据页面至少明确处理 `loading`、空数据、请求失败、提交中/禁用状态；请求结束在 `finally` 中关闭 loading。
- `apiConfig` 已经统一处理通用错误提示和 401，不要在同一个失败上重复弹第二遍错误 toast；但仍要处理 rejected promise、关闭 loading 并进行必要的本地回滚。
- 删除、批量操作、弹窗确认等异步流程要考虑重复点击和取消；`magusAlert` 取消会 reject，必须用 `try/catch`。
- 表格分页先确认后端契约（V1/V2/V3），不要混用分页 Hook；表单提交前先处理校验失败、隐藏字段和文件字段空值。
- 涉及平台状态（系统信息、用户信息、菜单、字典、任务）时，优先读平台缓存/`@ice/stark-data`，不要自行复制一套全局状态或新的存储键名。
- 需要向宿主同步状态时使用平台约定事件；页面卸载或应用 `unmount` 时取消订阅、定时器和 WebSocket。

## 验证命令与修改边界

生成项目的完整门禁命令和产物检查见 [validation.md](validation.md)。快速对照：

| 模板 | 构建/类型门禁 | 额外说明 |
| --- | --- | --- |
| `vue3`、`dashboard` | `pnpm build`（`vue-tsc && vite build`） | 类型检查和构建一次完成 |
| `vue2` | `pnpm build`（`vue-cli-service build`） | 无类型检查脚本 |
| `uniapp` | `pnpm type-check`，再按目标执行 `pnpm build:h5` / `pnpm build:mp-*` | 构建命令本身不执行 `vue-tsc` |

修改已有项目时：

1. 先读取现有配置并保持其风格，不要为了对齐模板而升级依赖、替换 ESLint/Prettier/UnoCSS 配置或迁移框架。
2. 只格式化本次改动涉及的文件；不要全仓库重排导致无关 diff。
3. 改动前运行相关检查，改动后重新运行项目的 lint、类型检查和构建；结果区分“已执行”和“未验证”。
4. 如果实际项目配置与本文或模板不一致，以项目配置为准，并把差异记录到交接中，必要时更新本参考文档。
