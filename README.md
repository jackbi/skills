# 麦杰前端 Agent Skills

为麦杰前端项目提供的 AI 编码代理技能包，包含 CloudSIS 与麦杰云平台（MagusCloud）两套技能，均可配合 `create-maguscloud-app` 脚手架使用。

## 包含技能

| 技能 | 说明 |
|------|------|
| [cloudsis-components](./skills/cloudsis-components/SKILL.md) | SIS 项目前端开发规范、组件案例、框架 API 参考 |
| [maguscloud-frontend-plugin](./skills/maguscloud-frontend-plugin/SKILL.md) | 麦杰云平台前端插件开发规范、CLI 项目创建、平台包 API 与工程规范 |

## 安装

```bash
pnpx skills add jackbi/skills
```

## 手动安装

如果不使用 `skills` CLI，也可以手动将需要的技能文件夹（例如 `skills/cloudsis-components` 或 `skills/maguscloud-frontend-plugin`）复制到对应 AI 工具的 skills 目录下：

| AI 工具 | 目标路径 |
|---------|---------|
| VSCode Copilot | `.github/skills/` |
| CodeBuddy | `.claude/skills/` |
| Trae | `.trae/skills/` |

## Agent 对话示范

```
根据 http://192.168.20.30:15000/doc.html 的接口规范和 cloudsis 项目规范，生成通知规则查询页面
```

```
$maguscloud-frontend-plugin 创建一个 vue3 项目
```
