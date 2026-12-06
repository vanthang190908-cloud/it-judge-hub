export interface TestCase {
  id: string;
  stdin: string;
  expected_stdout: string;
  is_hidden: boolean;
}

export interface JudgeResult {
  status: 'AC' | 'WA' | 'TLE' | 'CE' | 'RE';
  passedCases: number;
  totalCases: number;
  executionTimeMs: number;
  errorMessage?: string;
  failedCaseIndex?: number;
}

const PISTON_CONFIG: Record<string, { language: string; version: string }> = {
  python: { language: 'python', version: '3.10.0' },
  cpp: { language: 'c++', version: '10.2.0' },
  javascript: { language: 'javascript', version: '18.15.0' },
  java: { language: 'java', version: '15.0.2' },
  bash: { language: 'bash', version: '5.2.0' },
};

// Hàm chạy 1 lần với Custom Input
export async function runSingleCode(langKey: string, code: string, stdin: string) {
  const config = PISTON_CONFIG[langKey] || PISTON_CONFIG.python;
  const start = performance.now();

  const res = await fetch('https://emkc.org/api/v2/piston/execute', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      language: config.language,
      version: config.version,
      files: [{ content: code }],
      stdin: stdin,
      run_timeout: 3000,
    }),
  });

  const data = await res.json();
  const elapsed = Math.round(performance.now() - start);
  return { ...data, elapsed };
}

// Hàm chấm toàn bộ Test Cases (Trả về AC / WA / TLE / CE / RE)
export async function evaluateSubmission(
  langKey: string,
  code: string,
  testCases: TestCase[],
  timeLimitMs = 2000
): Promise<JudgeResult> {
  let passed = 0;
  let maxTime = 0;

  for (let i = 0; i < testCases.length; i++) {
    const tc = testCases[i];
    const result = await runSingleCode(langKey, code, tc.stdin);

    // 1. Kiểm tra lỗi biên dịch (CE)
    if (result.compile && result.compile.code !== 0) {
      return {
        status: 'CE',
        passedCases: passed,
        totalCases: testCases.length,
        executionTimeMs: 0,
        errorMessage: result.compile.stderr || result.compile.output,
      };
    }

    // 2. Kiểm tra quá thời gian (TLE)
    if (result.run?.signal === 'SIGKILL' || result.elapsed > timeLimitMs + 1500) {
      return {
        status: 'TLE',
        passedCases: passed,
        totalCases: testCases.length,
        executionTimeMs: result.elapsed,
        failedCaseIndex: i + 1,
      };
    }

    // 3. Kiểm tra lỗi khi đang chạy (RE)
    if (result.run?.code !== 0) {
      return {
        status: 'RE',
        passedCases: passed,
        totalCases: testCases.length,
        executionTimeMs: result.elapsed,
        errorMessage: result.run?.stderr,
        failedCaseIndex: i + 1,
      };
    }

    // 4. Chuẩn hóa Output & So sánh (AC vs WA)
    const actualOut = (result.run?.stdout || '').replace(/\r\n/g, '\n').trim();
    const expectedOut = tc.expected_stdout.replace(/\r\n/g, '\n').trim();
    maxTime = Math.max(maxTime, result.elapsed);

    if (actualOut !== expectedOut) {
      return {
        status: 'WA',
        passedCases: passed,
        totalCases: testCases.length,
        executionTimeMs: maxTime,
        failedCaseIndex: i + 1,
      };
    }

    passed++;
  }

  return {
    status: 'AC',
    passedCases: passed,
    totalCases: testCases.length,
    executionTimeMs: maxTime,
  };
}