# design-system-viewer — agent instructions

## Records

Every fact has one home; other records cite it.

| Area | Home | Single home for |
|---|---|---|
| 1 Plan | `docs/superpowers/plans/` (dated files, for example `2026-10-11-ds-viewer-0.5.md`) | the plan for a piece of work: tasks, order, gates |
| 2 Specs and design reference | `docs/superpowers/specs/` and `docs/design/` (dated HTML mockups, marked `-approved` once approved; `presentation-fitness-rules-spec.md`) | the approved design and its rationale |
| 3 Decisions | `docs/decisions/` ([`INDEX.md`](docs/decisions/INDEX.md) is generated navigation only) | new rulings and open questions, with rationale |
| 4 Work items | GitHub issues in [krapwoo/design-system-viewer](https://github.com/krapwoo/design-system-viewer), filed through `.github/ISSUE_TEMPLATE/` (Bug, Improvement) | work scope, checklists, discussion and completion history |
| 5 Status | [GitHub issue list](https://github.com/krapwoo/design-system-viewer/issues) for open/closed state only | no current home for workflow stage or priority |
| 6 Change and approval | commits, PRs, CI (`.github/workflows/ci.yml`), tags and releases (`.github/workflows/release.yml`) | what changed and was verified |
| 7 Evidence | `docs/pr-evidence/<topic>/` for new tracked PR evidence | selected rendered proof for a change |
| 8 Handoffs | `docs/superpowers/handoffs/<date>-<release>/` (one exists, `2026-10-08-ds-viewer-0.4/`) | dated release context only, not new private run briefs |
| 9 User-visible changes | `.changes/` (one note per change; format in `.changes/README.md`) and `CHANGELOG.md` | what users will notice |
| 10 Contract | this section, `CONTRIBUTING.md`, `.github/PULL_REQUEST_TEMPLATE.md`, the README page guide, `docs/superpowers/release-workflow.md` | the practice itself |
| 11 Cross-project | WooVault | written only by Default Hermes through handoffs; never edited from this repo |

**Never a home:** chat, temporary files, caches, session history.

A Projects board is deferred. If one is approved later, it owns prioritization and workflow stage only. Board visibility is separate from issue visibility. Public issues stay public, and contributors do not need access to a private board to file or follow them.

Keep historical rulings and questions citable at their original plan or spec paths. Keep existing evidence and links in both evidence trees, including `docs/design/evidence/`. Private run briefs and returns, and local evidence such as raw captures and logs, stay in ProjectFiles outside this repository.

### Decision records

Use `docs/decisions/W-NNNN.md` for a ruling and `docs/decisions/O-NNNN.md` for an open question, with four digits per ID. Never rename, recycle or backfill IDs. Start with `# Title` on the first line, then one `Status: value` line, then nonempty rationale or question text in the Markdown body. Headings and metadata alone do not count. Put reserved fields on whole, unindented metadata lines before the first body heading, with one value per line. All fields except `Cites:` are singletons. Put fenced examples in the body.

- A ruling is `proposed`, `accepted` or `superseded`. Use `accepted` only after actual authorized approval and include a nonempty `Approval:` reference. Keep the superseded record and add `Superseded-by: W-NNNN` pointing to its successor. Use `Superseded-by:` only on a superseded ruling.
- A question is `open` or `resolved`. For `open`, include a nonempty `Reference:` to the issue or the deciding plan phase. For `resolved`, include `Resolved-by: W-NNNN` pointing to its ruling. Use `Resolved-by:` only on a resolved question.
- Lineage must point to an existing ruling other than the record itself. For an explicit local citation, use one `Cites: W-NNNN` or `Cites: O-NNNN` line per target. In other files, link directly to the record path.

Run `npm run check:decisions -- --write` to regenerate only the derived index after changing records, then run `npm run check:decisions`. The read-only check used by PR CI checks record form, including body text presence and state-appropriate lineage, local target existence and exact index freshness. It does not scan historical files or verify approval authenticity, provenance, peer conventions, reference reachability or rationale quality. Reviewers check that approval is real and that each open question refers to the right issue or deciding phase.

**Definition of done for any change:** follow `CONTRIBUTING.md` ("What a pull request needs") and the PR template checklist.
