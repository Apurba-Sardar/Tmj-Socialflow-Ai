# Shared app shell

Date: 2026-12-15
Status: awaiting review

## Goal

Every signed-in page uses one navigation frame: a sidebar on desktop and a bottom bar on phones. This is the first of three UI releases; the dashboard redesign and the AI Pipeline redesign follow as separate specs and inherit this shell.

Success means:

- Moving between any two pages never changes the navigation's position, contents, or style.
- Every page in the app is reachable from the navigation, on every screen width.
- On a phone, the main destinations are one tap away without opening a menu.
- No page loses a feature it has today.

## Out of scope

- Redesigning the content of any page. Page bodies keep their current layout.
- Replacing the roughly 300 hardcoded Tailwind colours inside page components. That happens per page in the later releases.
- Any API or data change.
- The signed-out pages (login, register, password reset, email verification).
- Notifications, search, or settings as shell-level features. They stay where they are today, inside the dashboard.

## Current state

The app has five different navigation implementations:

| Page                             | Navigation today                                              |
| -------------------------------- | ------------------------------------------------------------- |
| Dashboard                        | Own sidebar with 11 links (5 are in-page anchors), own header |
| Scheduler                        | Own sidebar with 5 links, own header                          |
| Media library                    | Own sidebar with 3 links, plus the shared top bar             |
| WordPress hub                    | Own sidebar, plus the shared top bar                          |
| AI Pipeline, Campaigns, Channels | Shared top bar only (7 links)                                 |
| WordPress post detail            | Own header with a back link, no navigation                    |
| Daily automation                 | No navigation at all                                          |

Consequences: the link lists disagree (Campaigns and AI Pipeline are missing from every sidebar; Daily automation is missing from the top bar), active-link styling differs, theme toggling is implemented four times, and logout is implemented three times. Below 768px the top bar's links are hidden behind a menu button; below 1024px each sidebar is hidden behind its own sheet.

## Design

### Navigation model

One list, defined once in `apps/web/src/components/navigation/nav-items.ts`:

| Group   | Items                                                                                                                        |
| ------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Publish | Dashboard `/dashboard`, Scheduler `/scheduler`, AI pipeline `/ai-pipeline`, Campaigns `/campaigns`, Automation `/automation` |
| Content | WordPress hub `/wordpress-hub`, Media `/media-library`                                                                       |
| Setup   | Channels `/admin/channels`                                                                                                   |

Each item has `href`, `label`, `icon`, and `group`. Three items are flagged `primary` for the phone bottom bar: Dashboard, Scheduler, AI pipeline.

`isActive(pathname, href)` is a pure function in the same file: exact match, or `pathname` starts with `href + '/'`. So `/wordpress-hub/123` activates WordPress hub, and `/dashboard` is not activated by other routes.

### Components

All in `apps/web/src/components/navigation/`:

- **`AppShell`** — the only component pages use.

  ```ts
  interface AppShellProps {
    user: { email: string; role?: string; displayName?: string };
    title: string;
    subtitle?: string;
    back?: { href: Route; label: string }; // shown before the title, e.g. post detail
    actions?: ReactNode; // right side of the title bar
    children: ReactNode;
  }
  ```

  It renders the page background, the sidebar (1024px and up), the title bar, the content area, and the bottom bar (below 1024px). It does not constrain content width; each page keeps its own `<main>` classes.

- **`AppSidebar`** — brand, grouped links, and at the bottom the user block (name, role), theme toggle, and logout. Width 15rem, fixed, full height.
- **`AppTitleBar`** — sticky top bar inside the content column: optional back link, title, subtitle, then `actions`. Below 1024px it also shows the brand mark at the left.
- **`AppBottomBar`** — fixed bottom bar below 1024px with the three primary items and a "More" button. Each target is at least 44px tall. Content gets bottom padding so nothing hides behind it.
- **`AppMoreSheet`** — opened by "More", using the existing `Sheet` component. It lists the remaining items by group, then the user block, theme toggle, and logout.
- **`useTheme`** hook in `apps/web/src/components/theme/use-theme.ts` — the single implementation of reading and toggling the `dark` class and the `socialflow-theme` local-storage key, which is the key `ThemeScript` reads on page load. It replaces the four copies. Today's shared top bar writes a different key (`sf-theme`), so a theme chosen there is lost on reload; this fixes that.

Logout uses the existing `LogoutButton` behaviour (POST `/api/auth/logout`, then go to `/login`), implemented once.

### Breakpoints

- **1024px and up:** sidebar visible, bottom bar hidden.
- **Below 1024px:** sidebar hidden, bottom bar visible. This covers phones and portrait tablets, replacing today's mix of 768px and 1024px cut-offs.

### Page migrations

Each page component swaps its outer wrapper for `AppShell` and deletes its private navigation. The page body is otherwise untouched.

| Page                  | Title                                            | What moves into `actions`                                  | What is deleted                                                                               |
| --------------------- | ------------------------------------------------ | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Dashboard             | Dashboard                                        | Search field, date range, "Create new", notifications bell | `DashboardSidebar`, `DashboardHeader`, the dashboard's own sheet, its theme toggle and logout |
| Scheduler             | Scheduler                                        | Whatever its header holds today besides theme and logout   | `SchedulerSidebar`, its header shell, its `navigation` list                                   |
| Media library         | Media                                            | none                                                       | `MediaSidebar`, its `navigation` list, `AppHeader` usage                                      |
| WordPress hub         | WordPress hub                                    | none                                                       | Navigation links in `HubSidebar`, `AppHeader` usage                                           |
| AI Pipeline           | AI pipeline                                      | none                                                       | `AppHeader` usage                                                                             |
| Campaigns             | Campaigns                                        | none                                                       | `AppHeader` usage                                                                             |
| Channels              | Channels                                         | none                                                       | `AppHeader` usage                                                                             |
| WordPress post detail | Post title, with `back` to the hub               | "Generate AI campaign" button                              | Its own header, its theme toggle                                                              |
| Daily automation      | Automation, subtitle from the current intro text | none                                                       | Its bare `<main>` wrapper                                                                     |

Two points need care:

- **Dashboard in-page anchors.** The dashboard sidebar's Queue, Approvals, Analytics, AI Studio and Settings links are anchors within the dashboard, not pages. They become a horizontal row of anchor links at the top of the dashboard body, so they remain available. The "Approvals" pending count stays on that link.
- **Sidebars that hold more than navigation.** Where `HubSidebar` (and any other page sidebar) contains filters or page-specific panels, that content stays in the page as a secondary column. Only brand, navigation links, user block, theme and logout are removed from it.

`app-header.tsx` is deleted once no page imports it.

### Theme wiring (added 2026-12-17, found while planning)

Two defects in `apps/web/src/app/globals.css` affect every page and are fixed first, before the shell:

- **Theme colour classes generate no CSS.** The project uses Tailwind v4 but never maps its CSS variables into Tailwind's theme. Classes such as `bg-card`, `bg-background`, `bg-muted`, `bg-primary`, `text-foreground`, `text-muted-foreground`, `text-primary`, `border-border` and `border-input` are used about 630 times in components and are absent from the compiled stylesheet, on the live site too. Cards have no surface colour, secondary text is not dimmed, borders fall back to a global rule, and active states that rely on `bg-primary` have no fill.
- **`dark:` variants follow the operating system, not the app's theme toggle.** The 431 `dark:` classes compile to `prefers-color-scheme` media queries, while the app's own colours switch on the `.dark` class. A visitor whose OS and in-app theme differ gets a mix of both.

The fix is two additions to `globals.css`:

```css
@custom-variant dark (&:where(.dark, .dark *));

@theme inline {
  --color-background: hsl(var(--background));
  --color-foreground: hsl(var(--foreground));
  --color-card: hsl(var(--card));
  --color-card-foreground: hsl(var(--card-foreground));
  --color-primary: hsl(var(--primary));
  --color-primary-foreground: hsl(var(--primary-foreground));
  --color-muted: hsl(var(--muted));
  --color-muted-foreground: hsl(var(--muted-foreground));
  --color-border: hsl(var(--border));
  --color-input: hsl(var(--input));
  --color-ring: hsl(var(--ring));
  --color-destructive: hsl(var(--destructive));
  --color-destructive-foreground: hsl(var(--destructive-foreground));
  --color-accent: hsl(var(--accent));
  --color-accent-foreground: hsl(var(--accent-foreground));
  --color-success: hsl(var(--success));
  --color-success-foreground: hsl(var(--success-foreground));
  --color-warning: hsl(var(--warning));
  --color-warning-foreground: hsl(var(--warning-foreground));
  --color-info: hsl(var(--info));
  --color-info-foreground: hsl(var(--info-foreground));
}
```

This is the largest visible change in the release: every page starts showing the colours its code already asks for. Because those classes have never rendered, some combinations will look wrong the first time they do (for example a solid `bg-primary` fill where the design has since moved to a tint). Expect a pass of small fixes per page, found by looking at each page in light and dark, and budget for it in the plan.

A regression test compiles `globals.css` together with a sample of class names and asserts that `.bg-card`, `.text-muted-foreground`, `.border-border` and `.bg-primary` are present in the output, and that a `dark:` class compiles to a `.dark` selector rather than a media query.

### Visual foundation

Kept deliberately small in this release:

- **Status tokens.** Add `--success`, `--warning`, `--info` (with `-foreground` pairs) to `globals.css` for light and dark, alongside the existing `--destructive`. Expose them to Tailwind so `bg-success/10 text-success` works.
- **Badge.** `success` and `destructive` variants use the tokens; add `warning` and `info` variants.
- **Active navigation style.** One style everywhere: tinted background with primary-coloured text and icon. The solid-fill-with-shadow style used by some sidebars today is dropped.
- **Calmer page background.** `sf-app-bg` loses the grid overlay and keeps a single faint gradient, so content carries the page.
- **Type and spacing.** No change to fonts. Title bar title is 18px semibold; sidebar links are 14px medium.

### Accessibility

- Sidebar and bottom bar are each a `<nav>` with an `aria-label`. The active link has `aria-current="page"`.
- Every icon-only control has an accessible name.
- All controls are reachable and operable by keyboard, with the existing focus ring.
- The "More" sheet traps focus while open and returns focus to the "More" button on close (existing `Sheet` behaviour; verify it).

## Testing

Unit tests with Vitest and Testing Library (already set up in `apps/web`):

- `nav-items.test.ts`: every route under `apps/web/src/app` that has a signed-in page appears exactly once; exactly three items are primary; `isActive` cases, including `/wordpress-hub/123`, `/dashboard` not matching `/dashboard-x`, and `/admin/channels`.
- `app-sidebar.test.tsx`: renders three groups in order; marks the active link with `aria-current`; shows user name and role; falls back to the email prefix when there is no display name.
- `app-bottom-bar.test.tsx`: renders three primary links and "More"; opening "More" lists the other five links; choosing a link closes the sheet.
- `use-theme.test.ts`: toggling adds and removes the `dark` class and writes `socialflow-theme`.
- `theme-wiring.test.ts`: the compile check described under Theme wiring.

Also required before merge: `npm run build -w @socialflow/web`, type-check, lint, and the existing web tests.

Manual check, on the Vercel preview with a signed-in session, at 390px, 820px and 1440px widths: each of the nine pages shows the shell, the active item is correct, the dashboard's search, date range, "Create new" and notifications still work, post detail's back link and generate button work, and nothing is hidden behind the bottom bar.

## Rollout

One pull request. The change is web-only, so it deploys through Vercel and does not redeploy the API. A Vercel preview is produced for the manual check before merging.
