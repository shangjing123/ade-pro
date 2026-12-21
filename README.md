<p align="center">
  <img src="docs/assets/ade-pro-gui.png" alt="ADE Pro showing seven team roles, per-role model and context selection, weekly quotas and project progress with sample data" width="920">
</p>

<h1 align="center">ADE Pro</h1>

<p align="center">
  A local-first AI team workbench for macOS.<br>
  Choose a model for each role, share project decisions, and review the work from the first brief to a tested web preview.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/ADE_Pro-1.3-0b6ff4?style=flat-square" alt="ADE Pro 1.3">
  <img src="https://img.shields.io/badge/Python-3.9%2B-356d96?style=flat-square&logo=python&logoColor=white" alt="Python 3.9+">
  <img src="https://img.shields.io/badge/local--first-macOS-168f91?style=flat-square&logo=apple&logoColor=white" alt="Local-first macOS">
  <img src="https://img.shields.io/badge/status-experimental-b76821?style=flat-square" alt="Experimental">
  <a href="https://github.com/shangjing123/ade-pro/actions/workflows/ci.yml"><img src="https://github.com/shangjing123/ade-pro/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
</p>

<p align="center">
  <a href="https://shangjing123.github.io/ade-pro/"><strong>Live interactive demo</strong></a>
  ·
  <a href="#five-minute-installation"><strong>Five-minute installation</strong></a>
  ·
  <a href="https://github.com/shangjing123/ade-pro/issues"><strong>Report an issue</strong></a>
  ·
  <a href="README.zh-CN.md"><strong>中文说明</strong></a>
</p>

> [!NOTE]
> The [online demo](https://shangjing123.github.io/ade-pro/#demo) uses a fictional project. Try approving a plan, requesting a revision and accepting a delivery. Refresh to start over. The demo has no access to your local conversations, keys or model accounts.

> [!IMPORTANT]
> **Experimental release.** The workbench interface is in Simplified Chinese. Desktop client updates can affect model discovery, quota reporting and conversation access. ADE Pro is an independent project with no affiliation to the providers it connects to.

## What is ADE Pro?

ADE Pro coordinates product, design, development and QA work on your Mac. In manual mode, give one role a task, select a model and attach an existing conversation. In semi-automatic mode, a lead agent proposes a division of work. Review the plan and follow each handoff on the same board.

For example, start with a conversation about a new product page. Ask the product manager to define what the reservation button must do on mobile. Pass those criteria to the developer and tester, then examine the preview, screenshots and check results before accepting a version.

## Five components

| Component | What it does | When to use it |
| --- | --- | --- |
| [Team workbench](desk.js) | Shows roles, available models, weekly quotas and the current project | Assign one role or check which provider is busy |
| [Project memory](memory.py) | Keeps global preferences, project decisions and role instructions separate | Change models while keeping the relevant brief |
| [Product manager](pm.py) | Organizes product rules, examples, feedback and task context | Turn a vague request into testable requirements |
| [Collaboration board](collab.py) | Tracks plans, assignments, handoffs, revisions and approvals | Review who owns the next step |
| [Delivery checks](delivery.py) | Runs supported project previews and browser checks against a versioned copy | Inspect evidence before accepting a build |

## Online demo vs. local installation

| Capability | [Online demo](https://shangjing123.github.io/ade-pro/) | Local installation |
| --- | --- | --- |
| Workbench | Two sample views with zoom | Interactive role and project controls |
| Context | Fictional brief | Selected excerpts from supported clients |
| Model calls | None | Through configured local clients and accounts |
| Approval | Guided example with a revision path | Project-specific decisions and handoffs |
| Delivery | Simulated test results | Local preview and evidence for supported projects |
| Storage | Demo state resets on reload | Local files, browser state and Alma conversations |
| API key | No input | Optional encrypted storage slot, reserved for future use |

## Requirements

- A Mac with Git, Python 3.9 or later and Xcode Command Line Tools for Swift and CryptoKit.
- For live role conversations, install Alma in `/Applications` and configure a workspace. Sign in to a supported local runner such as Antigravity (`agy`) or Codex. Model access and quota visibility depend on that account.
- For web delivery checks, install Google Chrome in `/Applications`, Node.js and npm. The optional Gemini browser integration has a separate pairing step. Grok Bot supports draft handoff only.
- The public repository contains the workbench. Supply your own project files and accounts. The specialized music project adapter requires a separate compatible source archive and toolchain.

The release checks were run with the following versions.

| Tool | Version |
| --- | --- |
| macOS | 27.2.1 |
| Python | 3.9.6 |
| Node.js | 24.24.0 |

## Five-minute installation

### Open the ADE Pro GUI

Run these commands in Terminal to start the local interface.

```bash
git clone https://github.com/shangjing123/ade-pro.git
cd ade-pro
python3 -IB app.py
```

The default browser opens [the local workbench](http://127.0.0.1:47635/). Keep Terminal open while using it. Press Control-C to stop the foreground server. First-time setup of external accounts can take longer.

**Optional API key.** Open **设置 → API Key** to save, replace or remove one credential. The field stays masked and the server returns only the configured state. This reserved slot does not validate a provider, switch models or send the key to a model service. See [data handling](PRIVACY.md) before storing a real key.

### Use ADE Pro from the command line

For live calls, leave ADE running. Add an OpenAI-compatible provider in Alma with the base URL `http://127.0.0.1:47635/v1`. For that provider's credential, use the **local bridge token** generated in `~/Library/Application Support/ima-AI-Desktop-Pro/local.key`. Keep this token private. Choose a model available through the local adapter.

From a second Terminal in the repository, replace the three placeholders with your Alma identifiers and bind the team.

```bash
python3 -IB setup_team.py \
  --workspace YOUR_ALMA_WORKSPACE_ID \
  --model YOUR_ALMA_PROVIDER_ID:YOUR_MODEL_ID
```

On first setup this creates the missing conversations for seven team roles and four document tools. Later runs reuse the saved binding. Do not put a secret in either argument.

For browser checks and the local test suite, run the following from the repository root.

```bash
npm install --no-save --package-lock=false playwright-core
bash checks.sh
```

The suite checks source syntax, key storage, memory, product rules, Gemini integration, quota handling and collaboration with test data. Live provider access and project-specific delivery require separate checks.

## How to use the workbench

### Product manager and document tools

Select **产品经理**, choose a model and open the relevant project conversation. For a first task, ask for a concrete decision.

> Define the smallest useful version of a product landing page. Write three acceptance checks for the mobile reservation flow and list any unresolved questions.

Use **立项文档**, **模型选型**, **产品实现 PRD** and **Agent 评测** separately when a dedicated document or evaluation is needed.

### Context and memory

Choose the context source separately from the model. For example, connect a Codex project conversation to an Antigravity model. Review the excerpt and decide which roles may receive it. Save recurring preferences as role instructions and keep project-specific decisions with the project.

### Semi-automatic collaboration

Open **半自动协同** and give the lead agent a brief. Inspect the role assignments and acceptance criteria. Approve a plan to proceed, or request changes while the scope is still small. Follow each role's output and handoff on the board.

<p align="center">
  <img src="docs/assets/ade-pro-flow.png" alt="Sample semi-automatic workflow showing role assignments and project handoffs" width="920">
</p>

### Delivery and verification

Choose a supported web project and review the proposed changes. Check the versioned preview in a browser and compare the evidence with your acceptance criteria. If a check fails, review the responsible step before retrying. Accept only the version you have inspected.

## Local data and outputs

ADE uses `~/Library/Application Support/ima-AI-Desktop-Pro/` for local application files.

| Location | Contents |
| --- | --- |
| `alma.json` and `local.key` | Workspace and conversation identifiers, plus a separate token for the loopback adapter |
| `provider.gcm` and `provider.key` | Optional encrypted API credential and its local encryption key |
| `memory.gcm` and `memory.key` | Encrypted memory and its local encryption key |
| `catalog.json` and `gemini-usage.json` | Cached model and usage information when available |
| `builds/` | Versioned working copies, check results and delivery artifacts |
| Browser and connected clients | Interface state, drafts and the conversations those clients retain |

> [!WARNING]
> Keep the entire application data directory private. Encrypted records and their keys share the same local account. Selected context can be sent to the configured provider during live tasks. Read [PRIVACY.md](PRIVACY.md) before sharing logs, screenshots or outputs.

## License

No separate license is included in this repository. Please contact the maintainer about reuse.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) for setup and checks. Include a minimal example with fictional data in [issue reports](https://github.com/shangjing123/ade-pro/issues). Follow [SECURITY.md](SECURITY.md) for sensitive reports.
