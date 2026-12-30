# MagusCloud Plus 组件参考

目录：

- [范围与基线](#范围与基线)
- [展示、弹窗与字典组件](#展示弹窗与字典组件)
- [搜索、分页与字段管理](#搜索分页与字段管理)
- [树、树选择、排序与标签页](#树树选择排序与标签页)
- [上传、裁剪、导入与校验组件](#上传裁剪导入与校验组件)
- [布局、侧边栏、任务与选择组件](#布局侧边栏任务与选择组件)
- [跨组件约定](#跨组件约定)

## 范围与基线

基线：`@maguscloud/maguscloud-plus@2.0.6-beta7`（Vue 3 + Element Plus）。

始终引入包样式：

```ts
import '@maguscloud/maguscloud-plus/lib/style.css';
```

组件内部使用的图标需要 `@maguscloud/maguscloud-icons/lib/style.css`。

本参考记录 Vue 3 包。Vue 2 CLI 模板使用外部包 `@maguscloud/maguscloud-ui`，不在本仓库；不要假设 prop 对等或 Vue 3 Hook 在 Vue 2 可用。

组件入口文件位于 `packages/maguscloud-plus/packages/magus*/`。根 `types/custom.d.ts` 大多声明为 `DefineComponent<AnyObject>`，没有强 prop 提示；TypeScript 无法发现错误时查源码。

## 展示、弹窗与字典组件

### `MagusAddTemplate`

全高新增/编辑页框架，含固定标题栏、可滚动主区域和底部操作栏。

| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `title` | `string` | `''` | 仅当 `title` 插槽不存在时使用。 |

插槽：`title`（标题旁）、`header`（头部右侧）、`main`（主内容）、`footer`（底部操作栏）。

```vue
<MagusAddTemplate title="编辑装置">
  <template #header><el-button @click="back">返回</el-button></template>
  <template #main><el-form ref="formRef">...</el-form></template>
  <template #footer>
    <el-button type="primary" :loading="saving" @click="save">保存</el-button>
  </template>
</MagusAddTemplate>
```

组件使用绝对定位和 `height: 100%`，父容器必须有确定高度。它是页面内容框架，不是 qiankun 宿主壳；不要随意嵌套到另一个全高布局中。

### `MagusDialog`

封装 `el-dialog`。

| Prop | 类型 | 默认值 |
| --- | --- | --- |
| `width` | `string` | `'30%'` |
| `isShow` | `boolean` | `false` |
| `title` | `string` | `''` |

插槽：`dialogContent`（包在 `el-scrollbar max-height="70vh"` 内）、`dialogBtn`（底部按钮区）。

包装层固定行为：

- `append-to-body` 为 `false`，遮罩限制在当前层叠上下文。
- 点击遮罩和按 Escape 不会关闭。
- 开启 `draggable`。
- 其他 attrs/listeners 转发给 `el-dialog`，`@close`、`@closed`、`top`、`show-close` 仍可用。

组件没有自定义事件。使用 `:before-close` 或 `@close` 并更新自己的 `isShow` ref。

```vue
<MagusDialog :is-show="isShow" title="选择装置" width="560px" @close="cancel">
  <template #dialogContent>...</template>
  <template #dialogBtn>
    <el-button @click="cancel">取消</el-button>
    <el-button type="primary" @click="submit">确定</el-button>
  </template>
</MagusDialog>
```

由于 `append-to-body=false`，放在有 `transform`、`overflow: hidden` 或低层叠上下文的祖先内可能被裁剪/遮挡。弹窗尽量放在页面根附近，或调整 `z-index`/布局。

### `MagusLoadingDialog`

| Prop | 类型 | 默认值 |
| --- | --- | --- |
| `isShow` | `boolean` | `false` |
| `message` | `string` | `''` |

通过 `MagusDialog` 实现，设置 `show-close=false`、`top="20%"`、`width="30%"`。没有内置关闭按钮，操作完成后父组件必须设 `isShow=false`。普通阻塞 API 操作优先用 `v-loading` 或 `magusMessage.loading()`/`close()`。

### `MagusIcon`

| Prop | 类型 | 默认值 |
| --- | --- | --- |
| `icon` | `string` | `''` |
| `color` | `string` | `'#333'` |
| `size` | `number \| string` | `'16'` |

渲染 `<i class="magusdip-iconfont" :class="icon">`。类名必须来自 `@maguscloud/maguscloud-icons`，见 [icons-locale-types.md](icons-locale-types.md)。其他 attrs/listeners 转发给 `<i>`。

```vue
<MagusIcon icon="magusdipwenjianjia1" :size="16" color="#409eff" />
```

`MagusIconSvg` 仍导出/注册但文档标注弃用/删除，新代码不要使用。

### `MagusDictLabel`

异步读取平台字典缓存显示字典项名称。

| Prop | 类型 | 必填 | 默认值 |
| --- | --- | --- | --- |
| `code` | `string` | 是 | — |
| `value` | `string`（运行时比较宽松） | 是 | — |
| `showType` | `string`（`'name'` 或其他字段） | 否 | `'name'` |
| `findType` | `string`（`'value'` 或其他字段） | 否 | `'value'` |

调用 `catchUtil.getDictLabel(code, value, showType, findType)` 并监听四个 prop。缓存为空时不会请求字典，`getDictLabel` 会 reject/无结果直到 `/api/platform/initials/dict` 写入缓存。

```vue
<MagusDictLabel code="device_status" :value="row.status" />
```

若 `value` 为数字，`.vue` prop 声明为 `String`；转成字符串或让接口返回字符串可避免 Vue prop 警告。底层查找用宽松相等（`==`），`1` 可匹配 `'1'`，但仍会有警告。

### `MagusDictSelect`

基于字典的 `el-select`。

| Prop | 类型 | 必填 |
| --- | --- | --- |
| `modelValue` / `v-model` | `string \| number \| boolean` | 是 |
| `code` | `string` | 是 |

- 发出 `update:modelValue`。
- 通过 `catchUtil.getDictionaryBycode(code)` 加载选项，`code` 变化时重载。
- 选项 `name` 映为 label，`value` 映为 value。
- 其他属性/监听转发给 `el-select`，可用 `multiple`、`clearable`、`filterable`、`disabled` 等。多选时运行时传数组，尽管声明为标量。

```vue
<MagusDictSelect v-model="form.status" code="device_status" clearable />
```

### `MagusCustomDataSelect`

不发请求的通用对象列表选择器。

| Prop | 类型 | 必填 | 默认值 |
| --- | --- | --- | --- |
| `modelValue` / `v-model` | `string \| boolean \| number \| array` | 是 | — |
| `data` | `array` | 是 | — |
| `options` | `{ label: string; value: string }` | 否 | `{ label: 'name', value: 'id' }` |

按 `row[options.value]` / `row[options.label]` 映射，其他 attrs 转发给 `el-select`。发出 `update:modelValue`。

## 搜索、分页与字段管理

### `MagusSearch`

平台风格搜索区，包含主表单和可展开的次表单。

| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `defaultOpen` | `boolean` | `false` | 更多区域初始展开状态。 |
| `defultModel` | `object` | `{}` | 拼写错误是 API 的一部分；传给主 `el-form` 的 `:model`。 |
| `defaultRules` | `FormRules` | `{}` | 主表单规则。 |
| `moreModel` | `object` | `{}` | 次表单 model。 |
| `moreRules` | `FormRules` | `{}` | 次表单规则。 |
| `onlySearchCondition` | `boolean` | `false` | 当前模板未使用。 |

插槽：

- `form`：主表单项目。
- `buttons`：主表单右侧操作按钮。
- `moreForm`：次表单项目；存在时才显示展开/收起按钮。

`label-width`、`inline`、`size` 等 attrs 会转发给两个 `el-form`；`label-width` 也控制主表单容器默认 `100px` 宽度。

事件：`searchFormStatus(open: boolean)`，切换更多区域时触发。

暴露方法：

- `defaultValidate()`：校验通过 resolve `true`，校验失败或 ref 不存在 reject `false` / `undefined`。
- `defaultResetForm()`：Element Plus `resetFields()`。
- `moreValidate()`：次表单相同校验契约。
- `moreResetForm()`：次表单 `resetFields()`。

```vue
<script setup lang="ts">
import { reactive, ref } from 'vue';
import type { FormRules } from 'element-plus';

const query = reactive({ name: '', status: '' });
const more = reactive({ beginTime: '' });
const rules: FormRules = { name: [{ max: 50, message: '最多 50 字', trigger: 'blur' }] };
const searchRef = ref<InstanceType<typeof MagusSearch>>();

const search = async () => {
  const valid = await (searchRef.value?.moreValidate() ?? Promise.reject());
  if (valid) {
    // 合并 query + more 并从第一页重载
  }
};
</script>

<template>
  <MagusSearch ref="searchRef" :defult-model="query" :default-rules="rules" :more-model="more">
    <template #form>
      <el-form-item label="名称" prop="name">
        <el-input v-model="query.name" />
      </el-form-item>
    </template>
    <template #buttons>
      <el-button type="primary" @click="search">查询</el-button>
    </template>
    <template #moreForm>
      <el-form-item label="开始时间" prop="beginTime">
        <el-date-picker v-model="more.beginTime" />
      </el-form-item>
    </template>
  </MagusSearch>
</template>
```

陷阱：

- 只有 `defaultOpen` 控制初始展开，挂载后没有受控 prop；需要同步父状态时监听 `searchFormStatus`。
- `onlySearchCondition` 当前无效果。
- 两个表单收到相同 `$attrs`，避免只适合单个表单的属性。
- 重置只清空 Element Plus 字段和校验状态，不会发请求。

### `MagusPaging`

封装 `el-pagination`，并前置本地化统计文案。

| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `customPageSizes` | `number[]` | `[20, 50, 100, 200, 500]` | 实际绑定 `:page-sizes`。 |
| `pagerNum` | `number` | `5` | 绑定 `:pager-count`。 |
| `layout` | `string` | `'sizes, prev, pager, next, jumper'` | Element Plus layout。 |
| `isShowTip` | `boolean` | `true` | 显示“共 ... 条记录，每页 ... 条，当前 ... 页”。 |
| `pageSizes` | `array` | `[10, 20, 30, 40]` | 已声明但模板未使用，不要用。 |

其他属性/监听转发给 `el-pagination`：`current-page`、`page-size`、`total`、`background`、`@size-change`、`@current-change`。统计文案从 `$attrs` 读取 `total`、`page-size`、`current-page`，按 kebab-case 传参。

```vue
<MagusPaging
  :current-page="page"
  :page-size="size"
  :total="count"
  @size-change="handleSizeChange"
  @current-change="handleCurrentChange"
/>
```

不要传 `page-sizes`，用 `customPageSizes`。`total`/`page-size` 非数字时统计文案当前页分母为空。

### `MagusFieldManage`

表格列显隐开关弹出按钮，并把可见列 prop 持久化到平台动态表头 API。

| Prop | 类型 | 默认值 |
| --- | --- | --- |
| `modelValue` / `v-model` | `DyformTableType[]` | `[]` |
| `tableId` | `string` | `''`；回退 `$route.name` |

`DyformTableType` 字段：`label`、`prop`、`minWidth`、`isShow`、`showOverflowTooltip`、`render`、`formatterType`、`formatter`、`sortable`、`fixed`、`width`、`align`。

行为：

- 只为 `label` 为真的项渲染复选框。
- 初始请求 `GET /api/platform/dynamicHeaders?headerId=<id>`；`contents` 是以分号分隔的可见 `prop`，并修改各列的 `isShow`。
- 保存时收集可见 `prop` 用 `;` 拼接，POST `{ headerId, contents }` 到 `/api/platform/dynamicHeaders`，然后关闭。
- 没有勾选任何列时 `save()` 直接返回，不发请求也不提示。
- `checkAll` 切换所有项的 `isShow`。
- 它直接修改 `modelValue` 数组里的对象；传本地可变响应式数组，不要传冻结/只读对象。

`tableId` 很重要：依赖 `$route.name` 在路由重命名或复用时失效，应传稳定标识。

## 树、树选择、排序与标签页

### `MagusTree`

入口使用 `packages/maguscloud-plus/packages/magusTree/src/tree.vue`（不是 `_index.vue`）。封装 `el-tree`，增加搜索栏、展开/收起全部、刷新、编辑操作和树线。

Prop（源码实际默认值）：

| Prop | 类型 | 默认值 |
| --- | --- | --- |
| `data` | `array` | `[]` |
| `isEdit` | `boolean` | `true` |
| `isNeedReload` | `boolean` | `true` |
| `icon` | `string` | `''` |
| `iconSpin` | `boolean` | `true` |
| `iconList` | `string[]` | `[]` |
| `magusIconClass` | `(node, data, list) => string` | 层级：`list[level-1]`，否则 `list[0]`，否则 `data.icon`，否则非叶子文件夹图标/叶子空 |
| `magusIconStyle` | 函数（也声明 object 但按函数调用） | `() => ({ color: '#aecafd' })` |
| `magusTextStyle` | 函数（也声明 object 但按函数调用） | `() => ({})` |
| `nodeIsNeedAdd` | `boolean \| (node, data) => boolean` | `false` |
| `nodeIsNeedEdit` | `boolean \| (node, data) => boolean` | `true` |
| `nodeIsNeedDelete` | `boolean \| (node, data) => boolean` | `true` |
| `isNeedSearch` | `boolean` | `true` |
| `highlight` | `boolean` | `true` |
| `nodeKey` | `string` | `'nodeId'` |
| `isNeedExpand` | `boolean` | `true` |
| `expandAll` | `boolean` | `false`（兼容别名） |
| `defaultExpandAll` | `boolean` | `false` |
| `expandedKeys` | `string[]` | `[]`（兼容别名） |
| `defaultExpandedKeys` | `string[]` | `[]` |
| `showLine` | `boolean` | `true` |
| `showLabelLine` | `boolean` | `false` |
| `props` | object | `{ children: 'children', label: 'text', disabled: 'disabled' }` |
| `matchCase` | `boolean` | `true` |
| `filterPlaceeHolder` | `string` | i18n `global.tip.node_search_placeholder` |

注意拼写：`filterPlaceeHolder` 双 `e`；`magusIconClass` 接收 `node`、`data`、`iconList`。

其他 `el-tree` attrs 通过 `v-bind="$attrs"` 转发。

事件：

- `reloadTree({})`：点击刷新图标，同时清空过滤文本。
- `nodeClick({ ...data, node })`。
- `addNode({ ...data, node })`、`editNode({ ...data, node })`、`deleteNode({ ...data, node })`。
- `nodeDblClick(node)`：接收 Element Plus tree node。

插槽：

- `treeButton`：搜索/刷新旁按钮。
- `treeFooter`：固定底部区域。
- `customButton`：props `{ data, node }`，与行内编辑操作一起渲染。
- `empty`：空态。
- 默认插槽：props `{ node, data, treeMore }`。提供后会替换整行内置内容。源码**没有**命名 `treeMore` 插槽；文档示例 `#treeMore` 已过期。使用 `#default="{ node, data, treeMore }"` 或直接渲染 `data`。

暴露方法：

- `goFilterText(value)`
- `setCurrentKey(key)`（内部延迟 100ms；无 key 时复用上次点击 key）
- `setCheckedKeys(keys)`
- `getCheckedNodes(leafOnly = false, includeHalfChecked = false)`

过滤直接比较 `props.label`；节点 label 缺失/undefined 时 `indexOf`/`toLowerCase` 可能抛错。规范化树数据或把 `props.label` 指向字符串字段。

### `MagusSelectTree`

封装 `el-tree-select`，固定 `check-strictly`、`highlight-current=true`、`node-key=defaultProps.value`。

| Prop | 类型 | 必填 | 默认值 |
| --- | --- | --- | --- |
| `modelValue` / `v-model` | `string \| number \| boolean` | 是 | — |
| `options` | `array` | 否 | `[]` |
| `defaultProps` | `{ value; label; children }` | 否 | `{ value: 'entityId', label: 'text', children: 'children' }` |
| `magusIconClass` | 返回图标类的函数 | 否 | 返回 `'magusdipwenjianjia'` |
| `magusIconStyle` | 返回样式对象的函数 | 否 | 返回 `{ color: '#FFCF5C' }` |

发出 `update:modelValue`（computed model 和 `@change` 两处）。其他属性转发给 `el-tree-select`。

显示注意：自定义节点模板直接渲染 `data.text`，不是 `data[defaultProps.label]`。要么用 `text` 作为标签字段，要么改包内渲染。`magusIconClass`/`magusIconStyle` 实际必须是函数。

### `MagusDataOrder`

可拖拽 `el-tree`，用于列表或树排序。

| Prop | 类型 | 默认值 |
| --- | --- | --- |
| `modelValue` / `v-model` | `array` | `[]` |
| `type` | `'LIST' \| 'TREE'` | `'LIST'` |
| `nodeKey` | `string` | `'entityId'` |
| `defaultProps` | object | `{ children: 'children', label: 'text' }` |

暴露方法 `getPostData()`：

1. 深拷贝 `modelValue`。
2. 递归把每项 `id` 替换为 `item[nodeKey]`。
3. 删除除 `id`、`children` 外的所有自有属性。
4. 返回 `{ id, children }[]` 用于提交。

源码缺陷/限制：

- 模板硬编码 `node-key="id"`，尽管 prop 叫 `nodeKey`；数据行应有稳定 `id` 才能可靠拖拽，即使 `getPostData()` 读取 `nodeKey`。
- `getPostData()` 会破坏返回字段结构，只在后端需要 id/children 时使用；它不发出 `update:modelValue`；拖拽会直接修改传入的树数据对象。
- `LIST` 模式禁止拖入节点内部；`TREE` 模式允许所有 drop 类型。

### `MagusTab`

标签条 + 左侧标题区域。

| Prop | 类型 | 默认值 |
| --- | --- | --- |
| `tabData` | `TabType[]` | `[]` |
| `span` | `number` | `12` |

`TabType`：`{ path: string; text: string; sonPath: string[] }`。

插槽：`tabName`、`tabButton`（标题旁）、`tabRight`（标签列表左侧）。

事件：点击标签发出 `goPath(tab: TabType)`；组件不自行导航，由父组件决定路由。

激活态通过 `$route.path` 与 `tab.path`/`sonPath` 的子串匹配计算；`sonPath` 逻辑较宽松，多个标签共享子串时可能不准确，必要时在父组件自行处理或确保路径唯一。

## 上传、裁剪、导入与校验组件

### `MagusImageCropper`

封装 `vue-cropper` 的弹窗。

| Prop | 类型 | 源码默认值 |
| --- | --- | --- |
| `isShow` | `boolean` | `false` |
| `fixedNumber` | `number[]` | `[1, 1]` |
| `fixed` | `boolean` | `false` |
| `outputSize` | `number` | `1` |
| `outputType` | `string` | `'png'` |
| `info` | `boolean` | `true` |
| `canScale` | `boolean` | `true` |
| `autoCrop` | `boolean` | `true` |
| `autoCropWidth` | `number` | `100` |
| `autoCropHeight` | `number` | `100` |
| `full` | `boolean` | `false` |
| `fixedBox` | `boolean` | `false` |
| `canMove` | `boolean` | `false` |
| `canMoveBox` | `boolean` | `true` |
| `original` | `boolean` | `false` |
| `centerBox` | `boolean` | `false` |
| `high` | `boolean` | `true` |
| `infoTrue` | `boolean` | `false` |
| `maxImgSize` | `number` | `3000` |
| `enlarge` | `number` | `1` |
| `mode` | `string` | `'300px 300px'` |

文档列出的多个默认值与源码不同（如 `outputType`、`autoCrop`、`canMove`、`maxImgSize`、`mode`），以上以源码为准。

事件：

- `confirm(file: File)`：裁剪后的 blob 包装成 `File`；文件名当前硬编码为 `avatar.png`，即使 `outputType` 不同。
- `cancel()`。
- `imgLoad(result)`。

暴露方法：`setImage(urlOrDataUrl)`。

它只是弹窗，不上传；父组件管理 `isShow` 并发送确认文件。

### `MagusImageUpload`

文件选择 + 裁剪 + 预览，返回裁剪后的 `File` 和 base64 预览，**不会上传到服务器**。

| Prop | 类型 | 默认值 |
| --- | --- | --- |
| `modelValue` / `v-model` | `string \| ArrayBuffer \| null` | `''` |
| `uploadName` | `string` | i18n `global.table.upload` |
| `uploadTip` | `string` | i18n `global.tip.image_upload_tip` |
| 上述所有裁剪 props | 相同行为 | 相同默认值 |

事件：

- `update:modelValue`：裁剪后的 base64 data URL；删除后为 `''`。
- `change(file: File | null)`：确认裁剪后的文件；删除时为 `null`。

行为：

- 只接受 `.jpg`、`.jpeg`、`.png`（不区分大小写扩展名检查）。
- 用 `FileReader` 读取图片，打开裁剪，再 `readAsDataURL(file)` 生成预览。
- 远程值通过 `commonUtils.getImage(value)` 显示；base64 原样透传，其他值当作文档中心文件 ID/相对路径。
- 删除会同时清空 model 和文件回调。

持久化时需要监听 `@change`，通过自己的 API 上传 `File`，保存返回的文件 ID/数据。

### `MagusUploadFile`

基于 `el-upload` 和 `apiConfig` 的可配置上传封装。

| Prop | 类型 | 默认值 |
| --- | --- | --- |
| `modelValue` / `v-model` | `UploadUserFile[]` | `[]` |
| `uploadLoading` / `v-model:upload-loading` | `boolean` | `false` |
| `accept` | `string`（逗号分隔 MIME） | `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` |
| `action` | `string` | `''` |
| `chooseFileTitle` | `string` | `''` |
| `uploadTip` | `string` | `''` |
| `isNeedMultiple` | `boolean` | `false` |
| `methods` | `'get' \| 'post' \| 'put' \| 'deletes'` | `'put'` |
| `size` | `number`（MB） | `5` |
| `formDataValue` | `object` | `{}` |
| `formDataFileName` | `string` | `'file'` |
| `isNeedTip` | `boolean` | `false` |
| `expirationTime` | `number`（ms） | `300000` |
| `autoUpload` | `boolean` | `false` |

事件：`update:modelValue`、`update:uploadLoading`、`changeFileList(files)`、`handleProcess(progressEvent)`、`handleSuccess(response)`、`handleError(error)`。

暴露方法：`submit()`。它创建新的 `FormData`，追加 `formDataFileName` 和 `formDataValue`，然后调用 Element Plus 提交。

行为与陷阱：

- `beforeFileUpload` 把 `file.type` 与逗号分隔 MIME 精确比较，不识别 `.xlsx` 这类扩展名。
- 大小比较是严格 `< size` MB；正好等于限制的文件会以“不能超过”被拒绝。
- 单文件模式只保留最新选择并发出 `changeFileList`；多选模式当前选择时不同步父级 `modelValue` 也不发出 `changeFileList`，不要依赖多选 `v-model`，需要时先验证/修复。
- 上传成功会提示成功、清空 Element Plus 文件、发出 `handleSuccess`、结束 loading；删除只发 `changeFileList`，不会显式重写 `modelValue`。
- `autoUpload=true` 时选择后立即 `submit()`；默认 `false` 由保存按钮调用 `uploadRef.value?.submit()`。
- `methods` 通过 `apiConfig` 发送；`put` + `FormData` 会保留空字段，因为 `apiConfig` 只对非 PUT 清空字符串。`get` 发送 `FormData` 没有意义。

### `MagusUploadToDoc`

上传文件到平台文档中心，并渲染带预览、下载、删除操作的文件表。

| Prop | 类型 | 默认值 |
| --- | --- | --- |
| `modelValue` / `v-model` | `DocFileDataType[]` | `[]` |
| `uploadLoading` / `v-model:upload-loading` | `boolean` | `false` |
| `accept` | MIME 字符串 | xlsx MIME |
| `chooseFileTitle` | `string` | `''` |
| `uploadTip` | `string` | `''` |
| `isNeedMultiple` | `boolean` | `false` |
| `size` | `number`（MB） | `5` |
| `formDataValue` | `object` | `{}` |
| `formDataFileName` | `string` | `'file'` |
| `isNeedTip` | `boolean` | `false` |
| `expirationTime` | `number`（ms） | `300000` |
| `autoUpload` | `boolean` | `true` |
| `appCode` | `string` | `'platform'` |
| `isNeedProcess` | `boolean` | `true` |

`DocFileDataType`：`{ id: string; fileName: string; fileType: string; fileSize: string }`。

事件与 `MagusUploadFile` 相同（`update:modelValue`、`update:uploadLoading`、`changeFileList`、`handleProcess`、`handleSuccess`、`handleError`）；`handleProcess` 发出百分比数字。暴露方法 `submit()`。

接口：

- 上传：`POST /api/docCenter/upload`，`FormData`（默认 key `file`，含 `formDataValue` 和 `appCode`）。
- 预览 URL：`GET /api/docCenter/files/previewUrl/:id`，然后 `window.open(url)`。
- 下载：`GET /api/docCenter/files/download/:id`，通过 `apiConfig.download`。
- 删除：`DELETE /api/docCenter/files/:id`，成功提示并从本地列表移除。

重要行为：

- 上传后把响应体直接当文件 `id`，push `{ fileName, fileType, fileSize, id }` 到 `modelValue`。确认后端响应契约或适配后再生产使用。
- 它直接修改 `modelValue` getter 得到的数组（push/splice）；父组件必须传可变响应式数组。
- 用 `commonUtils.keepTwoDecimalFull(file.size / 1024 / 1024) + 'MB'` 显示大小。
- 渲染 `magusdipchakan1`、`magusdipxiazai`、`magusdipshanchu` 图标，并使用 `doccenter.preview` / `doccenter.down_load`。共享语言包当前没有 `doccenter` 分组，需在插件语言包补充，否则 tooltip 显示原始 key。
- 与 `MagusUploadFile` 一样，多选 change 处理不完整，`accept` 需 MIME。
- `drag` 等 `$attrs` 转发给 `el-upload`；带 `drag` 时按钮替换为拖拽区。

### `MagusUploadFileDialog`

围绕 `MagusUploadFile` 的便捷弹窗。

| Prop | 类型 | 默认值 |
| --- | --- | --- |
| `isShow` | `boolean` | `false` |
| `title` | `string` | `''`（回退 i18n `global.importExcel`） |
| `width` | `string` | `'50%'` |

事件：取消、保存失败或上传成功时发出 `cancel(false)`。插槽：默认插槽插入到上传组件下方。其他 attrs 转发给 `MagusUploadFile`。

包文档明确不推荐使用（API 可能变化）；优先组合 `MagusDialog` 与 `MagusUploadFile`。

### `MagusImportCallback`

在弹窗中显示可滚动的导入错误/警告列表。

- 无 props。
- 无事件。
- 暴露方法：`init({ listData: string[]; title: string })`。

```vue
<MagusImportCallback ref="callbackRef" />
```

```ts
callbackRef.value?.init({ listData: errors, title: '3 条数据导入失败' });
```

弹窗标题为传入 `title`，每个字符串渲染一行，确认按钮关闭并清空。

### `MagusValidateCode`

纯前端 Canvas 验证码。

| Prop | 类型 | 默认值 |
| --- | --- | --- |
| `modelValue` / `v-model` | `string` | `''` |
| `codeLen` | `number` | `4` |
| `bgColor` | `string` | `'#BFEFFF'` |
| `colors` | `string[]` | `['red', 'yellow', 'blue', 'green', 'pink', 'black']` |
| `width` | `number` | `140` |
| `height` | `number` | `40` |
| `fontSize` | `number` | `20` |

发出大写验证码的 `update:modelValue`；点击 Canvas 重新生成。暴露方法 `draw()`。

这只是浏览器端视觉混淆，验证码存在于 DOM/model 中可被绕过，绝不能用于登录、支付或特权操作的安全控制。这些流程使用服务端签发并校验的验证码。

### `MagusValidateCodeDialog`

| Prop | 类型 | 默认值 |
| --- | --- | --- |
| `isShow` | `boolean` | `false` |
| `title` | `string` | `''` |
| `width` | `string` | `'30%'` |
| `tip` | `string` | `''` |

事件：

- 取消或比较成功后发出 `cancel(false)`（同时重绘并清空输入）。
- 输入匹配生成码（不区分大小写）后发出 `compare({})`。

同样是纯前端校验；`isShow` 由父组件管理，组件不会修改它。

## 布局、侧边栏、任务与选择组件

### `MagusMainLayout`

标准内容页框架，含可选左面板、标签条、搜索区、按钮区、主内容和分页底栏。

| Prop | 类型 | 默认值 |
| --- | --- | --- |
| `leftWidth` | `string` | `'300px'` |
| `isShowLayoutTab` | `boolean` | `true` |
| `isShowLayoutTree` | `boolean` | `true` |
| `isShowLayoutSearch` | `boolean` | `true` |
| `isShowMainButton` | `boolean` | `true` |
| `isShowMainPagebar` | `boolean` | `true` |

插槽：`layoutLeft`、`layoutTab`、`layoutSearch`、`mainButton`、`layoutMain`、`mainPagebar`。

- 父容器必须提供确定高度。
- 左面板有内置开合手柄。
- `layoutMain` 在主内容 flex 区域内部绝对定位；子节点使用 `height: 100%` 或显式内部滚动。
- 即使没有提供 `layoutLeft`，右侧宽度仍按 `leftWidth` 计算；省略左槽时检查视觉对齐。

### `MagusSidebarLayout`

全屏独立侧边栏外壳，含头部、菜单和内容插槽。用于独立/管理壳，**不用于**宿主已渲染导航的 qiankun 嵌入页面。

| Prop | 类型 | 默认值 |
| --- | --- | --- |
| `headerInfo` | object | `{}`（传给 `MagusSidebarLayoutNavbar`） |
| `footerInfo` | object | `{}`（已声明，模板当前不渲染） |
| `badgeValue` | `(menuItem) => number` | `() => ({})` |
| `isShowFooter` | `boolean` | `true` |

插槽：默认（内容）、`headerOther`（转发给 navbar）。

读取 `$route.meta.showBreadcrumb` 和 `$route.meta.noPadding` 计算 padding；`provide('getActiveMenu', getActiveMenu)`；使用固定 `100%` 视口定位。

`headerInfo` 通常包含 `menuList`、`imgUrl`、`logoText`、`userLogo`、`username`、`otherMenu` 等。`badgeValue` 应为每个叶子菜单返回数字的函数。

### `MagusSidebarLayoutNavbar`

| Prop | 类型 | 默认值 |
| --- | --- | --- |
| `imgUrl` | `string` | `''` |
| `logoText` | `string` | `''` |
| `badgeValue` | `(menuItem) => number` | 返回 `0` |
| `userLogo` | `string` | `''` |
| `username` | `string` | `''` |
| `menuList` | 菜单树数组 | `[]` |
| `otherMenu` | `{ name; icon?; iconColor?; iconSize?; handle? }[]` | `[]` |
| `activeMenu` | 菜单项对象 | `{}` |

插槽：`headerOther`。菜单点击调用 `useMenu().routeHopAction`，存在注入时调用 `getActiveMenu()`。下拉项调用各自的 `handle(itemWithoutHandle)`。

### `MagusSubmenu`

侧边栏 navbar 使用的递归 Element Plus 子菜单。

| Prop | 类型 | 默认值 |
| --- | --- | --- |
| `menu` | 菜单树数组 | `[]` |
| `index` | `string` | `''` |
| `title` | `string` | `''` |
| `icon` | `string` | `''` |
| `isCollapse` | `boolean` | `false` |

### `MagusDefaultSidebarLayout`

Vue 3 CLI 模板生成的独立子应用外壳，提供 logo/用户侧边栏、菜单、可选面包屑、router-view 内容和可选页脚。

| Prop | 类型 | 默认值 |
| --- | --- | --- |
| `showBreadcrumb` | `boolean` | `true` |
| `sysInfo` | object | `{}` |
| `userInfo` | object | `{}` |
| `topMenu` | object | `{}` |
| `currentMenu` | object | `{}` |
| `menuInfo` | array | `[]` |
| `breadcrumbList` | `string[]` | `[]` |
| `appLoading` | `boolean` | `false` |
| `unRead` | `number \| string` | `0` |

说明：

- 面包屑 prop 是 `breadcrumbList`，**不是** `breadcrumbData`。dashboard 本地布局使用 `breadcrumbData`，不要把该 prop 复制过来。
- 仅当 `sysInfo.showBeian !== false`、`sysInfo.copyright`、`sysInfo.icp` 都存在时显示页脚，链接到 `sysInfo.icpUrl`。
- 侧边栏 logo 使用 `sysInfo.showLogo`、`sysInfo.logo` 或 `sysInfo.title1`；用户头像使用 `userInfo.avatar` / `userInfo.username`。
- 退出调用 `POST /api/authCenter/logout`，然后 `catchUtil.logout(false, false)`。
- 依赖模板的 CSS 变量（`--el-layout-*`）和布局 SCSS。
- `qiankunWindow.__POWERED_BY_QIANKUN__` 为真时不要渲染；宿主拥有导航/页面外壳。

### `MagusSelectedLayout`

选择页使用的“主区域 + 已选列表”双栏布局。

| Prop | 类型 | 默认值 |
| --- | --- | --- |
| `selectedSpan` | `number` | `8` |

插槽：

- 默认：左侧/主内容，span 为 `24 - selectedSpan`。
- `selectedTitle`：右侧标题，默认 `$t('global.action.select')`。
- `selected`：右侧内容。

模板使用 UnoCSS 工具类（`h-full`、`w-full`、`bg-white`、任意值工具类）；项目需配置 UnoCSS 匹配工具类或提供等价 CSS。父级需要高度。

```vue
<MagusSelectedLayout :selected-span="8">
  <template #selectedTitle>已选设备</template>
  <template #selected>...</template>
  <el-table ... />
</MagusSelectedLayout>
```

### `MagusTaskList`

展示共享 `mlinkData` 缓存中的 HTTP 202 长任务。

| Prop | 类型 | 默认值 |
| --- | --- | --- |
| `isShow` | `boolean` | `false` |
| `width` | `string` | `'70%'` |

事件：`cancel(false)`。

暴露方法：`init()`。重新加载 `mlinkData`，然后对未完成任务（`item.code !== 200`）通过 `apiConfig.get(item.url, {}, { 'Mlink-URL': item.MlinkUrl })` 重新请求。

202 流程由 `apiConfig` + `@ice/stark-data` 驱动：HTTP 202 把 `{ taskId, title, msg, progress, code, timer }` 写入 `mlinkData`，每 3 秒调用 `/api/platform/asyncTask/status`，并发送 `changeTaskList`。`MagusTaskList` 读取这些条目显示进度/消息。

- 父组件负责切换 `isShow=true/false`，组件不提供打开入口。
- 取消时清除 `code !== 200` 任务的 timer。
- 任务行使用 `taskId`、`title`、`progress`、`msg`。
- dashboard 模板自带本地 `taskList` 组件，不要假设使用包内组件。

## 跨组件约定

- **字典组件依赖缓存字典**：渲染 `MagusDictLabel`、`MagusDictSelect` 或使用 `$dictFormat` 的表格前，先把 `/api/platform/initials/dict` 写入 `DICT_INFO`。同步格式化器在缓存为 `null` 时抛异常；异步工具/组件在缓存填充前 reject 或显示空白。
- **分页与搜索是布局/控制器助手**：它们不负责取数，需配合 `useTablePaging*` 并传完整参数。
- **上传组件 `accept` 精确比较 MIME**：传 `application/pdf`、图片 MIME、xlsx MIME 或空字符串，不要传 `.pdf`。
- **图片上传不会上传，文档上传会上传**：这是源码设计差异，UI 必须明确。
- **独立布局必须放在 qiankun 守卫之后**：嵌入页面只渲染业务内容。
- **前端验证码不是安全控制**：安全决策使用服务端校验。
- **以当前源码优先于文档**：`docs/` 在多个默认值和插槽上已过期（`MagusImageCropper`、`MagusTree`、`MagusPaging`、`MagusSearch`）。
