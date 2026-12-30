# 图标、国际化与全局类型

目录：

- [图标包](#图标包)
- [语言包与运行时国际化](#语言包与运行时国际化)
- [Element Plus 与项目语言配置](#element-plus-与项目语言配置)
- [i18n Ally 编辑器配置](#i18n-ally-编辑器配置)
- [全局 TypeScript 类型](#全局-typescript-类型)
- [项目 tsconfig 与类型安全规则](#项目-tsconfig-与类型安全规则)

## 图标包

仓库基线：`@maguscloud/maguscloud-icons@1.0.0`。

### 资源与导入

- 入口：`packages/maguscloud-icons/index.js`，它导入 `./fonts/iconfont.css` 并默认导出 `{ fontJson }`。
- 生成的 CSS：`@maguscloud/maguscloud-icons/lib/style.css`。
- 字体目录：`packages/maguscloud-icons/fonts/iconfont.json`。
- 字体文件：`fonts/` 下的 `iconfont.{woff2,woff,ttf}`。
- CSS 字体族/前缀：`font_family = "magusdip-iconfont"`，`css_prefix_text = "magusdip"`。
- 基线目录共 213 个字形。

浏览器中使用：

```ts
import '@maguscloud/maguscloud-icons/lib/style.css';
```

或在本地 demo 使用字体目录中的 CSS：

```ts
import '@maguscloud/maguscloud-icons/fonts/iconfont.css';
```

使用打包后的 CSS；除非同时维护 font-face 声明，否则不要把单个字形文件复制到应用中。

### 使用图标

直接写类名：

```html
<i class="magusdip-iconfont magusdipwenjianjia1"></i>
```

使用 `MagusIcon`：

```vue
<MagusIcon icon="magusdipwenjianjia1" :size="16" color="#409eff" />
```

`MagusIcon` 渲染 `<i class="magusdip-iconfont" :class="icon">`，设置 `font-size: <size>px`，并透传其他属性与监听器。

完整类名是 `css_prefix_text + glyph.font_class`，不要猜后缀。对照 `fonts/iconfont.json` 校验：

```bash
node -e "const j=require('./packages/maguscloud-icons/fonts/iconfont.json'); console.log(j.glyphs.map(g => j.css_prefix_text + g.font_class).join('\n'))"
```

或搜索 JSON：

```bash
rg '"font_class": "wenjian' packages/maguscloud-icons/fonts/iconfont.json
```

编程方式读取目录：

```ts
import icons from '@maguscloud/maguscloud-icons';
const glyphs = icons.fontJson.glyphs;
```

包文档页把默认导出当作 `fontJson` 使用，但源码默认导出是对象 `{ fontJson }`；除非你的打包器/版本不同，否则请用 `icons.fontJson`。实现图标选择器时应在运行时验证。

已验证示例：

| 类名 | 含义 |
| --- | --- |
| `magusdipwenjianjia` | 文件夹 |
| `magusdipwenjianjia1` | 文件夹变体 |
| `magusdipwenjian` | 文件 |
| `magusdipxiazai` | 下载 |
| `magusdipchakan1` | 查看 |
| `magusdipshanchu` | 删除 |
| `magusdipshuaxin` | 刷新 |
| `magusdiptianjia` | 添加 |
| `magusdipbianji` | 编辑 |
| `magusdipquanbuzhankai` | 全部展开 |
| `magusdipquanbushouqi` | 全部收起 |
| `magusdipxiaoxi` | 消息 |
| `magusdipzhankai1` | 展开 |

`MagusTree` 的工具栏和编辑操作内部使用这些类名，其默认节点图标逻辑也依赖已加载图标 CSS。CSS 缺失时，即使类名正确也只会显示方框或缺字。

### 已废弃的 SVG 组件

`MagusIconSvg` 仍存在于源码并已注册，但文档说明它已移除/废弃。新代码应使用字体图标体系：`MagusIcon` 或 `<i class="magusdip-iconfont ...">`。

## 语言包与运行时国际化

仓库基线：`@maguscloud/maguscloud-locale@1.0.7`。

### 语言映射

```ts
import messages from '@maguscloud/maguscloud-locale';
```

默认导出包含：

- `zh_CN`、`zh`、`'zh-CN'` → 同一个简体中文对象
- `en`
- `ja`
- `ru`

该共享语言包被 `@maguscloud/maguscloud-utils` 的单例 `i18n` 消费，并由 `@maguscloud/maguscloud-plus` 重新导出。

### 共享键分组

顶层键：

- `errMsg_400` 等常见 HTTP 状态（含 `errMsg_999` 会话超时）
- `global`

`global` 分组包含：

- `action`：`add`、`edit`、`delete`、`search`、`confirm`、`cancel`、`save`、`back`、`packup`、`unfold`、`refresh`、`submit`、`select`、`clear_all` 等。
- `text`：`success`、`error`、`delete`、`notice`、`choose`、`noData`、`selected*`、`status`、`order` 等。
- `table`：`operation`、`upload`、`download`、`preview`、`import`、`export`、`index`、`field_manage`、`field_manage_check` 等。
- `tip`：`excel_tip`、`node_search_placeholder`、`compare_fail`、`image_upload_tip`
- `date`：`last_week`、`last_month`、`last_three_month`、`today`、`start_time`、`end_time` 等。
- `task`：`list`、`taskId`、`title`、`progress`、`msg`
- `userLogin`、`userInfoDialog`、`field`、`dialogTitle`、`user_info`

`MagusUploadToDoc` 引用了 `doccenter.preview` 和 `doccenter.down_load`，但共享语言包目前没有 `doccenter` 分组。请在插件中补上该命名空间，并覆盖应用可切换到的语言键（按需包括 `zh_CN`、`zh`、`'zh-CN'`、`en`、`ja`、`ru`），因为 `setTranslations` 只会更新传入的键：

```ts
// src/lang/zh-cn.ts
export default {
  doccenter: {
    preview: '预览',
    down_load: '下载',
  },
};
```

### 运行时 `i18n` 行为

来自 `packages/maguscloud-utils/utils/i8n.ts`：

- 初始语言为 `catchUtil.getLanguage()`（同步 `language` 缓存，再 cookie，最后 `navigator.language`）。
- `i18n.setLocale(locale)` 切换当前语言键。
- `i18n.setTranslations(translations)` 按每种语言做**一层**浅合并：

```ts
this.translations[locale] = {
  ...this.translations[locale],
  ...translations[locale],
};
```

由此可得：

1. 添加 `{ zh_CN: { doccenter: {...} } }` 会保留已有的 `errMsg_*` 和 `global`。
2. 添加 `{ zh_CN: { global: { myKey: '...' } } }` 会替换整个公共 `global` 对象，破坏平台组件文案，不要这样做。
3. 若必须覆盖公共分组，先展开导入的公共语言对象，或使用唯一的根命名空间。

`i18n.t(key)` 使用 `lodash.get(translations[currentLocale], key) || key`：

- 缺失的 key 显示 key 本身。
- 空字符串翻译会回退为 key。
- 类型声明带 `params` 参数，但实现忽略它，不存在 `{name}` 插值。

`maguscloud-plus` 提供的全局 `$t` 只是委托给 `i18n.t`。

### 运行时切换语言

运行时切换语言涉及多层：

```ts
import { catchUtil, dayjs, i18n } from '@maguscloud/maguscloud-utils';

catchUtil.setLanguage(locale); // 缓存 + language cookie
i18n.setLocale(locale);        // utils/全局 $t
dayjs.locale(locale);          // 日期格式化
// 同时更新 Element Plus <el-config-provider :locale="...">。
```

CLI 模板只在启动时读取一次 `catchUtil.getLanguage()`，不自带响应式语言切换器；只有产品需要时才添加，并同时更新 Element Plus、dayjs、i18n 和持久化偏好。

## Element Plus 与项目语言配置

Element Plus 的语言包与 MagusCloud 的 `i18n` 翻译相互独立。Vue 3 模板中的映射为：

```ts
import zh from 'element-plus/es/locale/lang/zh-cn';
import en from 'element-plus/es/locale/lang/en';
import ja from 'element-plus/es/locale/lang/ja';

const localeMap = {
  'zh-cn': zh,
  zh: zh,
  en,
  ja,
};
```

`@maguscloud/maguscloud-locale` 也有 `ru`，但生成模板的 `localeMap` 不包含 Element Plus 的 `ru`。若应用支持俄语，请加入 `import ru from 'element-plus/es/locale/lang/ru'` 并映射。还要归一化语言键大小写（`zh-CN`、`zh_CN`、`zh-cn`），确保 MagusCloud 和 Element Plus 都拿到已知键。

典型启动方式：

```ts
import magusPlus, { i18n, elConfig } from '@maguscloud/maguscloud-plus';
import { catchUtil } from '@maguscloud/maguscloud-utils';
import langData from '@/lang';

i18n.setTranslations(langData);

app
  .use(magusPlus)
  .use(ElementPlus, {
    ...elConfig,
    locale: localeMap[normalizeLocale(catchUtil.getLanguage())],
  });
```

## i18n Ally 编辑器配置

语言包文档推荐 i18n Ally 同时配置项目与包的语言路径：

```json
{
  "i18n-ally.localesPaths": ["src/lang", "node_modules/@maguscloud/maguscloud-locale/lang"],
  "i18n-ally.displayLanguage": "zh-cn",
  "i18n-ally.sourceLanguage": "zh-CN",
  "i18n-ally.enabledFrameworks": ["vue"],
  "i18n-ally.enabledParsers": ["ts", "js"],
  "i18n-ally.annotationInPlace": false,
  "i18n-ally.keystyle": "nested"
}
```

模板的 `src/lang` 文件可以保持精简，只放插件特有的根命名空间，不要把完整公共语言包复制进每个插件。

## 全局 TypeScript 类型

仓库基线：`@maguscloud/maguscloud-types@1.0.1`。

该包没有运行时入口（`main: ""`），只发布带全局声明的 `index.d.ts`。

安装：

```bash
pnpm add -D @maguscloud/maguscloud-types
```

在 `tsconfig.json` 中启用：

```json
{
  "compilerOptions": {
    "types": ["@maguscloud/maguscloud-types"]
  }
}
```

注意：显式指定 `compilerOptions.types` 会限制自动引入哪些全局 `@types` 包。若项目还依赖其他全局类型包，请一并列出，或在 `include` 中加入显式 `.d.ts` 文件。

### 声明的全局类型

```ts
type Any = any;
type Awaitable<T> = T | Promise<T>;
type Arrayable<T> = T | Array<T>;
type Fn<A extends Any[] = [], R = void> = (...args: A) => R;
type AnyFn = Fn<Any[], Any>;
type Lazy<T> = Fn<[...Any], Promise<T>>;
type Nullable<T> = T | null | undefined;
type Literal = string | number | boolean;
type PlainObject = {
  [x: string]: Nullable<Arrayable<Literal | PlainObject>>;
};
type AnyObject<T = Any> = Record<string, T>;
type Spread<L, R> = Omit<L, keyof R> & R;
type TreeNode<T extends PlainObject, K extends string = 'children'> = Omit<T, K> & {
  [key in K]: Array<TreeNode<T, K>>;
};
```

解读：

- `AnyObject<T>` 是通用字典，`AnyObject` 默认值为 `Any`。
- `PlainObject` 递归限制为可空的字面量/数组/对象值，比大多数 API 载荷更窄，且不显式允许函数或 `undefined`。
- `TreeNode<T, K>` 递归要求子节点键，并从基础类型中移除该键。
- `Nullable<T>` 同时包含 `null` 和 `undefined`。
- `Awaitable<T>` 适合接受同步或异步回调的 Hook。

这些类型用于让共享包声明和旧代码在严格 lint 下通过类型检查，不是抹平业务类型的理由。

## 项目 tsconfig 与类型安全规则

1. 在使用 MagusCloud 声明的 Vue 3、Vue 2/TS、dashboard 和 uni-app 项目里，把 `@maguscloud/maguscloud-types` 加入 `compilerOptions.types`。
2. 按真实 Swagger/OpenAPI 契约为每个接口定义请求和响应接口。只在无类型边界（动态表单 schema、通用表格插槽、window 扩展）使用 `AnyObject`/`Any`，随后收窄。
3. `maguscloud-plus` 的组件声明大多是 `DefineComponent<AnyObject>`，无法捕获非法组件 props；请使用显式本地封装 props/类型或核对源码。
4. `maguscloud-utils` 的声明问题：
   - `cyptoEvent` 正确声明为类。
   - `useDateConfig` 和 `useTablePagingV3` 的声明已过期，详见 [maguscloud-plus-hooks.md](maguscloud-plus-hooks.md)。
   - `useFileCallback`/`useSelected` 在声明文件中被重新导出，但运行时入口没有导出；类型检查通过不能证明导入可用。
   - `i18n.t` 声明了运行时忽略的插值参数。
5. `maguscloud-locale/types/index.d.ts` 声明的是 `_default` 而非惯用的 `default`；直接 TypeScript 默认导入若报错，可在项目中加 shim，或通过 `maguscloud-utils` 的 `i18n` 导入。不要全局压制该错误。
6. 把 `vue-tsc` 纳入验证闭环。没有记录确切运行时证据前，不要用 `@ts-ignore` 掩盖与包声明的偏差。
