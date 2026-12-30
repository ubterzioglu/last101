'use client';

import { QuestionnaireRenderer } from '@/components/tools/QuestionnaireRenderer';
import { ToolOption } from '@/components/tools/ToolOption';
import { ToolPanel } from '@/components/tools/ToolPanel';
import { ToolProgress } from '@/components/tools/ToolProgress';
import { ToolQuestionCard } from '@/components/tools/ToolQuestionCard';
import { ToolResultCard } from '@/components/tools/ToolResultCard';
import {
  ToolBackButton,
  ToolGatePanel,
  useSessionState,
  useStepFocus,
  useToolGate,
} from '@/components/tools/questionnaire-gate';
import { createInitialState, mergeState } from '@/components/tools/tool-state';
import { Button } from '@/components/ui/Button';
import type { ToolConfig, ToolState } from '@/lib/tools/types';

interface FlowState {
  currentQuestionId: string;
  resultId: string | null;
  state: ToolState;
  snapshots: Array<{ questionId: string; state: ToolState }>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isToolState(value: unknown): value is ToolState {
  return (
    isRecord(value) &&
    isRecord(value.scores) &&
    isRecord(value.facts) &&
    Array.isArray(value.tags) &&
    Array.isArray(value.answers)
  );
}

function isFlowState(value: unknown): value is FlowState {
  return (
    isRecord(value) &&
    typeof value.currentQuestionId === 'string' &&
    (value.resultId === null || typeof value.resultId === 'string') &&
    isToolState(value.state) &&
    Array.isArray(value.snapshots) &&
    value.snapshots.every(
      (item) => isRecord(item) && typeof item.questionId === 'string' && isToolState(item.state),
    )
  );
}

function initialFlow(config: ToolConfig): FlowState {
  return { currentQuestionId: config.initialQuestionId, resultId: null, state: createInitialState(), snapshots: [] };
}

/**
 * The interactive panel of a config-driven questionnaire. Hero, info band,
 * sources, FAQ and legal note are rendered on the server by ToolPageScaffold.
 * The first questions are open to everyone; the next step and the result
 * need a free account (soft gate, answers kept in sessionStorage).
 */
export function ToolExperience({ config }: { config: ToolConfig }) {
  const [storedFlow, setFlow] = useSessionState<FlowState>(config.slug, () => initialFlow(config), isFlowState);

  const storedQuestion = config.questions.find((question) => question.id === storedFlow.currentQuestionId) ?? null;
  // A stale stored step (config changed) falls back to the first question.
  const flow = storedQuestion || storedFlow.resultId ? storedFlow : initialFlow(config);
  const { currentQuestionId, resultId, state, snapshots } = flow;

  const currentQuestion = config.questions.find((question) => question.id === currentQuestionId) ?? null;
  const resolvedResult = resultId
    ? config.resolveResult?.({ resultId, state }) ?? config.results?.[resultId] ?? null
    : null;

  const answeredCount = state.answers.length;
  const gate = useToolGate({ tool: config.slug, answeredCount, finished: Boolean(resolvedResult) });
  const { focusRef, requestFocus } = useStepFocus(`${currentQuestionId}|${resultId ?? ''}|${gate}`);

  const progress = resultId ? 100 : Math.min(((answeredCount + 1) / config.estimatedQuestionCount) * 100, 95);

  const handlePick = (optionKey: string) => {
    const option = currentQuestion?.options.find((item) => item.key === optionKey);
    if (!currentQuestion || !option) {
      return;
    }

    const nextState = mergeState(state, option, currentQuestion.id);
    requestFocus();
    setFlow({
      currentQuestionId: option.next.startsWith('RESULT:') ? currentQuestionId : option.next,
      resultId: option.next.startsWith('RESULT:') ? option.next.replace('RESULT:', '') : null,
      state: nextState,
      snapshots: [...snapshots, { questionId: currentQuestion.id, state }],
    });
  };

  const handleBack = () => {
    const previous = snapshots[snapshots.length - 1];
    if (!previous) {
      return;
    }

    requestFocus();
    setFlow({
      currentQuestionId: previous.questionId,
      resultId: null,
      state: previous.state,
      snapshots: snapshots.slice(0, -1),
    });
  };

  const handleReset = () => {
    requestFocus();
    setFlow(initialFlow(config));
  };

  const showResult = gate === 'open' && resolvedResult;
  const showQuestion = gate === 'open' && !resolvedResult && currentQuestion;

  return (
    <>
      <ToolPanel>
        <ToolProgress
          current={answeredCount + 1}
          total={config.estimatedQuestionCount}
          label={showResult ? 'Sonuç hazır' : `Soru ${answeredCount + 1}`}
          percent={progress}
          onReset={handleReset}
          resetTestId="tool-reset"
        />

        {gate !== 'open' && (
          <ToolGatePanel
            tool={config.slug}
            toolPath={config.path}
            answeredCount={answeredCount}
            state={gate}
            focusRef={focusRef}
            onBack={snapshots.length > 0 ? handleBack : undefined}
          />
        )}

        {showQuestion && (
          <ToolQuestionCard
            title={currentQuestion.text}
            titleTestId="tool-question-title"
            titleRef={focusRef}
            description={currentQuestion.hint}
          >
            <div className="space-y-2">
              {currentQuestion.options.map((option) => (
                <ToolOption
                  key={option.key}
                  onClick={() => handlePick(option.key)}
                  description={option.hint}
                  testId="tool-option"
                >
                  {option.label}
                </ToolOption>
              ))}
            </div>

            {snapshots.length > 0 && (
              <div className="mt-5 border-t border-line pt-4">
                <ToolBackButton onClick={handleBack} />
              </div>
            )}
          </ToolQuestionCard>
        )}

        {showResult && (
          <>
            <div ref={focusRef} tabIndex={-1} className="focus:outline-none">
              <ToolResultCard result={resolvedResult} />
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button type="button" variant="outline" onClick={handleBack} className="w-full">
                Son soruya dön
              </Button>
              <Button type="button" variant="outline" onClick={handleReset} className="w-full">
                Yeniden başla
              </Button>
            </div>
          </>
        )}
      </ToolPanel>

      {showResult && config.questionnaire && (
        <QuestionnaireRenderer config={config.questionnaire} toolSlug={config.slug} resultId={resolvedResult.id} />
      )}
    </>
  );
}
