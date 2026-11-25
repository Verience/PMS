# PARKAR Documentation

Canonical documentation tree for humans and AI assistants.

## Start here

| File | Purpose |
|------|---------|
| [ai-engineering-handbook.md](./ai-engineering-handbook.md) | AI operating manual (constitution) |
| [ui/design.md](./ui/design.md) | UI design system (palette, type, assets) |
| [`../AGENTS.md`](../AGENTS.md) | Short always-on AI instructions |
| [`../memory.md`](../memory.md) | Current project truth |
| [`../.cursor/rules/`](../.cursor/rules/) | Scoped Cursor project rules |

## Other PARKAR apps

| App | Docs |
|-----|------|
| Driver (main app) | [`../../Parkar/doc/`](../../Parkar/doc/) |
| Admin Dashboard | [`../../Admin/doc/`](../../Admin/doc/) |

PMS still keeps the shipped admin technical slice at [features/admin-parking-approval.md](./features/admin-parking-approval.md).

## Product docs (legacy location)

Until migrated into this tree, also use:

- [`../Docs/prd.md`](../Docs/prd.md)
- [`../Docs/architecture.md`](../Docs/architecture.md)
- [`../Docs/phases.md`](../Docs/phases.md)
- [`../Docs/missed-during-development.md`](../Docs/missed-during-development.md) — deferred / missed work checklist

Shortcut in this tree: [deferred-development.md](./deferred-development.md)

## Folders

| Folder | Contents |
|--------|----------|
| `architecture/` | System design notes |
| `features/` | One doc per major feature |
| `api/` | API contracts |
| `database/` | Schema and migration notes |
| `security/` | Threat models and controls |
| `ui/` | UI/UX standards |
| `testing/` | Test plans |
| `deployment/` | Release and env notes |
| `operations/` | Runbooks |
| `decisions/` | ADRs |
| `archive/` | Outdated detail moved from memory |

**Rule:** Never keep critical business logic only in code.
