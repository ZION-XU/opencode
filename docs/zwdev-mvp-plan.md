# zwdev 产品与 MVP 方案

状态：MVP 初稿。

## 1. 产品定位

zwdev 是面向中望 CAD 二次开发场景的 AI Agent 产品。目标是让用户只安装 ZWCAD 和 zwdev，即可通过自然语言描述需求，由 Agent 自动生成、修改、验证和交付二次开发成果。

首阶段聚焦 ZWCAD LISP，因为 LISP 不依赖复杂 SDK、编译链和 IDE 配置，适合作为最小闭环验证。后续逐步扩展到 VBA、COM、.NET、ZRX/C++。

## 2. 目标用户

- CAD 设计人员：没有编程能力，但有明确绘图自动化需求。
- CAD 二开工程师：希望快速生成脚本、迁移 AutoLISP、定位错误、补全 API 用法。
- 企业 CAD 管理员：需要批量规范图层、块、文字、标注、出图、图纸检查流程。
- 行业解决方案团队：希望把常见业务规则沉淀为可复用脚本和模板。

## 3. 核心价值

- 降低二开门槛：把“写代码”变成“描述需求 + 确认结果”。
- 缩短交付周期：从需求到可运行 LISP 脚本形成自动化闭环。
- 降低环境成本：LISP 阶段只依赖 ZWCAD 本体，不要求用户配置 SDK。
- 沉淀领域知识：ZWCAD API、LISP 迁移规则、常见绘图流程形成内置知识库。
- 保持底座演进：基于 OpenCode，但将 ZWCAD 定制尽量做成领域扩展，降低上游同步成本。

## 4. MVP 范围

### 4.1 第一阶段只做 LISP

MVP 不覆盖 VBA、COM、.NET、ZRX/C++ 的代码生成与运行。可以在产品文档和 UI 中预留路线，但不要在第一版承诺自动完成完整 SDK 类开发。

### 4.2 必须打通的闭环

1. 用户用自然语言描述一个 CAD 自动化需求。
2. Agent 判断是否适合用 LISP 实现。
3. Agent 检索 ZWCAD LISP 知识库和模板。
4. Agent 生成 `.lsp` 文件和使用说明。
5. Agent 做静态检查和基础风险检查。
6. Agent 指导或自动将脚本加载到 ZWCAD。
7. 用户反馈运行结果后，Agent 继续修复和迭代。

### 4.3 MVP 高价值场景

- 图层批处理：创建、重命名、冻结、颜色/线型规范化。
- 块统计：统计块名、数量、属性，并导出文本或 CSV。
- 文字替换：批量替换单行文字、多行文字、属性文字。
- 标注辅助：统一标注样式、查找异常尺寸、批量添加标注。
- 图纸清理：清理无用图层、线型、块、样式。
- 出图辅助：批量设置布局、打印样式、导出 PDF 的前置处理。
- 几何工具：批量编号、面积统计、坐标标注、长度统计。

## 5. 不做范围

- 第一版不做 ZRX/C++ 自动编译。
- 第一版不做 .NET 项目模板和 Visual Studio 集成。
- 第一版不承诺完全替代专业二开工程师。
- 第一版不做复杂 UI 插件系统，只交付脚本和必要配置。
- 第一版不直接修改用户图纸，除非用户明确确认操作范围和风险。

## 6. 产品形态

### 6.1 CLI / TUI

沿用 OpenCode 的 TUI 交互能力，提供 `zwdev` 命令入口。用户在终端中描述需求，Agent 生成脚本、解释步骤、调用工具。

### 6.2 项目目录

建议每个任务生成一个轻量工作区：

```text
my-cad-task/
  zwdev.jsonc
  src/
    command.lsp
  docs/
    usage.md
  output/
    result.csv
  test/
    sample-notes.md
```

### 6.3 交付物

- `.lsp` 源码文件。
- 加载和运行说明。
- 功能说明和参数说明。
- 风险提示和回滚建议。
- 可选示例图纸操作步骤。

## 7. 技术架构

## 7.1 分层原则

```text
OpenCode 上游核心
  ├─ Agent 会话、工具调用、权限、文件编辑、TUI
  └─ 尽量保持可同步

zwdev 领域层
  ├─ ZWCAD LISP skills
  ├─ ZWCAD API / LISP 知识库
  ├─ LISP 模板与样例
  ├─ ZWCAD 环境发现与脚本加载工具
  └─ 领域 Agent 提示词与工作流
```

核心原则：不要把 ZWCAD 业务逻辑散落到 OpenCode 核心文件中。能用 skill、tool、plugin、resource 实现的能力，不直接改核心。

## 7.2 建议内置工具

### `zwcad_docs_search`

从本地 ZWCAD LISP 文档、迁移手册和参考手册中检索函数、变量、限制和示例。

### `zwcad_lisp_check`

对 `.lsp` 做基础静态检查：

- 括号匹配。
- 常见危险命令提醒。
- 未定义函数提醒。
- ZWCAD/AutoCAD 兼容性提示。
- 编码和中文注释检查。

### `zwcad_find_installation`

自动发现 ZWCAD 安装路径、版本、可执行文件路径和用户支持目录。找不到时给用户明确提示。

### `zwcad_load_lisp`

在可控权限下尝试将 LISP 加载进 ZWCAD，或生成手动加载步骤。自动加载必须有用户确认。

### `zwcad_command`

在后续阶段考虑通过 COM 或脚本通道向 ZWCAD 发送命令。MVP 可以先不做强自动化，只输出可复制命令。

### `zwcad_project_init`

初始化标准 LISP 项目结构，创建 `src/`、`docs/`、示例命令文件和 `zwdev.jsonc`。

## 7.3 建议内置 Skills

### `zwcad-lisp-author`

负责从自然语言需求生成 LISP 实现，要求先确认操作对象、选择集范围、输出形式和副作用。

### `zwcad-lisp-review`

负责审查 LISP 脚本，重点检查兼容性、错误处理、撤销组、选择集过滤、命令副作用。

### `zwcad-lisp-migration`

负责 AutoLISP 到 ZWCAD LISP 迁移，输出兼容性差异和替代写法。

### `zwcad-cad-workflow`

负责把绘图需求拆成 CAD 操作步骤，再决定是否生成 LISP、命令宏或手动步骤。

## 8. 知识库建设

### 8.1 输入资料

当前已有资料位于：

```text
lisp/
  ZWCAD_LISP_Guide_chs_2026.chm
  ZWCAD_LISP_Migration_chs_2026.chm
  ZWCAD_LISP_Reference_chs_2026.chm
```

需要把 CHM/ZIP 中的内容抽取成可检索 Markdown 或 JSONL。不要只把大文档塞进提示词，应做结构化索引。

### 8.2 推荐结构

```text
knowledge/zwcad-lisp/
  functions/
    command.md
    entget.md
    ssget.md
  migration/
    autocad-compat.md
  recipes/
    block-count.md
    text-replace.md
    layer-cleanup.md
  guardrails/
    destructive-commands.md
    selection-safety.md
```

### 8.3 知识条目字段

- 名称。
- 分类。
- 适用版本。
- 语法。
- 参数。
- 返回值。
- 示例。
- ZWCAD 注意事项。
- AutoCAD 兼容性。
- 常见错误。

## 9. 安全与权限

CAD 图纸是用户资产，Agent 默认不能直接做破坏性操作。

必须显式确认的操作：

- 批量删除实体。
- 修改大量图层、块、文字、标注。
- 覆盖已有 `.lsp` 或配置文件。
- 自动向 ZWCAD 发送命令。
- 批量处理图纸目录。

建议生成脚本时默认加入：

- 操作前提示。
- 选择集范围说明。
- 错误处理。
- 可撤销组。
- 日志或结果输出。

## 10. 版本路线

### v0.1：LISP 文档与生成闭环

- 建立产品文档和架构规范。
- 抽取 ZWCAD LISP 文档。
- 增加 `zwcad-lisp-author`、`zwcad-lisp-review` skills。
- 生成 `.lsp` 和 `usage.md`。
- 完成 5 个典型脚本模板。

### v0.2：本地工具闭环

- 增加 `zwcad_lisp_check`。
- 增加 `zwcad_find_installation`。
- 增加项目初始化命令。
- 支持脚本加载说明或半自动加载。
- 建立样例任务集。

### v0.3：ZWCAD 运行联动

- 探索 COM 或命令通道。
- 支持更可靠的加载、运行、结果采集。
- 增加图纸批处理保护机制。

### v0.4：VBA / COM

- 引入 VBA 和 COM 自动化模板。
- 增加 ZWCAD 对象模型知识库。
- 支持生成可运行宏或外部自动化脚本。

### v0.5：.NET

- 引入 .NET 项目模板。
- 支持环境检测、依赖提示、构建说明。
- 逐步实现更完整的 SDK 开发流程。

### v0.6：ZRX/C++

- 引入 ZRX/C++ 模板。
- 支持 SDK 检测、编译链检查、示例工程生成。
- 仅在环境完备时启用自动构建。

## 11. 基于 OpenCode 的 fork 策略

建议必须 fork 或建立自己的私有镜像仓库。原因：

- zwdev 会修改包名、命令入口、内置资源、工具注册、默认提示词和发布脚本。
- 产品需要可发布、可回滚、可打 tag，不能直接依赖本地目录。
- 后续需要持续合并 OpenCode 上游更新。
- 如果不 fork，所有定制只存在本地，长期维护风险很高。

推荐 Git 远端结构：

```text
origin    = 你的 zwdev 仓库
upstream  = OpenCode 官方仓库
```

当前 `D:\4aiproj\zwdev-code\opencode` 的 `origin` 还是 OpenCode 官方仓库，需要在开始正式开发前调整。

推荐流程：

1. 在 GitHub、GitCode 或自有 Git 服务上创建 `zwdev` 仓库。
2. 保留 OpenCode 提交历史，不要直接复制成无历史快照。
3. 将当前 `origin` 改名为 `upstream`。
4. 将你的仓库设置为新的 `origin`。
5. 从 `dev` 建立 `zwdev/main` 或 `zwdev/develop` 分支。
6. 所有 ZWCAD 定制提交到自己的分支。
7. 定期从 `upstream` 拉取 release tag 或稳定分支合并。

建议命令示例：

```powershell
cd D:\4aiproj\zwdev-code\opencode
git remote rename origin upstream
git remote add origin <你的 zwdev 仓库地址>
git checkout -b zwdev/develop
git push -u origin zwdev/develop
```

如果你使用 GitHub fork，也可以先在 GitHub 页面 fork `anomalyco/opencode`，然后把 fork 地址设为 `origin`。

## 12. 上游同步策略

建议不要边开发边大范围改名。第一阶段只做最小品牌替换：

- 命令入口：`zwdev`。
- 配置目录：`.zwdev` 或 `~/.config/zwdev`。
- 产品展示文案：zwdev。
- 包名和发布名：后续发布前再统一处理。

同步策略：

- 每次同步前保持工作区干净。
- 优先同步 OpenCode release tag，而不是随意跟随每日 dev 分支。
- 建立 `BASELINE.md` 记录当前上游版本。
- 建立 `UPSTREAM_SYNC.md` 记录冲突和解决规则。
- 将领域能力集中放在 `resources/skills`、`resources/knowledge`、独立 `tool` 文件中。
- 避免修改核心会话、模型、权限、TUI 渲染逻辑，除非确实必要。

## 13. 关键风险

- ZWCAD 自动化通道不稳定：MVP 先用手动加载和半自动流程降低风险。
- LISP 生成质量不可控：必须依赖知识库、模板、审查 skill 和静态检查工具。
- 用户需求模糊：Agent 必须先问清楚操作对象、范围、输出、是否修改图纸。
- 上游合并困难：领域定制必须集中，避免全仓品牌替换过早扩大冲突面。
- 法务与品牌风险：如果不是中望官方产品，名称和页面必须明确“面向 ZWCAD 的第三方开发辅助工具”。

## 14. 下一步任务

1. 确认 fork/仓库策略。
2. 抽取 LISP CHM 文档为 Markdown/JSONL。
3. 设计 `zwcad-lisp-author` skill。
4. 设计 `zwcad_lisp_check` 工具。
5. 选择 5 个 MVP 样例任务做端到端验证。
6. 再决定是否做命令入口和品牌替换。
