# AGENTS.md — 麦杰前端开发技能库

## 仓库概述

本仓库是 **AI 编码代理技能包**，不是可运行的前端项目。目前包含两套技能：

- `skills/cloudsis-components/`：CloudSIS 前端开发规范、组件案例与框架 API 参考。
- `skills/maguscloud-frontend-plugin/`：麦杰云平台前端插件开发规范、CLI 项目创建脚本、平台包 API 与工程规范。

技能包的使用方式是将需要的技能文件夹复制到对应 AI 工具的 skills 目录下：

- VSCode Copilot → `.github/skills/`
- CodeBuddy → `.claude/skills/`
- Trae → `.trae/skills/`

不要将整个仓库复制到 skills 目录；只复制 `skills/<技能名>/`，避免把仓库级文档当成技能内容。

## 仓库结构

```text
skills/
├── cloudsis-components/
│   ├── SKILL.md                    # CloudSIS 主规范文档
│   ├── assets/                     # 组件、Hooks、API、国际化、权限等案例
│   └── references/                 # @magustek/framework-* 与 @cloudsis/cloudsis-plus API
└── maguscloud-frontend-plugin/
    ├── SKILL.md                    # 麦杰云平台前端插件开发主规范
    ├── agents/openai.yaml          # Codex 技能元数据
    ├── references/                 # 平台包 API、模板、工程规范、配方与验证参考
    └── scripts/
        └── create-maguscloud-project.mjs  # 调用 CLI 创建 vue3/vue2/dashboard/uniapp 项目
```

## 技能入口与参考文档

### CloudSIS

- 入口：`skills/cloudsis-components/SKILL.md`
- 页面与组件案例：`skills/cloudsis-components/assets/components-examples.md`
- Hooks 案例：`skills/cloudsis-components/assets/hooks-examples.md`
- 框架 API：`skills/cloudsis-components/references/`
- 技术栈、项目结构、Vue/TypeScript 规范、UI 风格约束和交互状态处理，以 `skills/cloudsis-components/SKILL.md` 为准。

### MagusCloud

- 入口：`skills/maguscloud-frontend-plugin/SKILL.md`
- 自然语言调用示例：`$maguscloud-frontend-plugin 创建一个 vue3 项目`
- 架构总览与页面模式：`skills/maguscloud-frontend-plugin/references/architecture-and-usage.md`
- 工程规范：`skills/maguscloud-frontend-plugin/references/code-standards.md`
- 平台模板与接入：`skills/maguscloud-frontend-plugin/references/platform-project.md`
- 组件与 Hooks：`skills/maguscloud-frontend-plugin/references/maguscloud-plus-components.md`、`maguscloud-plus-hooks.md`
- 端到端配方与验收：`skills/maguscloud-frontend-plugin/references/recipes.md`、`validation.md`

## 常见页面模式

两套技能都覆盖以下常见页面模式；CloudSIS 使用 `Mg*` 组件，麦杰云平台使用对应的 `Magus*` 组件：

| 页面模式 | CloudSIS | MagusCloud |
| --- | --- | --- |
| 分页查询 | `MgLayout` + `MgSearch` + `el-table` + `MgPaging` + `useTablePaging` | `MagusMainLayout` + `MagusSearch` + `el-table` + `MagusPaging` + `useTablePaging`（V1；V2/V3 按后端契约选择） |
| 无分页查询 | `MgLayout` + `MgSearch` + `el-table` | `MagusMainLayout` + `MagusSearch` + `el-table` |
| 左侧树 + 列表 | `MgLayout(aside+main)` + `MgTree` + `useTree` + `router-view` | `MagusMainLayout`（left/tab/main）+ `MagusTree` + `MagusTab` + `useTree` + `router-view` |
| 新增/编辑 | `MgAddTemplate` + `el-form` + `useForm` + `useMessageConfig` | `MagusAddTemplate` + `el-form` + `useForm` + `useMessageConfig` |
| 弹窗表单 | `MgDialog` + `el-form` + `useDialog` + `useForm` | `MagusDialog` + `el-form` + `useDialog` + `useForm` |
| Handsontable 报表 | `MgLayout` + `useHandsontable` | 无内置等价 Hook（CloudSIS 专属） |

补充说明：

- 麦杰云平台独立子应用外壳使用 `MagusDefaultSidebarLayout`；嵌入宿主时不要重复宿主侧边栏/头部，页面内按现有模板使用 `MagusMainLayout` 或业务布局。
- 麦杰云平台表格分页必须先确认后端契约（V1/V2/V3），不要混用不同分页 Hook；详见 `skills/maguscloud-frontend-plugin/references/maguscloud-plus-hooks.md`。
- CloudSIS 详细代码示例见 `skills/cloudsis-components/assets/components-examples.md`。
- MagusCloud 端到端配方见 `skills/maguscloud-frontend-plugin/references/recipes.md`。

## 本仓库工作约束

- 本仓库本身没有构建命令，不需要执行 `pnpm install` 或构建；各技能对应目标项目的命令写在各自文档中。
- 修改 CloudSIS 技能时只改 `skills/cloudsis-components/`，不要把麦杰云平台规范或 CloudSIS 专属内容互相复制。
- `maguscloud-frontend-plugin` 的源文件维护在麦杰云平台 monorepo 的 `skills/maguscloud-frontend-plugin/`，修改完成后在 monorepo 执行 `pnpm skill:sync` 同步到本仓库；不要直接在本仓库修改该技能内容。
- 同步完成后在 monorepo 执行 `node scripts/sync-maguscloud-skill.mjs --check`，确认发布副本与源目录一致。
- 更新技能列表或安装方式时同步修改 `README.md`；新增/删除参考文档时检查 Markdown 相对链接。
- 不要提交 `.DS_Store`、编辑器临时文件或与技能发布无关的本地文件。

## Git 提交规范

提交信息**使用中文**，格式：`<type>(<scope>): <subject>`（Header 必填，Body/Footer 可选，每行 ≤72 字符）。
type 枚举：`feat` / `fix` / `docs` / `style` / `refactor` / `test` / `chore`，subject 用中文简述变更。
