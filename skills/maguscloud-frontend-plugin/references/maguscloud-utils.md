# MagusCloud 工具包参考

目录：

- [范围与入口导出](#范围与入口导出)
- [HTTP 客户端：`apiConfig`](#http-客户端apiconfig)
- [缓存与平台状态：`catchUtil`](#缓存与平台状态catchutil)
- [通用工具：`commonUtils`](#通用工具commonutils)
- [判断工具：`judgeUtils`](#判断工具judgeutils)
- [校验正则：`validateUtils`](#校验正则validateutils)
- [路由、国际化、消息与日期工具](#路由国际化消息与日期工具)
- [加密、dayjs 与 Cookie](#加密dayjs-与-cookie)
- [迁移与可靠性陷阱](#迁移与可靠性陷阱)

## 范围与入口导出

仓库基线：`@maguscloud/maguscloud-utils@1.0.34-beta7`。

入口：`packages/maguscloud-utils/index.ts`。

导出内容：

- `Cookie`（重新导出的 `js-cookie`）
- `apiConfig`
- `dayjs`（已扩展 `quarterOfYear`、`utc`、`timezone` 和 zh-cn 语言包）
- `catchUtil`
- `commonUtils`
- `validateUtils`
- `judgeUtils`
- `magusRouter`
- `i18n`
- `magusMessage`
- `cyptoEvent`
- `dayUtils`

`_`（lodash）已在 `1.0.33` 中移除，请直接从 `lodash-es` 按需导入，不要沿用旧教程里的 `_` 导入。

这个包面向浏览器环境：在模块导入或方法调用时就会访问 `window`、`document`、`navigator`、`localStorage` 和 `localForage`。不要把它引入 uni-app 跨端模块或 SSR 路径；uni-app 模板自带独立的 HTTP 与存储层。

类型声明位于 `packages/maguscloud-utils/types/*.d.ts`，并通过 `types/global.d.ts` 暴露。项目通常在 `tsconfig` 中加入 `@maguscloud/maguscloud-types` 以获得全局的 `AnyObject`、`AnyFn` 等类型。

## HTTP 客户端：`apiConfig`

实现：`packages/maguscloud-utils/api/{config,http,index,status202,error}.ts`。

### 方法

| 方法 | 请求行为 | 解析值 |
| --- | --- | --- |
| `post<T>(url, param?, headers?, other?)` | 请求体为 `param` | 默认返回 `response.data`，octet-stream 响应除外 |
| `get<T>(url, param?, headers?, other?)` | 查询参数为 `param` | 同上 |
| `deletes<T>(url, param?, headers?, other?)` | HTTP `DELETE`，请求体为 `param` | 同上 |
| `put<T>(url, param?, headers?, other?)` | 请求体为 `param` | 同上 |
| `patch<T>(url, param?, headers?, other?)` | 请求体为 `param` | 同上 |
| `download<T>({ method, filename }, url, param?, headers?, other?)` | 默认 `other = { responseType: 'blob' }` | 触发浏览器下载，解析完整 Axios 响应 |
| `downloadByCode<T>(code, filename)` | `GET /api/platform/templateFiles/download/${code}`，参数 `{ fileName: filename }` | 同 `download` |
| `previewPdf<T>({ method, filename, mode }, url, param?, headers?, other?)` | 默认 `other = { responseType: 'blob' }` | 仅当 `mode == 0` 时打开 PDF 预览，始终解析完整响应 |
| `downloadByUrl(url)` | DOM a 标签或 `window.open` 兜底 | `true` |

普通请求默认解析 `response.data`；当 `response.headers['content-type'] === 'application/octet-stream'` 时解析完整 Axios 响应（此时 `response.data` 是 Blob）。`download` 和 `previewPdf` 依赖这个完整响应对象。

`download`/`previewPdf` 中的 `method` 会转成小写并在 `apiConfig` 上查找，因此有效值必须匹配 `get`、`post`、`put`、`deletes`、`patch` 等键名。

`download` 的行为：

- 用 `new Blob([blobData], { type: 'application/octet-stream' })` 包装返回的 blob。
- 优先解析 `content-disposition` 中的文件名：按 `=` 拆分、去掉引号后取最后一段；对 RFC 5987 的 `filename*` 格式处理较粗糙。
- 解析失败时回退到 `downloadData.filename`。
- 创建 object URL，点击临时 a 标签，随后移除并释放 URL。

`previewPdf`：

- 构造 `application/pdf` Blob。
- 仅当 `mode == 0` 时打开（旧 Edge/IE 用 `msSaveOrOpenBlob`，其余用 `window.open(URL.createObjectURL(blob))`）。
- 其他 `mode` 仍会发起请求并 resolve，但不会打开任何窗口。
- 这里不会释放 Blob URL；页面常驻时避免无清理地反复预览。

`downloadByUrl` 依赖浏览器默认行为，可能回退到 `window.open(url, '_self')`，不能替代需要鉴权的平台下载接口。

### 请求拦截器

每个请求会：

1. 清理普通对象 `params` 和 `data` 中的空字符串——**但 `PUT` 请求除外**。
2. 按以下顺序解析 token：
   - `catchUtil.getToken()`（先同步读 `auth_token` 缓存，再读 cookie）；
   - URL 查询参数 `secretKey`，通过 `commonUtils.getQueryVariable('secretKey')` 获取；
   - 同步缓存键 `secretKey`。
3. 存在 token 时设置 `Authorization: Bearer <token>`。
4. 用 `catchUtil.getLanguage()` 设置 `Accept-Language`。
5. Axios 的 `paramsSerializer` 使用 `qs` 并设置 `arrayFormat: 'comma'`。

Axios 默认超时为 `300000` 毫秒，可在 `other` 中传 `{ timeout }` 覆盖。

### 响应拦截器

- 每个响应都会调用 `operationStatus202(response)`。
- 若 `response.data.page` 存在，会把该分页对象展开到 `response.data` 顶层，同时保留嵌套的 `page` 属性，用于兼容旧分页格式。
- 出错时提取 `error.response.data.i18nMessage`，或把 HTTP 状态映射到共享语言键 `errMsg_<status>`，并通过 `magusMessage` 提示（`showClose: true`）。
- 遇到 `401` 时调用 `catchUtil.logout(true)`（延迟 1 秒）。
- 若错误响应体是 `Blob`，会调用 `.text()` 再 `JSON.parse`；非 JSON 的 blob 错误体可能在拦截器内部抛错。

### 202 长任务流程

当响应 HTTP 状态为 `202` 时：

1. 以 `taskId` 为键读取/创建 `mlinkData` 缓存对象。
2. 创建平台风格的 DOM 弹窗（若 `code` 已标记完成则跳过），展示进度、标题和消息。
3. 提供继续等待或转为后台执行的按钮。
4. 3 秒后轮询 `GET /api/platform/asyncTask/status`，参数 `{ taskId }`。
5. 把更新后的任务写回 `mlinkData`，并通过 `@ice/stark-data` 派发事件 `changeTaskList`。

当状态变为 `200` 且存在 `taskId` 时，把弹窗更新为完成状态，清理定时器，更新 `mlinkData` 并派发 `changeTaskList`。

由此可得：

- 页面若需要平台任务处理和进度弹窗，任何可能返回 202 的接口都应使用 `apiConfig`，而不是裸 Axios。
- `operationStatus202` 会根据响应字段直接操作 DOM；不要依赖其具体 DOM 结构，持久任务 UI 应使用 `MagusTaskList` 或 `mlinkData`。
- 该事件依赖宿主/子应用环境中的 `@ice/stark-data`，Vue 3/Vue 2 宿主集成模板已自带此依赖。

### 类型化 API 模块范式

```ts
import { apiConfig } from '@maguscloud/maguscloud-utils';

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
}

export const fetchDevicePage = (params: Record<string, unknown>) =>
  apiConfig.get<PageResponse<{ id: string; name: string }>>(
    '/api/platform/devices',
    params,
  );

export const downloadReport = (id: string) =>
  apiConfig.download(
    { method: 'get', filename: `report-${id}.pdf` },
    `/api/platform/reports/${id}/download`,
  );
```

优先为每个接口写一个类型化封装，而不是在视图里散落裸字符串和 `Any`。`/api/platform`、`/api/authCenter`、`/api/msgCenter`、`/api/docCenter` 前缀与 CLI 模板及网关布局保持一致。

## 缓存与平台状态：`catchUtil`

实现：`packages/maguscloud-utils/utils/catch.ts`。

### 存储模型

`StorageService` 配置了 `localForage`：

- driver：`localForage.LOCALSTORAGE`
- 数据库名：`magusDB`
- 版本：`1.0`
- store 名：`magusCloud`

异步方法走 `localForage`；同步方法直接以 JSON 序列化读写 `localStorage` 的 `magusDB/magusCloud/<key>`。在浏览器中两者指向同一份 localStorage 存储，所以模板启动阶段可以异步写入、格式化函数稍后同步读取。同步方法只在键已存在且内容可 JSON 序列化时有效。

### 通用缓存方法

| 方法 | 行为 |
| --- | --- |
| `setItem(key, value)` | 异步写入，返回 `Promise<void>` |
| `getItem<T>(key)` | 异步读取，解析为 `T \| null` |
| `setItemSync(key, value)` | `localStorage.setItem(prefix + key, JSON.stringify(value))` |
| `getItemSync(key)` | 从 localStorage 解析 JSON，不存在时返回 `null` |
| `getItemCallback(key, cb)` | localForage 回调风格 `cb(err, value)` |
| `removeItem(key)` | 异步删除 |
| `clear()` | 异步清空已配置的 localForage store |
| `length()` | 通过 `keys().length` 异步计数 |
| `keys()` | 异步返回键列表 |
| `iterate(cb)` | 异步遍历 `(value, key)` |

同步读取不具备响应式，且在异步 `setItem` 完成前读不到新值。

### 标准缓存键

始终从 `catchUtil.getCatchConfig()` 获取并解构常量：

| 常量 | 存储键 | 典型内容 |
| --- | --- | --- |
| `SYSTEM_INFO` | `systemInfo` | 系统外观/标题/logo/页脚/设置 |
| `PARAMS_INFO` | `parameter` | 平台参数列表 |
| `DICT_INFO` | `dictionary` | 平台字典列表 |
| `USER_INFO` | `userInfo` | 当前用户信息 |
| `MENU_DATA` | `menu` | 菜单树 |
| `APP_DATA` | `app` | 应用注册数据 |
| `TOKEN` | `auth_token` | 鉴权 token 缓存键（同时使用 cookie 兜底） |
| `LANGUAGE` | `language` | 当前语言 |
| `TENANT` | `tenant` | 租户标识（cookie） |
| `MLINKDATA` | `mlinkData` | 202 任务记录 |
| `EL_UI_CONFIG` | `elUIConfig` | 旧版 Element UI 配置 |
| `EL_PLUS_CONFIG` | `elPlusConfig` | Element Plus 配置 |

不要为系统/用户/字典/参数状态另造平行命名。子应用嵌入时，共享宿主状态从 `@ice/stark-data` 读取，不要假设宿主 Pinia/Vuex store 是共享的。

### 字典与参数工具

| 方法 | 行为 | 缓存缺失时的表现 |
| --- | --- | --- |
| `getDictionaryBycode(code)` | 异步读取 `DICT_INFO`，找 `i.code === code` 的项，返回其 `items` 或 `[]` | `.then` 中对 `null` 调用 `.find`，落入 `.catch`，以 `[]` reject |
| `getDictLabel(code, value, showType='name', findType='value')` | 异步查找，用 `item[findType] == value` 比较，返回 `item[showType]` 或 `null` | 字典缓存缺失时 reject |
| `getDictLabelSync(code, value, showType='name', findType='value')` | 同步读取 `getItemSync('dictionary')` 查找 | 缓存缺失时抛 `TypeError: Cannot read properties of null (reading 'find')` |
| `getParamsValue(code)` | 异步读取 `PARAMS_INFO`，找 `i.code === code`，返回 `i.value` 或 `''` | 参数缓存缺失时 reject |
| `getParamsValueSync(code)` | 同步等价方法 | 缓存缺失时抛错 |
| `getCatchUserInfo(key)` | 异步读取 `USER_INFO`，返回完整对象或 `res[key]` | 缓存缺失时 reject |

独立应用中的典型启动顺序：

```ts
const { DICT_INFO } = catchUtil.getCatchConfig();
const dictionary = await apiConfig.get<Any[]>('/api/platform/initials/dict');
await catchUtil.setItem(DICT_INFO, dictionary);
// 只有此时 $dictFormat / MagusDict* / getDictLabelSync 才安全。
```

不要在异步启动完成前的首次渲染中调用同步字典/参数工具；用 loading 状态保护，或在 `app.mount` 前预加载。

### Token、语言、Element 配置与登出

- `getToken()`：`getItemSync('auth_token') || Cookie.get('auth_token') || ''`。
- `getLanguage()`：先同步缓存，再 `language` cookie，最后 `navigator.language`。
- `setLanguage(str)`：同时写 cookie 和同步缓存。它**不会**调用 `i18n.setLocale` 或 `dayjs.locale`，运行时切换语言需显式更新这两者。
- `getElConfig('elUIConfig' | 'elPlusConfig')`：
  - `elUIConfig` 默认值：`{ size: 'mini', zIndex: 3000 }`。
  - `elPlusConfig` 默认值：`{ size: 'small', zIndex: 3000 }`。
  - 先合并 `window.elUIConfig`/`window.elPlusConfig`，再合并同步缓存的 `elUIConfig`/`elPlusConfig`（缓存优先）。
- `logout(isNeedDelay = false, isNeedSurl = true)`：
  - 构造 `${window.authUrl || window.location.origin}/auth/login`，附带 `s_url` 和可选的租户 cookie。
  - `isNeedSurl=true` 时用当前完整 `href` 作为 `s_url`；`false` 时用 origin。
  - `isNeedDelay=true` 时等待 1 秒再清理缓存/cookie 并在当前窗口跳转。
  - 实际执行时总会清空 localForage store 并移除 `tenant`/`auth_token` cookie。

`getElConfig` 在调用时读取。`maguscloud-plus` 只在模块求值时计算一次导出的 `elConfig`，因此之后修改缓存需要重新计算或刷新页面。

## 通用工具：`commonUtils`

实现：`packages/maguscloud-utils/utils/common.ts`。

| 方法 | 行为与注意点 |
| --- | --- |
| `deepCopy(value)` | 使用 `lodash-es.cloneDeep`。 |
| `toggleClass(element, className)` | **整体替换** `element.className`，并非切换单个类；优先用 `classList.toggle`。 |
| `getQueryVariable(name)` | 简单拆分 `window.location.search`，返回原始值或 `false`，不做 URL 解码。 |
| `getUrlQueryParams(url = location.search)` | 用正则收集键值对，值仍为 URL 编码状态。 |
| `closePage()` | 旧式浏览器关闭逻辑；现代浏览器可能拦截关闭非脚本打开的标签页。 |
| `queryParams(data = {}, isPrefix = true, arrayFormat = 'brackets')` | 序列化对象，跳过 null/undefined，保留空字符串；数组支持 `indices`、`brackets`、`repeat`、`comma`。**不会对键值做 URL 编码**。 |
| `checkUrl(url)` | 宽松 URL 正则，支持 http/https/ftp、localhost、IP、域名及可选端口/路径。 |
| `flatTree(tree)` | 深度优先扁平化，保留节点原字段，不会移除 `children`。 |
| `keepTwoDecimalFull(num, options = { decimal: 2, includeZeroPadding: false })` | 用 `Math.round` 舍入；`Number(num)` 为 `NaN` 时原样返回输入，`options` 是对象而非数字。 |
| `getImage(val, api = '/api/docCenter/download/')` | 空值返回 `''`；值包含 `base64` 时原样返回；否则拼接 `api` 前缀。 |
| `isJsonString(value)` | 能解析且结果为非 null 对象或数组时返回 true。 |
| `getAlphaColor(color, alpha)` | 把 alpha 限制在 `0..1`；支持 `#RRGGBB`（按每两位切分）、`rgb(...)`、`rgba(...)`；短 `#fff` 处理不可靠。 |
| `customDictFormat({ datas, value, showType='name', findType='id' })` | 宽松相等查找，找不到返回 `null`。注意默认 `findType` 是 `'id'`，与 `catchUtil` 默认的 `'value'` 不同。 |
| `hashCode(str)` | 位移实现的 32 位风格哈希，可能为负数。 |
| `nameToColor(name, alpha = 1)` | 用哈希生成 `hsl(h s% l% / alpha)`。 |

不要把 `queryParams` 当作安全敏感的编码器；需要 URL 编码或正确嵌套结构时使用 `encodeURIComponent`、`URLSearchParams` 或 `qs`。

## 判断工具：`judgeUtils`

实现：`packages/maguscloud-utils/utils/judge.ts`。

### 类型与格式

`isString`、`isNumber`、`isBoolean`、`isFunction`、`isNull`、`isUndefined`、`isObj`、`isArray`、`isDate`、`isRegExp`、`isError`、`isSymbol`、`isPromise`、`isSet`。

`isJSON(str)` 仅在 JSON 字符串解析后是真值对象（含数组）时返回 true；`"1"`、`"true"` 等标量 JSON 返回 false。

`isEmail`、`isMobile`（简单 `^1[0-9]{10}$`）、`isPhone`、`isURL`（只匹配 `^http[s]?://.*`，ftp 或无协议 URL 返回 false）、`isCardID`（省份/日期/校验码）。

### 运行时/浏览器

`isWeiXin`、`isDeviceMobile`、`isQQBrowser`、`isSpider`、`isIos`（iPad 返回 false）、`isPC`。

这些方法读取 `navigator.userAgent`，不适用于 SSR 或 uni-app 非 H5 平台。

### DOM 与通用

`removehtmltag(str)`、`injectScript(src)`（在首个 script 标签前插入 async 脚本）、`hasClass`、`addClass`、`removeClass`、`getScrollPosition(el?)`、`scrollToTop()`、`elementIsVisibleInViewport(el, partiallyVisible=false)`、`shuffle(arr)`（原地打乱数组）、`copyTextToClipboard(value)`（旧式 `execCommand('copy')`）、`random(min, max)`（参数个数不是恰好 2 个时返回 `null`）、`numberToChinese(num)`、`changeToChinese(money)`（人民币大写金额）、`colorToRGB(val, opa)`。

新代码在等价情况下优先使用现代浏览器 API（`classList`、`navigator.clipboard`、`IntersectionObserver`、`window.scrollTo`）。

## 校验正则：`validateUtils`

实现：`packages/maguscloud-utils/utils/validate.ts`。

几乎所有方法返回的是**正则字符串**而非 `RegExp`，唯一例外 `phone()` 返回 `RegExp`。使用方式：`new RegExp(validateUtils.email())`，或 Element Plus 规则 `{ pattern: new RegExp(validateUtils.email()) }`。

可用模式：

- 网络：`ip`、`url_address`、`domain`、`request_api`、`ip_and_port`。
- 数字/编码：`integer_num`、`positive_interger`、`positive_interger_two`（拼写是 API 的一部分）、`number`。
- `phone`（返回 `RegExp`）、`email`。
- 字符/长度系列，参数 `(min = 0, max = 9999)`：`cn_en_num`、`cn_en_num_point`、`cn_en_num_colon`、`cn_num`、`en_num`、`en_num_backslash`、`en_num_line`、`en_line`、`cn_en_num_underline`、`en_num_point`、`cn_en_num_line`、`cn`、`en`、`cn_en_num_cen_line`、`en_cn`、`en_cn_semicolon`、`all_match`、`en_dot_line`、`en_common_character`、`pure_en_num`、`code_validate_general`、`code_validate_strict`。
- `data_source()` 当前返回空字符串，不能作为校验器使用。

共享语言包中有 `global.text.code_validate_general` 和 `global.text.code_validate_strict` 的消息，其余模式需要插件自己的提示文案。

## 路由、国际化、消息与日期工具

### `magusRouter`

实现：`packages/maguscloud-utils/utils/router.ts`。

这是原生浏览器 history 封装，不是 Vue Router。

- 模块导入时会改写 `window.history.pushState` 和 `replaceState`，派发 `magus_push`/`magus_replace`，并赋值 `window.onpopstate`。
- `navigate(url, replace = false)` 更新 history 并派发事件。
- `addListener(event, callback)` 把回调存入 map，但 `handleRouterChange` 只读取 `'routerChange'` 列表；当前实现中只有 `addListener('routerChange', cb)` 会触发。
- `removeListener(event, callback)` 移除一个匹配的回调。
- `getParams()` 按 `&` 和 `=` 拆分 `location.search`，不做 URL 解码，忽略没有 `=` 的键。
- `getCurrentUrl()` 返回 `location.href`。

源码层面的注意点：

- 模块导入即改写全局 history，可能与 Vue Router 或其他微应用冲突。
- 赋值 `window.onpopstate` 会覆盖已有处理函数。
- `navigate()` 调用的是已被改写的 `pushState`/`replaceState`，随后还会再次派发事件，可能导致监听器触发两次。

Vue 应用内使用 Vue Router 的 `push`/`replace`；只有已经拥有这套契约的旧壳代码才使用 `magusRouter`。

### `i18n`

实现：`packages/maguscloud-utils/utils/i8n.ts`（文件名拼写确实是 `i8n`）。

- 初始语言来自 `catchUtil.getLanguage()`。
- 初始翻译来自 `@maguscloud/maguscloud-locale` 导出的全部语言。
- `setLocale(locale)` 只切换当前语言键。
- `setTranslations(translations)` 按顶层语言键做浅层合并：

```ts
this.translations[locale] = {
  ...this.translations[locale],
  ...translations[locale],
};
```

这**不是深合并**。如果插件翻译定义了 `zh_CN.global`，会整体替换公共的 `global` 命名空间，导致 `global.action`、`global.table` 等平台键丢失。应新增独立的顶层命名空间（例如 `zh_CN: { doccenter: {...} }`），或先导入并合并公共语言包。

- `t(key)` 通过 `lodash.get(translations[currentLocale], key)` 查找，缺失或假值时返回 key；故意写成空字符串的翻译无法返回。
- `.d.ts` 声明了第二个 `params` 参数，但运行时忽略它，没有插值实现。
- `setLocale` 不会更新 `catchUtil` 存储、cookie 或 `dayjs.locale`；切换语言时需同步更新所有相关层。

### `magusMessage`

实现：`packages/maguscloud-utils/toast/message.ts`，基于 SweetAlert2。

方法：

- `message(config?)`：合并默认值 `{ type: 'info', message: '', duration: 3000, showClose: false, position: 'top' }`。
- `success(message?)`、`warning(message?)`、`error(message?)`、`info(message?)`：toast 快捷方法。
- `loading(message)`：带 spinner 的阻塞式 SweetAlert 弹窗，调用方结束时必须调用 `close()`。
- `close()`：关闭当前 SweetAlert。
- `magusAlert({ title?, text? })`：警告确认框，确认时 resolve `true`，取消/关闭时 **reject `false`**。
- `Swal`：暴露 SweetAlert2 实例用于高级用法。

`warning` 和 `error` 默认使用 `i18n.t('global.text.error')`，需要时传显式文案。`magusAlert` 取消时 reject 一个值，这与 `useTablePaging.deleteFun`（reject 不带值）不同。确认框始终用 `try/catch` 包裹。

### `dayUtils`

实现：`packages/maguscloud-utils/utils/day.ts`。

`TimeType` 取值：`'HOUR' | 'DAY' | 'MONTH' | 'YEAR' | 'QUARTER'`。

| 方法 | 行为 |
| --- | --- |
| `getDefaultDate(TimeType, singRow)` | `HOUR`：单值 `YYYY-MM-DDTHH:00:00`；范围为今天 `00:00:00`–`23:59:59`。`DAY`：单值 `YYYY-MM-DD`；范围起止为当天首尾但格式化为 `YYYY-MM-DD`（因此通常是 `[today, today]`）。`MONTH`：单值 `YYYY-MM`；范围取当前**季度**起止并格式化为 `YYYY-MM`。`YEAR`：单值为当前年；范围 `[currentYear-3, currentYear]`。`QUARTER`：单值 `YYYY-Qn`；范围 `[currentQuarter, currentQuarter]`。 |
| `getDatesBetween(date, TimeType)` | `date` 为字符串时返回 `[date]`。`HOUR`/`DAY`/`MONTH` 数组按对应单位闭区间迭代并格式化；`QUARTER` 数组按 `YYYY-Qn` 逐季度包含；`YEAR` 数组按数字年份闭区间迭代。不支持或空输入返回 `[]`。 |
| `dateToTzFormat(date, formatStr?, timeZone?)` | 在给定 dayjs 时区中格式化，默认格式 `YYYY-MM-DD HH:mm:ss`；未传时区时用本地 `dayjs(date).format`。 |
| `dateToUTC(date, timeZone?)` | 返回 dayjs UTC ISO 字符串；传入 `timeZone` 时先按该时区解释日期再转 UTC。 |

`MONTH` 范围按季度边界计算、`DAY` 范围去重后是同一天，这两点不符合直觉。用于后端查询前先确认语义；普通日期范围优先使用 `useDateConfig` 或显式 dayjs 代码。

## 加密、dayjs 与 Cookie

### `cyptoEvent`

实现：`packages/maguscloud-utils/utils/crypto.ts`。

`cyptoEvent` 导出的是**类**，不是现成实例：

```ts
import { cyptoEvent } from '@maguscloud/maguscloud-utils';
const crypto = new cyptoEvent();
const cipher = crypto.aesEncrypt('payload');
```

方法：

- `aesEncrypt(str)`：从内置密码用 PBKDF2（随机 8 字节盐、1024 次迭代、SHA-1、256 位密钥）派生密钥，用 AES-CBC/PKCS7 和随机 16 字节 IV 加密，返回 base64url 包装的 JSON 字符串，内容含 `{ ciphertext, salt }`。
- `baseEncrypt(str)` / `baseDecryptUtf8(str)`：Base64url UTF-8 工具。
- `baseDecrypt(str)`：返回 CryptoJS `WordArray`。
- `encodeBase64(str)` / `decodeBase64(str)`：浏览器 `btoa`/`atob` 封装，配合 URI 编码与 `TextEncoder`/`TextDecoder`；`decodeBase64` 捕获错误并返回 `Error` 对象。

局限：

- 该类没有对应的 `aesDecrypt` 方法。
- 默认密码硬编码在库里，只用于混淆/兼容，不是安全的密钥交换或存储方案。
- 不要用它保护凭据、token 或机密数据以抵御客户端攻击者；应使用 TLS 与服务端鉴权，真正需要客户端加密时使用 Web Crypto 并设计密钥管理。

### `dayjs`

导出的 `dayjs` 已扩展：

- `quarterOfYear`
- `utc`
- `timezone`

它会导入 `dayjs/locale/zh-cn`，并在模块导入时根据 `catchUtil.getLanguage()` 设置一次语言。若运行时会切换语言，请自行调用 `dayjs.locale(...)`。

### `Cookie`

重新导出的 `js-cookie` 对象。模板主要用它兼容 `auth_token`、`language` 和 `tenant`。已有 `catchUtil` 工具定义键语义时优先使用 `catchUtil`。

## 迁移与可靠性陷阱

1. **PUT 请求不清理空字符串。** 这保留了更新时主动清空的表单字段；若接口要求 PUT 也去除空字符串，请在发送前显式处理。
2. **字典同步 API 在缓存加载前会抛错。** `$dictFormat`、`MagusDictLabel`、`MagusDictSelect` 和手写 `getDictLabelSync` 都依赖已填充的字典缓存。应展示 loading 状态，不要吞掉失败。
3. **`apiConfig` 已处理界面错误和 401。** 除非绕过了拦截器，否则不要为同一失败再弹一次通用错误提示；但仍需处理 rejected promise 以关闭 loading 和本地回滚。
4. **`i18n.setTranslations` 按语言浅合并。** 使用自定义根命名空间，绝不要用一个小对象覆盖 `global`。
5. **`commonUtils.queryParams` 不做编码。** 只用于已安全的值，或手动编码。
6. **`validateUtils` 返回正则源字符串。** 用作 Element Plus `pattern` 前先转成 `RegExp`。
7. **`magusRouter` 会改写全局对象和 `window.onpopstate`。** Vue Router 应用中避免使用。
8. **`magusAlert` 取消时 reject。** 用 `try/catch` 包裹，不要留下未处理的 `.then`。
9. **`getDefaultDate('MONTH', false)` 使用季度边界，`DAY` 范围会返回两个相同格式化日期。** 不要仅凭枚举名推断行为。
10. **加密代码是兼容遗留逻辑。** 不要把它宣传为安全加密，也不要用于新的安全协议。
