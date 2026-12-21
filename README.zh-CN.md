<p align="center">
  <img src="docs/assets/ade-pro-gui.png" alt="ADE Pro showing seven team roles, per-role model and context selection, weekly quotas and project progress with sample data" width="920">
</p>

<h1 align="center">ADE Pro</h1>

<p align="center">
  在 Mac 上管理你的 AI 团队。<br>
  为每个岗位选择模型，分享项目决定，从需求评审一路跟踪到网页验收。
</p>

<p align="center">
  <img src="https://img.shields.io/badge/ADE_Pro-1.3-0b6ff4?style=flat-square" alt="ADE Pro 1.3">
  <img src="https://img.shields.io/badge/Python-3.9%2B-356d96?style=flat-square&logo=python&logoColor=white" alt="Python 3.9+">
  <img src="https://img.shields.io/badge/local--first-macOS-168f91?style=flat-square&logo=apple&logoColor=white" alt="Local-first macOS">
  <img src="https://img.shields.io/badge/status-experimental-b76821?style=flat-square" alt="Experimental">
  <a href="https://github.com/shangjing123/ade-pro/actions/workflows/ci.yml"><img src="https://github.com/shangjing123/ade-pro/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
</p>

<p align="center">
  <a href="https://shangjing123.github.io/ade-pro/"><strong>在线互动演示</strong></a>
  ·
  <a href="README.md#five-minute-installation"><strong>快速安装</strong></a>
  ·
  <a href="https://github.com/shangjing123/ade-pro/issues"><strong>反馈问题</strong></a>
  ·
  <a href="README.md"><strong>English</strong></a>
</p>

> [!NOTE]
> [在线演示](https://shangjing123.github.io/ade-pro/#demo)用虚构的官网项目模拟分派、修改和验收。刷新即可重置。网页不会读取你的电脑、对话或密钥，也不会调用模型。

> [!IMPORTANT]
> **实验版本。** 模型列表、额度和对话读取能力取决于各家客户端版本、登录状态与账号权限。ADE Pro 为独立开发的项目，与所接入的服务商没有隶属关系。

## ADE Pro 是什么？

用手动模式给单个岗位下达任务，或让主 Agent 在半自动模式里拆分需求。你能看到每个岗位负责什么、拿到了哪些材料、交给了谁，以及下一步需要审批的内容。

例如，你已经在 Codex 里讨论了官网。现在让产品经理提取移动端预约的验收标准，再交给开发和测试。最后打开预览，对照检查结果决定是否验收。

## 五个核心组件

| 组件 | 功能 | 使用时机 |
| --- | --- | --- |
| [团队工作台](desk.js) | 查看岗位、模型、周额度和项目进度 | 为岗位分配任务 |
| [项目记忆](memory.py) | 分开记录全局偏好、项目决策、岗位规则 | 切换模型后继续工作 |
| [产品经理](pm.py) | 管理示例、修改意见与需求 | 制定可核验的标准 |
| [协同看板](collab.py) | 跟踪分派、交接和审批 | 检查方案或退回修改 |
| [开发验收](delivery.py) | 为支持的项目建立版本副本并运行浏览器检查 | 查看预览与交付证据 |

## 线上演示和本机安装

| 能力 | 线上演示 | 本机安装 |
| --- | --- | --- |
| 工作台 | 两种示例视图，可放大 | 项目、模型和岗位可操作 |
| 上下文 | 虚构需求 | 来自已支持客户端的对话片段 |
| 模型费用 | 无模型调用 | 按所选服务与账号计费 |
| 审批 | 示例方案可批准或退回 | 实际任务的审批与交接 |
| 交付 | 模拟检查结果 | 支持的项目可查看预览和验收证据 |
| 密钥 | 无输入框 | 可选的本机加密存储位 |

## 运行条件

- macOS、Git、Python 3.9 及以上、Xcode 命令行工具。
- 实际派发任务需要在应用程序目录安装 Alma，配置工作区，并登录需要使用的 Antigravity 或 Codex 客户端。Gemini 浏览器接入需要额外配对，Grok Bot 仅支持草稿交接。
- 网页验收需要 Google Chrome、Node.js 和 npm。专用音乐项目的运行环境和交接包由使用者自行提供。

| 本次检查环境 | 版本 |
| --- | --- |
| macOS | 27.2.1 |
| Python | 3.9.6 |
| Node.js | 24.24.0 |

## 五分钟安装

### 启动图形界面

```bash
git clone https://github.com/shangjing123/ade-pro.git
cd ade-pro
python3 -IB app.py
```

浏览器会打开[本机工作台](http://127.0.0.1:47635/)。使用期间保持终端开启。按 Control-C 停止前台服务。首次配置外部账号需要额外时间。

**API Key 预留入口**位于「设置 → API Key」。支持保存、更新和移除，页面只显示是否已配置。当前版本没有把这个位置绑定到具体服务商，填写后不会改变现有模型调用。

### 从命令行绑定团队

保持 ADE 运行，在 Alma 添加兼容 OpenAI 的服务商，地址填 `http://127.0.0.1:47635/v1`。连接凭据使用 ADE 启动后生成的 `~/Library/Application Support/ima-AI-Desktop-Pro/local.key` 文件中的本机令牌。请选择本机适配器实际提供的模型。

另开终端，进入仓库目录。将下方三个占位符替换为 Alma 的工作区、服务商和模型标识。参数中不要填写密钥。

```bash
python3 -IB setup_team.py \
  --workspace YOUR_ALMA_WORKSPACE_ID \
  --model YOUR_ALMA_PROVIDER_ID:YOUR_MODEL_ID
```

初次绑定会为七个岗位和四个文档工具补齐专用对话。后续运行复用绑定。需要浏览器验收和本地测试时，执行以下命令。

```bash
npm install --no-save --package-lock=false playwright-core
bash checks.sh
```

## 工作台使用方法

### 产品经理与文档工具

在「产品经理」里选择模型和项目对话，试着提出具体目标。

> 为新产品官网划定最小版本范围，写出三条手机端预约流程的验收条件，单列待确认事项。

立项文档、模型选型、产品实现 PRD 和 Agent 评测各有独立入口。

### 上下文与记忆

可以让 Antigravity 模型参考 Codex 项目中的对话。先预览材料，再决定分享给主 Agent 或其他岗位。把长期偏好保存为岗位规则，把只适用于本项目的结论留在项目内。

### 半自动协同

选择「半自动协同」，向主 Agent 描述目标。检查分工和验收条件后批准方案，或退回修改。看板会显示岗位间的交接。

<p align="center">
  <img src="docs/assets/ade-pro-flow.png" alt="半自动协同与任务交接示例" width="920">
</p>

### 交付与验收

为支持的网页项目提供源文件，审阅修改后打开预览。核对检查结果与截图，发现问题先查看失败步骤，再决定是否重试。只验收已检查的版本。

## 本机数据与产出

应用数据位于 `~/Library/Application Support/ima-AI-Desktop-Pro/`。

| 位置 | 内容 |
| --- | --- |
| `alma.json`、`local.key` | 项目绑定和本机连接令牌 |
| `provider.gcm`、`provider.key` | 预留 API Key 的密文及本机加密密钥 |
| `memory.gcm`、`memory.key` | 记忆密文及本机加密密钥 |
| `catalog.json`、`gemini-usage.json` | 模型与用量缓存 |
| `builds/` | 项目副本、验收结果和交付文件 |
| 浏览器及客户端 | 界面状态、草稿、各自保留的对话 |

> [!WARNING]
> 密文与加密密钥位于同一个本机账户下，请勿分享整个数据目录。实际派发时，所选模型服务可能收到你选中的内容。详见[数据说明](PRIVACY.md)。

## 许可

仓库尚未指定独立许可协议。如需复用，请与维护者联系。

## 参与项目

请先查看[参与指南](CONTRIBUTING.md)。公开反馈请使用虚构数据。涉及敏感信息的问题请参阅[安全说明](SECURITY.md)。
