import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState, useRef, useCallback, useEffect, type ReactNode } from 'react'
import { nanoid } from 'nanoid'
import {
  NeoMessage,
  UserMessage,
  ChoiceCards,
  StepsOverview,
  InlineForm,
  BmcBlockEditor,
  ReviewCard,
  OnboardingInput,
} from '#/components/onboarding'

// ─── Types ───────────────────────────────────────────────────────────────────

type OnboardingStep =
  | 'welcome'
  | 'company'
  | 'vision'
  | 'mission'
  | 'values'
  | 'bmc_customer_segments'
  | 'bmc_value_propositions'
  | 'bmc_channels'
  | 'bmc_customer_relationships'
  | 'bmc_revenue_streams'
  | 'bmc_key_resources'
  | 'bmc_key_activities'
  | 'bmc_key_partners'
  | 'bmc_cost_structure'
  | 'review'
  | 'complete'

interface ChatMessage {
  id: string
  role: 'neo' | 'user'
  content: string
  component?: ReactNode
}

interface BmcItem {
  title: string
  description: string
}

interface WorkspaceData {
  businessType: string
  companyName: string
  industry: string
  stage: string
  vision: string
  mission: string
  values: string[]
  bmcBlocks: Record<string, BmcItem[]>
}

// ─── BMC Block configs ───────────────────────────────────────────────────────

const BMC_STEPS: Array<{
  step: OnboardingStep
  key: string
  label: string
  description: string
  neoIntro: string
}> = [
  {
    step: 'bmc_customer_segments',
    key: 'customer_segments',
    label: 'Customer Segments',
    description: 'Define the different groups of people or organizations your business aims to reach and serve.',
    neoIntro: "Now let's map out your business model using the **Business Model Canvas**. We'll go through each of the 9 building blocks.\n\nFirst up: **Customer Segments** — who are your most important customers?",
  },
  {
    step: 'bmc_value_propositions',
    key: 'value_propositions',
    label: 'Value Propositions',
    description: 'What bundle of products and services creates value for your customers?',
    neoIntro: "Great customer segments! Next: **Value Propositions** — what value do you deliver to your customers? What problems do you solve?",
  },
  {
    step: 'bmc_channels',
    key: 'channels',
    label: 'Channels',
    description: 'How do you communicate with and reach your customer segments?',
    neoIntro: "Solid value propositions! Now let's define your **Channels** — how do you reach and communicate with your customers?",
  },
  {
    step: 'bmc_customer_relationships',
    key: 'customer_relationships',
    label: 'Customer Relationships',
    description: 'What type of relationship does each customer segment expect?',
    neoIntro: "Nice work on channels! Next: **Customer Relationships** — how do you acquire, retain, and grow your customer base?",
  },
  {
    step: 'bmc_revenue_streams',
    key: 'revenue_streams',
    label: 'Revenue Streams',
    description: 'What are your revenue sources? How do customers currently pay?',
    neoIntro: "Looking good! Now let's talk about **Revenue Streams** — how does your business make money?",
  },
  {
    step: 'bmc_key_resources',
    key: 'key_resources',
    label: 'Key Resources',
    description: 'What key assets does your business model require?',
    neoIntro: "Revenue streams defined! Next: **Key Resources** — what physical, intellectual, human, or financial resources does your business need?",
  },
  {
    step: 'bmc_key_activities',
    key: 'key_activities',
    label: 'Key Activities',
    description: 'What are the most important things your company must do?',
    neoIntro: "Resources mapped out! Now: **Key Activities** — what are the most important things your company must do to make the business model work?",
  },
  {
    step: 'bmc_key_partners',
    key: 'key_partners',
    label: 'Key Partners',
    description: 'Who are your key partners and suppliers?',
    neoIntro: "Almost there! **Key Partners** — who are your strategic allies, suppliers, and partners?",
  },
  {
    step: 'bmc_cost_structure',
    key: 'cost_structure',
    label: 'Cost Structure',
    description: 'What are the most important costs inherent in your business model?',
    neoIntro: "Last BMC block! **Cost Structure** — what are the most significant costs in running your business?",
  },
]

// ─── Route ───────────────────────────────────────────────────────────────────

export const Route = createFileRoute('/onboarding')({
  component: OnboardingPage,
})

// ─── Main Component ──────────────────────────────────────────────────────────

function OnboardingPage() {
  const navigate = useNavigate()
  const scrollRef = useRef<HTMLDivElement>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [currentStep, setCurrentStep] = useState<OnboardingStep>('welcome')
  const [isNeoTyping, setIsNeoTyping] = useState(false)
  const [workspaceData, setWorkspaceData] = useState<WorkspaceData>({
    businessType: '',
    companyName: '',
    industry: '',
    stage: '',
    vision: '',
    mission: '',
    values: [],
    bmcBlocks: {},
  })

  // ─── Auto-scroll ─────────────────────────────────────────────────────────

  function scrollToBottom() {
    requestAnimationFrame(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTo({
          top: scrollRef.current.scrollHeight,
          behavior: 'smooth',
        })
      }
    })
  }

  // ─── Message helpers ─────────────────────────────────────────────────────

  function addUserMessage(content: string) {
    const msg: ChatMessage = { id: nanoid(), role: 'user', content }
    setMessages((prev) => [...prev, msg])
    setTimeout(scrollToBottom, 50)
    return msg
  }

  function addNeoMessage(content: string, component?: ReactNode) {
    return new Promise<void>((resolve) => {
      setIsNeoTyping(true)
      setTimeout(() => {
        const msg: ChatMessage = { id: nanoid(), role: 'neo', content, component }
        setMessages((prev) => [...prev, msg])
        setIsNeoTyping(false)
        setTimeout(scrollToBottom, 50)
        resolve()
      }, 400)
    })
  }

  // ─── AI suggest placeholder ──────────────────────────────────────────────

  function handleAiSuggest(_fieldName?: string) {
    // Placeholder — in production this calls the Claude agent
    alert('AI suggestions coming soon!')
  }

  // ─── Welcome (initial load) ──────────────────────────────────────────────

  useEffect(() => {
    const welcomeMessage: ChatMessage = {
      id: nanoid(),
      role: 'neo',
      content:
        "Welcome! I'm Neo, your Business Assistant. I'm here to guide you through setting up your **Multi-Agent Business Operating System (MABOS)** for developing, managing, and growing your business.\n\nTo get started, are you building a new business or working with an existing one?",
      component: (
        <ChoiceCards
          choices={[
            {
              id: 'new',
              icon: '🚀',
              title: 'New Business',
              description: 'Starting from scratch with a new idea',
            },
            {
              id: 'existing',
              icon: '🏢',
              title: 'Existing Business',
              description: 'Already operating and looking to grow',
            },
          ]}
          onSelect={handleBusinessTypeSelect}
        />
      ),
    }
    setMessages([welcomeMessage])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ─── Step handlers ───────────────────────────────────────────────────────

  function handleBusinessTypeSelect(type: string) {
    const label = type === 'new' ? 'New Business' : 'Existing Business'
    setWorkspaceData((d) => ({ ...d, businessType: type }))
    addUserMessage(label)

    const introText =
      type === 'new'
        ? "Exciting! Let's build something great from the ground up. Here's what we'll set up together:"
        : "Great, let's level up your business. Here's what we'll configure together:"

    addNeoMessage(introText, <StepsOverview />).then(() => {
      setTimeout(() => {
        setCurrentStep('company')
        addNeoMessage(
          "Let's start with your **company details**. Fill in the basics below.",
          <InlineForm
            fields={[
              { name: 'companyName', label: 'Company Name', type: 'text', placeholder: 'e.g. Acme Corp', required: true },
              {
                name: 'industry',
                label: 'Industry',
                type: 'select',
                placeholder: 'Select your industry',
                options: [
                  { value: 'technology', label: 'Technology' },
                  { value: 'healthcare', label: 'Healthcare' },
                  { value: 'finance', label: 'Finance & Banking' },
                  { value: 'education', label: 'Education' },
                  { value: 'ecommerce', label: 'E-Commerce & Retail' },
                  { value: 'manufacturing', label: 'Manufacturing' },
                  { value: 'services', label: 'Professional Services' },
                  { value: 'food', label: 'Food & Beverage' },
                  { value: 'real_estate', label: 'Real Estate' },
                  { value: 'media', label: 'Media & Entertainment' },
                  { value: 'other', label: 'Other' },
                ],
                required: true,
              },
              {
                name: 'stage',
                label: 'Company Stage',
                type: 'radio-cards',
                options: [
                  { value: 'idea', label: 'Idea Stage', description: 'Still conceptualizing' },
                  { value: 'startup', label: 'Startup', description: 'Early stage, pre-revenue or early revenue' },
                  { value: 'growth', label: 'Growth', description: 'Scaling operations' },
                  { value: 'mature', label: 'Mature', description: 'Established business' },
                ],
                required: true,
              },
            ]}
            onSubmit={handleCompanySubmit}
            submitLabel="Continue"
          />,
        )
      }, 500)
    })
  }

  function handleCompanySubmit(data: Record<string, any>) {
    setWorkspaceData((d) => ({
      ...d,
      companyName: data.companyName,
      industry: data.industry,
      stage: data.stage,
    }))
    addUserMessage(`${data.companyName} — ${data.industry}, ${data.stage} stage`)
    setCurrentStep('vision')
    addNeoMessage(
      `Great, **${data.companyName}**! Now let's define your **vision**. What future are you working to create?\n\nYour vision should be an aspirational statement about the long-term impact you want to have.`,
      <InlineForm
        fields={[
          {
            name: 'vision',
            label: 'Vision Statement',
            type: 'textarea',
            placeholder: 'e.g. To create a world where every business has access to AI-powered growth tools...',
            required: true,
          },
        ]}
        onSubmit={handleVisionSubmit}
        onAiSuggest={handleAiSuggest}
        submitLabel="Continue"
      />,
    )
  }

  function handleVisionSubmit(data: Record<string, any>) {
    setWorkspaceData((d) => ({ ...d, vision: data.vision }))
    addUserMessage(data.vision)
    setCurrentStep('mission')
    addNeoMessage(
      "Powerful vision! Now let's define your **mission** — your company's purpose and reason for being. What do you do, for whom, and how?",
      <InlineForm
        fields={[
          {
            name: 'mission',
            label: 'Mission Statement',
            type: 'textarea',
            placeholder: 'e.g. We empower small businesses with intelligent tools that simplify operations...',
            required: true,
          },
        ]}
        onSubmit={handleMissionSubmit}
        onAiSuggest={handleAiSuggest}
        submitLabel="Continue"
      />,
    )
  }

  function handleMissionSubmit(data: Record<string, any>) {
    setWorkspaceData((d) => ({ ...d, mission: data.mission }))
    addUserMessage(data.mission)
    setCurrentStep('values')
    addNeoMessage(
      "Excellent mission! Now let's define your **core values** — the principles that guide your team's decisions and culture.",
      <InlineForm
        fields={[
          {
            name: 'values',
            label: 'Core Values',
            type: 'tags',
            placeholder: 'Type a value and press Enter (e.g. Innovation, Integrity, Customer First)',
          },
        ]}
        onSubmit={handleValuesSubmit}
        submitLabel="Continue"
      />,
    )
  }

  function handleValuesSubmit(data: Record<string, any>) {
    const values = data.values as string[]
    setWorkspaceData((d) => ({ ...d, values }))
    addUserMessage(values.join(', '))
    // Start first BMC block
    advanceToBmcBlock(0)
  }

  function advanceToBmcBlock(index: number) {
    if (index >= BMC_STEPS.length) {
      // All BMC blocks done, go to review
      setCurrentStep('review')
      addNeoMessage(
        "Everything looks great! Here's a summary of your **MABOS** setup. I'll automatically generate your **Business Plan** and **BMC Document** once you complete setup.",
        <ReviewCard
          companyName={workspaceData.companyName}
          industry={workspaceData.industry}
          vision={workspaceData.vision}
          mission={workspaceData.mission}
          values={workspaceData.values}
          bmcBlocks={workspaceData.bmcBlocks}
          onComplete={handleComplete}
        />,
      )
      return
    }

    const block = BMC_STEPS[index]
    setCurrentStep(block.step)
    addNeoMessage(
      block.neoIntro,
      <BmcBlockEditor
        blockType={block.key}
        blockLabel={block.label}
        description={block.description}
        items={workspaceData.bmcBlocks[block.key] || []}
        onSave={(items) => handleBmcSave(block.key, items, index)}
        onAiSuggest={handleAiSuggest}
      />,
    )
  }

  function handleBmcSave(key: string, items: BmcItem[], currentIndex: number) {
    setWorkspaceData((d) => ({
      ...d,
      bmcBlocks: { ...d.bmcBlocks, [key]: items },
    }))
    const itemSummary = items.length === 0 ? 'Skipped' : `${items.length} item${items.length > 1 ? 's' : ''} added`
    addUserMessage(`${BMC_STEPS[currentIndex].label}: ${itemSummary}`)
    advanceToBmcBlock(currentIndex + 1)
  }

  function handleComplete() {
    setCurrentStep('complete')
    addUserMessage('Complete Setup')
    addNeoMessage(
      "Your **MABOS** is ready! I've prepared everything for your business journey. Your Business Plan and BMC Canvas are being generated.\n\nLet's start building your goals. Taking you to the dashboard...",
    ).then(() => {
      setTimeout(() => {
        navigate({ to: '/' })
      }, 2500)
    })
  }

  // ─── Handle free-text input ──────────────────────────────────────────────

  const handleSendMessage = useCallback(
    (text: string) => {
      addUserMessage(text)
      // For now, free-text input is not used in the structured flow
      // In production, this could be piped to the Claude agent
      addNeoMessage(
        "Thanks for the input! For now, please use the forms above to progress through the setup. I'll support free-form chat soon.",
      )
    },
    [],
  )

  // ─── Render ──────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col h-screen bg-[var(--surface-0)]">
      {/* Top bar */}
      <header className="shrink-0 border-b border-[var(--line)] px-6 py-3 flex items-center gap-3">
        <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--ink)] text-[var(--surface-0)] text-xs font-bold">
          M
        </div>
        <div>
          <span className="text-sm font-semibold text-[var(--ink)]">MABOS</span>
          <span className="text-sm text-[var(--ink-muted)] ml-1.5">
            Multi-Agent Business Operating System
          </span>
        </div>
      </header>

      {/* Chat area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        <div className="max-w-[700px] mx-auto px-4 py-8 space-y-6">
          {messages.map((msg) =>
            msg.role === 'neo' ? (
              <NeoMessage key={msg.id} content={msg.content} component={msg.component} />
            ) : (
              <UserMessage key={msg.id} content={msg.content} />
            ),
          )}

          {/* Typing indicator */}
          {isNeoTyping && (
            <div className="flex gap-3 max-w-[620px]">
              <div className="w-8 h-8 rounded-full bg-[var(--ink)] text-[var(--surface-0)] flex items-center justify-center text-sm font-semibold shrink-0">
                N
              </div>
              <div className="flex items-center gap-1 py-2">
                <span
                  className="w-1.5 h-1.5 rounded-full bg-[var(--ink-muted)]"
                  style={{ animation: 'pulse-dot 1.2s ease-in-out infinite' }}
                />
                <span
                  className="w-1.5 h-1.5 rounded-full bg-[var(--ink-muted)]"
                  style={{ animation: 'pulse-dot 1.2s ease-in-out 0.2s infinite' }}
                />
                <span
                  className="w-1.5 h-1.5 rounded-full bg-[var(--ink-muted)]"
                  style={{ animation: 'pulse-dot 1.2s ease-in-out 0.4s infinite' }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Input bar */}
      <OnboardingInput
        onSend={handleSendMessage}
        disabled={isNeoTyping || currentStep === 'complete'}
        placeholder={currentStep === 'complete' ? 'Setup complete!' : 'Message Neo...'}
      />
    </div>
  )
}
