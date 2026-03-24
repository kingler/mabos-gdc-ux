import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { cn } from '#/lib/utils'
import { ProgressBar } from './ProgressBar'
import { OnboardingChat } from './OnboardingChat'

interface OnboardingLayoutProps {
  currentStep: number
  totalSteps: number
  stepTitle: string
  stepDescription: string
  stepTitles: string[]
  onBack: () => void
  onNext: () => void
  canGoBack: boolean
  canGoNext: boolean
  isLastStep: boolean
  children: React.ReactNode
}

export function OnboardingLayout({
  currentStep,
  totalSteps,
  stepTitle,
  stepDescription,
  stepTitles,
  onBack,
  onNext,
  canGoBack,
  canGoNext,
  isLastStep,
  children,
}: OnboardingLayoutProps) {
  return (
    <div className="flex h-screen flex-col bg-[var(--surface-0)]">
      {/* Top bar */}
      <header className="shrink-0 border-b border-[var(--line)] bg-[var(--surface-0)] px-6 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--accent)] text-[0.55rem] font-extrabold text-white">
              G
            </div>
            <span className="text-sm font-bold text-[var(--ink)]">GDC</span>
            <span className="text-sm text-[var(--ink-muted)]">·</span>
            <span className="text-sm text-[var(--ink-soft)]">Onboarding</span>
          </div>

          <ProgressBar
            currentStep={currentStep}
            totalSteps={totalSteps}
            stepTitles={stepTitles}
          />
        </div>
      </header>

      {/* Main content: two-panel split */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left panel — Form (60%) */}
        <div className="flex w-[60%] flex-col border-r border-[var(--line)]">
          {/* Step header */}
          <div className="shrink-0 px-8 pt-8 pb-4">
            <h1 className="rise-in text-xl font-bold text-[var(--ink)]" key={`title-${currentStep}`}>
              {stepTitle}
            </h1>
            <p className="rise-in mt-1 text-sm text-[var(--ink-soft)]" key={`desc-${currentStep}`}>
              {stepDescription}
            </p>
          </div>

          {/* Scrollable step content */}
          <div className="flex-1 overflow-y-auto px-8 pb-8">
            <div className="rise-in" key={`step-${currentStep}`}>
              {children}
            </div>
          </div>

          {/* Bottom bar — Navigation */}
          <div className="shrink-0 border-t border-[var(--line)] bg-[var(--surface-1)] px-8 py-4">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={onBack}
                disabled={!canGoBack}
                className={cn(
                  'inline-flex items-center gap-2 rounded-lg border border-[var(--line)] px-4 py-2 text-sm font-medium transition-colors',
                  canGoBack
                    ? 'text-[var(--ink)] hover:bg-[var(--surface-2)]'
                    : 'cursor-not-allowed text-[var(--ink-muted)] opacity-50',
                )}
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>

              <button
                type="button"
                onClick={onNext}
                disabled={!canGoNext}
                className={cn(
                  'inline-flex items-center gap-2 rounded-lg px-5 py-2 text-sm font-medium transition-colors',
                  isLastStep
                    ? 'bg-[var(--accent)] text-white hover:opacity-90'
                    : 'bg-[var(--accent)] text-white hover:opacity-90',
                  !canGoNext && 'cursor-not-allowed opacity-50',
                )}
              >
                {isLastStep ? (
                  <>
                    Complete Setup
                    <Check className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    Next
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Right panel — Chat (40%) */}
        <div className="w-[40%] bg-[var(--surface-1)]">
          <OnboardingChat stepTitle={stepTitle} stepDescription={stepDescription} />
        </div>
      </div>
    </div>
  )
}
