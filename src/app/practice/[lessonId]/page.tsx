'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Editor from '@monaco-editor/react';
import ReactMarkdown from 'react-markdown';
import { supabase } from '@/lib/supabase';
import { runSingleCode, evaluateSubmission, JudgeResult } from '@/engines/judge';
import { Play, Send, Bot, CheckCircle2, XCircle } from 'lucide-react';

function WorkspaceContent() {
  const { lessonId } = useParams();
  const [lesson, setLesson] = useState<any>(null);
  const [testCases, setTestCases] = useState<any[]>([]);
  const [language, setLanguage] = useState('python');
  const [code, setCode] = useState('');
  const [customInput, setCustomInput] = useState('');
  const [output, setOutput] = useState('');
  const [judgeResult, setJudgeResult] = useState<JudgeResult | null>(null);
  const [aiFeedback, setAiFeedback] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function fetchLesson() {
      const { data: lessonData } = await supabase.from('lessons').select('*').eq('id', lessonId).single();
      const { data: tcData } = await supabase.from('test_cases').select('*').eq('lesson_id', lessonId);
      if (lessonData) {
        setLesson(lessonData);
        setCode(lessonData.starter_codes?.python || '');
      }
      if (tcData && tcData.length > 0) {
        setTestCases(tcData);
        setCustomInput(tcData[0].stdin);
      }
    }
    if (lessonId) fetchLesson();
  }, [lessonId]);

  const handleLanguageChange = (newLang: string) => {
    setLanguage(newLang);
    if (lesson?.starter_codes?.[newLang]) {
      setCode(lesson.starter_codes[newLang]);
    }
  };

  const handleRun = async () => {
    setLoading(true);
    setJudgeResult(null);
    const res = await runSingleCode(language, code, customInput);
    const err = res.compile?.stderr || res.run?.stderr;
    setOutput(err ? `Lỗi:\n${err}` : res.run?.stdout || '(Không có đầu ra)');
    setLoading(false);
  };

  const handleSubmit = async () => {
    setLoading(true);
    const result = await evaluateSubmission(language, code, testCases, lesson?.time_limit_ms || 2000);
    setJudgeResult(result);

    await supabase.from('submissions').insert({
      user_name: 'Sinh viên CNTT',
      lesson_id: lessonId,
      language,
      code,
      status: result.status,
      passed_cases: result.passedCases,
      total_cases: result.totalCases,
      execution_time_ms: result.executionTimeMs,
    });
    setLoading(false);
  };

  const handleAskAI = async () => {
    setLoading(true);
    setAiFeedback('AI Mentor đang phân tích code của bạn...');
    const res = await fetch('/api/ai/mentor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        problem: lesson?.problem_md,
        code,
        language,
        status: judgeResult?.status || 'Đang chạy thử',
      }),
    });
    const data = await res.json();
    setAiFeedback(data.reply);
    setLoading(false);
  };

  if (!lesson) return <div className="p-10 text-slate-300 bg-slate-950 min-h-screen">Đang tải đề bài...</div>;

  return (
    <div className="h-screen flex flex-col bg-slate-950 text-slate-100">
      <header className="h-14 border-b border-slate-800 px-4 flex items-center justify-between bg-slate-900">
        <div className="font-semibold text-emerald-400">{lesson.title}</div>
        <div className="flex items-center gap-3">
          <select
            value={language}
            onChange={(e) => handleLanguageChange(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded px-3 py-1.5 text-sm"
          >
            <option value="python">Python 3</option>
            <option value="cpp">C++ (GCC)</option>
            <option value="javascript">JavaScript (Node)</option>
            <option value="java">Java</option>
          </select>

          <button
            onClick={handleRun}
            disabled={loading}
            className="bg-slate-700 hover:bg-slate-600 px-4 py-1.5 rounded text-sm font-medium flex items-center gap-1.5"
          >
            <Play className="w-4 h-4" /> Chạy thử
          </button>

          <button
            onClick={handleSubmit}
            disabled={loading}
            className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-4 py-1.5 rounded text-sm font-semibold flex items-center gap-1.5"
          >
            <Send className="w-4 h-4" /> Nộp bài
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <div className="w-2/5 border-r border-slate-800 p-6 overflow-y-auto prose prose-invert max-w-none">
          <ReactMarkdown>{lesson.theory_md || ''}</ReactMarkdown>
          <hr className="border-slate-800 my-4" />
          <h3 className="text-emerald-400">Đề bài</h3>
          <ReactMarkdown>{lesson.problem_md}</ReactMarkdown>
        </div>

        <div className="w-3/5 flex flex-col">
          <div className="flex-1">
            <Editor
              height="100%"
              theme="vs-dark"
              language={language === 'cpp' ? 'cpp' : language}
              value={code}
              onChange={(val) => setCode(val || '')}
              options={{ fontSize: 15, minimap: { enabled: false } }}
            />
          </div>

          <div className="h-64 border-t border-slate-800 bg-slate-900 p-4 flex flex-col gap-3 overflow-y-auto">
            <div className="grid grid-cols-2 gap-4 flex-1">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Standard Input (Dữ liệu đầu vào):</label>
                <textarea
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  className="w-full h-24 bg-slate-950 border border-slate-800 rounded p-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Output / Kết quả chấm bài:</label>
                <div className="w-full h-24 bg-slate-950 border border-slate-800 rounded p-2 font-mono text-sm overflow-y-auto whitespace-pre-wrap">
                  {judgeResult ? (
                    <div className={judgeResult.status === 'AC' ? 'text-emerald-400' : 'text-rose-400'}>
                      <div className="font-bold flex items-center gap-1.5">
                        {judgeResult.status === 'AC' ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                        Trạng thái: {judgeResult.status} ({judgeResult.passedCases}/{judgeResult.totalCases} Test Cases)
                      </div>
                      <div className="text-xs text-slate-400 mt-1">Thời gian chạy: {judgeResult.executionTimeMs}ms</div>
                      {judgeResult.errorMessage && <pre className="mt-1 text-xs">{judgeResult.errorMessage}</pre>}
                    </div>
                  ) : (
                    output || 'Bấm "Chạy thử" hoặc "Nộp bài" để xem kết quả...'
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-800 pt-2">
              <button
                onClick={handleAskAI}
                disabled={loading}
                className="text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded flex items-center gap-1.5"
              >
                <Bot className="w-4 h-4" /> Hỏi AI Mentor nhận xét code
              </button>
              {aiFeedback && <p className="text-xs text-indigo-300 ml-4 flex-1 line-clamp-2">{aiFeedback}</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PracticeWorkspace() {
  return (
    <Suspense fallback={<div className="p-10 text-slate-300 bg-slate-950 min-h-screen">Đang khởi tạo không gian làm bài...</div>}>
      <WorkspaceContent />
    </Suspense>
  );
}
