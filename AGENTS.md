# AGENTS.md

Rules and principles for agents working on **this** project.

---

## 1. Core Rules

### 1.0 Document Conventions

When updating this document, append new information or sections. Do NOT delete or overwrite existing content unless explicitly directed. Always ask before making structural changes. When in doubt, keep it.

### 1.1 Forbidden Patterns

The following are **strictly prohibited**:

- Hardcoded secrets, API keys, or credentials.
- `console.log()` / `console.*` statements in `src/` or `test/` code (enforced by oxlint `no-console` override).
- Unused variables or imports (enforced by oxlint `no-unused-vars`).
- Mutating an array while iterating over it.
- Blocking I/O inside async functions.
- Bypassing the request/response pipeline.

### 1.2 Security Rules

Follow the [OWASP Top 10](https://owasp.org/www-project-top-10/) for every piece of code written:

- Never store plaintext secrets. Use environment variables.
- Validate and sanitize all user input.
- Never expose internal paths or stack traces in error responses.
- Strip PII before logging.
- Validate all outbound URLs against an allowlist.

### 1.3 Git Operations

- **Never rebase under any circumstance without explicit agreement from the user.** Never assume your decision is correct.
- **Never amend a commit.** Use additional commits instead.
- Never force push.
- **Skill execution is implied authorization.** When a skill is executing — standalone or as part of a chained workflow — the skill's own directives constitute the user's authorization for the git operations it performs (staging, committing, pushing, and opening a PR on the branch it created). Do not halt to request explicit agreement for these. The prohibitions above (rebase, amend, force-push) still apply and are never implied by skill execution.

### 1.4 Core Principles

- **DRY**: Extract repeated logic into functions or utilities. No copy-paste code blocks greater than three lines.
- **KISS**: Prefer simple, readable code over clever solutions. If a solution requires more than three levels of indentation or a helper function with more than 10 lines, reconsider it.
- **YAGNI**: Do NOT build features, abstractions, or configurations not required by the current spec. No generic "future-proof" wrappers.
- **No Unneeded Refactoring**: Do not refactor working code for style, naming, or structure unless it directly addresses a bug, improves performance, or is required by the current spec.
- **Single Responsibility**: Each module, class, and function must have one reason to change.
- **Open/Closed**: Extend via composition — not by modifying existing logic.
- **Dependency Inversion**: Depend on abstractions for external services. Inject implementations.

---

## 2. Project Context

tiny-httptest is a lightweight HTTP test framework. It validates CORS, captures cookies & HTTP response headers (including etags), and reuses them for sequential tests.

### 2.0 Expected Project Layout

```
src/
  constants.js   # Shared string constants
  httptest.js    # HTTPTest class + httptest() factory
  regex.js       # Shared regular expressions
  shared.js      # Shared capture stores (etags, jar, captured)
test/
  server.js      # Woodland-based test server fixture
  tinyhttptest_test.js  # Test suite (Implicit & Error proofs)
  www/           # Static file fixtures
dist/            # Built output (cjs + esm)
types/           # TypeScript declarations
```

### 2.1 Quick Commands

| Command               | Purpose                                        |
|-----------------------|------------------------------------------------|
| `npm run build`       | Build `dist/` via rollup                       |
| `npm run lint`        | oxlint + oxfmt check                           |
| `npm run fix`         | oxlint --fix + oxfmt --write                   |
| `npm test`            | lint + build + run test suite                  |
| `npm run coverage`    | Run tests with coverage report                 |
| `npm run test-setup`  | Generate `test/www` static fixtures            |
| `npm run types`       | Generate TypeScript declarations               |

---

## 3. JavaScript Conventions

### 3.1 Language & Tooling

- **Runtime**: Node.js >= 24 (`engines` in `package.json`).
- **Module system**: ESM (`"type": "module"`), dual CJS/ESM output via rollup.
- **Formatting**: `oxfmt` (tabs, indent width 4, line width 120).
- **Linting**: `oxlint` (`no-unused-vars` error; `no-console` error in `src/` & `test/`).
- **Testing**: `node --test` with `--experimental-test-coverage`.
- **Git hooks**: `husky` (pre-commit runs `npm run build && npm run coverage`).

### 3.2 Style

- Use tabs for indentation. Maximum line length: 120 characters.
- Follow the project's existing conventions in `src/` (see `httptest.js`).
- Constants: `UPPER_SNAKE_CASE` (see `src/constants.js`).
- Functions/methods: `camelCase`.

### 3.3 Error Handling

- Throw typed `Error` instances with descriptive messages.
- Never swallow exceptions silently.
- Validate inputs and throw early (e.g., `Invalid HTTP method`).

### 3.4 Async

- Use `Promise`-based APIs consistently. Never mix blocking I/O in async contexts.
- All request/response handling is asynchronous.

### 3.5 Testing

- Each public function or class must have at least one test.
- Tests live in `test/`.
- Mock external services — no real API calls in tests (except the intentional `https://google.com/` HTTPS proof).
- Test filenames: `test/<module>_test.js`.

---

## 4. Framework Conventions

### 4.1 HTTP Test API

- Factory: `httptest({ url, method, body, headers, timeout })`.
- Class: `HTTPTest` (extendable for custom test runners).
- Chainable methods: `.cookies()`, `.etags()`, `.cors()`, `.captureHeader()`, `.reuseHeader()`, `.expectStatus()`, `.expectHeader()`, `.expectBody()`, `.expectValue()`, `.json()`, `.end()`.
- `end()` returns a `Promise` resolving with the instance or rejecting with an `Error`.

### 4.2 Test Server

- The test suite uses a Woodland-based server fixture (`test/server.js`).
- The server produces a structured response shape: `{ data, error, links, status }`.
- Static files are served from `test/www` with ETag support.

### 4.3 CORS

- CORS is validated via the `cors()` method.
- Pre-flight `OPTIONS` requests return `200` with the `allow` header.
- Error cases must pass `false` as the second argument to `cors()` to not expect CORS headers.

---

## 5. Git Conventions

### 5.1 Commit Messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add file upload endpoint with whitelist validation
fix: correct JWT audience claim validation
docs: update AGENTS.md with new config variables
test: add graph node unit tests for file_processor
chore: pin all dependencies in pyproject.toml
```

### 5.2 Branching

- Main branch is `master`.
- Feature branches: `feat/<short-desc>`, `fix/<short-desc>`, `docs/<short-desc>`, `test/<short-desc>`, or `chore/<short-desc>`.
- Never commit directly to `master`. Always create a feature branch first, then open a PR targeting `master`.

### 5.2.1 Agent Workflow

When auditing or modifying AGENTS.md (or any file):
1. Create a feature branch: `git checkout -b docs/<short-desc>` (or `feat/`, `fix/`).
2. Make changes and commit on the feature branch.
3. Push the feature branch and open a PR with `gh pr create --base master`.
4. Never commit or push directly to `main` or `master`.

### 5.3 Code Review

- All changes require at least one other reviewer (automated checks are mandatory but not sufficient).
- No merging without passing CI (lint → build → test).
- PR descriptions must reference related items from design documents.

### 5.4 Pull Request Templates

If a `.github/PULL_REQUEST_TEMPLATE.md` file exists, it MUST be used when creating PRs. Fill out every section — do not leave any section blank. If a section does not apply, write `N/A` rather than skipping it.

---

## 6. Operational Rules

Session learnings — critical gotchas that affect how code must be written and tested.

### 6.1 Coverage

The test suite enforces **100% code coverage** via `--experimental-test-coverage`. Every new function or class needs test coverage. No exceptions.

```bash
npm run coverage
```

### 6.2 Pre-commit Hook and dist/

The `pre-commit` hook runs `npm run build` then `npm run coverage`. If the hook modifies a staged file (e.g., regenerates `dist/`), `git commit` fails. Do not amend to fix it — §1.3 forbids amending outright. Add a follow-up commit instead.

### 6.3 Pre-commit Runs Tests

The pre-commit hook runs `npm run build && npm run coverage` in addition to linting. A commit can fail due to test failures or insufficient coverage, not just lint.

### 6.4 Test Server Webroot

The `startServer()` fixture accepts an optional `webroot`. When it is omitted, the static-file handler must return a `404` for asset requests rather than throwing on a missing root. Always guard against a missing `webroot` in the static handler.

### 6.5 Test Server Stop

`startServer()` returns a `stop()` that must be awaited (returns a `Promise`). The `after` hooks in the test suite `return app.stop()` so the port is released before the next `describe` block binds it. Never call `stop()` without awaiting it — this causes an `EADDRINUSE` race and a hang.

### 6.6 Unreachable Code

Code that can never execute is a smell. Remove dead code to avoid coverage gaps and confusion.

---

## 7. Session Learnings

Discovery notes about the codebase.

### 7.1 README is the source of truth for project layout

The `README.md` may show a more up-to-date project structure. When in doubt, use it to verify the layout in section 2.0.

---

## 8. Checklist Before Marking a TODO Complete

- [ ] No hardcoded secrets or credentials introduced.
- [ ] No `console.*` statements in `src/` or `test/`.
- [ ] No unused variables or imports.
- [ ] Unit tests written and passing.
- [ ] `npm run lint` passes (oxlint + oxfmt).
- [ ] `npm run build` passes.
- [ ] 100% code coverage maintained (pre-commit will enforce this).
- [ ] Threat model considerations addressed in PR description.
