# 端到端实现配方

目录：

- [复制前先确认](#复制前先确认)
- [常用页面模式与骨架](#常用页面模式与骨架)
- [Vue 3 qiankun 列表页](#vue-3-qiankun-列表页)
- [详情跳转与筛选条件恢复](#详情跳转与筛选条件恢复)
- [图片裁剪后自行上传](#图片裁剪后自行上传)
- [文件上传与文档中心](#文件上传与文档中心)
- [可信动态表单接入](#可信动态表单接入)
- [独立运行与嵌入的布局边界](#独立运行与嵌入的布局边界)
- [宿主状态、事件与卸载清理](#宿主状态事件与卸载清理)
- [Dashboard 与 uni-app 模式](#dashboard-与-uni-app-模式)
- [应避免的模式](#应避免的模式)

## 复制前先确认

以下配方基于仓库基线（`maguscloud-plus@2.0.6-beta7`、`maguscloud-utils@1.0.34-beta7`）。生成项目可能锁定旧版本，尤其是 Vue 3 模板的 `maguscloud-plus@2.0.5` 和 `maguscloud-utils@1.0.33`。使用较新 API 前，先确认项目已安装版本和入口导出。示例中的接口路径、响应结构需替换成真实后端契约。

细节按领域阅读对应参考，不要把所有内容都塞进配方：

- 组件 props、slots 与源码缺陷：[maguscloud-plus-components.md](maguscloud-plus-components.md)
- 分页 Hook 与插件助手：[maguscloud-plus-hooks.md](maguscloud-plus-hooks.md)
- HTTP、缓存、字典与工具：[maguscloud-utils.md](maguscloud-utils.md)
- 动态表单生命周期与缺陷：[dynamic-form.md](dynamic-form.md)
- 图标、国际化与全局类型：[icons-locale-types.md](icons-locale-types.md)
- 模板配置与宿主契约：[platform-project.md](platform-project.md)

## 常用页面模式与骨架

先按任务选模式，再展开对应骨架。五种模式的职责与平台能力对应关系见 [architecture-and-usage.md](architecture-and-usage.md)。

| 模式 | 组合 | 适用场景 |
| --- | --- | --- |
| 分页查询 | `MagusMainLayout` + `MagusSearch` + `el-table` + `MagusPaging` + `useTablePaging*` | 后端分页的标准列表页 |
| 无分页查询 | `MagusMainLayout` + `MagusSearch` + `el-table` | 小数据量、固定列表或一次返回全部数据 |
| 左侧树 + 列表 | `MagusMainLayout`（`layoutLeft` + `layoutTab` + `layoutMain`）+ `MagusTree` + `MagusTab` + `useTree` + `router-view` | 组织/设备/区域树，右侧展示选中节点内容 |
| 新增/编辑 | `MagusAddTemplate` + `el-form` + `useForm` + `useMessageConfig` | 整页表单与固定底部操作栏 |
| 弹窗表单 | `MagusDialog` + `el-form` + `useDialog` + `useForm` | 字段较少的快速新增、编辑、确认或选择 |

### 标准分页列表页

下面给出与平台标准内容页一致的外层骨架；查询参数、排序、删除、列显隐等完整逻辑见下一节 [Vue 3 qiankun 列表页](#vue-3-qiankun-列表页)。

```vue
<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useTablePagingV2 } from '@maguscloud/maguscloud-plus';

interface DeviceRow {
  id: string;
  name: string;
  status: string;
}

interface SearchExpose {
  defaultValidate(): Promise<boolean>;
  defaultResetForm(): void;
}

const router = useRouter();
const filters = reactive({ name: '' });
const searchRef = ref<SearchExpose>();

const {
  query: { page, size },
  count,
  tableLoading,
  tableData,
  handleSizeChange,
  handleCurrentChange,
  queryAction,
  queryTableData,
} = useTablePagingV2<DeviceRow[]>(() => load());

async function load() {
  return queryTableData('/api/platform/devices', {
    name: filters.name,
    page: page.value,
    size: size.value,
  });
}

const search = async () => {
  if (!searchRef.value) return;
  try {
    await searchRef.value.defaultValidate();
  } catch {
    return;
  }
  queryAction();
};

const reset = () => {
  searchRef.value?.defaultResetForm();
  queryAction();
};

const openCreate = () => router.push({ name: 'DeviceCreate' });

onMounted(load);
</script>

<template>
  <MagusMainLayout>
    <template #layoutSearch>
      <MagusSearch ref="searchRef" :defult-model="filters">
        <template #form>
          <el-form-item label="名称" prop="name">
            <el-input v-model="filters.name" clearable />
          </el-form-item>
        </template>
        <template #buttons>
          <el-button type="primary" @click="search">查询</el-button>
          <el-button @click="reset">重置</el-button>
        </template>
      </MagusSearch>
    </template>

    <template #mainButton>
      <el-button type="primary" @click="openCreate">新增</el-button>
    </template>

    <template #layoutMain>
      <el-table v-loading="tableLoading" :data="tableData" height="100%">
        <el-table-column prop="name" label="名称" min-width="180" show-overflow-tooltip />
        <el-table-column prop="status" label="状态" width="120">
          <template #default="{ row }">
            <MagusDictLabel code="device_status" :value="String(row.status)" />
          </template>
        </el-table-column>
      </el-table>
    </template>

    <template #mainPagebar>
      <MagusPaging
        :current-page="page"
        :page-size="size"
        :total="count"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </template>
  </MagusMainLayout>
</template>
```

要点：

- `MagusMainLayout` 必须有确定高度；`layoutMain` 内部用 `height="100%"` 或显式内部滚动。
- `MagusSearch` 的 `defultModel` 拼写是运行时 API；查询前同时校验主表单和展开表单（见下一节）。
- 分页 Hook 按后端契约选择 V1/V2/V3；本例假设 V2（`page/size`、请求 `page - 1`、`totalElements`）。
- `MagusDictLabel` 依赖已经加载的字典缓存，页面挂载前要保证 `/api/platform/initials/dict` 已完成或加加载守卫。

### 左侧树 + 列表页

```vue
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useTree } from '@maguscloud/maguscloud-plus';
import { apiConfig } from '@maguscloud/maguscloud-utils';

interface OrgNode {
  entityId: string;
  nodeId?: string;
  text: string;
  icon?: string;
  children?: OrgNode[];
}

const route = useRoute();
const router = useRouter();
const treeData = ref<OrgNode[]>([]);
const tabData = [{ path: '/org', text: '组织信息', sonPath: [] }];

const {
  expandedKeys,
  magusIconClass,
  magusTreeRef,
  nodeData,
  setCurrentNode,
  treeNoDataLink,
} = useTree(() => loadTree(), 'entityId');

async function loadTree() {
  const rows = await apiConfig.get<OrgNode[]>('/api/platform/org/tree');
  treeData.value = rows;
  if (!rows.length) {
    treeNoDataLink('Org-Empty');
    return;
  }
  setCurrentNode(rows, 'Org-Detail');
}

const clickNode = (payload: OrgNode) => {
  router.push({ name: 'Org-Detail', params: { entityId: payload.entityId } });
};

const goPath = (tab: { path: string }) => router.push(tab.path);

onMounted(loadTree);
</script>

<template>
  <MagusMainLayout>
    <template #layoutLeft>
      <MagusTree
        ref="magusTreeRef"
        :data="treeData"
        node-key="entityId"
        :expanded-keys="expandedKeys"
        :magus-icon-class="magusIconClass"
        :is-edit="false"
        @node-click="clickNode"
        @reload-tree="loadTree"
      />
    </template>

    <template #layoutTab>
      <MagusTab :tab-data="tabData" @go-path="goPath" />
    </template>

    <template #layoutMain>
      <router-view v-if="route.params.entityId && route.params.entityId !== 'null'" :node-data="nodeData" />
      <el-empty v-else description="请选择左侧节点" />
    </template>
  </MagusMainLayout>
</template>
```

路由需要声明 `entityId` 参数，例如父路由 `/org/:entityId?`，详情子路由 `name: 'Org-Detail'`。要点：

- Vue 3 的 `MagusTree` 点击事件是 `@node-click`，不是 Vue 2 的 `@click-node`；数据 prop 是 `:data`，不是 `:tree-data`。
- `useTree` 读取 `$route.params.entityId`，通过 `setCurrentNode` 选中首节点并跳转；切换树数据或只改 query 不会自动重载。
- 自定义 `nodeKey` 时仍要提供 `nodeId`，否则 `useTree` 的选中判断可能异常；保持默认 `entityId`/`nodeId` 最稳妥。
- 空树时 `treeNoDataLink` 需要目标路由存在；否则改为本地渲染空态，不要跳到不存在的路由。

### 新增/编辑页

```vue
<script setup lang="ts">
import { reactive } from 'vue';
import { useRouter } from 'vue-router';
import { useForm, useMessageConfig } from '@maguscloud/maguscloud-plus';
import { apiConfig } from '@maguscloud/maguscloud-utils';

const router = useRouter();
const { formRef, validate } = useForm();
const { successDefault } = useMessageConfig();
const form = reactive({ name: '', code: '' });

const save = async () => {
  try {
    await validate();
  } catch {
    return;
  }
  try {
    await apiConfig.post('/api/platform/devices', form);
    successDefault('保存成功');
    router.back();
  } catch {
    return;
  }
};
</script>

<template>
  <MagusAddTemplate title="新增设备">
    <template #header>
      <el-button @click="router.back()">返回</el-button>
    </template>

    <template #main>
      <el-form ref="formRef" :model="form" label-width="100px">
        <el-form-item
          label="名称"
          prop="name"
          :rules="[{ required: true, message: '请输入名称', trigger: 'blur' }]"
        >
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item label="编码" prop="code">
          <el-input v-model="form.code" />
        </el-form-item>
      </el-form>
    </template>

    <template #footer>
      <el-button @click="router.back()">取消</el-button>
      <el-button type="primary" @click="save">保存</el-button>
    </template>
  </MagusAddTemplate>
</template>
```

要点：

- `MagusAddTemplate` 使用绝对定位和 `height: 100%`，父容器必须有确定高度。
- `formRef` 绑定到 `el-form`；`validate()` 通过 resolve `true`、校验失败 reject `false`，必须 `try/catch`。
- 编辑页在 `onMounted` 读取路由参数并按接口回填，提交前再校验；保存成功后按项目路由习惯返回列表或详情。
- `apiConfig` 拦截器已经负责失败提示；业务层 `catch` 主要用于中止后续流程，不要重复弹出同一个错误。

### 弹窗表单

```vue
<script setup lang="ts">
import { reactive } from 'vue';
import { useDialog, useForm, useMessageConfig } from '@maguscloud/maguscloud-plus';
import { apiConfig } from '@maguscloud/maguscloud-utils';

const emit = defineEmits<{ saved: [] }>();
const { isShow, loading, show, cancel } = useDialog();
const { formRef, validate } = useForm();
const { successDefault } = useMessageConfig();
const form = reactive({ name: '' });

const open = (row?: { name?: string }) => {
  form.name = row?.name ?? '';
  show();
};

const submit = async () => {
  try {
    await validate();
  } catch {
    return;
  }
  loading.value = true;
  try {
    await apiConfig.post('/api/platform/devices', form);
    successDefault('保存成功');
    await cancel();
    emit('saved');
  } finally {
    loading.value = false;
  }
};

defineExpose({ open });
</script>

<template>
  <MagusDialog :is-show="isShow" title="新增设备" width="520px" :before-close="cancel">
    <template #dialogContent>
      <el-form ref="formRef" :model="form" label-width="80px">
        <el-form-item
          label="名称"
          prop="name"
          :rules="[{ required: true, message: '请输入名称', trigger: 'blur' }]"
        >
          <el-input v-model="form.name" />
        </el-form-item>
      </el-form>
    </template>

    <template #dialogBtn>
      <el-button @click="cancel">取消</el-button>
      <el-button type="primary" :loading="loading" @click="submit">确定</el-button>
    </template>
  </MagusDialog>
</template>
```

要点：

- `MagusDialog` 用 `is-show` 控制显示，没有 `v-model:visible`；关闭时更新自己的 `isShow`，可用 `:before-close="cancel"` 或 `@close`。
- 弹窗 `append-to-body=false`，放在有 `transform`、`overflow: hidden` 或低层叠上下文的祖先内可能被裁剪；尽量放在页面根附近。
- 点击遮罩和 Escape 不会关闭弹窗；提交期间用 `loading` 防止重复点击，`finally` 中复位。

## Vue 3 qiankun 列表页

该模式组合 `MagusSearch`、`MagusFieldManage`、`useTablePagingV2`、`MagusPaging` 和 `MagusDictLabel`。分页 Hook 按后端契约选择，而不是按名称猜测：本示例假设扁平 Spring 分页，请求页码从 0 开始（内部把 `page` 转为 `page - 1`），页大小为 `size`，总数为 `res.totalElements`。V1/V3 只需按 [maguscloud-plus-hooks.md](maguscloud-plus-hooks.md) 替换 Hook 和请求字段。

```vue
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import type { DyformTableType } from '@maguscloud/maguscloud-plus';
import { useTablePagingV2 } from '@maguscloud/maguscloud-plus';

interface DeviceRow {
  id: string;
  name: string;
  status: string;
  createTime: string;
}

interface SearchExpose {
  defaultValidate(): Promise<boolean>;
  moreValidate(): Promise<boolean>;
  defaultResetForm(): void;
  moreResetForm(): void;
}

const filters = reactive({ name: '', status: '' });
const more = reactive<{ beginTime?: string }>({ beginTime: '' });
const searchRef = ref<SearchExpose>();

const columns = reactive<DyformTableType[]>([
  { label: '设备名称', prop: 'name', minWidth: '180', isShow: true, showOverflowTooltip: true },
  { label: '状态', prop: 'status', width: '120', isShow: true },
  { label: '创建时间', prop: 'createTime', width: '180', isShow: true },
]);
const visibleColumns = computed(() =>
  columns.filter((column) => column.isShow && column.label && column.prop),
);

const {
  query: { page, size, sort },
  count,
  tableLoading,
  tableData,
  handleSizeChange,
  handleCurrentChange,
  handleSelectionChange,
  sortChange,
  queryAction,
  queryTableData,
  deleteFun,
} = useTablePagingV2<DeviceRow[]>(() => fetchPage());

async function fetchPage() {
  return queryTableData('/api/platform/devices', {
    name: filters.name,
    status: filters.status,
    beginTime: more.beginTime,
    page: page.value,
    size: size.value,
    sort: sort.value,
  });
}

const search = async () => {
  const form = searchRef.value;
  if (!form) return;
  try {
    await form.defaultValidate();
    await form.moreValidate();
  } catch {
    return;
  }
  queryAction();
};

const reset = () => {
  searchRef.value?.defaultResetForm();
  searchRef.value?.moreResetForm();
  queryAction();
};

const onSortChange = (event: { prop: string; order: 'ascending' | 'descending' | null }) => {
  if (!event.order) {
    sort.value = '';
    queryAction();
    return;
  }
  sortChange(event);
};

const remove = async (row: DeviceRow) => {
  try {
    await deleteFun(`/api/platform/devices/${row.id}`, {}, 'deletes');
  } catch {
    return;
  }
};

const cellValue = (row: DeviceRow, prop?: string) =>
  prop ? String(row[prop as keyof DeviceRow] ?? '') : '';

onMounted(fetchPage);
</script>

<template>
  <MagusSearch ref="searchRef" :defult-model="filters" :more-model="more">
    <template #form>
      <el-form-item label="名称" prop="name">
        <el-input v-model="filters.name" clearable />
      </el-form-item>
    </template>
    <template #buttons>
      <el-button type="primary" @click="search">查询</el-button>
      <el-button @click="reset">重置</el-button>
    </template>
    <template #moreForm>
      <el-form-item label="开始时间" prop="beginTime">
        <el-date-picker v-model="more.beginTime" type="datetime" value-format="YYYY-MM-DDTHH:mm:ss" />
      </el-form-item>
    </template>
  </MagusSearch>

  <div class="table-toolbar">
    <MagusFieldManage v-model="columns" table-id="device-list" />
  </div>

  <el-table
    v-loading="tableLoading"
    :data="tableData"
    @selection-change="handleSelectionChange"
    @sort-change="onSortChange"
  >
    <el-table-column type="selection" width="48" />
    <el-table-column
      v-for="column in visibleColumns"
      :key="column.prop"
      :prop="column.prop"
      :label="column.label"
      :min-width="column.minWidth"
      :width="column.width"
      :sortable="column.sortable"
      :show-overflow-tooltip="column.showOverflowTooltip"
    >
      <template #default="{ row }">
        <MagusDictLabel
          v-if="column.prop === 'status'"
          code="device_status"
          :value="String(row.status)"
        />
        <span v-else>{{ cellValue(row, column.prop) }}</span>
      </template>
    </el-table-column>
    <el-table-column label="操作" width="100">
      <template #default="{ row }">
        <el-button link type="danger" @click="remove(row)">删除</el-button>
      </template>
    </el-table-column>
  </el-table>

  <MagusPaging
    :current-page="page"
    :page-size="size"
    :total="count"
    @size-change="handleSizeChange"
    @current-change="handleCurrentChange"
  />
</template>
```

关键原因：

- `queryTableData` 不会把 `filters` 自动合并进 `params`；`fetchPage` 必须显式发送全部参数，包括 `page` 和 `size`。V2 内部把 `page` 减一，漏传 `page` 会发送 `NaN`。
- `sortChange` 假设 `order` 非空。Element Plus 清除排序会传 `null`，因此用 `onSortChange` 显式清空 `sort` 并回到第一页，避免发送 `prop,undefined`。
- `MagusDictLabel` 和 `$dictFormat` 读取字典缓存，不负责请求。`/api/platform/initials/dict` 写入 `DICT_INFO` 前不要渲染表格，或增加加载守卫。
- `MagusSearch` 的 prop 拼写是 `defultModel`，这是运行时 API 的一部分。查询前应校验主表单和展开表单。
- `MagusFieldManage` 会直接修改列数组；传本地可变响应式数组和稳定 `tableId`。依赖 `$route.name` 在路由改名后会失效。
- `deleteFun` 自带确认和成功提示；`showLoading` 保持 `false`，因为其失败分支不会关闭 loading 弹窗。
- 批量删除时 `batchDeleteFun` 不会自动从 `multipleSelection` 组装 ID 参数，调用方需自行组装。

## 详情跳转与筛选条件恢复

`useQueryCatch` 按 `route.name` 保存筛选条件，序列化后写入同步缓存键 `queryCatch`；列表路由带上 `query.readFromCatch === 'true'` 时恢复。源码有两个风险点：

1. `queryCatch` 直接读取 `getItemSync('queryCatch')[pageName]`，没有 null 判断。
2. computed getter 会删除缓存条目，因此初始化时只读一次。

在应用启动时初始化缓存键，避免直达 `readFromCatch=true` URL 时崩溃：

```ts
import { catchUtil } from '@maguscloud/maguscloud-utils';

if (catchUtil.getItemSync('queryCatch') == null) {
  catchUtil.setItemSync('queryCatch', {});
}
```

列表页在首次加载数据前恢复：

```ts
import { useQueryCatch } from '@maguscloud/maguscloud-plus';

const LIST_ROUTE = 'DeviceList';
const { queryCatch, catchRouter } = useQueryCatch();

const restored = { ...(queryCatch.value as Record<string, unknown>) };
if (typeof restored.name === 'string') filters.name = restored.name;
if (typeof restored.status === 'string') filters.status = restored.status;
if (typeof restored.beginTime === 'string') more.beginTime = restored.beginTime;
if (typeof restored.page === 'number') page.value = restored.page;
if (typeof restored.size === 'number') size.value = restored.size;

const openDetail = (row: DeviceRow) =>
  catchRouter(
    { name: 'DeviceDetail', params: { id: row.id } },
    { ...filters, ...more, page: page.value, size: size.value },
  );
```

mount 时调用 `fetchPage()`，不要调用 `queryAction()`；后者会强制 `page = 1`，丢失恢复的页码。详情页仅在缓存条目存在时通过 `catchBack` 返回：

```ts
import { useRouter } from 'vue-router';
import { useQueryCatch } from '@maguscloud/maguscloud-plus';
import { catchUtil } from '@maguscloud/maguscloud-utils';

const router = useRouter();
const { catchBack } = useQueryCatch();

const backToList = () => {
  const cache = catchUtil.getItemSync('queryCatch') as Record<string, string> | null;
  if (cache && cache[LIST_ROUTE]) {
    catchBack({ name: LIST_ROUTE });
  } else {
    router.push({ name: LIST_ROUTE });
  }
};
```

`catchBack` 会替换当前路由并带上 `query.readFromCatch=true`，列表页 computed getter 消费后删除缓存。不要把该标记暴露为可收藏 URL，也不要把 token、凭据或个人信息放入 `queryCatch`；其混淆密钥编译在客户端代码中。

## 图片裁剪后自行上传

`MagusImageUpload` 只负责选择、裁剪并返回 `File` 与 base64 预览，不会调用上传接口。父组件保存持久化文件 ID，并自行上传返回的文件：

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { apiConfig, magusMessage } from '@maguscloud/maguscloud-utils';

const avatarId = ref('');
const savedAvatarId = ref('');
const uploading = ref(false);

const uploadAvatar = async (file: File | null) => {
  if (!file) {
    avatarId.value = '';
    return;
  }
  if (!['image/jpeg', 'image/png'].includes(file.type) || file.size > 2 * 1024 * 1024) {
    magusMessage.warning('仅支持 2MB 以内的 JPG/PNG 图片');
    avatarId.value = savedAvatarId.value;
    return;
  }
  uploading.value = true;
  try {
    const form = new FormData();
    form.append('file', file);
    const response = await apiConfig.post<string | { id: string }>('/api/docCenter/upload', form);
    const fileId = typeof response === 'string' ? response : response.id;
    if (!fileId) throw new Error('upload response did not contain a file id');
    avatarId.value = fileId;
    savedAvatarId.value = fileId;
  } catch {
    avatarId.value = savedAvatarId.value;
  } finally {
    uploading.value = false;
  }
};
</script>

<template>
  <div v-loading="uploading">
    <MagusImageUpload
      v-model="avatarId"
      :fixed-number="[1, 1]"
      :fixed="true"
      output-type="png"
      @change="uploadAvatar"
    />
  </div>
</template>
```

加载已有记录时同时设置 `savedAvatarId`。组件只检查 `.jpg`/`.jpeg`/`.png` 扩展名，没有大小限制；父组件和服务端都要校验 MIME 与大小。裁剪结果文件名当前固定为 `avatar.png`，即使 `outputType` 不同也一样，因此不要通过文件名推断格式。上传失败时恢复为上次保存的 ID 或重新加载记录。

## 文件上传与文档中心

### 上传到普通业务接口

`MagusUploadFile` 封装 `el-upload`，通过 `apiConfig` 提交。`accept` 做精确 MIME 字符串比较，不认扩展名；大小限制是严格小于配置的 MB 值。单文件模式示例：

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { magusMessage } from '@maguscloud/maguscloud-utils';

const uploading = ref(false);
const uploadRef = ref<{ submit(): void }>();

const onUploaded = (response: unknown) => {
  magusMessage.success('导入成功');
  void response;
};
</script>

<template>
  <MagusUploadFile
    ref="uploadRef"
    v-model:upload-loading="uploading"
    accept="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    action="/api/platform/devices/import"
    methods="post"
    form-data-file-name="file"
    :form-data-value="{ source: 'device-list' }"
    :auto-upload="false"
    :size="5"
    @handle-success="onUploaded"
  />
  <el-button type="primary" :loading="uploading" @click="uploadRef?.submit()">上传</el-button>
</template>
```

调用 `submit()` 会创建新的 `FormData` 并附加 `formDataValue`。不要手动设置 multipart 的 `Content-Type`，浏览器需要自动带 boundary。多选模式下当前组件对 `v-model` / `changeFileList` 的同步不完整，依赖多文件列表前需验证已安装源码或自行修复。`MagusUploadFileDialog` 文档标明 API 可能变化，自定义弹窗请组合 `MagusDialog` + `MagusUploadFile`。

### 上传到文档中心

`MagusUploadToDoc` 会 POST 到 `/api/docCenter/upload`，渲染预览/下载/删除操作，并假定上传响应体直接就是文件 ID。生产使用前必须核对目标后端响应格式：

```vue
<script setup lang="ts">
import { ref } from 'vue';
import type { DocFileDataType } from '@maguscloud/maguscloud-plus';

const files = ref<DocFileDataType[]>([]);
</script>

<template>
  <MagusUploadToDoc
    v-model="files"
    app-code="deviceCenter"
    accept="application/pdf,image/png"
    :auto-upload="true"
  />
</template>
```

组件使用 `doccenter.preview` 和 `doccenter.down_load` 文案，但共享语言包没有 `doccenter` 分组。应在所有可激活语言键中补充（`zh_CN`、`zh`、`'zh-CN'`、`en` 等），并使用独立的顶级命名空间，避免浅合并覆盖 `global`：

```ts
import { i18n } from '@maguscloud/maguscloud-plus';

const doccenter = { preview: '预览', down_load: '下载' };
i18n.setTranslations({
  zh_CN: { doccenter },
  zh: { doccenter },
  'zh-CN': { doccenter },
  en: { doccenter: { preview: 'Preview', down_load: 'Download' } },
});
```

预览请求 `GET /api/docCenter/files/previewUrl/:id`，下载通过 `apiConfig.download` 请求 `/api/docCenter/files/download/:id`，删除请求 `DELETE /api/docCenter/files/:id`。`v-model` 必须保持可变响应式数组。由于 `window.open` 与 blob 行为依赖浏览器，必须用真实鉴权地址验证预览和下载。

## 可信动态表单接入

`@maguscloud/dynamic-form` 只能接收后端平台编写并校验过的 schema。其 `cascadeRules` 使用 `eval`，任意用户编写的 JSON 可在宿主页面执行脚本；包内还包含历史加密材料，不能当作安全的客户端密钥存储。

```vue
<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue';
import type { DynamicFormDataType } from '@maguscloud/dynamic-form';
import { apiConfig } from '@maguscloud/maguscloud-utils';
import { DynamicFormPreview } from '@maguscloud/dynamic-form';

type FormSection = 'server' | 'channel' | 'other';

const previewRef = ref<{
  init(options: {
    dynamicFormData: DynamicFormDataType;
    currentId: FormSection;
    responseData?: Record<string, unknown>;
  }): void;
  getFormUpLoadData(): Promise<Record<string, unknown> | FormData>;
}>();
const formKey = ref(0);
const section = ref<FormSection>('server');
let schema: DynamicFormDataType | null = null;

const loadForm = async () => {
  schema = await apiConfig.get<DynamicFormDataType>('/api/platform/dynamicForm/config');
  formKey.value += 1;
  await nextTick();
  if (!schema[section.value].length) return;
  previewRef.value?.init({
    dynamicFormData: schema,
    currentId: section.value,
    responseData: {},
  });
};

const submitForm = async () => {
  if (!schema || !schema[section.value].length) return;
  try {
    const payload = await previewRef.value?.getFormUpLoadData();
    if (payload) {
      await apiConfig.post('/api/platform/dynamicForm/submit', payload);
    }
  } catch (valid) {
    if (valid === false) return;
    throw valid;
  }
};

onMounted(loadForm);
</script>

<template>
  <DynamicFormPreview ref="previewRef" :key="formKey" encrypt-mode="dass" />
  <el-button type="primary" @click="submitForm">保存</el-button>
</template>
```

需要注册 `@maguscloud/dynamic-form` 及其 `lib/style.css`，引入 Element Plus 样式；同时保留 `@maguscloud/maguscloud-plus` 以提供表格模板所需的 `$t`。局部导入 `DynamicFormPreview` 不依赖全局组件注册，但不会自动安装 `$t`。

由于包存在已知缺陷，接入检查必须严格执行：

- schema 或记录变化时递增 `formKey`；`init()` 重置 `formData` 但不会清空 `formRules`。
- 空字段列表必须提前拦截；`getFormUpLoadData()` 在空分区下会先 resolve 再因校验崩溃。
- 传入前规范化远程 `dataSource`：编辑器把 `params`/`header` 存成键值数组、`body` 存成 JSON 字符串，而运行时直接透传给 Axios，详见 [dynamic-form.md](dynamic-form.md)。
- 历史兼容默认用 `encryptMode="dass"`，新建/编辑分开测试。不要把 `encryptMode="cloud"` 与文件字段组合：cloud 占位哨兵只在普通对象分支移除，FormData 分支不会。
- 存在 `fileUpload` 时返回值是 `FormData`。未选文件的字段可能追加 `[]` 或 `undefined`，提交前清理这些键。
- 隐藏字段仍保留在 `formData` 中并参与校验；不要把显示条件当权限控制，服务端必须校验。
- `0`、`false`、`''` 在初始化时会被 `item.value` 覆盖，除非预先规范化响应或修复包。
- 当前 `dynamicData` 删除行逻辑有 bug，未修复前不要依赖：其把被删除的 `spliceData` 赋回模型。
- 编辑器配置列出 `titleText`，但预览没有对应组件。当前支持的类型是 `input`、`radio`、`checkbox`、`select`、`switch`、`timePicker`、`datePicker`、`fileUpload`、`dynamicData`。

## 独立运行与嵌入的布局边界

qiankun 子应用只在独立模式渲染平台侧边栏；嵌入模式把全部内容区交给宿主：

```vue
<script setup lang="ts">
import { qiankunWindow } from 'vite-plugin-qiankun/dist/helper';

const poweredByQiankun = qiankunWindow.__POWERED_BY_QIANKUN__;
</script>

<template>
  <MagusDefaultSidebarLayout
    v-if="$route.meta.isNeedLayout && !poweredByQiankun"
    :show-breadcrumb="false"
    :sys-info="systemInfo"
    :menu-info="menuInfo"
    :user-info="userInfo"
    :top-menu="topMenu"
    :current-menu="currentMenu"
  >
    <router-view />
  </MagusDefaultSidebarLayout>
  <div v-else class="w-full h-full">
    <router-view />
  </div>
</template>
```

`MagusDefaultSidebarLayout` 的面包屑 prop 是 `breadcrumbList`；dashboard 本地布局使用 `breadcrumbData`，不要把两者混用。Vue 3 路由 base 在嵌入时用应用编码，独立时用 `import.meta.env.BASE_URL`：

```ts
createWebHistory(
  qiankunWindow.__POWERED_BY_QIANKUN__
    ? import.meta.env.VITE_APP_MAGUS_LOCAL_APP_CODE
    : import.meta.env.BASE_URL,
);
```

Vite 的 `base` 仍然是 `/child/${VITE_APP_MAGUS_LOCAL_APP_NAME}`，`build.outDir` 仍然是 `VITE_APP_MAGUS_LOCAL_APP_NAME`。嵌入模式由宿主菜单负责导航，插件应发送宿主事件，不要直接修改宿主路由或菜单状态。

## 宿主状态、事件与卸载清理

通过 `@ice/stark-data` 读取共享宿主状态，并成对注册 `off`。嵌入时不要在 `App.vue` 独立初始化里重复请求宿主状态：

```ts
import { event, store } from '@ice/stark-data';

const disposers: Array<() => void> = [];

const onUserInfo = (userInfo: unknown) => {
  userInfoRef.value = userInfo;
};
store.on('userInfo', onUserInfo, true);
disposers.push(() => store.off('userInfo', onUserInfo));

const onRouteMessage = (path: string) => {
  if (path) router.push(path);
};
event.on('changeRouter', onRouteMessage);
disposers.push(() => event.off('changeRouter', onRouteMessage));
```

把清理函数从应用启动逻辑导出或保存到 qiankun 生命周期旁。`unmount` 中调用所有 disposer，关闭 WebSocket，清除定时器与全局监听，再执行 `app.unmount()` 并清空应用引用。必须验证同一宿主会话内“挂载 -> 离开路由 -> 再次挂载”，二次挂载不能出现重复处理器、请求或 Socket。

子应用向宿主发送的事件包括 `changeUserInfo`、`changeTaskList`、`changeSystemInfo`、`changeRouter`、`changeActiveMenu`、`changeRouteData`。载荷契约以 [platform-project.md](platform-project.md) 为准；例如 `changeUserInfo` 接收的是布尔刷新标志，不是用户对象。

## Dashboard 与 uni-app 模式

### Dashboard

`dashboard` 模板只用于独立运行的 Vue 3 大屏，不用于宿主嵌入插件。它自己负责鉴权、菜单、字典、权限和消息初始化。保留 `ElConfigProvider` 的 `namespace="dashboardMain"` 避免 Element Plus CSS 冲突，并在 `onBeforeUnmount` 中断开消息 WebSocket。模板 `.env*` 没有定义 `VITE_PUBLIC_PATH`（尽管 `vite.config.ts` 会读取），部署到子路径时必须显式设置并验证资源 URL。构建输出目录是 `main`。

### uni-app

`uniapp` 模板独立运行且跨平台。使用模板 `src/http` 的封装（`$get`、`$post`、`$put`、`$delete`、`$upload`）和 `uni.*` API，不要引入 `apiConfig`、`catchUtil`、`window`、`document` 或 `localForage`。模板 `src/hooks/usePaging.ts` 与浏览器 Hook 完全独立：

- 默认模式发送 `page`、`limit`、`sort`、`dir`；`queryType=true` 切换为 `pageIndex`、`pageSize`、`sortProperty`、`sortDirection`。
- 它把 `res.totalPages` 存入 `count.value`，而不是 `res.totalElements`，分页递增逻辑也拿当前页和该值比较。复用前确认后端返回总页数还是总条数，必要时修改模板 Hook。
- `loadingStatusChange` 假设 `pagingTableRef` 是 z-paging 组件实例并调用 `complete(res.content)`；要正确绑定对应 ref，或修改 Hook。
- `axiosUpload` 在 `files` 为空时会 resolve 且无结果；调用 `$upload` 前先校验已选择文件。
- 当前强制登录跳转只在 H5 下编译，小程序/App 如需强制登录要自行补齐。
- 每个目标平台分别构建和验证；`manifest.json`、`pages.json` 控制权限和路由，H5 通过不代表小程序或真机通过。

## 应避免的模式

- 从包根路径导入 `useFileCallback`、`useSelected`：类型声明存在，运行时没有导出。
- 使用 `MagusAuthResource`：源码存在，但既未注册也未导出。
- 在 qiankun 路由内渲染 `MagusSidebarLayout` 或 `MagusDefaultSidebarLayout`。
- 混用 V1 与 V2/V3 分页字段，或调用 `queryTableData` 时漏传 `page`。
- 在缓存未就绪时调用同步字典/参数工具，或首次渲染无守卫使用 `$dictFormat`。
- 把 `MagusImageUpload` 当上传组件、把 `MagusValidateCode` 当安全校验、把 `MagusUploadToDoc` 当国际化完整组件。
- 认为 `pnpm build` 成功就代表宿主接入成功；按 [validation.md](validation.md) 完成检查。
- 把 CloudSIS 包、组件、Hook 或 CLI `sis` 模板引入麦杰云插件。
