# Time to Study — UI/UX Redesign Brief

## 1. Objective
Redesign the entire existing application using **Calm Productivity**: minimal, warm, natural, focused, mature yet friendly for high-school students. This is a visual and interaction redesign of the existing working application, not a new application. The current repository is the source of truth for features, routes, data and behavior. Preserve all working features and user data; do not blindly copy the old HTML prototype.

## 2. Non-negotiable constraints
- Inspect the repository, existing instructions (including AGENTS.md), architecture, routes, components, styles, dependencies and tests before editing.
- Keep the current framework, build tooling, API contracts, auth/roles, database/schema, storage keys, permissions, business logic, validations and existing functionality. No migration, destructive reset, new backend or feature removal. Do not weaken privacy or role restrictions.
- UX changes (navigation grouping, responsive layout, labels, modal presentation) are allowed if existing actions and destinations remain reachable. Preserve existing supported languages; do not silently remove functionality. Do not add fake stats or simulated features to production UI.
- Reuse existing UI libraries where appropriate; avoid unnecessary dependencies. Any dependency addition or logic change outside the UI scope must be identified and justified separately before implementation.
- Prefer shared theme tokens and reusable components over page-level overrides. Keep changes incremental and reviewable. Do not overwrite existing user changes or commit automatically unless asked.

## 3. Visual identity — Calm Productivity
Visual references: calm editorial productivity tools, natural muted colors, clean education interfaces; inspired by the clarity of Notion and the warmth of Headspace, without copying their branding. Avoid playful rainbow palettes, strong gradients, glassmorphism, oversized shadows, excessive pills, and emoji-driven navigation.

### Color tokens (light theme)
| Token | HEX | Usage |
|---|---|---|
| canvas | #F7F7F2 | App background |
| surface | #FFFFFF | Main panels / forms |
| primary | #284E40 | Main CTA / active accents |
| primary-hover | #203F34 | Hover |
| sage | #DCE7D5 | Selected states / subtle panels |
| honey | #F4DB8B | Small warm accent / secondary emphasis |
| text | #202923 | Primary text |
| muted | #68746B | Supporting text (check contrast for actual use) |
| border | #E1E5DC | Decorative dividers and subtle borders |
| danger | #B42318 | Error/destructive action |
| success | #38634A | Success / completion |

Use accessible contrast for every actual text/background pairing; strengthen input boundaries and focus rings as needed. Do not rely on color alone to communicate status. Primary buttons use white text on forest; honey backgrounds use dark text.

### Typography and geometry
- Heading: Manrope; body/UI: Plus Jakarta Sans, with system sans-serif fallback. Reuse local fonts where possible.
- Body 14–16px, secondary text 13–14px, page heading 28–32px desktop / 24–28px mobile, section heading 18–20px. Large landing headings 40–56px responsive.
- Spacing: 4/8/12/16/24/32/48/64px. Content max-width around 1200px where suitable. Sidebar around 240–256px desktop. Mobile horizontal padding 16px.
- Card radius 12–16px, buttons/inputs 8–12px, minimal shadows, fine dividers, generous whitespace. Avoid wrapping every piece of text in a card.
- Icons: use existing consistent outline icon set, preferably Lucide if already available or justified. 18–22px, consistent strokes; decorative illustrations optional and restrained. Use original simple line illustrations, not stock photos or emojis as the primary design language.
- Interaction: visible keyboard focus, labeled forms, accessible dialogs, hover/pressed/disabled/loading states, reduced-motion support, touch targets ~44px, no hover-only actions.

## 4. App shell and navigation
Desktop: quiet white left sidebar, clear navigation groups, active sage state, top header with contextual title and profile, scrollable main area. Mobile: compact header + bottom navigation with at most 5 primary items (Beranda, Rencana, Fokus, Perkembangan, Menu); all other features available via Menu. No horizontally scrolling main navigation. Ensure mobile safe areas and avoid covering content.

Student navigation suggestion: Beranda; Panduan Belajar; Rencana Belajar; Mode Fokus; Catatan Belajar (Rangkum & Ulang); Perkembangan (Kenali Kebiasaan, Pencapaian Mingguan, Refleksi Mingguan); Hubungi Guru BK; Pengaturan & Privasi. These are labels/groupings, not a request to delete existing pages or change routes unnecessarily.

Teacher navigation: Dashboard; Kelola Kelas; Kotak Masuk; Jadwal Konseling; Refleksi Siswa; Tindak Lanjut; Kelola Konten; Rekap Kebutuhan; Pengaturan Akun. Preserve existing admin/owner functions and access controls.

## 5. Page-by-page direction
- Landing: editorial hero with simple study illustration, clear headline (e.g. 'Belajar lebih tenang, satu langkah setiap hari'), primary student CTA, secondary teacher CTA, concise benefits, guide preview, privacy/ethics notice, footer. Keep all existing content accessible.
- Login/register: shared clean auth layout with role selection, split illustration/form on desktop, single column mobile. Preserve validation, forgot-password behavior, role and account flows; present demo access distinctly if it exists.
- Student dashboard: greeting/date, one dominant next-action panel, today's agenda with checkboxes and priority, weekly progress using real existing data, subtle tips. No invented charts. Show useful empty states and clear CTA for new users.
- Guide library: clean article/course cards with restrained illustrations, clear titles/descriptions, accessible reading layout and attachments; preserve all topics and owner content controls. No false completion tracking.
- Study planner: weekly calendar (mobile agenda), daily task list, priority and status filters if supported, add/edit task in accessible dialog or drawer, keep scheduling/alarm behavior and existing actions. Keep time/date clear.
- Focus: distraction-free timer, large tabular digits, study/rest controls and clear start/pause/reset, existing sound/notification settings. Preserve timer behavior; flag any logic issue separately.
- Notes: simple list/editor for summaries and review, readable type, obvious save/edit actions, empty state.
- Progress: group habits, weekly achievement and reflection into tabs or equivalent navigation without losing routes/features. Use supportive language, honest data and clear consent before sharing reflections; no rankings or shame-based UI.
- Counseling: conversation/inbox style, message history, status, scheduling and reminders, privacy reminders. Keep actual data flow and visibility restrictions intact.
- Teacher dashboard: action-first summary (unanswered messages, upcoming sessions, follow-ups, shared reflections), calm professional tables and filters using available data only.
- Teacher management pages: consistent table/list/form components, clearly marked status, readable message detail and class/content management; retain all existing CRUD, permissions and actions.
- Settings/privacy: clear sections, toggles with descriptions, confirmation for destructive actions, sign-out accessible.
- Global: unify buttons, inputs, tabs, cards, badges, dialogs, toasts, empty/error/loading states, responsive tables, focus and keyboard navigation. Respect actual application functionality; do not add controls that do nothing.

## 6. Execution order
1. Audit repo, list existing routes and features for each role, existing dependencies, baseline build/test results, potential risks, and map them to redesigned views. Save a short implementation plan. Start with read-only audit if asked.
2. Build shared theme/tokens, UI primitives and responsive app shell. Apply to representative student dashboard; verify before propagating.
3. Redesign landing and auth, then all student pages, then all teacher/admin pages, then dialogs/notifications/empty states. Maintain feature parity per page.
4. Run existing lint/build/tests at meaningful checkpoints. If browser testing is available, inspect desktop (1440px), tablet (768px), and mobile (390px) screenshots and interactions; fix overflow, focus, contrast and visual inconsistencies. Test both roles, all existing routes, key forms, timer, scheduling, privacy, messages and language switching where supported. Do not claim tests that were not run.
5. Report files changed, feature parity checklist, verification results, remaining gaps and any decisions requiring approval.

## 7. Acceptance criteria
- Consistent Calm Productivity look across every reachable screen, desktop and mobile.
- No old purple/bright multicolor theme or excessive emoji UI remains unless meaningful to content.
- All existing features, routes, authentication, permissions and data remain intact.
- No new nonfunctional buttons, fake progress data, horizontal overflow or unreadable text.
- Existing build and tests pass, or pre-existing/environmental blockers are explicitly identified.

Treat this brief as visual direction rather than a mandate to invent functionality. If any proposed UI does not match the current repo, adapt the visual concept to actual supported behavior and document the difference.
