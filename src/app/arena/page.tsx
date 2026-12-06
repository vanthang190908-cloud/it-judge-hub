'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { Trophy, Users, Lock, ArrowLeft, Play } from 'lucide-react';

export default function ArenaPage() {
  const [playerName, setPlayerName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [pin, setPin] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(40);
  const [joinedRoom, setJoinedRoom] = useState<any>(null);
  const [players, setPlayers] = useState<string[]>([]);
  const [lessons, setLessons] = useState<any[]>([]);
  const [error, setError] = useState('');

  const handleCreateRoom = async () => {
    if (!playerName.trim() || !pin.trim()) {
      setError('Vui lòng nhập tên của bạn và đặt mã PIN phòng.');
      return;
    }
    const newCode = Math.floor(100000 + Math.random() * 900000).toString();
    const { data: lessonList } = await supabase.from('lessons').select('id, title').limit(5);

    const { data, error: dbErr } = await supabase
      .from('arena_rooms')
      .insert({
        room_code: newCode,
        pin_hash: pin.trim(),
        max_players: maxPlayers,
        status: 'waiting',
        lesson_ids: lessonList?.map((l) => l.id) || [],
      })
      .select()
      .single();

    if (dbErr) {
      setError('Lỗi tạo phòng: ' + dbErr.message);
      return;
    }
    setRoomCode(newCode);
    enterLobby(data);
  };

  const handleJoinRoom = async () => {
    if (!playerName.trim() || !roomCode.trim() || !pin.trim()) {
      setError('Nhập đủ Tên, Mã phòng và Mã PIN để vào.');
      return;
    }

    const { data: room } = await supabase
      .from('arena_rooms')
      .select('*')
      .eq('room_code', roomCode.trim())
      .single();

    if (!room) {
      setError('Không tìm thấy mã phòng này.');
      return;
    }
    if (room.pin_hash !== pin.trim()) {
      setError('Sai mã PIN phòng!');
      return;
    }
    enterLobby(room);
  };

  const enterLobby = async (room: any) => {
    setError('');
    setJoinedRoom(room);
    if (room.lesson_ids?.length > 0) {
      const { data } = await supabase.from('lessons').select('id, title, level').in('id', room.lesson_ids);
      if (data) setLessons(data);
    }
  };

  useEffect(() => {
    if (!joinedRoom || !playerName) return;

    const channel = supabase.channel(`arena_${joinedRoom.room_code}`, {
      config: { presence: { key: playerName } },
    });

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        const activeNames = Object.keys(state);
        setPlayers(activeNames.slice(0, joinedRoom.max_players));
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({ joined_at: new Date().toISOString() });
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [joinedRoom, playerName]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <div className="max-w-4xl mx-auto">
        <Link href="/" className="text-slate-400 hover:text-white flex items-center gap-1 text-sm mb-6">
          <ArrowLeft className="w-4 h-4" /> Quay lại Trang chủ
        </Link>

        {!joinedRoom ? (
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
              <h2 className="text-xl font-bold flex items-center gap-2 text-amber-400">
                <Trophy className="w-5 h-5" /> Tạo Phòng Đấu Mới
              </h2>
              <input
                type="text"
                placeholder="Tên hiển thị của bạn (VD: Đỗ Văn Thẳng)"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm"
              />
              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  Số người tối đa ({maxPlayers === 2 ? 'Solo 1vs1' : `Tối đa ${maxPlayers} sinh viên`}):
                </label>
                <input
                  type="range"
                  min={2}
                  max={40}
                  value={maxPlayers}
                  onChange={(e) => setMaxPlayers(Number(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>
              <input
                type="password"
                placeholder="Đặt mã PIN bảo vệ phòng (VD: 1909)"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm"
              />
              <button
                onClick={handleCreateRoom}
                className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold py-2.5 rounded-lg"
              >
                Tạo phòng & Lấy mã
              </button>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
              <h2 className="text-xl font-bold flex items-center gap-2 text-emerald-400">
                <Lock className="w-5 h-5" /> Tham Gia Phòng Đấu
              </h2>
              <input
                type="text"
                placeholder="Tên của bạn"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Nhập Mã phòng (6 số)"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="password"
                placeholder="Nhập Mã PIN phòng"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm"
              />
              <button
                onClick={handleJoinRoom}
                className="w-full bg-slate-800 hover:bg-slate-700 text-white font-semibold py-2.5 rounded-lg"
              >
                Vào phòng thi đấu
              </button>
            </div>

            {error && <p className="md:col-span-2 text-rose-400 text-sm text-center">{error}</p>}
          </div>
        ) : (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <span className="text-xs text-slate-400">MÃ PHÒNG ĐẤU</span>
                <h2 className="text-3xl font-mono font-bold text-amber-400">{joinedRoom.room_code}</h2>
              </div>
              <div className="flex items-center gap-2 bg-slate-950 px-4 py-2 rounded-lg border border-slate-800">
                <Users className="w-5 h-5 text-emerald-400" />
                <span className="font-semibold">
                  Sĩ số: {players.length} / {joinedRoom.max_players}
                </span>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-400 mb-2">Thành viên đang có mặt trong phòng:</h3>
              <div className="flex flex-wrap gap-2">
                {players.map((p, idx) => (
                  <span key={idx} className="px-3 py-1 bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 rounded-full text-xs">
                    {p}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-400 mb-3">Danh sách bài thi đấu của phòng:</h3>
              <div className="grid gap-3">
                {lessons.map((l) => (
                  <div key={l.id} className="flex items-center justify-between bg-slate-950 p-4 rounded-lg border border-slate-800">
                    <span>{l.title}</span>
                    <Link
                      href={`/practice/${l.id}`}
                      target="_blank"
                      className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-4 py-1.5 rounded text-xs font-bold flex items-center gap-1"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" /> Làm bài ngay
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
