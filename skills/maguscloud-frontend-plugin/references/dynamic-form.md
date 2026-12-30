# 动态表单参考

目录：

- [范围与安装](#范围与安装)
- [Schema 与字段模型](#schema-与字段模型)
- [预览组件生命周期](#预览组件生命周期)
- [字段类型行为](#字段类型行为)
- [远程选项](#远程选项)
- [校验与显示规则](#校验与显示规则)
- [加密模式与文件提交](#加密模式与文件提交)
- [已知缺陷与安全接入](#已知缺陷与安全接入)
- [最小可信 Schema 示例](#最小可信-schema-示例)

## 范围与安装

仓库基线：`@maguscloud/dynamic-form@2.0.1`。

- 入口：`packages/maguscloud-dynamic-form/packages/index.ts`。
- 类型：`packages/maguscloud-dynamic-form/types/{field,remote,custom}.d.ts`。
- 主要实现：`packages/maguscloud-dynamic-form/packages/dynamicFormPreview/src/index.vue`。
- 选项辅助：`packages/maguscloud-dynamic-form/packages/useForm.ts`。
- 硬编码 DASS 加密：`packages/maguscloud-dynamic-form/packages/dynamicFormPreview/aes.ts`。

安装与注册：

```ts
import { createApp } from 'vue';
import ElementPlus from 'element-plus';
import DynamicForm from '@maguscloud/dynamic-form';
import '@maguscloud/dynamic-form/lib/style.css';
import 'element-plus/dist/index.css';

createApp(App).use(ElementPlus).use(DynamicForm).mount('#app');
```

动态表格模板里使用了 `$t`。请注册 `@maguscloud/maguscloud-plus`（它会安装 `$t`），或以其他方式提供全局翻译函数。

包导出/注册的组件：

- `DynamicFormInput`
- `DynamicFormRadio`
- `DynamicFormCheckbox`
- `DynamicFormSelect`
- `DynamicFormSwitch`
- `DynamicFormDatePicker`
- `DynamicFormTimePicker`
- `DynamicFormFileUpload`
- `DynamicFormDynamicData`
- `DynamicFormPreview`

`src/common/config/index.ts` 中的编辑器配置还列出了 `titleText`，但并没有 `DynamicFormTitleText` 组件实现、注册或入口导出。`type: "titleText"` 的字段会解析为未知组件，除非你自己补上组件，否则不要使用。

## Schema 与字段模型

`DynamicFormDataType`：

```ts
interface DynamicFormDataType {
  labelWidth: string | number;
  size: '' | 'default' | 'small' | 'large';
  dataSource: DataSourceType[];
  server: FieldListDataType[];
  channel: FieldListDataType[];
  other: FieldListDataType[];
}
```

`FieldListDataType`：

```ts
interface FieldListDataType {
  type: string;
  id: string;
  title: string;
  key: string;
  value: any;
  options: { label: string; value: string }[];
  props: AnyObject;
  cascadeRules: {
    key: string;
    symbol: string;
    value: string;
    orAnd: string;
  }[];
  desc: string;
  scope: string;
  extend: AnyObject;
  span: number;
  remote: RemoteDataType;
  rules: {
    pattern: string;
    message: string;
    required: boolean;
  };
}
```

预览支持的字段 `type`：

- `input`
- `radio`
- `checkbox`
- `select`
- `switch`
- `timePicker`
- `datePicker`
- `fileUpload`
- `dynamicData`
- `titleText`（编辑器配置里有，**未实现**）

`DataSourceType`：

```ts
interface DataSourceType {
  id: string;
  name: string;
  url: string;
  method: 'get' | 'post';
  header: { key: string; value: string }[];
  params: { key: string; value: string }[];
  body: string;
}
```

`RemoteDataType`：

```ts
interface RemoteDataType {
  isNeed: boolean;
  type: 'dataSource';
  props: { label: string; value: string };
  remoteId: string;
  remoteData: string; // JSONPath 表达式
}
```

预览组件根据 `currentId`（`'server' | 'channel' | 'other'`）选取 `dynamicFormData[currentId]`。`span` 会传给 `el-col :span`，因此每个字段都要提供 1–24 的有效值。字段的 `key` 用于 `formData`、校验 `prop` 和提交，必须同表单内唯一且编辑期间保持稳定。

## 预览组件生命周期

### 组件 Props

| Prop | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `isNeedEmptyView` | `boolean` | `true` | 所选字段列表为空时显示 `el-empty`。 |
| `encryptMode` | `'dass' \| 'cloud'` | `'dass'` | 密码字段加密兼容模式。 |

组件没有 `v-model`，只暴露两个命令式方法。

### `init({ dynamicFormData, currentId, responseData })`

- `dynamicFormData`：完整 schema 对象。
- `currentId`：渲染哪个字段列表：`server`、`channel` 或 `other`。
- `responseData`：编辑模式下的已有记录值；新增模式传 `{}` 或 `undefined`。

`init` 的流程：

1. 把 `formData` 重置为 `{}`。
2. 保存 schema 与所选字段列表。
3. 为 `rules.required` 或 `rules.pattern` 为真值的字段构建 `formRules`。
4. 初始化每个字段值：
   - `dass` 模式的加密字段：解密已有值；否则取 `item.value` 或 `''`。
   - `cloud` 模式的加密字段：存在 `responseData` 时设为共享哨兵 `defaultPassword`，否则为 `''`。
   - 其他字段：`responseData[item.key] || item.value`。

### `getFormUpLoadData()`

- 调用 Element Plus 表单校验。
- 所选 schema 中没有 `fileUpload` 字段时，resolve 一个普通对象。
- 存在任意 `fileUpload` 字段时，resolve 一个 `FormData` 对象。
- 校验失败时以 `false` reject。

典型模板用法：

```vue
<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue';
import type { DynamicFormDataType } from '@maguscloud/dynamic-form';

const previewRef = ref<InstanceType<typeof DynamicFormPreview>>();
let schema: DynamicFormDataType;

onMounted(async () => {
  schema = await apiConfig.get<DynamicFormDataType>('/api/platform/dynamicForm/config');
  await nextTick();
  previewRef.value?.init({
    dynamicFormData: schema,
    currentId: 'server',
    responseData: {},
  });
});

const save = async () => {
  if (!schema?.server.length) return;
  try {
    const payload = await previewRef.value?.getFormUpLoadData();
    await apiConfig.post('/api/platform/dynamicForm/submit', payload);
  } catch (valid) {
    // false 表示校验失败；undefined 表示 ref 尚未就绪。
  }
};
</script>

<template>
  <DynamicFormPreview ref="previewRef" :key="formKey" />
  <el-button type="primary" @click="save">保存</el-button>
</template>
```

调用 `getFormUpLoadData()` 前必须判断字段列表是否为空。实现在空表单时会先 resolve，然后继续执行 `dynamicFormRef.value.validate`，导致运行时错误。

在长生命周期页面中切换 schema 或记录时，递增 `formKey` 重新创建组件。`init()` 会重置 `formData`，但不会重置 `formRules`，旧 schema 的校验规则会残留。

## 字段类型行为

预览通过 `<component :is="'dynamic-form-' + item.type">` 渲染，并透传：

- `v-model="formData[item.key]"`；
- `v-bind="item.props"`；
- `options`、`cascadeRules`、`desc`、`extend`、`remote`、`rules`；
- `data-source="dynamicFormData.dataSource || []"`。

### `input`

- 封装 `el-input`，`item.props.type` 控制输入类型。
- 模型默认为字符串。
- 模板始终设置 `show-password`，会影响 Element Plus 的密码输入框。
- `props.isEncrypt` 或 `props.type === 'password'` 会把字段标记为加密字段。

### `radio`

- 封装 `el-radio-group`。
- 本地选项来自 `options` 或远程数据。
- 渲染 `:value="String(item.value)"`，因此即使源选项值是数字或布尔，模型也会变成字符串。严格类型要求高时需归一化比较或修改源码。

### `checkbox`

- 封装 `el-checkbox-group`。
- 模型接受数组或逗号分隔字符串（读取时拆成非空项）。
- 变更时发出数组；远程/本地选项值通过 `:value` 传入。

### `select`

- 封装 `el-select`，透传 `item.props` 与属性。
- 模型接受字符串、数字、布尔、对象或数组。
- 选项通过 `useForm` 从本地或远程数据填充。

### `switch`

- 封装 `el-switch`。
- 模型接受字符串或布尔。
- 从 attrs 读取 `active-color`/`inactive-color` 并映射为 Element Plus CSS 变量。

### `timePicker` / `datePicker`

- 封装 `el-time-picker` 与 `el-date-picker`。
- 直接透传 `item.props`，包括 `format`、`value-format`、`type` 等。
- 后端应指定一致的 `value-format`，避免提交 Date 对象。

### `fileUpload`

- 封装 `el-upload`，`auto-upload=false` 且 `action=""`。
- 模型是 `UploadUserFile[]` 列表。
- 单选会替换为最新文件，多选保留全部文件。
- 组件自身不上传；整表提交时由 `getFormUpLoadData()` 把 `file.raw` 提取进 `FormData`。

### `dynamicData`

- 可编辑的结构化行表格。
- 列定义来自 `options`，每个选项需要 `{ id, label, value }`，因为表格用 `item.id` 作为 Vue key、`item.value` 作为行属性名、`item.label` 作为列标题。
- 读取时 `modelValue` 可以是数组或逗号分隔字符串。
- 新增会追加 `{ id: timestampString, [option.value]: '' }`。
- **当前源码的删除功能是坏的**：`datas.splice(index, 1)` 之后，把被移除的行数组 `spliceData` 赋回 `myValue.value` 而不是 `datas`，结果删除后表格变成被删的那一行。依赖行删除前先修复包（改为 `myValue.value = datas`）。

## 远程选项

`packages/maguscloud-dynamic-form/packages/useForm.ts` 实现 `getOptionData`。

- 若 `remote` 不存在或 `remote.isNeed` 为 false，选项来自 `item.options`。
- 若 `remote.isNeed` 为 true：
  1. 找 `id == remote.remoteId` 的 `dataSource`。
  2. `get` 时把 `dataSource.params` 原样作为 Axios 查询参数。
  3. `post` 时把 `dataSource.body` 原样作为请求数据。
  4. 把 `dataSource.header` 原样作为 Axios 请求头。
  5. 对响应执行 `JSONPath({ path: remote.remoteData, json: response })`。
  6. 用 `item[remote.props.label]` 与 `item[remote.props.value]` 映射每一项。

重要限制：

- 编辑器保存的 `params`、`header` 是键值数组，`body` 是 JSON 字符串；辅助函数会原样传给 `apiConfig`/Axios。键值数组不是普通对象，通常得不到预期的查询参数/请求头结构；`body` 也是字符串而非对象。请在适配层先归一化每个数据源再传给 `DynamicFormPreview`，或修改 `useForm.ts` 转换：

```ts
const toObject = (rows: { key: string; value: string }[] = []) =>
  Object.fromEntries(rows.filter((row) => row.key).map((row) => [row.key, row.value]));
```

  `params`/`header` 数组转成对象，`post` 时对 `body` 执行 `JSON.parse`。
- 没有 loading 状态、错误提示、取消或过期响应保护。旧 schema 的慢请求可能覆盖新选项。
- 若 `remote` 存在但没有 `props`，解构会抛错；始终提供 `props: { label, value }`。
- 假定 `JSONPath` 结果是数组；若返回标量或 `false`，映射会失败。
- `getOptionData` 在挂载时以及 `remote/options/dataSource` 深变化时调用。每个字段各自发请求，重复的数据源不会去重。

尽可能提供归一化后的数据源；在本 monorepo 内维护时，应考虑直接修复辅助函数，而不是在每个插件里重复适配。

## 校验与显示规则

### 校验

每个字段只要 `rules.pattern` 或 `rules.required` 为真值，预览就会创建 Element Plus 规则：

```ts
{
  required,
  message,
  trigger: item.type === 'input' ? 'blur' : 'change',
  pattern: rules.pattern, // 存在时
}
```

`pattern` 按 schema 中的原样传入（通常是字符串）。不同 Element Plus/async-validator 版本对字符串和 `RegExp` 的接受程度不同。针对项目安装的 Element Plus 版本测试正则规则；若字符串不生效，在调用 `init` 前把 schema 的 pattern 归一化为 `RegExp`，或修改预览组件。

`getFormUpLoadData()` 在 resolve 前会校验所有字段，包括被 `cascadeRules` 隐藏的字段。隐藏字段若必填且无效，即使界面看不到也会阻塞提交。当前包不会自动豁免隐藏字段，因此显示规则只能视为 UI 辅助，业务校验必须在服务端或修改隐藏字段处理后完成。

### 显示规则（`cascadeRules`）

数组非空时，`isShowFormItem` 用字符串拼接构造 JavaScript 表达式：

```ts
'valueA'==='x'&&'valueB'!=='y'
```

然后调用 `eval(symbolStr)`。拼接使用：

- `item.key` 读取 `formData.value[key]`；
- `item.symbol` 作为运算符；
- `item.value` 作为字面量右侧；
- `item.orAnd` 连接相邻规则。

只有 `key` 和 `symbol` 均为真值时才求值。结果用于 `v-show`，所以隐藏字段仍然挂载并保留在 `formData` 中。

安全与正确性后果：

- **绝不能把任意终端用户编写的 JSON 传给该组件。** 控制 `key`、`symbol` 或 `value` 的攻击者可以跳出引号字符串，向 `eval` 注入 JavaScript。只能加载由可信后端/平台管理端编写并校验过的 schema。
- 即使 schema 可信，键值中的引号也会破坏表达式；反斜杠和 `'` 没有转义。
- 比较基于字符串字面量，数字/布尔/undefined 经字符串拼接后可能不符合预期。
- 不支持的运算符或空表达式会在渲染时抛错。
- 隐藏字段的值不会在提交时清空或排除，服务端不能信任隐藏值，必须强制业务校验。

若插件必须接受用户自定义的表单定义，请用基于白名单的解释器（允许的键、运算符、类型化值）替换求值逻辑，不要调用 `eval`。

## 加密模式与文件提交

### 密码/加密字段判定

满足以下条件即视为加密字段：

```ts
item.props?.isEncrypt ||
(item.props?.type === 'password' && item.props?.isEncrypt == undefined)
```

因此 `type: 'password'` 默认加密，而 `type: 'password', isEncrypt: false` 可显式关闭；任何 `props.isEncrypt: true` 的字段无论类型都会加密。

### `dass` 模式（默认）

- 使用 `packages/maguscloud-dynamic-form/packages/dynamicFormPreview/aes.ts`。
- 固定 AES-CBC 密钥和 IV 被编译进包（两者均为 `0f90023fc9ae101e`）。
- `init` 时解密已有加密值，在表单模型中以明文编辑。
- 提交时在返回的对象/FormData 中重新加密。
- 这属于遗留兼容而非安全加密：密钥在客户端 bundle 中公开，固定 IV 也会削弱安全性。

### `cloud` 模式

- 使用 `@maguscloud/maguscloud-utils` 的 `new cyptoEvent().aesEncrypt(value)`。
- `init` 时只要存在**任意** `responseData` 对象，所有加密字段都会被设为共享哨兵 `defaultPassword`（`YzRGdkxwNGg4dkJFQHlCNA==`），而不是解密后的旧值。用户保持不动即可保留原密码，或输入新值替换。
- 提交普通对象时会移除未改动的哨兵字段。
- FormData 分支**不会**移除哨兵，而是把哨兵字符串加密后提交。该问题修复前不要把 `encryptMode="cloud"` 与文件字段混用。

哨兵和固定/内置密钥都只能当作兼容行为，不能作为安全 API 暴露，也不能复用于新协议。

### 普通对象与 FormData

所选 schema 中任意位置存在 `fileUpload` 字段时，`getFormUpLoadData()` 返回 `FormData`：

- 文件字段把每个选中的 `file.raw` 以字段 key 追加。
- 文件字段没有选中文件时，`else` 分支会把空数组字符串化后追加（例如 key=`[]`）或追加 `undefined`；若后端不接受，发送前清理这些字段。
- 对象值会 `JSON.stringify`。
- 加密字段在 FormData 分支中直接从原始 `formData` 加密，绕过 `datas` 的哨兵移除逻辑。
- 其他值直接追加（数字/布尔转成字符串）。
- 不显式设置 `Content-Type`；传入 FormData 时由 Axios/浏览器设置 multipart 边界。

没有文件字段时返回普通对象：

- 使用 `formData` 的深拷贝；
- 移除未改动的 cloud 模式哨兵密码；
- 把非空加密值替换为密文。

## 已知缺陷与安全接入

| 缺陷 / 风险 | 源码实际行为 | 必须的处理 |
| --- | --- | --- |
| 不可信 schema 导致 RCE | `cascadeRules` 拼接后传入 `eval` | 只接受可信后端 schema，或替换求值器。 |
| 隐藏字段仍保留 | 仅用 `v-show`，`formData` 保留隐藏键 | 不要依赖显示规则做安全控制；服务端过滤/校验或修复包。 |
| 初始化丢失假值 | `(responseData[key]) \|\| item.value` | `0`、`false`、`''` 会回退到默认值。改为 nullish/undefined 判断或预归一化响应。 |
| 重新 init 后规则残留 | `formRules.value` 从未重置 | 用 `:key` 重建组件，或修复 `init` 重置规则。 |
| 空 schema 崩溃 | `getFormUpLoadData` resolve 后仍调用 `dynamicFormRef.value.validate` | 调用前拦截空字段列表，或修复返回值逻辑。 |
| 动态数据删除错误 | 把被删的 `spliceData` 赋回模型 | 修复为赋回剩余 `datas` 后再使用。 |
| 远程数据源结构不匹配 | 键值数组和 body 字符串原样传给 Axios | 传入 schema 前归一化 `params/header/body`。 |
| cloud 哨兵进入 FormData | 只有对象分支移除哨兵 | 修复前不要在文件上传场景使用 cloud 模式。 |
| 空文件字段噪声 | 空文件数组可能向 FormData 追加 `[]`/`undefined` | 移除空文件键或修复分支。 |
| 全局密码哨兵 | 只要存在 responseData，所有 cloud 加密字段都设为 `defaultPassword` | 视为遗留编辑占位符，分别测试新增与编辑。 |
| 固定加密密钥/IV | DASS 使用硬编码密钥与 IV | 不要把其当安全方案；敏感数据使用服务端加密与密钥管理。 |

如果你是在修包而非只消费（建议在本仓库内修复），请补充聚焦测试：假值初始化、重新 init 的规则、动态数据删除、隐藏且必填字段、缺失字段、未选文件的 FormData，以及两种加密模式。仓库目前没有配置自动化测试框架，需说明人工验证了什么。

## 最小可信 Schema 示例

```ts
const schema: DynamicFormDataType = {
  labelWidth: 120,
  size: 'small',
  dataSource: [],
  server: [
    {
      type: 'input',
      id: 'name',
      title: '设备名称',
      key: 'name',
      value: '',
      options: [],
      props: { placeholder: '请输入设备名称' },
      cascadeRules: [],
      desc: '',
      scope: '',
      extend: {},
      span: 12,
      remote: {
        isNeed: false,
        type: 'dataSource',
        props: { label: 'label', value: 'value' },
        remoteId: '',
        remoteData: '',
      },
      rules: { required: true, message: '请输入设备名称', pattern: '' },
    },
    {
      type: 'select',
      id: 'status',
      title: '状态',
      key: 'status',
      value: '',
      options: [
        { label: '启用', value: 'enabled' },
        { label: '停用', value: 'disabled' },
      ],
      props: { clearable: true },
      cascadeRules: [],
      desc: '',
      scope: '',
      extend: {},
      span: 12,
      remote: {
        isNeed: false,
        type: 'dataSource',
        props: { label: 'label', value: 'value' },
        remoteId: '',
        remoteData: '',
      },
      rules: { required: false, message: '', pattern: '' },
    },
  ],
  channel: [],
  other: [],
};
```

从接口加载此类 schema 前，应在服务端校验：key 唯一、仅支持的类型、`span` 在 1–24、允许的规则运算符、安全字符串以及预期的数据源结构。即使 schema 输入可信，也要记住客户端校验和显示规则只是 UX 辅助；授权、必填、隐藏字段策略和加密必须在服务端强制执行。
