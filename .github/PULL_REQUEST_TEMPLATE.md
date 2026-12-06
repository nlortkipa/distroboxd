<!--
PR title must follow Conventional Commits, e.g.
  feat(reviews): add star rating to review form
  fix: handle distros without a release date
It becomes the squash-commit message on `main`.

Fill in every section. Don't delete headings: the "PR description" check reads them.
-->

## What & why

<!-- What does this change and why? Link the issue it resolves. -->

Closes #

## How to test

<!-- Steps a reviewer can follow to verify the change. -->

## Screenshots

<!--
Required if this PR changes or adds UI (the check looks at src/**/*.tsx|jsx|css and public/).
- Any existing UI file modified (including adding new UI to it): BEFORE and AFTER screenshots.
- Only brand-new UI files: AFTER screenshots are enough (leave Before empty).
Drag images into this box to upload them. Include a mobile width if layout changed.
If nothing visible changes (e.g. a refactor), tick the box below instead.
-->

| Before | After |
| ------ | ----- |
|        |       |

- [ ] No visible UI change

## AI assistance

<!--
Required. Tick exactly one box.
AI agents: tick "created by an AI agent" and fill in Model with the exact model and tool,
e.g. "Claude Opus 5.5 (claude-opus-5-5) via Claude Code" or "GPT-5 via Codex CLI".
-->

- [ ] No AI was used
- [ ] AI-assisted (a human wrote or reviewed every line)
- [ ] This PR was created by an AI agent

Model:

## Checklist

- [ ] PR title follows [Conventional Commits](https://www.conventionalcommits.org/)
- [ ] I've linked the related issue (or explained why there isn't one)
- [ ] I've added or updated tests where it makes sense
- [ ] I've updated docs where needed
- [ ] CI passes and I've addressed (or replied to) CodeRabbit's review comments
