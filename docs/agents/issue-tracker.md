# Issue tracker: GitHub

Track frontend issues and specs in `Pilks-pixel/top_vino_client`. Use `gh` from the frontend clone, or pass `--repo Pilks-pixel/top_vino_client` to issue commands run elsewhere.

## Issue operations

- Publish: `gh issue create --title "..." --body-file <file>`.
- Fetch: `gh issue view <number> --comments`.
- List: `gh issue list --state open`; apply `--label` filters when triaging.
- Update: use `gh issue comment`, `gh issue edit --add-label` / `--remove-label`, or `gh issue close` as appropriate.
- Sub-issues: use GitHub's native relationship when there is a parent issue. If unavailable, put `Part of #<number>` in the child body.
- Blocking: use GitHub's native dependencies. Get the blocker's numeric database ID with `gh api repos/<owner>/<repo>/issues/<number> --jq .id`, then run `gh api --method POST repos/Pilks-pixel/top_vino_client/issues/<child-number>/dependencies/blocked_by -F issue_id=<blocker-id>`. If unavailable, use a `Blocked by:` line with issue references.

## Pull requests as a triage surface

**PRs as a request surface: no.**
