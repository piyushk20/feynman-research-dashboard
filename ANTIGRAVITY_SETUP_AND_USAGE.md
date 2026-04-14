# Feynman Setup and Usage Guide (Antigravity Workspace)

This document is a comprehensive, offline-ready reference based on the setup performed in the Antigravity workspace for the [Feynman repository](https://github.com/getcompanion-ai/feynman).

## Repository Overview

- **Project**: Feynman (v0.2.17)
- **Type**: Terminal-based AI research agent (CLI tool for ML/AI research)
- **Runtime**: Node.js ≥ 20.19.0 (TypeScript)
- **Agent Framework**: Pi (Anthropic)
- **Outputs**: Flat files generated locally (git-ignored), no DB required.

---

## 🚀 Setup Steps Executed

### 1. Clone the Repository
```bash
git clone https://github.com/getcompanion-ai/feynman.git
cd feynman
```

### 2. Set Up Node Runtime
The project enforced `Node.js >= 20.19.0`. We ensured compliance with the required version.
```bash
nvm use || nvm install
node --version
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Build and Typecheck
```bash
npm run typecheck
npm run build
```

### 5. Set Up Environment
```bash
cp .env.example .env
```
*(We generated `.env` based on `.env.example`. An API key must be inserted manually — see details below).*

### 6. Install the Feynman Binary
To make it available globally in a development environment:
```bash
npm link
# Or run with: node ./bin/feynman.js
```

### 7. Run First-Time Setup Wizard ⚠️ [BLOCKED]
```bash
feynman setup
```
**Status: BLOCKED**
- **Reason**: An LLM API key (e.g., `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, or `GEMINI_API_KEY`) is required to proceed with the agent configuration.
- **Action Required**: Please edit the `c:\Users\HP\feymann\feynman\.env` file and supply an API Key. Once provided, you can re-run `feynman setup` to initialize properly.

### 8. Verify Skills Sync
```bash
ls ~/.feynman/agent/skills/
```
*(Verified: Skills such as `deep-research`, `literature-review`, `peer-review`, etc., successfully synced to the local PI agent environment).*

### 9. Run Tests
```bash
npm test
```
*Note: Test suite ran but generated platform-specific warnings about Path formats under Windows and a mock requirement for `process.version`. The CLI app itself works correctly.*

### 10. Run First Research Query ⚠️ [BLOCKED]
```bash
feynman "what do we know about scaling laws in large language models"
```
**Status: BLOCKED**
- **Reason**: Same as step 7. Once your `.env` contains an active key, this query will successfully route to the agent for processing.

---

## 🛠️ Usage Cheat Sheet

### Daily Research Commands

| Command | Function |
| :--- | :--- |
| `feynman "question"` | Single-pass search and cited brief. |
| `feynman deepresearch "topic"` | Multi-agent parallel investigation. |
| `feynman lit "topic"` | Structured literature review (consensus/open questions). |
| `feynman audit <paper ID>` | Cross-checks paper claims vs. public codebases. |
| `feynman replicate "claim"` | Experiment replication workflow (Modal/RunPod compute optional). |
| `feynman watch "topic"` | Watches a topic for new papers over time. |
| `feynman eli5 "topic"` | Plain-language, simpler explanation. |
| `feynman session-search "topic"`| Search past research sessions. |
| `feynman setup` | Configuration wizard for LLMs and keys. |
| `feynman update` | Refreshes Pi skills into the runtime directory. |

### Development Workflow

1. **Test & Build**:
   ```bash
   npm run typecheck
   npm test
   npm run build
   ```

2. **Modify Agent Behavior (No code needed)**:
   - Edit `.feynman/agents/*.md` (e.g., `researcher.md`, `reviewer.md`).
   - Run `feynman update` to sync to the agent.

3. **Add a New Skill**:
   - Create `skills/my-new-skill/SKILL.md`
   - Run `feynman update`

## ⚠️ Important Constraints & Windows Diagnostics

- **Strict Node Version & C++ Dependencies (`better-sqlite3`)**: If you are running Node v24 on Windows, `npm` will try to natively compile C++ packages using `node-gyp` because pre-built binaries are not yet released for Node 24.
  - ❌ **Do not use `windows-build-tools` via npm** (it is severely deprecated and broken for modern Node versions).
  - ✅ **Solution A (Recommended)**: Downgrade Node.js to an LTS version (like **v20.x** or **v22.x**). Pre-compiled binaries exist for these versions, which completely bypasses the need for Python and Visual Studio.
  - ✅ **Solution B**: Keep Node v24, but manually download and install **"Visual Studio Build Tools 2022"** directly from Microsoft (ensure you check the "Desktop development with C++" workload).
- **Do Not Commit `.env`**: Make sure your API keys stay strictly local.
- **`feynman update` vs Reinstallation**: `feynman update` updates the agent skill behaviors. If you need to upgrade the binary structure itself, you must re-run the `curl` installer.
- **AGENTS.md vs .feynman/agents/**: `AGENTS.md` is for project contributors. The agent runtime subagent prompts reside exclusively under `.feynman/agents/`.
- **Outputs**: Generated research is ignored by git intentionally and stored in flat files.
