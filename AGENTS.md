# DORMLY Agent Instructions

## Required Context

Before making changes, read:

- `docs/DORMLY_CONTEXT.md`
- `docs/UI_DECISIONS.md`
- `docs/SCREEN_REQUIREMENTS.md`
- `docs/architecture/ARCHITECTURE.md`
- `docs/architecture/PROJECT_STRUCTURE.md`

Use current code as the final source of truth when documentation and implementation differ.

## Current UI Workflow — User Decision 2026-11-23

- All previous UI/UX plans, phase/batch roadmaps, header concepts and visual migration specifications are canceled as implementation authority. Historical reports remain records; their proposed next steps do not authorize work.
- Read `docs/ui-ux/CURRENT-UI-WORKFLOW.md`. Change only the screen/UI the user requests and necessary shared components; do not automatically start another screen, batch or phase.
- Keep screens consistent in colors, iconography, typography, spacing, radius, component patterns and interaction feedback, using current UI and user-accepted choices. Do not force withdrawn layouts/specifications onto new screen work.
- Use Resident Detail and Room Detail as the default reference for type and sizing in future UI work. Follow the current standard in [docs/UI_DECISIONS.md](docs/UI_DECISIONS.md#chuẩn-cỡ-chữ-và-kích-thước-ui--2026-12-07) and preserve approved screen-specific choices.
- Verify the actual route/title/entry point before editing. Preserve current functionality and unrelated screens; inspect shared-component consumers and compatibility before changing defaults.
- Keep existing validation/reporting requirements. Canceling plans does not request a global source rollback or deletion of historical reports.

## Working Rules

- Change frontend files only. Backend at `D:\Study\DormlyBackend` is read-only; report requested features that cannot be implemented with current backend APIs instead of modifying backend.
- Keep existing Expo Router routes, tabs, guards and detail stacks until an explicitly approved routing batch. Feature migration may replace a route body with a thin entry to its owning screen while preserving navigation behavior.
- Use the current feature folders for routine changes. In an approved architecture batch, use `docs/architecture/ARCHITECTURE.md`, `docs/architecture/PROJECT_STRUCTURE.md` and existing imports and callers to identify the owning feature before moving business code. Keep shared UI and infrastructure independent of feature screens.
- Use existing backend APIs as the primary data source. Introduce mock data to production only when explicitly requested. Isolate test fixtures and approved demo data from production implementations.
- Use NativeWind and existing shared components before adding new styling patterns.
- Use `sonner-native` for new user feedback instead of React Native `Alert`.
- Do not infer unimplemented requirements from `docs/DORMLY.pdf`.
- Do not broadly refactor or restyle legacy student/auth screens unless requested.
- Run TypeScript validation and lint after code changes.

## Durable Architecture Rules

- Keep screens, business components, API modules, hooks, types, query keys and utilities in the feature that owns the behavior. Root shared modules serve reusable UI or infrastructure. Share implementations across roles when behavior is the same.
- Use canonical Student, Operations and Admin routes for new internal navigation. Preserve required legacy compatibility routes and use them only for verified compatibility needs. Read `docs/architecture/ROUTE_MAP.md` before route work and `docs/architecture/ACCESS_CONTROL.md` before permissions work. Validate backend authorization before changing a guard.
- Import directly from the owning feature or shared module. Keep compatibility barrels out of new imports. Introduce a barrel only for a clear public module boundary. Keep dependencies acyclic and shared UI independent of feature screens.
- Read `docs/architecture/DATA_MANAGEMENT.md` and `docs/architecture/API_CONTRACTS.md` for data work. Reuse existing query key factories and account-aware scopes. Include the resource and relevant parameters and authorization scope in keys. Preserve isolation, invalidation and refetch behavior, and keep contracts aligned with the backend.
- Reuse Dormly Everyday shared UI, equivalent semantic tokens and the current Header infrastructure. Preserve approved screen-specific exceptions and limit UI changes to the requested scope.
- For ordinary buttons, read `docs/ui-ux/button-color-system/BUTTON_COLOR_SYSTEM.md` and reuse `ActionButton`, `IconButton`, or `LabeledButton` with the centralized recipes. Choose `colorStyle` by emphasis, `colorFamily` by action meaning, and `size` by layout. Keep the three independent, including surface border width and icon color. Use the resolved foreground for icons and keep Ghost transparent and borderless in every state, with opacity feedback on content only.
- Keep feature-specific HEX overrides, duplicate recipe tables, new legacy variant callers, Pastel Light, and Modern Muted out of ordinary buttons. Use explicit documented exceptions for specialized controls and approved layouts. Review the existing shared button API before adding a new button component.
- Name files and symbols by their responsibilities. Extract sections and complex logic when doing so improves discoverability. Avoid unnecessary wrappers, abstractions, placeholders and empty directories.

## Architecture Refactoring

- Before starting a batch, verify the branch, working tree and approved scope against the current code and architecture docs. Read any available reports relevant to that scope.
- Use `npm run typecheck`, `npm run lint -- --no-cache`, and `npm test` for architecture validation. Record a baseline from the current checkout before editing, compare the results after the changes, and record actual commands, exit codes and test counts.
- Write architecture batch reports to `docs/architecture/reports/PHASE-{N}-{BATCH_ID}-REPORT.md` and phase summaries to `docs/architecture/reports/PHASE-{N}-SUMMARY.md`. Apply the reporting requirements below. Keep repository-internal Markdown local.
- Stop at the approved batch boundary. Keep APIs, business rules, permissions, query behavior and Dormly Everyday UI intact. Native and visual checks for this refactor are performed by the user.
- Obtain approval for future architecture batches and phases before starting them. Advance across multiple batches only when the user explicitly authorizes that scope. Keep Git staging and commits manual unless explicitly requested.

## Documentation Maintenance

- Update the relevant context document when changing routes, screen behavior, data contracts, or durable UI decisions.
- Keep these documents concise and based on confirmed repository behavior.



---

## Mandatory Batch and Phase Reporting

These permanent requirements apply to all future development work in the Dormly repository, including all UI/UX implementation batches and phases. Preserve historical reports and apply these rules to future work.

## 1. Mandatory Batch Reports

After completing every implementation batch, create a Markdown report. For architecture refactoring use the path above. For other batches use:

docs/ui-ux/reports/PHASE-{N}-{BATCH_ID}-REPORT.md

Example:
docs/ui-ux/reports/PHASE-3-I03-REPORT.md

Each batch report MUST contain:

### 1. Executive Summary
- Batch name and objective
- Completion status
- Short summary of completed work

### 2. Changes Made
- Detailed description of implemented changes
- New components or utilities
- Updated components
- Removed or deprecated code, if any
- Important design or architecture decisions

### 3. Modified Files
Provide a table containing:
- File path
- Change type: Added / Modified / Deleted
- Description of the change
- Reason for the change

List all files changed by the batch, including tests, configuration and documentation. Distinguish batch changes from pre-existing user changes.

### 4. UI/UX Improvements
Explain:
- What was improved
- How the changes affect the user experience
- Which screens or roles are affected
- Differences compared with the previous implementation

Include before/after screenshots when actual captures are available. Never invent screenshots.

### 5. Functional Preservation
Verify and report whether existing behavior is preserved:
- API integrations
- Business logic
- Authentication and authorization
- Navigation
- Forms and validation
- State management
- React Query behavior
- Existing Student, Staff, and Admin functionality

Clearly distinguish verified behavior from behavior inferred through code inspection.

### 6. Validation Results
Report:
- TypeScript check results
- ESLint results
- Automated test results
- Relevant targeted tests
- Native device testing when available
- New versus pre-existing errors

Include actual commands, exit statuses, test counts and relevant evidence.

Do not claim success for checks that were not executed.

### 7. Known Issues and Risks
- Existing unresolved issues
- New issues discovered
- Unverified scenarios
- Potential compatibility problems
- Recommended mitigation

### 8. Next Steps
- Recommended next batch
- Dependencies
- Remaining tasks
- Items requiring user approval

## 2. Mandatory Phase Reports

After all approved batches within a phase are completed, create a phase summary. For architecture refactoring use the path above. For other phases use:

docs/ui-ux/reports/PHASE-{N}-SUMMARY.md

The phase report must contain:

1. Original phase objectives
2. Completed batches
3. Summary of all implemented changes
4. Major UI/UX improvements
5. Components added, modified, or removed
6. Consolidated changed-file inventory
7. Functional preservation and regression results
8. Overall validation and testing results
9. Remaining issues and limitations
10. Final deliverables
11. Preparation and recommendations for the next phase

Link to all relevant batch reports.

Do not mark a phase as complete until the approved phase scope is finished and its report is created.

## 3. Reporting Quality Requirements

All reports must:

- Be written in Vietnamese.
- Preserve exact technical names, paths, commands, and identifiers in English.
- Be clearly structured with Markdown headings and tables.
- Explain technical changes in understandable language.
- Describe actual implemented changes, not planned or assumed changes.
- Distinguish completed, incomplete, blocked, and unverified work.
- Record real validation results.
- Avoid fabricated metrics or test outcomes.
- Identify pre-existing errors separately from newly introduced errors.
- Include exact paths for modified files.
- Remain understandable without reading the full Codex conversation.

## 4. Execution Requirements

For every future implementation batch:

1. Read applicable specifications and any available reports relevant to the approved scope.
2. Inspect the current repository and working-tree changes.
3. Implement only the approved scope.
4. Run relevant validation.
5. Create or update the batch report.
6. Summarize results and remaining issues.
7. Stop at the approved batch boundary unless explicitly authorized to continue.

For every completed phase:

1. Review all relevant batch reports.
2. Consolidate the actual implementation results.
3. Create the phase summary.
4. Report incomplete or unverified work.
5. Stop before beginning the next phase unless approved.

## 5. Strict Constraints

- Documentation must never replace actual validation.
- Do not modify business logic merely to satisfy report requirements.
- Do not automatically continue into the next batch or phase without permission.
- Do not delete or overwrite previous historical reports.
- Do not modify unrelated project instructions in AGENTS.md.
- Do not stage or commit files automatically unless explicitly requested.
- Do not mark a batch as completed if required deliverables or validation are unresolved; report the limitation clearly.
