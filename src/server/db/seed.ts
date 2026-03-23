import { db } from './index'
import {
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
} from './schema'

const now = Date.now()

export async function seed() {
  console.log('Clearing existing data...')

  // Delete in reverse dependency order
  await db.delete(chatComponents)
  await db.delete(chatMessages)
  await db.delete(chatThreads)
  await db.delete(actions)
  await db.delete(taskIo)
  await db.delete(taskDependencies)
  await db.delete(tasks)
  await db.delete(planSteps)
  await db.delete(plans)
  await db.delete(projectGoals)
  await db.delete(projects)
  await db.delete(obstacles)
  await db.delete(goals)
  await db.delete(categories)
  await db.delete(missions)

  console.log('Seeding missions...')
  await db.insert(missions).values({
    id: 'mission-001',
    statement: 'Connect home cooks with premium artisan tools and ingredients',
    vision: 'Leading curated marketplace building a community of 100K passionate cooks',
    createdAt: now,
    updatedAt: now,
  })

  console.log('Seeding categories...')
  await db.insert(categories).values([
    { id: 'cat-RG', missionId: 'mission-001', name: 'Revenue & Growth', code: 'RG', sortOrder: 1, createdAt: now, updatedAt: now },
    { id: 'cat-DM', missionId: 'mission-001', name: 'Digital Marketing & Brand', code: 'DM', sortOrder: 2, createdAt: now, updatedAt: now },
    { id: 'cat-OPS', missionId: 'mission-001', name: 'Operations & Logistics', code: 'OPS', sortOrder: 3, createdAt: now, updatedAt: now },
    { id: 'cat-CX', missionId: 'mission-001', name: 'Customer Experience', code: 'CX', sortOrder: 4, createdAt: now, updatedAt: now },
    { id: 'cat-PD', missionId: 'mission-001', name: 'Product & Development', code: 'PD', sortOrder: 5, createdAt: now, updatedAt: now },
  ])

  console.log('Seeding goals...')
  // Top-level goals under RG
  await db.insert(goals).values([
    {
      id: 'RG-001',
      categoryId: 'cat-RG',
      parentGoalId: null,
      code: 'RG-001',
      statement: 'Achieve $500K ARR by EOY 2026',
      type: 'achieve',
      priority: 'critical',
      kpiMetric: 'Annual recurring revenue',
      kpiTarget: '$500,000',
      timeframe: 'EOY 2026',
      strategicAlignment: 'Leading curated marketplace',
      refinementType: 'and',
      status: 'active',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'RG-002',
      categoryId: 'cat-RG',
      parentGoalId: null,
      code: 'RG-002',
      statement: 'Launch subscription program',
      type: 'achieve',
      priority: 'high',
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'RG-003',
      categoryId: 'cat-RG',
      parentGoalId: null,
      code: 'RG-003',
      statement: 'Maintain ≥15% MoM growth',
      type: 'maintain',
      priority: 'critical',
      status: 'active',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'RG-004',
      categoryId: 'cat-RG',
      parentGoalId: null,
      code: 'RG-004',
      statement: 'Expand to wholesale channel',
      type: 'achieve',
      priority: 'medium',
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'RG-005',
      categoryId: 'cat-RG',
      parentGoalId: null,
      code: 'RG-005',
      statement: 'Achieve 200 orders/month',
      type: 'achieve',
      priority: 'high',
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    },
  ])

  // Leaf goals under RG-001
  await db.insert(goals).values([
    {
      id: 'RG-001.1',
      categoryId: 'cat-RG',
      parentGoalId: 'RG-001',
      code: 'RG-001.1',
      statement: 'Increase average order value to $85',
      type: 'achieve',
      priority: 'high',
      status: 'active',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'RG-001.2',
      categoryId: 'cat-RG',
      parentGoalId: 'RG-001',
      code: 'RG-001.2',
      statement: 'Launch wholesale channel',
      type: 'achieve',
      priority: 'high',
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'RG-001.3',
      categoryId: 'cat-RG',
      parentGoalId: 'RG-001',
      code: 'RG-001.3',
      statement: 'Expand SKU catalog to 200+',
      type: 'achieve',
      priority: 'medium',
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    },
  ])

  console.log('Seeding obstacles...')
  await db.insert(obstacles).values([
    {
      id: 'obs-001',
      goalId: 'RG-001',
      description: 'Seasonal demand drops in summer months',
      likelihood: 'medium',
      impact: 'high',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'obs-002',
      goalId: 'RG-001',
      description: 'Supply chain delays from international vendors',
      likelihood: 'high',
      impact: 'high',
      createdAt: now,
      updatedAt: now,
    },
  ])

  console.log('Seeding projects...')
  await db.insert(projects).values({
    id: 'PRJ-001',
    name: 'Revenue Engine Q1-Q2',
    code: 'PRJ-001',
    wave: 1,
    priority: 'critical',
    status: 'active',
    createdAt: now,
    updatedAt: now,
  })

  await db.insert(projectGoals).values([
    { projectId: 'PRJ-001', goalId: 'RG-001.1' },
    { projectId: 'PRJ-001', goalId: 'RG-001.2' },
  ])

  console.log('Seeding plans...')
  await db.insert(plans).values([
    {
      id: 'PLN-001-001',
      goalId: 'RG-001.1',
      projectId: 'PRJ-001',
      code: 'PLN-001-001',
      name: 'Upsell bundle strategy',
      type: 'achieve_plan',
      priority: 1,
      contextCondition: 'avg_order_value < 85 AND catalog_size >= 50',
      estimatedDuration: '2 weeks',
      toolsRequired: 'shopify_admin, klaviyo',
      status: 'active',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'PLN-001-002',
      goalId: 'RG-001.1',
      projectId: 'PRJ-001',
      code: 'PLN-001-002',
      name: 'Premium tier pricing',
      type: 'achieve_plan',
      priority: 2,
      contextCondition: 'avg_order_value < 85 AND catalog_size < 50',
      estimatedDuration: '1 week',
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'PLN-001-003',
      goalId: 'RG-001.1',
      projectId: 'PRJ-001',
      code: 'PLN-001-003',
      name: 'HTN Fallback (runtime generation)',
      type: 'fallback',
      priority: 3,
      contextCondition: 'no other plan matches',
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    },
  ])

  console.log('Seeding plan steps...')
  await db.insert(planSteps).values([
    { id: 'step-001-001', planId: 'PLN-001-001', stepNumber: 1, description: 'Analyze current product sales data and identify top performers', createdAt: now },
    { id: 'step-001-002', planId: 'PLN-001-001', stepNumber: 2, description: 'Research competitor bundle offerings and pricing', createdAt: now },
    { id: 'step-001-003', planId: 'PLN-001-001', stepNumber: 3, description: 'Design 3+ bundle configurations with margin analysis', createdAt: now },
    { id: 'step-001-004', planId: 'PLN-001-001', stepNumber: 4, description: 'Create bundles in Shopify and configure discount rules', createdAt: now },
  ])

  console.log('Seeding tasks...')
  await db.insert(tasks).values([
    {
      id: 'TSK-001-001-001',
      planId: 'PLN-001-001',
      code: 'TSK-001-001-001',
      name: 'Analyze top-selling products',
      agentType: 'data_analyst',
      executionMode: 'concurrent',
      phase: 1,
      estimatedDuration: '20 min',
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'TSK-001-001-002',
      planId: 'PLN-001-001',
      code: 'TSK-001-001-002',
      name: 'Research competitor bundles',
      agentType: 'market_researcher',
      executionMode: 'concurrent',
      phase: 1,
      estimatedDuration: '25 min',
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'TSK-001-001-003',
      planId: 'PLN-001-001',
      code: 'TSK-001-001-003',
      name: 'Design bundle configurations',
      agentType: 'product_strategist',
      executionMode: 'sequential',
      phase: 2,
      estimatedDuration: '30 min',
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'TSK-001-001-004',
      planId: 'PLN-001-001',
      code: 'TSK-001-001-004',
      name: 'Create bundles in Shopify',
      agentType: 'shopify_admin',
      executionMode: 'sequential',
      phase: 3,
      estimatedDuration: '15 min',
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    },
  ])

  console.log('Seeding task dependencies...')
  await db.insert(taskDependencies).values([
    { taskId: 'TSK-001-001-003', dependsOnTaskId: 'TSK-001-001-001' },
    { taskId: 'TSK-001-001-003', dependsOnTaskId: 'TSK-001-001-002' },
    { taskId: 'TSK-001-001-004', dependsOnTaskId: 'TSK-001-001-003' },
  ])

  console.log('Seeding task IO...')
  await db.insert(taskIo).values([
    // TSK-001-001-001: out: top_products
    { id: 'tio-001-out', taskId: 'TSK-001-001-001', direction: 'out', name: 'top_products', createdAt: now },
    // TSK-001-001-002: out: competitor_data
    { id: 'tio-002-out', taskId: 'TSK-001-001-002', direction: 'out', name: 'competitor_data', createdAt: now },
    // TSK-001-001-003: in: top_products, competitor_data; out: bundle_config
    { id: 'tio-003-in1', taskId: 'TSK-001-001-003', direction: 'in', name: 'top_products', createdAt: now },
    { id: 'tio-003-in2', taskId: 'TSK-001-001-003', direction: 'in', name: 'competitor_data', createdAt: now },
    { id: 'tio-003-out', taskId: 'TSK-001-001-003', direction: 'out', name: 'bundle_config', createdAt: now },
    // TSK-001-001-004: in: bundle_config; out: shopify_bundles
    { id: 'tio-004-in', taskId: 'TSK-001-001-004', direction: 'in', name: 'bundle_config', createdAt: now },
    { id: 'tio-004-out', taskId: 'TSK-001-001-004', direction: 'out', name: 'shopify_bundles', createdAt: now },
  ])

  console.log('Seeding actions...')
  // Actions for TSK-001-001-001
  await db.insert(actions).values([
    {
      id: 'ACT-001-001-001',
      taskId: 'TSK-001-001-001',
      code: 'ACT-001-001-001',
      name: 'Fetch sales data from Shopify',
      type: 'api_call',
      tool: 'shopify_admin',
      paramsTemplate: '{"query": "orders", "period": "last_90_days"}',
      outputKey: 'raw_sales_data',
      isIdempotent: 1,
      estimatedDuration: '10s',
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'ACT-001-001-002',
      taskId: 'TSK-001-001-001',
      code: 'ACT-001-001-002',
      name: 'Run product performance analysis',
      type: 'compute',
      tool: 'claude_api',
      paramsTemplate: '{"data": "{{raw_sales_data}}"}',
      outputKey: 'product_analysis',
      isIdempotent: 1,
      estimatedDuration: '20s',
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'ACT-001-001-003',
      taskId: 'TSK-001-001-001',
      code: 'ACT-001-001-003',
      name: 'Store analysis report',
      type: 'store',
      tool: 'internal_state',
      paramsTemplate: '{"key": "top_products", "value": "{{product_analysis}}"}',
      outputKey: 'top_products',
      isIdempotent: 1,
      estimatedDuration: '1s',
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    },
  ])

  // Actions for TSK-001-001-003
  await db.insert(actions).values([
    {
      id: 'ACT-003-001-001',
      taskId: 'TSK-001-001-003',
      code: 'ACT-003-001-001',
      name: 'Fetch input data',
      type: 'api_call',
      tool: 'internal_state',
      paramsTemplate: '{"keys": ["top_products", "competitor_data"]}',
      outputKey: 'input_data',
      isIdempotent: 1,
      estimatedDuration: '1s',
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'ACT-003-002-001',
      taskId: 'TSK-001-001-003',
      code: 'ACT-003-002-001',
      name: 'Generate bundle recommendations',
      type: 'compute',
      tool: 'claude_api',
      paramsTemplate: '{"products": "{{top_products}}", "competitors": "{{competitor_data}}"}',
      outputKey: 'bundle_recommendations',
      isIdempotent: 1,
      estimatedDuration: '30s',
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'ACT-003-003-001',
      taskId: 'TSK-001-001-003',
      code: 'ACT-003-003-001',
      name: 'Validate profit margins',
      type: 'compute',
      tool: 'claude_api',
      paramsTemplate: '{"bundles": "{{bundle_recommendations}}"}',
      outputKey: 'validated_bundles',
      isIdempotent: 1,
      estimatedDuration: '15s',
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'ACT-003-004-001',
      taskId: 'TSK-001-001-003',
      code: 'ACT-003-004-001',
      name: 'Store bundle configuration',
      type: 'store',
      tool: 'internal_state',
      paramsTemplate: '{"key": "bundle_config", "value": "{{validated_bundles}}"}',
      outputKey: 'bundle_config',
      isIdempotent: 1,
      estimatedDuration: '1s',
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    },
  ])

  console.log('Seeding chat threads...')
  await db.insert(chatThreads).values({
    id: 'thread-001',
    title: 'Getting Started',
    createdAt: now,
    updatedAt: now,
  })

  console.log('Seeding chat messages...')
  await db.insert(chatMessages).values([
    {
      id: 'msg-001',
      threadId: 'thread-001',
      role: 'user',
      contentMarkdown: 'Show me all Revenue & Growth goals',
      createdAt: now,
    },
    {
      id: 'msg-002',
      threadId: 'thread-001',
      role: 'assistant',
      contentMarkdown: 'Here are all 5 Revenue & Growth goals:',
      createdAt: now + 1,
    },
  ])

  console.log('Seeding chat components...')
  await db.insert(chatComponents).values({
    id: 'comp-001',
    messageId: 'msg-002',
    sortOrder: 0,
    componentType: 'goal-list',
    entityType: 'goal',
    configJson: JSON.stringify({ category: 'RG' }),
    actionsJson: JSON.stringify(['expand']),
    createdAt: now,
  })

  console.log('Seed complete!')
}

// Run directly if executed as a script
seed()
  .then(() => {
    console.log('Seed finished successfully.')
    process.exit(0)
  })
  .catch((err) => {
    console.error('Seed failed:', err)
    process.exit(1)
  })
