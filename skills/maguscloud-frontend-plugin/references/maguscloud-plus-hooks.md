# MagusCloud Plus：安装、全局助手与 Hooks

目录：

- [包基线与入口](#包基线与入口)
- [注册包](#注册包)
- [全局注册与全局属性](#全局注册与全局属性)
- [导出映射与源码/声明偏差](#导出映射与源码声明偏差)
- [分页 Hooks：V1、V2、V3](#分页-hooksv1v2v3)
- [Tree、Dialog 与 Form Hooks](#treedialog-与-form-hooks)
- [Menu、Date、Message 与 Query 缓存 Hooks](#menudatemessage-与-query-缓存-hooks)
- [仅源码 Hook 与迁移注意](#仅源码-hook-与迁移注意)

## 包基线与入口

仓库基线：`@maguscloud/maguscloud-plus@2.0.6-beta7`。

- JavaScript 入口：`packages/maguscloud-plus/packages/index.ts`。
- 发布模块：`@maguscloud/maguscloud-plus`（`lib/maguscloud-plus.es.js` / `.umd.js`）。
- 样式：`@maguscloud/maguscloud-plus/lib/style.css`。
- 类型：`packages/maguscloud-plus/types/custom.d.ts`。
- Hooks：`packages/maguscloud-plus/hooks/*.ts`。
- 格式化与全局助手实现：`packages/maguscloud-plus/utils/index.ts`。

依赖较新 API 前先确认安装版本。当前生成的 Vue 3 模板锁定版本低于本仓库基线。

## 注册包

安装 Element Plus 和 MagusCloud UI 包，使用图标时还要引入图标样式：

```ts
import { createApp } from 'vue';
import ElementPlus from 'element-plus';
import zhCn from 'element-plus/es/locale/lang/zh-cn';
import magusPlus, { elConfig, i18n } from '@maguscloud/maguscloud-plus';
import { catchUtil } from '@maguscloud/maguscloud-utils';
import langData from '@/lang';

import 'element-plus/dist/index.css';
import '@maguscloud/maguscloud-icons/lib/style.css';
import '@maguscloud/maguscloud-plus/lib/style.css';

const language = catchUtil.getLanguage();
i18n.setTranslations(langData);

createApp(App)
  .use(magusPlus)
  .use(ElementPlus, { ...elConfig, locale: zhCn })
  .mount('#app');
```

实践中的顺序：

1. 引入 Element Plus CSS、MagusCloud 图标 CSS、MagusCloud Plus CSS。
2. 应用有自定义翻译时，在挂载前调用 `i18n.setTranslations(...)`。
3. 渲染平台组件前注册 `magusPlus`。
4. 把 `elConfig` 传给 Element Plus，不要重复手写 `size`/`zIndex`。

安装器会全局注册组件并挂载全局属性。按需显式命名导入也可行，依赖边界更清晰。

## 全局注册与全局属性

`app.use(magusPlus)` 注册以下组件：

- `MagusAddTemplate`、`MagusDialog`、`MagusDictLabel`、`MagusDictSelect`
- `MagusFieldManage`、`MagusSearch`、`MagusPaging`
- `MagusTree`、`MagusSelectTree`、`MagusDataOrder`、`MagusTab`
- `MagusIcon`、`MagusIconSvg`、`MagusImageCropper`、`MagusImageUpload`
- `MagusUploadFile`、`MagusUploadFileDialog`、`MagusUploadToDoc`
- `MagusValidateCode`、`MagusValidateCodeDialog`、`MagusImportCallback`
- `MagusTaskList`、`MagusLoadingDialog`
- `MagusMainLayout`、`MagusSidebarLayout`、`MagusSidebarLayoutNavbar`、`MagusSubmenu`
- `MagusDefaultSidebarLayout`、`MagusSelectedLayout`、`MagusCustomDataSelect`

同时挂载：

| 全局属性 | 运行时行为 | 典型用途 |
| --- | --- | --- |
| `resetSetItem(key, value)` | 仅当 `key === 'watchStorage'` 时真正执行：写 `sessionStorage` 并派发名为 `setItem` 的合成 `StorageEvent`；其他 key 直接返回 `true`。 | 旧版跨页面会话刷新兼容。不要当通用存储 API。 |
| `$dateFormat(path, format?)` | 柯里化表格 formatter，返回 `(row) => string`；默认格式 `YYYY-MM-DD HH:mm:ss`，支持点路径；空值返回 `''`。 | `:formatter="$dateFormat('createTime')"` |
| `$dictFormat(path, code, showType?, findType?)` | 柯里化表格 formatter；同步读取字典缓存，未命中回退原值；默认 `showType='name'`、`findType='value'`。 | `:formatter="$dictFormat('status', 'device_status')"` |
| `$numFormat(path, options?)` | 柯里化数字 formatter；默认 `{ decimal: 4, includeZeroPadding: false }`；非数字原样返回。 | `:formatter="$numFormat('value', { decimal: 2, includeZeroPadding: true })"` |
| `$magusMessage(config)` | 调用 `magusMessage.message`，默认 `duration: 1500`、`showClose: true`、`customClass: 'global-message'`。 | 旧版全局提示。新代码优先导入 `magusMessage`。 |
| `$t(key)` | 调用共享 `i18n.t(key)`。 | 模板；运行时未实现插值参数。 |

formatter 限制：

- `$dictFormat` 最终调用 `catchUtil.getDictLabelSync`；缓存为 `null` 时会抛异常。必须在 `/api/platform/initials/dict` 写入缓存后再渲染表格，或改用带加载状态的异步 formatter。
- `$dateFormat` 对点路径只改局部 `row` 变量，除路径遍历外不会改原记录；复杂单元格逻辑建议用普通 computed 列 formatter。
- `$numFormat` 使用 `commonUtils.keepTwoDecimalFull`，不是国际化或任意精度格式化。
- 不要用 `$t('key', { name })` 期待插值；类型声明写了额外参数，但运行时 `I18n.t(key)` 只接受 `key`。

## 导出映射与源码/声明偏差

当前源码入口导出：

- Hooks：`useTablePaging`、`useTablePagingV2`、`useTablePagingV3`、`useTree`、`useDateConfig`、`useMessageConfig`、`useDialog`、`useForm`、`useMenu`、`useQueryCatch`。
- 运行时助手：`i18n`、`elConfig`。
- 上述全部全局注册组件，另加 `ReTreeLine`。
- 默认导出 Vue 插件 `{ install }`。

编码时必须注意的偏差：

1. `useFileCallback`、`useSelected` 有实现和 `.d.ts`，`custom.d.ts` 也重新导出，但 `packages/maguscloud-plus/packages/index.ts` **没有运行时导出**。根路径导入可能通过类型检查而运行时为 `undefined`；包修复前不要从 `@maguscloud/maguscloud-plus` 导入。
2. `MagusAuthResource` 存在于 `packages/maguscloud-plus/packages/magusAuthResource`，但既未注册也未导出，不要列为可用组件。
3. `types/useTablePagingV3.d.ts` 误声明为 `useTablePagingV2`；运行时有 `useTablePagingV3`。发布声明消费方可能需要本地声明 shim 或修包。
4. `MagusSelectedLayout` 在当前入口被导入并全局注册，也出现在 `types/custom.d.ts` 的 `GlobalComponents` 中；但它不在运行时命名导出列表，`types/custom.d.ts` 也没有导出其组件常量声明。不要从包根命名导入；旧构建可能没有，需核对已安装 `lib` 与声明。
5. 工作区构建产物 `lib/maguscloud-plus.es.js` 还包含源码入口没有的内部导出 `useTablePagingNext`。构建产物可能过期，不要依赖未声明导出。
6. `MagusIconSvg` 仍导出并注册，但文档标注已弃用/删除，新代码不要使用。
7. `MagusUploadFileDialog` 文档标明不推荐使用且 API 可能变化；优先组合 `MagusDialog` 与 `MagusUploadFile`。

## 分页 Hooks：V1、V2、V3

按后端契约选择 Hook，不要按项目命名习惯选择。三者形似但参数和总数路径不同。

| 契约 | Hook | 默认 query | 请求页码 | 请求页大小字段 | 排序请求 | 总数来源 |
| --- | --- | --- | --- | --- | --- | --- |
| 旧版扁平 Spring 分页 | `useTablePaging` | `{ dir: '', sort: '', page: 1, limit: 20 }` | `page` 原样，从 `1` 开始 | `limit` | 独立 `sort=prop`、`dir=desc\|asc` | `res.totalElements` |
| 新版扁平分页 | `useTablePagingV2` | `{ sort: '', page: 1, size: 20 }` | `page - 1`，从 `0` 开始 | `size` | `sort='prop,desc'` 或 `'prop,asc'` | `res.totalElements` |
| 新版嵌套分页 | `useTablePagingV3` | `{ sort: '', page: 1, size: 20 }` | `page - 1`，从 `0` 开始 | `size` | `sort='prop,desc'` 或 `'prop,asc'` | `res.page.totalElements` |

`apiConfig` 还会把旧版 `response.data.page` 展平到响应顶层，实践中可能让 V2/V3 响应重叠；仍应按接口真实契约选择 Hook，不要依赖这个副作用。

### 共同返回结构

每个 Hook 接收可选 `getTableData` 回调，返回：

| 返回 | 含义 |
| --- | --- |
| `query` | `toRefs(reactive query)` 的结果；可解构 `page`、`size`/`limit`、`sort` 及可选 `dir`。 |
| `count` | `Ref<number>` 总数，初始 `0`。 |
| `tableLoading` | `Ref<boolean>`，在 `queryTableData` 期间切换。 |
| `tableData` | `Ref<TABLE_DATA>`，每次请求前清空为 `[]`。 |
| `multipleSelection` | `Ref<TABLE_DATA>`，由 `handleSelectionChange` 更新。 |
| `handleSizeChange(val)` | 重置 `page = 1`、更新页大小并调用 `getTableData`。 |
| `handleCurrentChange(val)` | 设置 `page` 并调用 `getTableData`。 |
| `sortChange({ prop, order })` | 把 Element Plus `ascending`/`descending` 转成 `asc`/`desc`，写排序字段，重置到第 1 页并调用 `getTableData`。 |
| `queryAction()` | 重置 `page = 1` 并调用 `getTableData`，用于查询/重置按钮。 |
| `handleSelectionChange(selection)` | 保存当前表格选中项。 |
| `queryTableData(api, params, method='get')` | 调用 `apiConfig[method]`，写入 `content` 和总数，处理末页回退并返回响应。 |
| `deleteFun(api, params={}, method='deletes', showLoading=false)` | 弹确认框、删除、成功提示、通过 `getTableData` 刷新；成功 resolve `true`，取消/失败 reject。 |
| `batchDeleteFun(api, params, method='deletes', showLoading=false)` | 批量删除相同行为；不会自动组装 `multipleSelection`。 |

`queryTableData` **不会**自动合并 `query` 与 `params`，调用方必须传完整对象，包含页码和页大小字段。V2/V3 会对 `params` 做 `cloneDeep` 并设置 `newParams.page = params.page - 1`；漏传 `page` 会发送 `NaN`。

当前页超过 `totalPages` 时，Hook 会用原始 1-based 参数重试一次 `page = totalPages`，避免删除最后一行后停在空表；它不会清理旧筛选条件。

`sortChange` 假设 `order` 为 `ascending` 或 `descending`。Element Plus 清除排序时传 `order = null`，Hook 会写入 `undefined` / `'prop,undefined'`；调用方应显式处理清除排序。

`deleteFun`/`batchDeleteFun` 在 `showLoading=true` 时调用 `magusMessage.loading('数据删除中，请稍后...')`，但失败分支不会调用 `magusMessage.close()`。失败时需处理遮罩，或除非成功一定覆盖失败否则不要开启 `showLoading`。

### 完整 V2 列表模式

```vue
<script setup lang="ts">
import { onMounted, reactive } from 'vue';
import { useTablePagingV2 } from '@maguscloud/maguscloud-plus';

interface DeviceRow {
  id: string;
  name: string;
  status: string;
}

const filters = reactive({ name: '' });

const {
  query: { page, size, sort },
  count,
  tableLoading,
  tableData,
  multipleSelection,
  handleSizeChange,
  handleCurrentChange,
  handleSelectionChange,
  sortChange,
  queryAction,
  queryTableData,
  deleteFun,
} = useTablePagingV2<DeviceRow[]>(() => load());

const load = () =>
  queryTableData('/api/platform/devices', {
    ...filters,
    page: page.value,
    size: size.value,
    sort: sort.value,
  });

const remove = async (row: DeviceRow) => {
  try {
    await deleteFun(`/api/platform/devices/${row.id}`, {}, 'deletes');
  } catch {
    // 取消或请求失败已由平台反馈
  }
};

onMounted(load);
</script>

<template>
  <MagusPaging
    :current-page="page"
    :page-size="size"
    :total="count"
    @size-change="handleSizeChange"
    @current-change="handleCurrentChange"
  />
</template>
```

V1（`useTablePaging`）传入 `{ page: page.value, limit: limit.value, sort: sort.value, dir: dir.value }`，并把表格排序绑定到 `sortChange`。

## Tree、Dialog 与 Form Hooks

### `useTree(getTree, nodeKey = 'entityId')`

`useTree` 是左侧树 + 右侧详情页的路由耦合助手，读取 `$route.params.entityId`，调用 `$router.push`/`replace`，并通过 `provide('getTree', getTree)` 提供给后代。

返回：

| 名称 | 行为 |
| --- | --- |
| `expandFirstNode(keys)` | 设置 `expandedKeys` 为传入 keys 或 `[]`。 |
| `magusIconClass(_node, data)` | 返回 `data.icon || 'magusdipwenjianjia1'`。 |
| `setCurrentNode(datas, routerName, routerParams?, expandedKeys?)` | 保存树数据，按路由选择 `entityId`，缺失时跳转首节点，push 路由参数，设置当前 key 并展开选中节点。 |
| `reloadTree()` | 调用 `getTree()`。 |
| `expandedKeys` | 供 `MagusTree` 的 `expandedKeys` prop 使用的 `Ref`。 |
| `nodeData` | 当前选中树记录的 `Ref`。 |
| `upDateNodeData(data)` | 手动替换 `nodeData`。 |
| `magusTreeRef` | 绑定 `<MagusTree ref="magusTreeRef">` 的 ref。 |
| `treeNoDataLink(routerName, routerParams?)` | push 路由并令 `params.entityId = 'null'`。 |

重要限制：

- 内部调用 `getCurrentInstance()` 且依赖 Vue Router，只能在组件 setup 中使用。
- 路由必须声明 `entityId` 参数，例如 `/entity/:entityId?`。
- `setCurrentNode` 查找 `nodeKey` 后内部检查 `nodeData.value.nodeId`；自定义 `nodeKey` 若没有 `nodeId` 字段，可能误判未选中并跳转 `datas[0]`。自定义节点键时自行实现选中逻辑。
- 路由 watcher 只监听 `$route.params.entityId`；切换树或只改 query 筛选不会自动重载。
- `setCurrentNode` 写路由 query 时保留已有 query 并合并 `routerParams`。
- `datas` 为空时路由变为 `entityId: 'null'`，详情 UI 必须处理该哨兵值。

### `useDialog()`

返回 `{ isShow, loading, show, cancel }`：

- `isShow`、`loading` 均为 ref，初始 `false`。
- `show()` 设 `isShow = true`。
- `cancel()` 设 `isShow = false` 并返回 `Promise<true>`；不会关闭 loading 或调用 API。

```ts
const { isShow, loading, show, cancel } = useDialog();
```

在 `MagusDialog` 上绑定 `:is-show="isShow"` 和 `@before-close="cancel"`。脚本中 `isShow` 是 ref，模板中自动解包。

### `useForm()`

返回 `{ formRef, validate }`：

- 把 `ref="formRef"` 绑定到 `el-form` / `MagusSearch`。
- 校验通过 resolve `true`，不通过 reject `false`；`formRef.value` 缺失时 reject `undefined`。
- 它包装 Element Plus 的回调式校验，必须在 `try/catch` 中 `await`；ref 缺失属于编程错误，不是用户校验失败。

### `useTree` 示例

```ts
import { onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useTree } from '@maguscloud/maguscloud-plus';

const route = useRoute();
const router = useRouter();
const {
  expandedKeys,
  magusIconClass,
  magusTreeRef,
  nodeData,
  setCurrentNode,
  treeNoDataLink,
} = useTree(() => loadTree(), 'entityId');

const loadTree = async () => {
  const rows = await apiConfig.get<Any[]>('/api/platform/org/tree');
  if (!rows.length) {
    treeNoDataLink('Org-Empty');
    return;
  }
  setCurrentNode(rows, 'Org-Detail');
};

const selectNode = (payload: AnyObject) => {
  const entityId = payload.entityId;
  router.push({ name: 'Org-Detail', params: { entityId } });
};

onMounted(loadTree);
```

用 `nodeData` 加载详情，保持 `magusTreeRef` 绑定以便 Hook 调用 `setCurrentKey`。

## Menu、Date、Message 与 Query 缓存 Hooks

### `useMenu()`

需要组件 setup/路由，因为读取 `proxy.$router`。

| 方法 | 行为 |
| --- | --- |
| `paramsToUrlQuery(params)` | key/value 都用 `encodeURIComponent` 编码，用 `&` 连接，不带前导 `?`；非对象返回 `''`。 |
| `getUrlWithParams(menu)` | 读取 `menu.extend.uri` 并 `JSON.parse(menu.extend.params)`，按需用 `?` 或 `&` 拼 query；`extend.params` JSON 非法时抛错。 |
| `findItemById(collection, nodeId)` | 按 `nodeId` 深度搜索。 |
| `routeHopAction(menu)` | `extend.window` 为真时新开 tab；`extend.uri` 是 http(s) URL 时同窗打开；否则 push Vue 路由路径。 |
| `jumpHome()` | 异步读取参数 `SYS_MAIN_TITLE_HREF`；外链新开 tab，其他值作为路由路径。 |

`menuItemType` 从 `useMenu.ts` 和 `types/useMenu.d.ts` 导出。菜单项需要 `nodeId`、`nodePid`、`text`、`leaf` 和包含 `uri`、`icon`、`window`、`params`、`appUri`、`routerUrl` 的 `extend`。

### `useDateConfig(dateFormat = 'YYYY-MM-DDTHH:mm:ss')`

返回：

- `dateFormat`：传入的格式。
- `timeFrame`：初始化为当天 `00:00:00`–`23:59:59` 的 ref（按 `dateFormat`）。
- `getShortcuts(type = 'range', custom?)`：
  - `range`：近 7 天、近 1 个月、近 3 个月，返回 `Date[]`。
  - `single`：今天、昨天、近 7 天、近 1 个月，返回 `Date`。
  - `all`：`single` 快捷项后跟 `range` 快捷项。
  - 传 `custom` 时只追加一个快捷对象，不合并进数组。
- `getCurrentTime(format?)`：格式化当前时间。
- `getCurrentPreTime(pre = 1, preType = 'month', format?)`：用 dayjs 单位相减。
- `getCurrentNextTime(pre = 1, preType = 'month', format?)`：用 dayjs 单位相加。

`types/useDateConfig.d.ts` 已过期：提到 `shortcuts` 且缺少 `getShortcuts`；按上面运行时返回使用。

### `useMessageConfig()`

返回：

- `successDefault(message?)`：调用 `magusMessage.success(message || i18n.t('global.text.success'))`。
- `warningDefault(message?)`：调用 `magusMessage.warning(message || i18n.t('global.text.error'))`。

注意 `warningDefault` 的默认文案是 `global.text.error`（“操作失败”），不是 warning 专用文案；文案不符合预期时显式传入。

### `useQueryCatch()`

用于列表页进入详情再返回时保留筛选条件。缓存键为 `queryCatch`，值按 `route.name` 存储，JSON 序列化后用 `cyptoEvent.baseEncrypt` 做 base64url 编码。

- `catchRouter(location, query)`：异步读取已有 `queryCatch`，写入 `{[currentRouteName]: encoded(query)}`，再 `router.push(location)`。
- `catchBack(location)`：深拷贝传入 route location，添加 `query.readFromCatch = true`，再 `router.replace(location)`。
- `queryCatch`：computed getter。当 `route.query.readFromCatch === 'true'` 时同步读取当前路由名条目，解密并按 JSON 解析，删除该路由条目，写回缩减后的缓存，返回数据；否则返回 `{}`。

注意：

- 当前实现是 `const catchData = catchUtil.getItemSync('queryCatch'); if (catchData[pageName]) ...`，没有空值保护。缓存不存在或已被消费时会抛错。只在实际存在条目时设置 `readFromCatch=true`；使用该 Hook 的项目最好在启动时把 `queryCatch` 初始化为 `{}`。
- `queryCatch` 是有破坏性读取副作用的 computed；恢复筛选时只读一次，不要依赖重复访问得到相同数据。
- 缓存键是 `route.name`，未命名或改名路由会丢缓存。
- 这只是使用硬编码密钥的便利混淆，不是保密存储；不要缓存 token、凭据或个人信息。

## 仅源码 Hook 与迁移注意

### `useFileCallback`

源码：`packages/maguscloud-plus/hooks/useFileCallback.ts`，未从运行时入口导出。

如果复制到插件或在包修复后导出，它提供：

- `ListCallbackDataRef`：绑定 `MagusImportCallback` 的 ref。
- `uploadData`：响应式 `{ btnName, process, loading }`，初始为翻译后的导入文案。
- `successImport(res, callback?)`：`res.data.length > 0` 时调用 `ListCallbackDataRef.value.init({ listData: res.data, title: res.message || ... })`；否则根据 `res.success` 调用 `successDefault` 或 `warningDefault`。随后重置 `uploadData` 并调用 `callback`。

源码从 `@maguscloud/maguscloud-utils` 导入 `i18n`；`types/useFileCallback.d.ts` 导入 `Ref` 并声明同样结构。

### `useSelected`

源码：`packages/maguscloud-plus/hooks/useSelected.ts`，未从运行时入口导出。

它按业务键（`selectedCert`，默认 `'id'`）管理跨页表格选择：

- `checkedData`
- `checkRow(selection, row)`：切换一条记录。
- `checkAllRow(datas)`：数据非空时全部加入；传空数组时移除当前已选表格行。
- `deleteCheckedRow(row)`：移除记录并调用 `checkedTableRef.value.toggleRowSelection(...)`。
- `checkedTableRef`
- `checkedCustomData(datas)`：在 next tick 恢复选中。

实现中保留了调试 `console.log`，且假设 table ref 有 `toggleRowSelection`。它与 `useTablePaging` 的 `multipleSelection` 契约不同，不要混用除非明确管理选择模型。

### 推荐替代方案

新插件不要隐式依赖仅源码 Hook：

1. 同页选择使用 `useTablePaging`/V2/V3 的 `multipleSelection`。
2. 跨页选择在插件内围绕业务标识和 `el-table` 的 `toggleRowSelection` 实现小型类型化 composable。
3. 若修改 monorepo 本身，应从 `packages/maguscloud-plus/packages/index.ts` 导出 `useFileCallback`、`useSelected`，确保构建产物包含，并增加回归检查；在此之前不要从包根导入。
