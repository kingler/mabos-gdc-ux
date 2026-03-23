# GDC UX Foundation Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build the foundational layers of the GDC UX app — database schema, CRUD server functions, entity components, chat system, and app shell with sidebar navigation.

**Architecture:** TanStack Start full-stack with file-based routing. Server functions call Drizzle ORM to hit TursoDB. Chat messages store markdown text + structured component references. TanStack Query provides bidirectional cache sync between chat-embedded components and dedicated views.

**Tech Stack:** TanStack Start, Vite 7, Tailwind CSS v4, Shadcn UI, Drizzle ORM, libSQL/TursoDB, TanStack Query, React 19

---

### Task 1: Install Dependencies

**Files:**
- Modify: `package.json`

**Step 1: Install Drizzle ORM + libSQL driver**

```bash
cd /Users/kinglerbercy/goal-generation/gdc-ux
npm install drizzle-orm @libsql/client
npm install -D drizzle-kit
```

**Step 2: Install Shadcn UI prerequisites + init**

```bash
npx shadcn@latest init -d
```

If the interactive init fails (TanStack Start not auto-detected), manually install:

```bash
npm install class-variance-authority clsx tailwind-merge lucide-react
npm install -D @types/node
```

**Step 3: Install Shadcn components (batch)**

```bash
npx shadcn@latest add button card dialog dropdown-menu input label select separator sheet tabs textarea badge scroll-area collapsible tooltip form popover command toggle avatar
```

If shadcn CLI doesn't detect the project, we'll create `src/components/ui/` manually and install the underlying packages:

```bash
npm install @radix-ui/react-dialog @radix-ui/react-dropdown-menu @radix-ui/react-label @radix-ui/react-select @radix-ui/react-separator @radix-ui/react-tabs @radix-ui/react-tooltip @radix-ui/react-collapsible @radix-ui/react-toggle @radix-ui/react-avatar @radix-ui/react-popover @radix-ui/react-scroll-area @radix-ui/react-slot
```

**Step 4: Install TanStack Query (for data fetching/caching)**

```bash
npm install @tanstack/react-query
```

**Step 5: Install nanoid for ID generation**

```bash
npm install nanoid
```

**Step 6: Commit**

```bash
git add -A
git commit -m "chore: install drizzle, shadcn, tanstack query, libsql deps"
```

---

### Task 2: Drizzle Schema — Core Entity Tables

**Files:**
- Create: `src/server/db/schema.ts`
- Create: `src/server/db/index.ts`
- Create: `drizzle.config.ts`
- Create: `.env`

**Step 1: Create `.env` with local SQLite path**

```env
DATABASE_URL=file:./local.db
VITE_AGENT_MODE=mock
```

**Step 2: Create `drizzle.config.ts`**

```typescript
import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  schema: './src/server/db/schema.ts',
  out: './drizzle',
  dialect: 'turso',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
})
```

**Step 3: Create `src/server/db/index.ts`**

```typescript
import { drizzle } from 'drizzle-orm/libsql'
import { createClient } from '@libsql/client'
import * as schema from './schema'

const client = createClient({
  url: process.env.DATABASE_URL || 'file:./local.db',
})

export const db = drizzle(client, { schema })
```

**Step 4: Create `src/server/db/schema.ts` with all entity tables**

Full normalized schema with these tables:
- `missions` — single mission statement
- `categories` — goal categories (Revenue, Marketing, etc.)
- `goals` — goals with self-referencing parent_goal_id for leaf goals
- `obstacles` — obstacles linked to goals
- `projects` — project groupings
- `projectGoals` — many-to-many join
- `plans` — plans linked to goals + projects
- `planSteps` — ordered steps within a plan
- `tasks` — tasks linked to plans
- `taskDependencies` — task→task dependency join
- `taskIo` — input/output specs for tasks
- `actions` — actions linked to tasks
- `chatThreads` — conversation threads
- `chatMessages` — messages with markdown content
- `chatComponents` — structured component refs per message

Each table uses `text` primary keys (nanoid), `integer` timestamps, and proper foreign keys.

**Step 5: Generate and run migration**

```bash
npx drizzle-kit generate
npx drizzle-kit push
```

**Step 6: Commit**

```bash
git add -A
git commit -m "feat: add drizzle schema with all GDC entity tables"
```

---

### Task 3: Seed Data + Mock Agent Service

**Files:**
- Create: `src/server/db/seed.ts`
- Create: `src/server/agent/mock-agent.ts`
- Create: `src/server/agent/types.ts`

**Step 1: Create `src/server/agent/types.ts`**

Define the component protocol types:
- `ComponentType` enum: `goal-card`, `plan-card`, `task-card`, `action-card`, `goal-list`, `plan-list`, `task-list`, `action-list`, `goal-tree`, `plan-task-action-tree`, `trace-chain`, `diff-view`, `delete-confirmation`, `batch-approval`, `dag-fragment`, `inline-edit-form`
- `ChatComponent` interface: `{ type, entityType, entityId, actions[], config? }`
- `AgentResponse` interface: `{ markdown: string, components: ChatComponent[] }`

**Step 2: Create seed data in `src/server/db/seed.ts`**

Populate with the example data from the spec:
- 1 mission
- 5 categories (Revenue & Growth, Digital Marketing, Operations, etc.)
- 5 goals under Revenue & Growth (RG-001 through RG-005)
- 3 leaf goals under RG-001 (RG-001.1, RG-001.2, RG-001.3)
- 2 obstacles on RG-001
- 1 project (PRJ-001 Revenue Engine)
- 3 plans for RG-001.1
- 4 tasks for PLN-001-001
- 8 actions across those tasks
- 1 chat thread with sample messages + components

**Step 3: Create `src/server/agent/mock-agent.ts`**

Mock agent that returns hardcoded `AgentResponse` objects based on simple pattern matching of user input. Handles:
- "show" / "list" → returns entity list components
- "create" / "add" → returns entity card with approve/edit/cancel actions
- "edit" / "change" / "update" → returns diff-view component
- "delete" / "remove" → returns delete-confirmation component
- "trace" → returns trace-chain component
- Default → returns text-only response

**Step 4: Create a server function to run seed**

```typescript
// src/server/functions/seed.ts
import { createServerFn } from '@tanstack/react-start'

export const runSeed = createServerFn({ method: 'POST' })
  .handler(async () => {
    const { seed } = await import('../db/seed')
    await seed()
    return { success: true }
  })
```

**Step 5: Commit**

```bash
git add -A
git commit -m "feat: add seed data and mock agent service"
```

---

### Task 4: CRUD Server Functions

**Files:**
- Create: `src/server/functions/goals.ts`
- Create: `src/server/functions/plans.ts`
- Create: `src/server/functions/tasks.ts`
- Create: `src/server/functions/actions.ts`
- Create: `src/server/functions/categories.ts`
- Create: `src/server/functions/projects.ts`
- Create: `src/server/functions/chat.ts`

**Step 1: Create goals CRUD server functions**

Each file exports TanStack Start server functions:
```typescript
export const getGoals = createServerFn({ method: 'GET' })
  .validator(/* zod schema */)
  .handler(async ({ data }) => { /* drizzle query */ })

export const getGoal = createServerFn({ method: 'GET' })...
export const createGoal = createServerFn({ method: 'POST' })...
export const updateGoal = createServerFn({ method: 'POST' })...
export const deleteGoal = createServerFn({ method: 'POST' })...
```

**Step 2: Create plans CRUD server functions** (same pattern)

**Step 3: Create tasks CRUD server functions** (same pattern, includes dependency management)

**Step 4: Create actions CRUD server functions** (same pattern)

**Step 5: Create categories + projects CRUD** (same pattern)

**Step 6: Create chat server functions**

- `getThreads` — list all threads
- `getThread` — get thread with messages + components
- `createThread` — new thread
- `sendMessage` — create user message, call mock agent, create assistant message + components
- `deleteThread` — delete thread + cascade

**Step 7: Commit**

```bash
git add -A
git commit -m "feat: add CRUD server functions for all entities"
```

---

### Task 5: App Shell — Sidebar Layout + Routes

**Files:**
- Modify: `src/routes/__root.tsx`
- Create: `src/routes/_app.tsx` (layout route with sidebar)
- Create: `src/routes/_app/index.tsx` (dashboard)
- Create: `src/routes/_app/chat.tsx`
- Create: `src/routes/_app/goals.tsx`
- Create: `src/routes/_app/plans.tsx`
- Create: `src/routes/_app/tasks.tsx`
- Create: `src/routes/_app/actions.tsx`
- Create: `src/components/Sidebar.tsx`
- Delete: `src/routes/about.tsx`
- Delete: `src/routes/index.tsx` (replaced by _app/index)

**Step 1: Create Sidebar component**

Vertical sidebar with:
- App logo/name at top
- Nav links: Dashboard, Chat (primary), Goals, Plans, Tasks, Actions
- Active link highlighting via TanStack Router's `useMatchRoute`
- Collapse/expand toggle
- Icons from lucide-react

**Step 2: Create `_app.tsx` layout route**

Layout with sidebar on left, `<Outlet />` on right. Full-height flex layout.

**Step 3: Modify `__root.tsx`**

Strip the demo header/footer. Keep theme init, head content, scripts, devtools.

**Step 4: Create stub pages for each route**

Each page is a minimal placeholder with the route name displayed:
- `_app/index.tsx` — "Dashboard" heading
- `_app/chat.tsx` — "Chat" heading
- `_app/goals.tsx` — "Goals" heading
- `_app/plans.tsx` — "Plans" heading
- `_app/tasks.tsx` — "Tasks" heading
- `_app/actions.tsx` — "Actions" heading

**Step 5: Delete old demo files**

Remove `about.tsx`, old `index.tsx`, `Header.tsx`, `Footer.tsx`.

**Step 6: Verify dev server loads with sidebar navigation**

```bash
npm run dev
```
Navigate between routes. Sidebar highlights active route.

**Step 7: Commit**

```bash
git add -A
git commit -m "feat: add app shell with sidebar layout and route stubs"
```

---

### Task 6: Entity Card Components

**Files:**
- Create: `src/components/entities/GoalCard.tsx`
- Create: `src/components/entities/PlanCard.tsx`
- Create: `src/components/entities/TaskCard.tsx`
- Create: `src/components/entities/ActionCard.tsx`
- Create: `src/components/entities/EntityList.tsx`
- Create: `src/components/entities/index.ts`
- Create: `src/lib/types.ts` (shared entity TypeScript types)

**Step 1: Create `src/lib/types.ts`**

TypeScript types matching the Drizzle schema — `Goal`, `Plan`, `Task`, `Action`, `Category`, `Project`, `Obstacle`, etc. Export `InferSelectModel` types from schema.

**Step 2: Create `GoalCard.tsx`**

Renders per the spec wireframe:
- Code badge (RG-001) + priority badge (critical/high/med/low)
- Goal statement as title
- Type (ACHIEVE/MAINTAIN), KPI metric, KPI target, timeframe
- Category + strategic alignment
- Action buttons: [Edit] [Delete] [Expand]
- Collapsed/expanded states via Radix Collapsible
- Uses Shadcn Card, Badge, Button, Collapsible

**Step 3: Create `PlanCard.tsx`**

- Code + priority
- Plan name, type, linked goal
- Context condition rendered in a code block
- Step count, estimated duration, tools
- Action buttons

**Step 4: Create `TaskCard.tsx`**

- Code + execution mode badge (seq/concurrent)
- Task name, agent type, duration, phase
- Dependencies list
- Input/output specs
- Action count
- Action buttons

**Step 5: Create `ActionCard.tsx`**

- Code + type badge (api_call/compute/transform/store)
- Action name, tool, duration
- Idempotent indicator
- Params template (rendered as key-value pairs)
- Output key
- Action buttons

**Step 6: Create `EntityList.tsx`**

Generic list component that accepts an array of entities + a card renderer. Features:
- Compact mode (single-line per entity)
- Expand-on-click to show full card
- [Select all] checkbox for batch operations
- [+ Add] button

**Step 7: Commit**

```bash
git add -A
git commit -m "feat: add entity card components (goal, plan, task, action)"
```

---

### Task 7: Chat System — Thread + Message + ComponentRenderer

**Files:**
- Create: `src/components/chat/ChatThread.tsx`
- Create: `src/components/chat/ChatMessage.tsx`
- Create: `src/components/chat/ChatInput.tsx`
- Create: `src/components/chat/ComponentRenderer.tsx`
- Create: `src/components/chat/index.ts`
- Create: `src/lib/hooks/use-chat.ts` (TanStack Query hooks)
- Modify: `src/routes/_app/chat.tsx`

**Step 1: Create `src/lib/hooks/use-chat.ts`**

TanStack Query hooks:
- `useChatThreads()` — list threads
- `useChatThread(threadId)` — get thread with messages
- `useSendMessage()` — mutation to send message + get agent response
- `useCreateThread()` — mutation to create new thread

**Step 2: Create `ComponentRenderer.tsx`**

Switch on `component.type` to render the matching entity component:
- `goal-card` → `<GoalCard />`
- `plan-card` → `<PlanCard />`
- `task-card` → `<TaskCard />`
- `action-card` → `<ActionCard />`
- `goal-list` → `<EntityList />` with GoalCard renderer
- `diff-view` → `<DiffView />`
- `delete-confirmation` → `<DeleteConfirmation />`
- etc.

Fetches entity data via TanStack Query using `entityId`.

**Step 3: Create `ChatMessage.tsx`**

Renders a single message:
- Role indicator (user avatar / agent icon)
- Markdown content (rendered with a simple markdown parser)
- After markdown: renders each `ChatComponent` via `<ComponentRenderer />`
- Timestamp

**Step 4: Create `ChatThread.tsx`**

- Scrollable message list
- Auto-scroll to bottom on new messages
- Loading states
- Empty state

**Step 5: Create `ChatInput.tsx`**

- Textarea with auto-resize
- Send button (or Enter to send, Shift+Enter for newline)
- Disabled state while agent is responding

**Step 6: Wire up `chat.tsx` route**

- Thread list sidebar (left panel)
- Active thread display (main area)
- New thread button
- Uses hooks from `use-chat.ts`

**Step 7: Commit**

```bash
git add -A
git commit -m "feat: add chat system with component renderer"
```

---

### Task 8: Shared Interactive Components (DiffView, DeleteConfirmation, InlineEditForm, TraceChain)

**Files:**
- Create: `src/components/shared/DiffView.tsx`
- Create: `src/components/shared/DeleteConfirmation.tsx`
- Create: `src/components/shared/InlineEditForm.tsx`
- Create: `src/components/shared/TraceChain.tsx`
- Create: `src/components/shared/BatchApproval.tsx`
- Create: `src/components/shared/DAGFragment.tsx`
- Create: `src/components/shared/ImpactAnalysis.tsx`
- Create: `src/components/shared/index.ts`

**Step 1: Create `DiffView.tsx`**

- Shows field-by-field changes with -/+ coloring (red for removed, green for added)
- "unchanged" label for unmodified fields
- [Apply] and [Revert] buttons
- Takes `oldEntity` and `newEntity` props

**Step 2: Create `DeleteConfirmation.tsx`**

- Warning icon + entity name
- Cascade impact list (counts of children that will be removed)
- [Confirm Delete] (destructive) and [Cancel] buttons

**Step 3: Create `InlineEditForm.tsx`**

- Dynamic form that generates fields based on entity type
- Text inputs, selects, textareas based on field type
- [✦] generate button on eligible text fields (calls mock agent)
- [Save] and [Cancel] buttons
- Uses Shadcn form components

**Step 4: Create `TraceChain.tsx`**

- Vertical chain from mission → category → goal → leaf goal → project → plan → task → action
- Each node is a clickable link
- Current entity highlighted with ◀ marker
- Uses connecting lines between nodes

**Step 5: Create `BatchApproval.tsx`**

- Phased grouping of entities with checkboxes
- [Approve All] [Edit] [Reject] buttons
- Individual entity toggle

**Step 6: Create `DAGFragment.tsx`**

- Simple SVG-based mini DAG
- Nodes as rounded rects, arrows between them
- Critical path highlighted
- [Open full DAG] link

**Step 7: Create `ImpactAnalysis.tsx`**

- Warning card showing downstream effects
- Bullet list of affected entities
- [Yes, recalculate] / [No, keep as-is] buttons

**Step 8: Commit**

```bash
git add -A
git commit -m "feat: add shared interactive components (diff, delete, trace, etc.)"
```

---

### Task 9: Goals Dedicated View

**Files:**
- Modify: `src/routes/_app/goals.tsx`
- Create: `src/components/entities/GoalTree.tsx`
- Create: `src/lib/hooks/use-goals.ts`

**Step 1: Create `src/lib/hooks/use-goals.ts`**

TanStack Query hooks for goals CRUD:
- `useGoals(filters?)` — list with optional category/type/priority filters
- `useGoal(id)` — single goal with children
- `useCreateGoal()` — mutation
- `useUpdateGoal()` — mutation
- `useDeleteGoal()` — mutation

**Step 2: Create `GoalTree.tsx`**

- Tree view showing goal refinement (AND/OR structure)
- Expandable nodes
- Obstacles shown under parent goal
- Softgoals section
- [Edit tree] [Add sub-goal] buttons

**Step 3: Build out `goals.tsx` route**

- Left panel: goal list grouped by category
- Right panel: selected goal detail (GoalCard expanded + GoalTree for children)
- Filter bar: category, type, priority
- [+ New Goal] button → InlineEditForm
- Edit/delete actions on cards trigger DiffView/DeleteConfirmation

**Step 4: Commit**

```bash
git add -A
git commit -m "feat: add goals dedicated view with tree and CRUD"
```

---

### Task 10: Plans, Tasks, Actions Dedicated Views

**Files:**
- Modify: `src/routes/_app/plans.tsx`
- Modify: `src/routes/_app/tasks.tsx`
- Modify: `src/routes/_app/actions.tsx`
- Create: `src/components/entities/PlanTaskActionTree.tsx`
- Create: `src/lib/hooks/use-plans.ts`
- Create: `src/lib/hooks/use-tasks.ts`
- Create: `src/lib/hooks/use-actions.ts`

**Step 1: Create query hooks for plans, tasks, actions** (same pattern as goals)

**Step 2: Create `PlanTaskActionTree.tsx`**

Full hierarchy tree: plan → task → action with expand/collapse at each level.

**Step 3: Build `plans.tsx`**

- List of plans, filterable by goal/project/tool
- Selected plan shows PlanCard expanded + PlanTaskActionTree

**Step 4: Build `tasks.tsx`**

- List of tasks, filterable by plan/agent type/phase
- Selected task shows TaskCard expanded + actions list
- Dependency visualization

**Step 5: Build `actions.tsx`**

- List of actions, filterable by task/tool/type/mapped status
- Selected action shows ActionCard expanded

**Step 6: Commit**

```bash
git add -A
git commit -m "feat: add plans, tasks, actions dedicated views"
```

---

### Task 11: Dashboard

**Files:**
- Modify: `src/routes/_app/index.tsx`
- Create: `src/lib/hooks/use-dashboard.ts`

**Step 1: Create dashboard query hook**

Aggregates counts: total goals, plans, tasks, actions by status.

**Step 2: Build dashboard page**

- Summary cards: total goals, plans, tasks, actions
- Recent activity feed
- Quick-action buttons: "New Goal", "Open Chat", "Run Pipeline"
- Goal completion progress bars by category

**Step 3: Commit**

```bash
git add -A
git commit -m "feat: add dashboard with summary cards and activity feed"
```

---

### Task 12: Integration — Wire Chat Components to Dedicated Views

**Files:**
- Modify: `src/components/chat/ComponentRenderer.tsx`
- Modify: `src/components/entities/GoalCard.tsx` (add mutation wiring)
- Modify: all entity cards (add real mutation callbacks)

**Step 1: Wire entity card action buttons to mutations**

- [Edit] → opens InlineEditForm inline, on save calls `useUpdateGoal` mutation
- [Delete] → opens DeleteConfirmation, on confirm calls `useDeleteGoal` mutation
- [Expand] → toggles collapsible section

**Step 2: Wire ComponentRenderer to fetch real data**

Replace any mock data with TanStack Query hooks that hit server functions.

**Step 3: Verify bidirectional sync**

- Edit a goal in Goals view → check chat shows updated data
- Create entity via chat → check dedicated view shows it

**Step 4: Commit**

```bash
git add -A
git commit -m "feat: wire chat components to real CRUD with bidirectional sync"
```

---

## Execution Notes

- Tasks 1-4 are sequential (each depends on previous)
- Tasks 5-6 can run in parallel (app shell + entity components are independent)
- Task 7 depends on Tasks 5+6 (chat needs both layout and components)
- Task 8 can run in parallel with Task 7
- Tasks 9-11 can run in parallel (each dedicated view is independent)
- Task 12 is the final integration task
