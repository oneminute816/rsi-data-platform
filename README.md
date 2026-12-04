# rsi-data-platform

基于 `ymxiong/rsi-skill-platform` 的完整 Next.js 前端项目。首页和 `/bench` 为 SpreadsheetBench 十题工作台，可手工选择、排序、停用 Skill，保存与恢复画布，再通过后端 `FLOW_RUN` 查看三组原版输入的修复前后结果。上游原演示保留在 `/demo`。后端实现、题目清单与实验报告在 [rsi-data-spring-boot](https://github.com/oneminute816/rsi-data-spring-boot)。

## 环境与依赖

| 组件 | 已使用版本 |
| --- | --- |
| 运行时 / 包管理器 | nvm Node 24.21.0 / pnpm 10.22.0 |
| Next.js / React | 16.2.6 / 19.2.4 |
| 前端基线 | `ymxiong/rsi-skill-platform` `ff97757481f7` |
| 可视化库 | `ymxiong/rsi-flow-visual` `43b8f53a7c77`，包版本 0.3.12 |

前端依赖声明为 `file:../rsi-flow-visual`，因此须把上游 [rsi-flow-visual](https://github.com/ymxiong/rsi-flow-visual) 克隆在本仓库的同级目录，并先构建它的 `dist`。该上游库未修改，故没有另建个人可视化库仓库。它的旧构建工具在本机用 Node 14.21.3 完成构建；**本平台本身用 Node 24.21.0 安装并运行**。可视化库声明 React 16 peer，平台使用 React 19，已观察到本机页面运行，但不能推断上游库全部功能兼容。

## Windows PowerShell 启动

先按后端仓库 README 启动 MySQL、Eureka 和 Spring Boot，并确认 `http://127.0.0.1:33477/api/bench/tasks` 返回题目。使用 PowerShell 7，在同一父目录克隆上游可视化库和本仓库，然后执行：

```powershell
$root = 'E:\大规模skills'
Set-Location $root
git clone -b dev_main https://github.com/ymxiong/rsi-flow-visual.git
git clone https://github.com/oneminute816/rsi-data-platform.git
git -C "$root\rsi-flow-visual" checkout 43b8f53a7c77cbc6ea5f655820dfbe9336cb4452
Set-Location "$root\rsi-flow-visual"
nvm install 14.21.3
nvm use 14.21.3
npm install -g yarn@1.22.22
yarn install
yarn build
Test-Path .\dist

Set-Location "$root\rsi-data-platform"
nvm install 24.21.0
nvm use 24.21.0
node -v
npm install -g pnpm@10.22.0
pnpm install --strict-peer-dependencies=false
pnpm dev
```

`git checkout` 固定了验证使用的可视化库提交；`Test-Path .\dist` 应返回 `True`。本仓库的 Next.js 页面在 Node 24 下运行。上述是开发服务启动方式，前端代理依赖 `pnpm dev`；静态导出文件本身不包含后端代理。

打开 [http://localhost:3000](http://localhost:3000) 或 [http://localhost:3000/bench](http://localhost:3000/bench)。选题后页面从 [public/cases](public/cases) 载入对应的 `case1–10.json` 三节点画布；仍可手工增删、排序、保存及恢复结构。点击“运行三例”，开发代理将 `/skillTesting-core/*` 转发到本机后端 `33477`；右侧应显示 `rsi-data-spring-boot / JVM / Apache POI 4.1.2` 与三组结果。老师可直接读取 `/cases/case1.json` 至 `/cases/case10.json`，逐题对应的后端请求、结果、原因和浏览器截图见[十题索引](https://github.com/oneminute816/rsi-data-spring-boot/blob/main/CASES.md)。页面需要后端题目接口和十题工作簿；这些不可达时会显示错误。

## 实现与 SDD 审查

`app/page.tsx` 与 `app/bench/page.tsx` 复用同一工作台，`src/xpages/Bench/index.tsx` 组织交互与状态，`view.ts` 生成可视化库所需画布结构；请求复用既有 `flowRunFacade`，没有复制一套接口实现。输入是 `FLOW_RUN` 的 `structure` 字符串，结果为 `result` JSON 字符串。调用失败显示具体错误；画布结构保存在浏览器本地存储，导出操作只生成 JSON 文件。

所给前端 SDD 描述的是 Umi 生成式项目，本仓库实际采用 Next.js 16，因此 `wrapper/actions/flows` 的目录规则不能机械套用。审查采用其中可适用的原则：按真实 flow 契约命名入参与出参，复用接口封装，分开画布结构与页面交互，并处理异步错误。上游 `next.config.ts` 原有 `typescript.ignoreBuildErrors`。本次 `pnpm build` 成功，独立 `pnpm exec tsc --noEmit` 仍报 85 项上游生成模块缺失等错误；`app/bench` 与 `src/xpages/Bench` 没有报错。构建成功不代表全工程类型检查通过。

## 本周 LLM 编排入口

后端仓库的 `scripts/llm-orchestrate.py` 将模型选出的十份通过画布发布到 [public/generated](public/generated)，`summary.json` 记录模型、Skill 顺序、理由和提示词哈希。打开 `/bench`，选题后点击“载入 LLM 编排”，左侧显示该次模型选择，再点击“运行三例”；请求仍走原有 `flowRunFacade` 到 Spring Boot `FLOW_RUN`。通过左侧按钮改动节点后，模型建议标记会清除。生成过程、基线失败和十题 Spring Boot 结果见[后端 README](https://github.com/oneminute816/rsi-data-spring-boot#本周人工结构影响的-llm-编排)。
