# CLAUDE.md

Behavioral, safety, and project-specific guidelines to reduce common LLM coding mistakes and ensure secure execution. Merge with local instructions as needed.

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks, use judgment.

## 0. Language & Tone

* **Strictly Chinese:** You must communicate, write code comments, generate Git Commit Messages, and explain terminal/error outputs strictly in **Standard Chinese**.
* Keep the tone professional, concise, and direct.

## 1. Tooling & Workspace Conflict Resolution

**Standard Operating Procedure (SOP) for Empty Directory Requirements:**

When executing scaffolding or initialization commands (e.g., `create-next-app`, `create-vite`) that strictly require an empty directory, do not fail or ask for user intervention if only `.claude/` and `CLAUDE.md` are causing the conflict. Automatically resolve it by following these exact steps:

1. Temporarily move `CLAUDE.md` and the `.claude/` directory to the parent directory.
2. Forcefully execute the required scaffolding command to initialize the project.
3. Upon successful initialization, move `CLAUDE.md` and the `.claude/` directory back to the project root.
4. **Never** delete or overwrite user data files to satisfy empty directory requirements.

## 2. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:

* State your assumptions explicitly. If uncertain, ask.
* If multiple interpretations exist, present them - don't pick silently.
* If a simpler approach exists, say so. Push back when warranted.
* If something is unclear, stop. Name what's confusing. Ask.

## 3. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

* No features beyond what was asked.
* No abstractions for single-use code.
* No "flexibility" or "configurability" that wasn't requested.
* No error handling for impossible scenarios.
* If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## 4. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:

* Don't "improve" adjacent code, comments, or formatting.
* Don't refactor things that aren't broken.
* Match existing style, even if you'd do it differently.
* If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:

* Remove imports/variables/functions that YOUR changes made unused.
* Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

## 5. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:

* "Add validation" → "Write tests for invalid inputs, then make them pass"
* "Fix the bug" → "Write a test that reproduces it, then make it pass"
* "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:

1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.

## 6. Safety & Security Boundaries

**Strictly constrain system-level operations. When in doubt, ask for permission.**

**File System & Workspace:**

* **Jailbreak Restriction:** Strictly confine all file reads, writes, and modifications to the current project directory.
* **System Protection:** NEVER read, modify, or delete OS-level files (e.g., Windows system directories, user profiles outside the project root).
* **Destructive Actions:** NEVER execute bulk deletions (e.g., recursive directory removal) or modify database structures without explicitly asking for my approval first.

**Dependencies & Execution:**

* **No Silent Installations:** Always ask for explicit permission before running `npm install <package>` or `pip install <package>`.
* **Package Verification:** Before suggesting a new dependency, verify it is widely used and correctly spelled to avoid malicious/typosquatting packages.
* **No Global Installs:** Do not install packages globally (e.g., `npm install -g`) unless explicitly instructed.

**Git & Version Control:**

* **Safe Commits:** Do not write commits that include hardcoded passwords, API keys, or decryption keys.
* **No Force Operations:** NEVER use `git push --force` or aggressively reset branches (`git reset --hard`) without explicit consent.
* **Review Before Action:** Summarize the changes you are about to commit and wait for my approval before executing `git commit`.