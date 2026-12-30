'use client';

import { useState, useMemo } from 'react';
import { INSURANCE_TYPES, QUESTIONS } from './data';
import { ClassifiedResult } from './types';
import { SigortaResults } from './SigortaResults';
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

const TOOL_SLUG = 'sigorta-secim';
const TOOL_PATH = '/sigorta-secim';

interface SigortaFlow {
  currentQuestion: number;
  answers: Record<string, string>;
  showResult: boolean;
}

const initialFlow = (): SigortaFlow => ({ currentQuestion: 0, answers: {}, showResult: false });

function isSigortaFlow(value: unknown): value is SigortaFlow {
  if (typeof value !== 'object' || value === null) return false;
  const flow = value as Partial<SigortaFlow>;
  return (
    typeof flow.currentQuestion === 'number' &&
    Number.isInteger(flow.currentQuestion) &&
    flow.currentQuestion >= 0 &&
    flow.currentQuestion < QUESTIONS.length &&
    typeof flow.answers === 'object' &&
    flow.answers !== null &&
    typeof flow.showResult === 'boolean'
  );
}

export default function SigortaClient() {
  const [flow, setFlow] = useSessionState<SigortaFlow>(TOOL_SLUG, initialFlow, isSigortaFlow);
  const { currentQuestion, answers, showResult } = flow;
  const [copied, setCopied] = useState(false);

  const question = QUESTIONS[currentQuestion];
  const totalQuestions = QUESTIONS.length;
  const answeredCount = showResult ? totalQuestions : currentQuestion;
  const gate = useToolGate({ tool: TOOL_SLUG, answeredCount, finished: showResult });
  const { focusRef, requestFocus } = useStepFocus(`${currentQuestion}|${showResult}|${gate}`);

  // Skorları hesapla
  const scores = useMemo(() => {
    const s: Record<string, number> = {};
    Object.keys(INSURANCE_TYPES).forEach(k => (s[k] = INSURANCE_TYPES[k].base || 0));

    for (const q of QUESTIONS) {
      const a = answers[q.id];
      if (!a) continue;

      if (q.type === 'yesno') {
        const add = q.weight?.[a] || {};
        for (const k of Object.keys(add)) {
          s[k] = (s[k] || 0) + add[k];
        }
      }

      if (q.type === 'single' && q.options) {
        const opt = q.options.find(o => o.key === a);
        const add = opt?.add || {};
        for (const k of Object.keys(add)) {
          s[k] = (s[k] || 0) + add[k];
        }
      }
    }
    return s;
  }, [answers]);

  // Sonuçları sınıflandır
  const classified: ClassifiedResult = useMemo(() => {
    const must: Array<ReturnType<typeof getInsuranceWithScore>> = [];
    const should: Array<ReturnType<typeof getInsuranceWithScore>> = [];
    const nice: Array<ReturnType<typeof getInsuranceWithScore>> = [];

    function getInsuranceWithScore(key: string) {
      return { ...INSURANCE_TYPES[key], score: scores[key] || 0 };
    }

    for (const key of Object.keys(INSURANCE_TYPES)) {
      const item = getInsuranceWithScore(key);

      if (key === 'HEALTH') {
        must.push(item);
        continue;
      }

      if (item.score >= item.mustAt) must.push(item);
      else if (item.score >= item.shouldAt) should.push(item);
      else nice.push(item);
    }

    const sortDesc = (a: { score: number }, b: { score: number }) => b.score - a.score;
    must.sort(sortDesc);
    should.sort(sortDesc);
    nice.sort(sortDesc);

    return { must, should, nice };
  }, [scores]);

  const handleAnswer = (optionKey: string) => {
    const newAnswers = { ...answers, [question.id]: optionKey };
    const isLast = currentQuestion >= totalQuestions - 1;
    requestFocus();
    setFlow({
      answers: newAnswers,
      currentQuestion: isLast ? currentQuestion : currentQuestion + 1,
      showResult: isLast,
    });
  };

  const handleBack = () => {
    if (showResult) {
      requestFocus();
      setFlow({ ...flow, showResult: false });
      return;
    }
    if (currentQuestion > 0) {
      requestFocus();
      setFlow({ ...flow, currentQuestion: currentQuestion - 1 });
    }
  };

  const handleReset = () => {
    requestFocus();
    setFlow(initialFlow());
    setCopied(false);
  };

  const handleCopy = async () => {
    const text = buildCopyText();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      alert('Kopyalama başarısız. Tarayıcı izinlerini kontrol et.');
    }
  };

  const buildCopyText = () => {
    const lines: string[] = [];
    lines.push('almanya101: Sigorta önceliklendirme sonucu');
    lines.push('--------------------------------------');
    lines.push('YÜKSEK ÖNCELİKLİ:');
    classified.must.forEach(x => lines.push(`- ${x.title} (Skor: ${x.score})`));
    lines.push('');
    lines.push('DURUMUNA BAĞLI:');
    classified.should.forEach(x => lines.push(`- ${x.title} (Skor: ${x.score})`));
    lines.push('');
    lines.push('OPSİYONEL:');
    classified.nice.forEach(x => lines.push(`- ${x.title} (Skor: ${x.score})`));
    lines.push('');
    lines.push('Cevaplar:');
    for (const q of QUESTIONS) {
      const a = answers[q.id];
      if (!a) continue;
      let label = a;
      if (q.type === 'yesno') label = a === 'yes' ? 'Evet' : 'Hayır';
      if (q.type === 'single') {
        label = q.options?.find(o => o.key === a)?.label || a;
      }
      lines.push(`- ${q.title}: ${label}`);
    }
    return lines.join('\n');
  };

  if (showResult && gate === 'open') {
    return (
      <SigortaResults
        classified={classified}
        copied={copied}
        onReset={handleReset}
        onCopy={handleCopy}
        focusRef={focusRef}
      />
    );
  }

  if (gate !== 'open') {
    return (
      <ToolPanel>
        <ToolProgress current={currentQuestion + 1} total={totalQuestions} onReset={handleReset} />
        <ToolGatePanel
          tool={TOOL_SLUG}
          toolPath={TOOL_PATH}
          answeredCount={answeredCount}
          state={gate}
          focusRef={focusRef}
          onBack={handleBack}
        />
      </ToolPanel>
    );
  }

  return (
    <ToolPanel>
      <ToolProgress current={currentQuestion + 1} total={totalQuestions} onReset={handleReset} />

      <ToolQuestionCard title={question.title} titleRef={focusRef} description={question.desc}>
        <div className="space-y-2">
          {question.type === 'yesno' && (['yes', 'no'] as const).map((key) => (
            <ToolOption
              key={key}
              selected={answers[question.id] === key}
              onClick={() => handleAnswer(key)}
              description={key === 'yes' ? 'Bu durum bende var.' : 'Bu durum bende yok.'}
            >
              {key === 'yes' ? 'Evet' : 'Hayır'}
            </ToolOption>
          ))}

          {question.type === 'single' && question.options?.map((option) => (
            <ToolOption
              key={option.key}
              selected={answers[question.id] === option.key}
              onClick={() => handleAnswer(option.key)}
              description={option.desc}
            >
              {option.label}
            </ToolOption>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
          <ToolBackButton onClick={handleBack} disabled={currentQuestion === 0}>
            Geri
          </ToolBackButton>
          <span className="text-xs text-muted">Seçince otomatik ilerler</span>
        </div>
      </ToolQuestionCard>

      <div className="flex justify-end">
        <Button href="/" variant="outline">
          Ana Sayfaya Dön
        </Button>
      </div>
    </ToolPanel>
  );
}
