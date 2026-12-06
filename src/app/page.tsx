'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { Code2, Trophy, History, BookOpen, Play } from 'lucide-react';

export default function HomePage() {
  const [tracks, setTracks] = useState<any[]>([]);
  const [lessons, setLessons] = useState<any[]>([]);
  const [selectedTrack, setSelectedTrack] = useState<string>('all');

  useEffect(() => {
    async function loadData() {
      const { data: trackData } = await supabase.from('tracks').select('*');
      const { data: lessonData } = await supabase.from('lessons').select('id, title, level, track_id');
      if (trackData) setTracks(trackData);
      if (lessonData) setLessons(lessonData);
    }
    loadData();
  }, []);

  const filteredLessons =
    selectedTrack === 'all' ? lessons : lessons.filter((l) => l.track_id === selectedTrack);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <nav className="border-b border-slate-800 bg-slate-900/70 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-xl text-emerald-400">
            <Code2 className="w-6 h-6" /> IT Judge & Arena Hub
          </div>
          <div className="flex items-center gap-4 text-sm font-medium">
            <Link href="/arena" className="flex items-center gap-1.5 text-amber-400 hover:text-amber-300">
              <Trophy className="w-4 h-4" /> Đấu Trường (40 người)
            </Link>
            <Link href="/submissions" className="flex items-center gap-1.5 text-slate-300 hover:text-white">
              <History className="w-4 h-4" /> Bảng Nộp Bài Live
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Nền tảng Luyện Code & Thuật toán CNTT</h1>
          <p className="text-slate-400">Chọn môn học bên dưới để xem lý thuyết, giải bài tập đa ngôn ngữ và thi đấu trực tiếp.</p>
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setSelectedTrack('all')}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              selectedTrack === 'all' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-900 text-slate-300 border border-slate-800'
            }`}
          >
            Tất cả bài tập
          </button>
          {tracks.map((t) => (
            <button
              key={t.id}
              onClick={() => setSelectedTrack(t.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${
                selectedTrack === t.id ? 'bg-emerald-500 text-slate-950' : 'bg-slate-900 text-slate-300 border border-slate-800'
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredLessons.map((lesson) => (
            <div key={lesson.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between hover:border-emerald-500/50 transition">
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-emerald-400 font-medium">{lesson.level}</span>
                  <BookOpen className="w-4 h-4 text-slate-500" />
                </div>
                <h3 className="font-semibold text-lg mb-4">{lesson.title}</h3>
              </div>
              <Link
                href={`/practice/${lesson.id}`}
                className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-lg flex items-center justify-center gap-2 text-sm"
              >
                <Play className="w-4 h-4 fill-current" /> Vào phòng làm bài
              </Link>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
