import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState, useCallback } from 'react'
import { OnboardingLayout } from '#/components/onboarding/OnboardingLayout'
import { CompanyStep } from '#/components/onboarding/CompanyStep'
import { MissionStep } from '#/components/onboarding/MissionStep'
import { ValuesStep } from '#/components/onboarding/ValuesStep'
import { BmcBlockStep } from '#/components/onboarding/BmcBlockStep'
import { ReviewStep } from '#/components/onboarding/ReviewStep'
import type { CompanyData } from '#/components/onboarding/CompanyStep'
import type { MissionData } from '#/components/onboarding/MissionStep'
import type { BmcItem } from '#/components/onboarding/BmcBlockStep'

// ─── Step definitions ─────────────────────────────────────────────────────────

const ONBOARDING_STEPS = [
  { id: 'company', title: 'Company Overview', description: 'Tell us about your business' },
  { id: 'mission', title: 'Mission & Vision', description: 'Define your purpose and direction' },
  { id: 'values', title: 'Core Values', description: 'What principles guide your business?' },
  { id: 'customer_segments', title: 'Customer Segments', description: 'Who are your customers?' },
  { id: 'value_propositions', title: 'Value Propositions', description: 'What value do you deliver?' },
  { id: 'channels', title: 'Channels', description: 'How do you reach customers?' },
  { id: 'customer_relationships', title: 'Customer Relationships', description: 'How do you maintain relationships?' },
  { id: 'revenue_streams', title: 'Revenue & Cost', description: 'Revenue streams and cost structure' },
  { id: 'operations', title: 'Operations', description: 'Key resources, activities, and partners' },
  { id: 'review', title: 'Review & Generate', description: 'Review your business model and generate documents' },
] as const

// ─── BMC block configs ────────────────────────────────────────────────────────

const BMC_BLOCK_CONFIGS: Record<string, { title: string; helpText: string }> = {
  customer_segments: {
    title: 'Customer Segments',
    helpText:
      'Define the different groups of people or organizations your business aims to reach and serve. Consider demographics, behaviors, and needs.',
  },
  value_propositions: {
    title: 'Value Propositions',
    helpText:
      'Describe the bundle of products and services that create value for a specific customer segment. What problem do you solve? What need do you satisfy?',
  },
  channels: {
    title: 'Channels',
    helpText:
      'How does your company communicate with and reach its customer segments to deliver its value proposition? Consider awareness, evaluation, purchase, delivery, and after-sales.',
  },
  customer_relationships: {
    title: 'Customer Relationships',
    helpText:
      'What type of relationship does each customer segment expect? Think about personal assistance, self-service, automated services, communities, or co-creation.',
  },
  revenue_streams: {
    title: 'Revenue Streams',
    helpText:
      'What are your revenue sources and cost drivers? Consider pricing models, cost structure, asset sales, subscriptions, licensing, and advertising.',
  },
  operations: {
    title: 'Operations',
    helpText:
      'What key resources, activities, and partnerships are needed to make your business model work? Think about physical, intellectual, human, and financial resources.',
  },
}

// ─── Workspace data shape ─────────────────────────────────────────────────────

interface WorkspaceData {
  company: CompanyData
  mission: MissionData
  values: string[]
  customerSegments: BmcItem[]
  valuePropositions: BmcItem[]
  channels: BmcItem[]
  customerRelationships: BmcItem[]
  revenueStreams: BmcItem[]
  operations: BmcItem[]
}

const INITIAL_DATA: WorkspaceData = {
  company: { name: '', industry: '', stage: '', website: '', foundedYear: '' },
  mission: { mission: '', vision: '' },
  values: [],
  customerSegments: [],
  valuePropositions: [],
  channels: [],
  customerRelationships: [],
  revenueStreams: [],
  operations: [],
}

// Map step IDs to workspace data keys for BMC blocks
const STEP_TO_DATA_KEY: Record<string, keyof WorkspaceData> = {
  customer_segments: 'customerSegments',
  value_propositions: 'valuePropositions',
  channels: 'channels',
  customer_relationships: 'customerRelationships',
  revenue_streams: 'revenueStreams',
  operations: 'operations',
}

// ─── Route ────────────────────────────────────────────────────────────────────

export const Route = createFileRoute('/onboarding')({
  component: OnboardingWizard,
})

// ─── Wizard Component ─────────────────────────────────────────────────────────

function OnboardingWizard() {
  const [currentStep, setCurrentStep] = useState(0)
  const [workspaceData, setWorkspaceData] = useState<WorkspaceData>(INITIAL_DATA)
  const navigate = useNavigate()

  const step = ONBOARDING_STEPS[currentStep]
  const totalSteps = ONBOARDING_STEPS.length

  const goBack = useCallback(() => {
    setCurrentStep((s) => Math.max(0, s - 1))
  }, [])

  const goNext = useCallback(() => {
    setCurrentStep((s) => Math.min(totalSteps - 1, s + 1))
  }, [totalSteps])

  const goToStep = useCallback((idx: number) => {
    setCurrentStep(idx)
  }, [])

  const handleComplete = useCallback(() => {
    // TODO: call server function to persist workspace data and mark onboarding complete
    navigate({ to: '/' })
  }, [navigate])

  // ─── Render step content ──────────────────────────────────────────────────

  function renderStepContent() {
    const stepId = step.id

    // Company step
    if (stepId === 'company') {
      return (
        <CompanyStep
          data={workspaceData.company}
          onChange={(company) => setWorkspaceData((d) => ({ ...d, company }))}
        />
      )
    }

    // Mission step
    if (stepId === 'mission') {
      return (
        <MissionStep
          data={workspaceData.mission}
          onChange={(mission) => setWorkspaceData((d) => ({ ...d, mission }))}
        />
      )
    }

    // Values step
    if (stepId === 'values') {
      return (
        <ValuesStep
          values={workspaceData.values}
          onChange={(values) => setWorkspaceData((d) => ({ ...d, values }))}
        />
      )
    }

    // Review step
    if (stepId === 'review') {
      return (
        <ReviewStep
          workspaceData={workspaceData}
          onGoToStep={goToStep}
          onComplete={handleComplete}
        />
      )
    }

    // BMC block steps (customer_segments through operations)
    const dataKey = STEP_TO_DATA_KEY[stepId]
    const blockConfig = BMC_BLOCK_CONFIGS[stepId]
    if (dataKey && blockConfig) {
      return (
        <BmcBlockStep
          blockType={stepId}
          title={blockConfig.title}
          description={step.description}
          helpText={blockConfig.helpText}
          items={workspaceData[dataKey] as BmcItem[]}
          onItemsChange={(items) =>
            setWorkspaceData((d) => ({ ...d, [dataKey]: items }))
          }
        />
      )
    }

    return null
  }

  return (
    <OnboardingLayout
      currentStep={currentStep}
      totalSteps={totalSteps}
      stepTitle={step.title}
      stepDescription={step.description}
      stepTitles={ONBOARDING_STEPS.map((s) => s.title)}
      onBack={goBack}
      onNext={goNext}
      canGoBack={currentStep > 0}
      canGoNext={true}
      isLastStep={currentStep === totalSteps - 1}
    >
      {renderStepContent()}
    </OnboardingLayout>
  )
}
