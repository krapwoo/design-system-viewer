# design-system-viewer — agent instructions

## Records

Every fact has one home; other records cite it. Each home below was checked in the repository on 2026-12-08. A row marked **gap** has no home yet and is not invented here.

| Area | Home | Single home for |
|---|---|---|
| 1 Plan | `docs/superpowers/plans/` (dated files, for example `2026-10-11-ds-viewer-0.5.md`) | the plan for a piece of work: tasks, order, gates |
| 2 Specs and design reference | `docs/superpowers/specs/` and `docs/design/` (dated HTML mockups, marked `-approved` once approved; `presentation-fitness-rules-spec.md`) | the approved design and its rationale |
| 3 Decisions | **gap** — no decisions folder or checker exists; a decision lives in the spec or plan that made it | decisions and open questions, with rationale |
| 4 Work items | GitHub issues in [krapwoo/design-system-viewer](https://github.com/krapwoo/design-system-viewer), filed through `.github/ISSUE_TEMPLATE/` (Bug, Improvement) | follow-ups and bugs |
| 5 Status | **gap** — no board is verified for this repository | where work stands |
| 6 Change and approval | commits, PRs, CI (`.github/workflows/ci.yml`), tags and releases (`.github/workflows/release.yml`) | what changed and was verified |
| 7 Evidence | `docs/pr-evidence/<topic>/` (before and after screenshots) and `docs/design/evidence/<date>-<topic>/` (for example `2026-10-06-studio-matrix/VERIFICATION.md`) | rendered proof for a change |
| 8 Handoffs | `docs/superpowers/handoffs/<date>-<release>/` (one exists, `2026-10-08-ds-viewer-0.4/`) | restart notes and worker briefs and returns for that piece of work |
| 9 User-visible changes | `.changes/` (one note per change; format in `.changes/README.md`) and `CHANGELOG.md` | what users will notice |
| 10 Contract | this section, `CONTRIBUTING.md`, `.github/PULL_REQUEST_TEMPLATE.md`, the README page guide, `docs/superpowers/release-workflow.md` | the practice itself |
| 11 Cross-project | WooVault | written only by Default Hermes through handoffs; never edited from this repo |

**Never a home:** chat, `/tmp`, caches, session history.

**Gaps.** Rows 3 and 5 have no home. Until Wooho approves one, record a decision in the spec or plan that made it. Whether `docs/pr-evidence/` or `docs/design/evidence/` is the evidence home for a new change is not yet settled: both exist, and `CONTRIBUTING.md` asks only for screenshots in the pull request. Naming one is a separate diff.

**Definition of done for any change:** follow `CONTRIBUTING.md` ("What a pull request needs") and the PR template checklist.
