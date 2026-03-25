import { createServerFn } from '@tanstack/react-start'
import Anthropic from '@anthropic-ai/sdk'
import { db } from '../db'
import * as schema from '../db/schema'
import { eq } from 'drizzle-orm'
import { nanoid } from 'nanoid'

// ─── Helper: extract JSON from Claude response ─────────────────────────────

function extractJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/)
    if (fenceMatch) {
      try {
        return JSON.parse(fenceMatch[1].trim())
      } catch {
        // fall through
      }
    }
    const firstBrace = text.indexOf('{')
    const lastBrace = text.lastIndexOf('}')
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(text.slice(firstBrace, lastBrace + 1))
      } catch {
        // fall through
      }
    }
    throw new Error('Failed to parse JSON from Claude response')
  }
}

// ─── Helper: call Claude ───────────────────────────────────────────────────

async function callClaude(systemPrompt: string, userPrompt: string): Promise<string> {
  const client = new Anthropic()
  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 4096,
    system: systemPrompt,
    messages: [{ role: 'user', content: userPrompt }],
  })

  return response.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('')
}

// ─── Helper: fetch business context for prompts ────────────────────────────

async function getBusinessContext(): Promise<string> {
  const ws = await db.select().from(schema.workspace).limit(1).then((r) => r[0])
  if (!ws) return 'No workspace context available.'

  let missionText = ''
  if (ws.missionId) {
    const mission = await db.query.missions.findFirst({
      where: eq(schema.missions.id, ws.missionId),
    })
    if (mission) {
      missionText = `Mission: ${mission.statement}\nVision: ${mission.vision || 'N/A'}`
    }
  }

  return `Company: ${ws.companyName}\nIndustry: ${ws.industry || 'N/A'}\nStage: ${ws.stage}\n${missionText}`
}

// ─── Stage 1: Decompose goal into sub-goals ────────────────────────────────

const SUBGOAL_SYSTEM_PROMPT = `You are a strategic goal decomposition expert. Given a high-level strategic goal, break it down into 2-4 actionable sub-goals (leaf goals).

Rules:
- Create 2-4 sub-goals that together achieve the parent goal
- Determine refinement type: AND (all sub-goals needed) or OR (any one path suffices)
- Sub-goals should be more specific and actionable than the parent
- Each sub-goal needs its own KPI metric and target
- Sub-goal codes follow: {parent_code}.{number} (e.g., RG-001.1, RG-001.2)
- Mix of achieve and maintain types where appropriate

You MUST respond with valid JSON only. No markdown, no code fences.

Response format:
{
  "refinementType": "and",
  "subGoals": [
    {
      "code": "RG-001.1",
      "statement": "Sub-goal description",
      "type": "achieve",
      "priority": "high",
      "achievementCondition": "Condition to consider this sub-goal achieved",
      "kpiMetric": "Specific metric",
      "kpiTarget": "Target value",
      "kpiCurrent": "Current value or baseline",
      "timeframe": "3 months",
      "strategicAlignment": "How this sub-goal supports the parent goal"
    }
  ]
}`

interface SubGoalResult {
  id: string
  code: string
  statement: string
}

async function decomposeIntoSubGoals(
  goal: schema.Goal,
  businessContext: string,
): Promise<SubGoalResult[]> {
  const prompt = `${businessContext}

## Goal to Decompose
- **Code:** ${goal.code}
- **Statement:** ${goal.statement}
- **Type:** ${goal.type}
- **Priority:** ${goal.priority}
- **KPI Metric:** ${goal.kpiMetric || 'N/A'}
- **KPI Target:** ${goal.kpiTarget || 'N/A'}
- **Timeframe:** ${goal.timeframe || 'N/A'}
- **Achievement Condition:** ${goal.achievementCondition || 'N/A'}

Break this goal into 2-4 actionable sub-goals. The sub-goal codes should follow the pattern ${goal.code}.1, ${goal.code}.2, etc.`

  const responseText = await callClaude(SUBGOAL_SYSTEM_PROMPT, prompt)
  const parsed = extractJson(responseText) as {
    refinementType: string
    subGoals: Array<{
      code: string
      statement: string
      type: string
      priority: string
      achievementCondition?: string
      kpiMetric?: string
      kpiTarget?: string
      kpiCurrent?: string
      timeframe?: string
      strategicAlignment?: string
    }>
  }

  if (!parsed.subGoals || parsed.subGoals.length === 0) {
    throw new Error('No sub-goals generated')
  }

  // Update parent goal with refinement type
  await db
    .update(schema.goals)
    .set({ refinementType: parsed.refinementType || 'and', updatedAt: Date.now() })
    .where(eq(schema.goals.id, goal.id))

  const now = Date.now()
  const results: SubGoalResult[] = []

  for (const sg of parsed.subGoals) {
    const id = nanoid()
    await db.insert(schema.goals).values({
      id,
      categoryId: goal.categoryId,
      parentGoalId: goal.id,
      code: sg.code,
      statement: sg.statement,
      type: sg.type || 'achieve',
      priority: sg.priority || 'medium',
      achievementCondition: sg.achievementCondition || null,
      kpiMetric: sg.kpiMetric || null,
      kpiTarget: sg.kpiTarget || null,
      kpiCurrent: sg.kpiCurrent || null,
      timeframe: sg.timeframe || null,
      strategicAlignment: sg.strategicAlignment || null,
      refinementType: null,
      status: 'active',
      createdAt: now,
      updatedAt: now,
    })
    results.push({ id, code: sg.code, statement: sg.statement })
  }

  return results
}

// ─── Stage 2: Generate plans for a leaf goal ───────────────────────────────

const PLAN_SYSTEM_PROMPT = `You are a strategic planning expert. Given a leaf goal (the most granular level of goal), generate 1-2 actionable plans to achieve it.

Rules:
- Create 1-2 plans per goal
- Each plan should be a concrete approach to achieving the goal
- Include context conditions (when this plan applies)
- Estimate duration realistically
- List tools and resources required
- Include 3-5 ordered steps for each plan
- Plan codes follow: PLN-{goal_number}-{plan_number} where goal_number is extracted from the goal code

You MUST respond with valid JSON only. No markdown, no code fences.

Response format:
{
  "plans": [
    {
      "code": "PLN-001-1",
      "name": "Plan name",
      "type": "achieve_plan",
      "priority": 1,
      "contextCondition": "When or under what conditions this plan should be executed",
      "estimatedDuration": "4 weeks",
      "toolsRequired": "CRM software, email marketing platform",
      "steps": [
        { "stepNumber": 1, "description": "Step description" }
      ]
    }
  ]
}`

interface PlanResult {
  id: string
  code: string
  name: string
}

async function generatePlansForGoal(
  goal: schema.Goal,
  businessContext: string,
): Promise<PlanResult[]> {
  // Extract a number portion from the goal code for plan naming
  const goalNumMatch = goal.code.match(/[\d.]+/)
  const goalNum = goalNumMatch ? goalNumMatch[0].replace(/\./g, '') : goal.id.slice(0, 4)

  const prompt = `${businessContext}

## Leaf Goal
- **Code:** ${goal.code}
- **Statement:** ${goal.statement}
- **Type:** ${goal.type}
- **Priority:** ${goal.priority}
- **KPI Metric:** ${goal.kpiMetric || 'N/A'}
- **KPI Target:** ${goal.kpiTarget || 'N/A'}
- **Timeframe:** ${goal.timeframe || 'N/A'}

Generate 1-2 concrete plans to achieve this goal. Plan codes should follow: PLN-${goalNum}-1, PLN-${goalNum}-2.`

  const responseText = await callClaude(PLAN_SYSTEM_PROMPT, prompt)
  const parsed = extractJson(responseText) as {
    plans: Array<{
      code: string
      name: string
      type?: string
      priority?: number
      contextCondition?: string
      estimatedDuration?: string
      toolsRequired?: string
      steps?: Array<{ stepNumber: number; description: string }>
    }>
  }

  if (!parsed.plans || parsed.plans.length === 0) {
    throw new Error(`No plans generated for goal ${goal.code}`)
  }

  const now = Date.now()
  const results: PlanResult[] = []

  for (const plan of parsed.plans) {
    const id = nanoid()
    await db.insert(schema.plans).values({
      id,
      goalId: goal.id,
      projectId: null,
      code: plan.code,
      name: plan.name,
      type: plan.type || 'achieve_plan',
      priority: plan.priority || 1,
      contextCondition: plan.contextCondition || null,
      estimatedDuration: plan.estimatedDuration || null,
      toolsRequired: plan.toolsRequired || null,
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    })

    // Insert plan steps
    if (plan.steps && plan.steps.length > 0) {
      for (const step of plan.steps) {
        await db.insert(schema.planSteps).values({
          id: nanoid(),
          planId: id,
          stepNumber: step.stepNumber,
          description: step.description,
          createdAt: now,
        })
      }
    }

    results.push({ id, code: plan.code, name: plan.name })
  }

  return results
}

// ─── Stage 3: Generate tasks for a plan ────────────────────────────────────

const TASK_SYSTEM_PROMPT = `You are a task decomposition expert. Given a plan, generate 3-6 concrete tasks needed to execute it.

Rules:
- Create 3-6 tasks per plan
- Each task should be a discrete unit of work
- Specify agent_type: "human", "ai", or "hybrid"
- Specify execution_mode: "sequential" or "concurrent"
- Assign phases (1, 2, 3...) to indicate execution order groups
- Tasks in the same phase can run concurrently
- Identify dependencies between tasks
- Specify input/output data for each task
- Task codes: TSK-{plan_number}-{task_number}

You MUST respond with valid JSON only. No markdown, no code fences.

Response format:
{
  "tasks": [
    {
      "code": "TSK-001-1",
      "name": "Task name",
      "description": "Detailed task description",
      "agentType": "human",
      "executionMode": "sequential",
      "phase": 1,
      "estimatedDuration": "2 hours",
      "dependsOn": [],
      "inputs": [
        { "name": "input_name", "description": "Description of required input" }
      ],
      "outputs": [
        { "name": "output_name", "description": "Description of produced output" }
      ]
    }
  ]
}`

interface TaskResult {
  id: string
  code: string
  name: string
}

async function generateTasksForPlan(
  plan: schema.Plan,
  goalStatement: string,
  businessContext: string,
): Promise<TaskResult[]> {
  const planNumMatch = plan.code.match(/PLN-(.+)/)
  const planNum = planNumMatch ? planNumMatch[1] : plan.id.slice(0, 4)

  // Fetch plan steps
  const steps = await db.query.planSteps.findMany({
    where: eq(schema.planSteps.planId, plan.id),
  })

  const stepsText = steps.length > 0
    ? steps.map((s) => `${s.stepNumber}. ${s.description}`).join('\n')
    : 'No steps defined.'

  const prompt = `${businessContext}

## Plan
- **Code:** ${plan.code}
- **Name:** ${plan.name}
- **Type:** ${plan.type || 'N/A'}
- **Goal:** ${goalStatement}
- **Context Condition:** ${plan.contextCondition || 'N/A'}
- **Estimated Duration:** ${plan.estimatedDuration || 'N/A'}
- **Tools Required:** ${plan.toolsRequired || 'N/A'}

### Plan Steps
${stepsText}

Generate 3-6 concrete tasks to execute this plan. Task codes should follow: TSK-${planNum}-1, TSK-${planNum}-2, etc. Reference other task codes in the dependsOn array.`

  const responseText = await callClaude(TASK_SYSTEM_PROMPT, prompt)
  const parsed = extractJson(responseText) as {
    tasks: Array<{
      code: string
      name: string
      description?: string
      agentType?: string
      executionMode?: string
      phase?: number
      estimatedDuration?: string
      dependsOn?: string[]
      inputs?: Array<{ name: string; description: string }>
      outputs?: Array<{ name: string; description: string }>
    }>
  }

  if (!parsed.tasks || parsed.tasks.length === 0) {
    throw new Error(`No tasks generated for plan ${plan.code}`)
  }

  const now = Date.now()
  const results: TaskResult[] = []
  const codeToId = new Map<string, string>()

  // First pass: insert all tasks
  for (const task of parsed.tasks) {
    const id = nanoid()
    codeToId.set(task.code, id)

    await db.insert(schema.tasks).values({
      id,
      planId: plan.id,
      code: task.code,
      name: task.name,
      description: task.description || null,
      agentType: task.agentType || 'human',
      executionMode: task.executionMode || 'sequential',
      phase: task.phase || 1,
      estimatedDuration: task.estimatedDuration || null,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    })

    results.push({ id, code: task.code, name: task.name })

    // Insert task IO
    if (task.inputs) {
      for (const input of task.inputs) {
        await db.insert(schema.taskIo).values({
          id: nanoid(),
          taskId: id,
          direction: 'in',
          name: input.name,
          description: input.description || null,
          createdAt: now,
        })
      }
    }
    if (task.outputs) {
      for (const output of task.outputs) {
        await db.insert(schema.taskIo).values({
          id: nanoid(),
          taskId: id,
          direction: 'out',
          name: output.name,
          description: output.description || null,
          createdAt: now,
        })
      }
    }
  }

  // Second pass: insert dependencies
  for (const task of parsed.tasks) {
    if (task.dependsOn && task.dependsOn.length > 0) {
      const taskId = codeToId.get(task.code)
      if (!taskId) continue

      for (const depCode of task.dependsOn) {
        const depId = codeToId.get(depCode)
        if (depId) {
          await db.insert(schema.taskDependencies).values({
            taskId,
            dependsOnTaskId: depId,
          })
        }
      }
    }
  }

  return results
}

// ─── Stage 4: Generate actions for a task ──────────────────────────────────

const ACTION_SYSTEM_PROMPT = `You are a task automation expert. Given a task, generate 2-4 concrete actions (atomic operations) needed to complete it.

Rules:
- Create 2-4 actions per task
- Each action should be an atomic, executable operation
- Types: "api_call" (external API), "compute" (data processing), "transform" (data transformation), "store" (data persistence)
- Specify the tool or system needed
- Include parameter templates with placeholders
- Specify output keys for data passing between actions
- Mark whether the action is idempotent (safe to retry)
- Action codes: ACT-{task_number}-{action_number}

You MUST respond with valid JSON only. No markdown, no code fences.

Response format:
{
  "actions": [
    {
      "code": "ACT-001-1",
      "name": "Action name",
      "type": "api_call",
      "tool": "Tool or system name",
      "paramsTemplate": "{ \"key\": \"{{placeholder}}\" }",
      "outputKey": "result_key",
      "isIdempotent": true,
      "estimatedDuration": "30 seconds"
    }
  ]
}`

interface ActionResult {
  id: string
  code: string
  name: string
}

async function generateActionsForTask(
  task: schema.Task,
  planName: string,
  businessContext: string,
): Promise<ActionResult[]> {
  const taskNumMatch = task.code.match(/TSK-(.+)/)
  const taskNum = taskNumMatch ? taskNumMatch[1] : task.id.slice(0, 4)

  const prompt = `${businessContext}

## Task
- **Code:** ${task.code}
- **Name:** ${task.name}
- **Description:** ${task.description || 'N/A'}
- **Agent Type:** ${task.agentType || 'human'}
- **Part of Plan:** ${planName}

Generate 2-4 atomic actions to complete this task. Action codes should follow: ACT-${taskNum}-1, ACT-${taskNum}-2, etc.`

  const responseText = await callClaude(ACTION_SYSTEM_PROMPT, prompt)
  const parsed = extractJson(responseText) as {
    actions: Array<{
      code: string
      name: string
      type: string
      tool?: string
      paramsTemplate?: string
      outputKey?: string
      isIdempotent?: boolean
      estimatedDuration?: string
    }>
  }

  if (!parsed.actions || parsed.actions.length === 0) {
    throw new Error(`No actions generated for task ${task.code}`)
  }

  const now = Date.now()
  const results: ActionResult[] = []

  for (const action of parsed.actions) {
    const id = nanoid()
    await db.insert(schema.actions).values({
      id,
      taskId: task.id,
      code: action.code,
      name: action.name,
      type: action.type || 'compute',
      tool: action.tool || null,
      paramsTemplate: action.paramsTemplate || null,
      outputKey: action.outputKey || null,
      isIdempotent: action.isIdempotent !== false ? 1 : 0,
      estimatedDuration: action.estimatedDuration || null,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    })

    results.push({ id, code: action.code, name: action.name })
  }

  return results
}

// ─── Main decompose goal function ──────────────────────────────────────────

interface DecomposeGoalResult {
  goal: { id: string; code: string; statement: string }
  subGoals: SubGoalResult[]
  plans: PlanResult[]
  tasks: TaskResult[]
  actions: ActionResult[]
  summary: string
}

export const decomposeGoal = createServerFn({ method: 'POST' })
  .inputValidator((input: { goalId: string }) => input)
  .handler(async ({ data }): Promise<DecomposeGoalResult> => {
    const goalId = data.goalId

    // Fetch the goal
    const goal = await db.query.goals.findFirst({
      where: eq(schema.goals.id, goalId),
    })
    if (!goal) throw new Error(`Goal not found: ${goalId}`)

    const businessContext = await getBusinessContext()
    const result: DecomposeGoalResult = {
      goal: { id: goal.id, code: goal.code, statement: goal.statement },
      subGoals: [],
      plans: [],
      tasks: [],
      actions: [],
      summary: '',
    }

    try {
      // Stage 1: Check if sub-goals already exist, if not create them
      const existingSubGoals = await db.query.goals.findMany({
        where: eq(schema.goals.parentGoalId, goalId),
      })

      let leafGoals: Array<{ id: string; code: string; statement: string }>
      if (existingSubGoals.length > 0) {
        leafGoals = existingSubGoals.map((g) => ({ id: g.id, code: g.code, statement: g.statement }))
        result.subGoals = leafGoals
      } else {
        result.subGoals = await decomposeIntoSubGoals(goal, businessContext)
        leafGoals = result.subGoals
      }

      // Stage 2: Generate plans for each leaf goal
      for (const leafGoal of leafGoals) {
        // Check if plans already exist
        const fullLeafGoal = await db.query.goals.findFirst({
          where: eq(schema.goals.id, leafGoal.id),
        })
        if (!fullLeafGoal) continue

        const existingPlans = await db.query.plans.findMany({
          where: eq(schema.plans.goalId, leafGoal.id),
        })

        let goalPlans: PlanResult[]
        if (existingPlans.length > 0) {
          goalPlans = existingPlans.map((p) => ({ id: p.id, code: p.code, name: p.name }))
        } else {
          try {
            goalPlans = await generatePlansForGoal(fullLeafGoal, businessContext)
          } catch (err) {
            console.warn(`Failed to generate plans for ${leafGoal.code}:`, err)
            continue
          }
        }
        result.plans.push(...goalPlans)

        // Stage 3: Generate tasks for each plan
        for (const planRef of goalPlans) {
          const fullPlan = await db.query.plans.findFirst({
            where: eq(schema.plans.id, planRef.id),
          })
          if (!fullPlan) continue

          const existingTasks = await db.query.tasks.findMany({
            where: eq(schema.tasks.planId, planRef.id),
          })

          let planTasks: TaskResult[]
          if (existingTasks.length > 0) {
            planTasks = existingTasks.map((t) => ({ id: t.id, code: t.code, name: t.name }))
          } else {
            try {
              planTasks = await generateTasksForPlan(fullPlan, leafGoal.statement, businessContext)
            } catch (err) {
              console.warn(`Failed to generate tasks for ${planRef.code}:`, err)
              continue
            }
          }
          result.tasks.push(...planTasks)

          // Stage 4: Generate actions for each task
          for (const taskRef of planTasks) {
            const fullTask = await db.query.tasks.findFirst({
              where: eq(schema.tasks.id, taskRef.id),
            })
            if (!fullTask) continue

            const existingActions = await db.query.actions.findMany({
              where: eq(schema.actions.taskId, taskRef.id),
            })

            if (existingActions.length > 0) {
              result.actions.push(
                ...existingActions.map((a) => ({ id: a.id, code: a.code, name: a.name })),
              )
            } else {
              try {
                const taskActions = await generateActionsForTask(fullTask, planRef.name, businessContext)
                result.actions.push(...taskActions)
              } catch (err) {
                console.warn(`Failed to generate actions for ${taskRef.code}:`, err)
                continue
              }
            }
          }
        }
      }

      result.summary = `Decomposed goal ${goal.code} into ${result.subGoals.length} sub-goals, ${result.plans.length} plans, ${result.tasks.length} tasks, and ${result.actions.length} actions.`
    } catch (err) {
      result.summary = `Partial decomposition of goal ${goal.code}: ${result.subGoals.length} sub-goals, ${result.plans.length} plans, ${result.tasks.length} tasks, ${result.actions.length} actions. Error: ${err instanceof Error ? err.message : 'Unknown error'}`
    }

    return result
  })
