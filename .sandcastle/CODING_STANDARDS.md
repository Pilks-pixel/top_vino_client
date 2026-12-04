# Coding Standards

<!-- Customize this file with your project's coding standards.
     The reviewer agent loads it during code review via @.sandcastle/CODING_STANDARDS.md
     so these standards are enforced during review without costing tokens during implementation. -->

## Style

- Use named exports for feature components and shared helpers. Follow the tool's
  convention in configuration files.
- Keep a helper alongside its feature until a second caller needs the same
  behavior.
- Use comments to explain why an invariant, workaround, or trade-off exists.


## Testing

- Every public function must have at least one test
- Use descriptive test names that explain the expected behavior
- Test route and screen behavior through visible output and user interactions.
  Use Testing Library role and accessible-name queries for controls.
- When API handling changes, exercise the generated client with `fetch` stubbed.
  For response-validation changes, verify that malformed responses are rejected
  before they reach the Query cache.
- For a bug fix, cover the behavior that previously failed at the nearest
  public interface.

## Architecture

- Keep modules focused on a single responsibility
- Prefer composition over inheritance
- Keep route definitions and the shared shell in `src/app`. Keep screens and
  feature-specific logic in `src/features/<feature>`.
- Use the generated SDK and TanStack Query options for API operations. Update
  the OpenAPI input or generator config and regenerate when the contract changes.
- Keep server data and request status in TanStack Query. Use React state for
  transient interactions such as revealing an answer or editing an unsaved field.
- Render actionable loading, empty, and error states where a screen depends on
  API data.
- Use `useState` for independent values. Prefer `useReducer` when several
  values change together under named actions, such as revealing an answer,
  submitting a review, and retrying a failed save.
- Keep shared state in the closest common parent. Use feature-scoped context
  when several descendants need it and intermediate components would only
  pass it through.
- Configure a shared TanStack Router error fallback for routes that fail to
  load or render. Override it with a route-specific `errorComponent` when
  that route can offer a more useful recovery action. Show a plain-language
  message and a way to retry or navigate away.
- Handle recoverable action failures where the action started. If saving
  a card fails, show the error in the editor and preserve the user's edits.
  
## Git Conventions

### Branching Strategy

**GitHub Flow:**

- Feature branches from `main`: `feature/issue-{number}-{brief-description}`
- Sub-task branches from feature: `feature/issue-{number}-subtask-{description}`
- Never commit directly to `main`
- Delete branches after merge

### Commit Messages

**Conventional Commits format:**

```text
<type>(<scope>): <subject>

<body>

<footer>
```

**Types:**

- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation only
- `refactor`: Code refactoring (no behaviour change)
- `test`: Adding or updating tests
- `chore`: Maintenance tasks

