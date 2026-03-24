import { sqliteTable, text, integer, primaryKey } from 'drizzle-orm/sqlite-core'
import type { InferSelectModel, InferInsertModel } from 'drizzle-orm'

// ─── 1. Missions ─────────────────────────────────────────────────────────────

export const missions = sqliteTable('missions', {
  id: text('id').primaryKey(),
  statement: text('statement').notNull(),
  vision: text('vision'),
  visionStatement: text('vision_statement'),
  valuesJson: text('values_json'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
})

export type Mission = InferSelectModel<typeof missions>
export type NewMission = InferInsertModel<typeof missions>

// ─── 2. Categories ───────────────────────────────────────────────────────────

export const categories = sqliteTable('categories', {
  id: text('id').primaryKey(),
  missionId: text('mission_id')
    .notNull()
    .references(() => missions.id),
  name: text('name').notNull(),
  code: text('code').notNull().unique(),
  rationale: text('rationale'),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
})

export type Category = InferSelectModel<typeof categories>
export type NewCategory = InferInsertModel<typeof categories>

// ─── 3. Goals ────────────────────────────────────────────────────────────────

export const goals = sqliteTable('goals', {
  id: text('id').primaryKey(),
  categoryId: text('category_id')
    .notNull()
    .references(() => categories.id),
  parentGoalId: text('parent_goal_id').references((): any => goals.id),
  code: text('code').notNull().unique(),
  statement: text('statement').notNull(),
  type: text('type').notNull(), // "achieve" | "maintain"
  priority: text('priority').notNull(), // "critical" | "high" | "medium" | "low"
  achievementCondition: text('achievement_condition'),
  kpiMetric: text('kpi_metric'),
  kpiTarget: text('kpi_target'),
  kpiCurrent: text('kpi_current'),
  timeframe: text('timeframe'),
  strategicAlignment: text('strategic_alignment'),
  refinementType: text('refinement_type'), // "and" | "or"
  status: text('status').notNull().default('draft'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
})

export type Goal = InferSelectModel<typeof goals>
export type NewGoal = InferInsertModel<typeof goals>

// ─── 4. Obstacles ────────────────────────────────────────────────────────────

export const obstacles = sqliteTable('obstacles', {
  id: text('id').primaryKey(),
  goalId: text('goal_id')
    .notNull()
    .references(() => goals.id),
  description: text('description').notNull(),
  likelihood: text('likelihood'), // "high" | "medium" | "low"
  impact: text('impact'), // "high" | "medium" | "low"
  mitigation: text('mitigation'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
})

export type Obstacle = InferSelectModel<typeof obstacles>
export type NewObstacle = InferInsertModel<typeof obstacles>

// ─── 5. Projects ─────────────────────────────────────────────────────────────

export const projects = sqliteTable('projects', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  code: text('code').notNull().unique(),
  wave: integer('wave'),
  priority: text('priority'), // "critical" | "high" | "medium" | "low"
  timelineStart: text('timeline_start'),
  timelineEnd: text('timeline_end'),
  status: text('status').notNull().default('draft'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
})

export type Project = InferSelectModel<typeof projects>
export type NewProject = InferInsertModel<typeof projects>

// ─── 6. Project Goals (join table) ───────────────────────────────────────────

export const projectGoals = sqliteTable(
  'project_goals',
  {
    projectId: text('project_id')
      .notNull()
      .references(() => projects.id),
    goalId: text('goal_id')
      .notNull()
      .references(() => goals.id),
  },
  (table) => [primaryKey({ columns: [table.projectId, table.goalId] })],
)

export type ProjectGoal = InferSelectModel<typeof projectGoals>
export type NewProjectGoal = InferInsertModel<typeof projectGoals>

// ─── 7. Plans ────────────────────────────────────────────────────────────────

export const plans = sqliteTable('plans', {
  id: text('id').primaryKey(),
  goalId: text('goal_id')
    .notNull()
    .references(() => goals.id),
  projectId: text('project_id').references(() => projects.id),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  type: text('type'), // "achieve_plan" | "maintain_plan" | "fallback"
  priority: integer('priority').notNull().default(1),
  contextCondition: text('context_condition'),
  estimatedDuration: text('estimated_duration'),
  toolsRequired: text('tools_required'),
  status: text('status').notNull().default('draft'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
})

export type Plan = InferSelectModel<typeof plans>
export type NewPlan = InferInsertModel<typeof plans>

// ─── 8. Plan Steps ───────────────────────────────────────────────────────────

export const planSteps = sqliteTable('plan_steps', {
  id: text('id').primaryKey(),
  planId: text('plan_id')
    .notNull()
    .references(() => plans.id),
  stepNumber: integer('step_number').notNull(),
  description: text('description').notNull(),
  createdAt: integer('created_at').notNull(),
})

export type PlanStep = InferSelectModel<typeof planSteps>
export type NewPlanStep = InferInsertModel<typeof planSteps>

// ─── 9. Tasks ────────────────────────────────────────────────────────────────

export const tasks = sqliteTable('tasks', {
  id: text('id').primaryKey(),
  planId: text('plan_id')
    .notNull()
    .references(() => plans.id),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  description: text('description'),
  agentType: text('agent_type'),
  executionMode: text('execution_mode').notNull().default('sequential'), // "sequential" | "concurrent"
  phase: integer('phase'),
  estimatedDuration: text('estimated_duration'),
  status: text('status').notNull().default('pending'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
})

export type Task = InferSelectModel<typeof tasks>
export type NewTask = InferInsertModel<typeof tasks>

// ─── 10. Task Dependencies (join table) ──────────────────────────────────────

export const taskDependencies = sqliteTable(
  'task_dependencies',
  {
    taskId: text('task_id')
      .notNull()
      .references(() => tasks.id),
    dependsOnTaskId: text('depends_on_task_id')
      .notNull()
      .references(() => tasks.id),
  },
  (table) => [primaryKey({ columns: [table.taskId, table.dependsOnTaskId] })],
)

export type TaskDependency = InferSelectModel<typeof taskDependencies>
export type NewTaskDependency = InferInsertModel<typeof taskDependencies>

// ─── 11. Task IO ─────────────────────────────────────────────────────────────

export const taskIo = sqliteTable('task_io', {
  id: text('id').primaryKey(),
  taskId: text('task_id')
    .notNull()
    .references(() => tasks.id),
  direction: text('direction').notNull(), // "in" | "out"
  name: text('name').notNull(),
  description: text('description'),
  createdAt: integer('created_at').notNull(),
})

export type TaskIo = InferSelectModel<typeof taskIo>
export type NewTaskIo = InferInsertModel<typeof taskIo>

// ─── 12. Actions ─────────────────────────────────────────────────────────────

export const actions = sqliteTable('actions', {
  id: text('id').primaryKey(),
  taskId: text('task_id')
    .notNull()
    .references(() => tasks.id),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  type: text('type').notNull(), // "api_call" | "compute" | "transform" | "store"
  tool: text('tool'),
  paramsTemplate: text('params_template'),
  outputKey: text('output_key'),
  isIdempotent: integer('is_idempotent').notNull().default(1),
  estimatedDuration: text('estimated_duration'),
  status: text('status').notNull().default('pending'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
})

export type Action = InferSelectModel<typeof actions>
export type NewAction = InferInsertModel<typeof actions>

// ─── 13. Chat Threads ────────────────────────────────────────────────────────

export const chatThreads = sqliteTable('chat_threads', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
})

export type ChatThread = InferSelectModel<typeof chatThreads>
export type NewChatThread = InferInsertModel<typeof chatThreads>

// ─── 14. Chat Messages ──────────────────────────────────────────────────────

export const chatMessages = sqliteTable('chat_messages', {
  id: text('id').primaryKey(),
  threadId: text('thread_id')
    .notNull()
    .references(() => chatThreads.id),
  role: text('role').notNull(), // "user" | "assistant" | "system"
  contentMarkdown: text('content_markdown').notNull(),
  createdAt: integer('created_at').notNull(),
})

export type ChatMessage = InferSelectModel<typeof chatMessages>
export type NewChatMessage = InferInsertModel<typeof chatMessages>

// ─── 15. Chat Components ─────────────────────────────────────────────────────

export const chatComponents = sqliteTable('chat_components', {
  id: text('id').primaryKey(),
  messageId: text('message_id')
    .notNull()
    .references(() => chatMessages.id),
  sortOrder: integer('sort_order').notNull().default(0),
  componentType: text('component_type').notNull(), // "goal-card" | "plan-card" | "diff-view" etc.
  entityType: text('entity_type'), // "goal" | "plan" | "task" | "action"
  entityId: text('entity_id'),
  configJson: text('config_json'),
  actionsJson: text('actions_json'),
  createdAt: integer('created_at').notNull(),
})

export type ChatComponent = InferSelectModel<typeof chatComponents>
export type NewChatComponent = InferInsertModel<typeof chatComponents>

// ─── 16. Workspace ──────────────────────────────────────────────────────────

export const workspace = sqliteTable('workspace', {
  id: text('id').primaryKey(),
  companyName: text('company_name').notNull(),
  industry: text('industry'),
  stage: text('stage').notNull().default('startup'), // idea | startup | growth | mature
  missionId: text('mission_id').references(() => missions.id),
  logoUrl: text('logo_url'),
  website: text('website'),
  foundedYear: integer('founded_year'),
  onboardingStep: integer('onboarding_step').notNull().default(0),
  onboardingCompletedAt: integer('onboarding_completed_at'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
})

export type Workspace = InferSelectModel<typeof workspace>
export type NewWorkspace = InferInsertModel<typeof workspace>

// ─── 17. BMC Blocks ─────────────────────────────────────────────────────────

export const bmcBlocks = sqliteTable('bmc_blocks', {
  id: text('id').primaryKey(),
  workspaceId: text('workspace_id').notNull().references(() => workspace.id),
  blockType: text('block_type').notNull(), // customer_segments | value_propositions | channels | customer_relationships | revenue_streams | key_resources | key_activities | key_partners | cost_structure
  itemsJson: text('items_json').notNull().default('[]'), // JSON array of items
  agentNotes: text('agent_notes'),
  researchSummary: text('research_summary'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
})

export type BmcBlock = InferSelectModel<typeof bmcBlocks>
export type NewBmcBlock = InferInsertModel<typeof bmcBlocks>

// ─── 18. Generated Documents ────────────────────────────────────────────────

export const generatedDocuments = sqliteTable('generated_documents', {
  id: text('id').primaryKey(),
  workspaceId: text('workspace_id').notNull().references(() => workspace.id),
  docType: text('doc_type').notNull(), // business_plan | bmc_canvas | executive_summary | pitch_deck_outline
  title: text('title').notNull(),
  version: integer('version').notNull().default(1),
  contentMarkdown: text('content_markdown'),
  contentHtml: text('content_html'),
  status: text('status').notNull().default('draft'), // draft | review | final
  generatedBy: text('generated_by').notNull().default('agent'), // agent | user
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
})

export type GeneratedDocument = InferSelectModel<typeof generatedDocuments>
export type NewGeneratedDocument = InferInsertModel<typeof generatedDocuments>

// ─── Tables object for easy access ───────────────────────────────────────────

export const tables = {
  missions,
  categories,
  goals,
  obstacles,
  projects,
  projectGoals,
  plans,
  planSteps,
  tasks,
  taskDependencies,
  taskIo,
  actions,
  chatThreads,
  chatMessages,
  chatComponents,
  workspace,
  bmcBlocks,
  generatedDocuments,
} as const
