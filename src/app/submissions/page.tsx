'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { ArrowLeft, RefreshCw } from 'lucide-react';

export default function SubmissionsPage() {
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadSubmissions = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('submissions')
      .select('*, lessons(title)')
      .order('created_at', { ascending: false })
      .limit(50);

    if (data) setSubmissions(data);
    setLoading(false);
  };

  useEffect(() => {
    loadSubmissions();
  }, []);

  const getBadgeStyle = (status: string) => {
    switch (status) {
      case 'AC':
        return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
      case 'WA':
        return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
      case 'TLE':
        return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
      default:
        return 'bg-purple-500/15 text-purple-400 border-purple-500/30';
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Link href="/" className="text-slate-400 hover:text-white flex items-center gap-1 text-sm">
              <ArrowLeft className="w-4 h-4" /> Trang chủ
            </Link>
            <h1 className="text-2xl font-bold">Lịch sử nộp bài (Submissions)</h1>
          </div>
          <button
            onClick={loadSubmissions}
            className="bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg text-sm flex items-center gap-1.5"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-800/70 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-4">Thời gian</th>
                <th className="p-4">Sinh viên</th>
                <th className="p-4">Bài tập</th>
                <th className="p-4">Ngôn ngữ</th>
                <th className="p-4">Trạng thái</th>
                <th className="p-4">Test Cases</th>
                <th className="p-4">Thời gian chạy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {submissions.map((sub) => (
                <tr key={sub.id} className="hover:bg-slate-800/40">
                  <td className="p-4 text-slate-400">
                    {new Date(sub.created_at).toLocaleTimeString('vi-VN')}
                  </td>
                  <td className="p-4 font-medium">{sub.user_name || 'Sinh viên'}</td>
                  <td className="p-4 text-emerald-400">
                    <Link href={`/practice/${sub.lesson_id}`} className="hover:underline">
                      {sub.lessons?.title || 'Bài tập'}
                    </Link>
                  </td>
                  <td className="p-4 uppercase text-xs font-mono">{sub.language}</td>
                  <td className="p-4">
                    <span className={`px-2.5 py-1 rounded border text-xs font-bold ${getBadgeStyle(sub.status)}`}>
                      {sub.status}
                    </span>
                  </td>
                  <td className="p-4 font-mono">
                    {sub.passed_cases}/{sub.total_cases}
                  </td>
                  <td className="p-4 text-slate-400">{sub.execution_time_ms} ms</td>
                </tr>
              ))}
              {submissions.length === 0 && !loading && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-500">
                    Chưa có lượt nộp bài nào. Hãy giải bài đầu tiên nhé!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}