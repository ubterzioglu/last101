'use client';

import { QUESTIONS, RESULTS } from './data';
import { cleanVizeText } from './display';
import { VizeResult } from './VizeResult';
import { Button } from '@/components/ui/Button';
import { ToolPanel } from '@/components/tools/ToolPanel';
import { ToolProgress } from '@/components/tools/ToolProgress';
import { ToolQuestionCard } from '@/components/tools/ToolQuestionCard';
import { ToolOption } from '@/components/tools/ToolOption';
import {
  ToolBackButton,
  ToolGatePanel,
  useSessionState,
  useStepFocus,
  useToolGate,
} from '@/components/tools/questionnaire-gate';

const TOOL_SLUG = 'vize-secim';
const TOOL_PATH = '/vize-secim';
const FIRST_QUESTION = 'Q02';

interface VizeFlow {
  qId: string;
  history: string[];
  resultId: string | null;
}

const initialFlow = (): VizeFlow => ({ qId: FIRST_QUESTION, history: [], resultId: null });

function isVizeFlow(value: unknown): value is VizeFlow {
  if (typeof value !== 'object' || value === null) return false;
  const flow = value as Partial<VizeFlow>;
  return (
    typeof flow.qId === 'string' &&
    QUESTIONS.some((question) => question.id === flow.qId) &&
    Array.isArray(flow.history) &&
    flow.history.every((id) => typeof id === 'string') &&
    (flow.resultId === null || (typeof flow.resultId === 'string' && RESULTS.some((r) => r.id === flow.resultId)))
  );
}

export default function VizeClient() {
  const [flow, setFlow] = useSessionState<VizeFlow>(TOOL_SLUG, initialFlow, isVizeFlow);
  const { qId, history, resultId } = flow;

  const q = QUESTIONS.find((x) => x.id === qId) ?? null;
  const visaResult = resultId ? (RESULTS.find((r) => r.id === resultId) ?? null) : null;
  const qNum = history.length + 1;
  const progressPct = Math.min((history.length / 5) * 100, 95);
  const answeredCount = history.length + (visaResult ? 1 : 0);

  const gate = useToolGate({ tool: TOOL_SLUG, answeredCount, finished: Boolean(visaResult) });
  const { focusRef, requestFocus } = useStepFocus(`${qId}|${resultId ?? ''}|${gate}`);

  const pick = (next: string) => {
    requestFocus();
    if (next.startsWith('RESULT:')) {
      setFlow({ ...flow, resultId: next.replace('RESULT:', '') });
    } else {
      setFlow({ qId: next, history: [...history, qId], resultId: null });
    }
  };

  const goBack = () => {
    requestFocus();
    if (resultId) {
      setFlow({ ...flow, resultId: null });
      return;
    }
    if (history.length > 0) {
      setFlow({ qId: history[history.length - 1], history: history.slice(0, -1), resultId: null });
    }
  };

  const reset = () => {
    requestFocus();
    setFlow(initialFlow());
  };

  if (visaResult && gate === 'open') {
    return <VizeResult result={visaResult} onReset={reset} onBack={goBack} focusRef={focusRef} />;
  }

  return (
    <ToolPanel>
      <ToolProgress
        current={history.length}
        total={5}
        label={`Soru ${qNum}`}
        percent={progressPct}
        onReset={reset}
      />

      {gate !== 'open' ? (
        <ToolGatePanel
          tool={TOOL_SLUG}
          toolPath={TOOL_PATH}
          answeredCount={answeredCount}
          state={gate}
          focusRef={focusRef}
          onBack={goBack}
        />
      ) : (
        q && (
          <ToolQuestionCard title={q.text} titleRef={focusRef} description={q.hint}>
            <div className="space-y-2">
              {q.options.map((opt) => (
                <ToolOption key={opt.key} onClick={() => pick(opt.next)}>
                  {cleanVizeText(opt.label)}
                </ToolOption>
              ))}
            </div>
            {history.length > 0 && (
              <div className="mt-5 border-t border-line pt-4">
                <ToolBackButton onClick={goBack} />
              </div>
            )}
          </ToolQuestionCard>
        )
      )}

      <div className="flex justify-end">
        <Button href="/" variant="outline">
          Ana Sayfaya Dön
        </Button>
      </div>
    </ToolPanel>
  );
}
