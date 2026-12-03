'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function HomePage() {
  const [matches, setMatches] = useState<any[]>([]);
  const [p1Name, setP1Name] = useState('');
  const [p2Name, setP2Name] = useState('');
  const [bestOf, setBestOf] = useState(5);
  const [loading, setLoading] = useState(false);

  // ดึงรายการแมตช์ทั้งหมดจากฐานข้อมูล
  const fetchMatches = async () => {
    const { data } = await supabase
      .from('matches')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setMatches(data);
  };

  useEffect(() => {
    fetchMatches();
  }, []);

  // สร้างแมตช์ใหม่พร้อมเฟรมที่ 1 อัตโนมัติ
  const createMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!p1Name.trim() || !p2Name.trim()) return;
    setLoading(true);

    const { data: newMatch } = await supabase
      .from('matches')
      .insert({
        player1_name: p1Name.trim(),
        player2_name: p2Name.trim(),
        best_of: bestOf,
      })
      .select()
      .single();

    if (newMatch) {
      await supabase.from('frames').insert({
        match_id: newMatch.id,
        frame_number: 1,
        p1_score: 0,
        p2_score: 0,
        current_turn: 1,
      });
      setP1Name('');
      setP2Name('');
      fetchMatches();
    }
    setLoading(false);
  };

  // ลบแมตช์ออกจากระบบ
  const deleteMatch = async (id: string, p1: string, p2: string) => {
    if (!confirm(`ต้องการลบแมตช์ "${p1} vs ${p2}" ใช่หรือไม่?`)) return;
    await supabase.from('matches').delete().eq('id', id);
    fetchMatches();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6">
      <div className="max-w-3xl mx-auto flex flex-col gap-8">
        
        {/* หัวข้อเว็บ */}
        <div className="border-b border-slate-800 pb-4">
          <h1 className="text-2xl font-extrabold text-amber-400">🎱 Snooker Live Scoreboard</h1>
          <p className="text-sm text-slate-400 mt-1">สร้างแมตช์ใหม่ ควบคุมคะแนน และเปิดแถบสกอร์ขึ้นไลฟ์สดได้ทันที</p>
        </div>

        {/* ฟอร์มสร้างแมตช์ใหม่ */}
        <form onSubmit={createMatch} className="bg-slate-900 p-5 rounded-xl border border-slate-800 flex flex-col gap-4">
          <h2 className="font-bold text-lg">สร้างแมตช์ใหม่</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              placeholder="ชื่อผู้เล่น 1 (เช่น ต๋อง ศิษย์ฉ่อย)"
              value={p1Name}
              onChange={(e) => setP1Name(e.target.value)}
              className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-amber-400"
              required
            />
            <input
              type="text"
              placeholder="ชื่อผู้เล่น 2 (เช่น Ronnie)"
              value={p2Name}
              onChange={(e) => setP2Name(e.target.value)}
              className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-amber-400"
              required
            />
            <select
              value={bestOf}
              onChange={(e) => setBestOf(Number(e.target.value))}
              className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-amber-400"
            >
              <option value={3}>แข่งระบบ 2 ใน 3 เฟรม (Best of 3)</option>
              <option value={5}>แข่งระบบ 3 ใน 5 เฟรม (Best of 5)</option>
              <option value={7}>แข่งระบบ 4 ใน 7 เฟรม (Best of 7)</option>
              <option value={9}>แข่งระบบ 5 ใน 9 เฟรม (Best of 9)</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="bg-amber-500 hover:bg-amber-400 text-black font-bold py-2.5 rounded-lg transition cursor-pointer"
          >
            {loading ? 'กำลังสร้างห้อง...' : '+ สร้างแมตช์แข่งขัน'}
          </button>
        </form>

        {/* รายการแมตช์ทั้งหมด */}
        <div className="flex flex-col gap-3">
          <h2 className="font-bold text-lg">รายการแข่งขันทั้งหมด</h2>
          {matches.length === 0 ? (
            <p className="text-slate-500 text-sm">ยังไม่มีแมตช์ในระบบ ลองสร้างแมตช์ใหม่ด้านบนได้เลย</p>
          ) : (
            matches.map((m) => (
              <div
                key={m.id}
                className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="text-xs text-slate-400 mb-1">Best of {m.best_of} เฟรม</div>
                  <div className="text-lg font-bold flex items-center gap-3">
                    <span>{m.player1_name}</span>
                    <span className="bg-emerald-900 text-emerald-300 px-2.5 py-0.5 rounded text-sm">
                      {m.p1_frames} - {m.p2_frames}
                    </span>
                    <span>{m.player2_name}</span>
                  </div>
                </div>

                {/* ปุ่มกดเปิดใช้งานในคลิกเดียว + ปุ่มลบ */}
                <div className="flex items-center gap-2">
                  <a
                    href={`/control/${m.id}`}
                    target="_blank"
                    className="bg-amber-500 hover:bg-amber-400 text-black text-sm font-bold px-4 py-2 rounded-lg transition"
                  >
                    🎮 เปิดหน้ากดสกอร์
                  </a>
                  <a
                    href={`/overlay/${m.id}`}
                    target="_blank"
                    className="bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold px-4 py-2 rounded-lg border border-slate-700 transition"
                  >
                    📺 เปิดแถบไลฟ์ (OBS)
                  </a>
                  <button
                    onClick={() => deleteMatch(m.id, m.player1_name, m.player2_name)}
                    className="bg-rose-950/60 hover:bg-rose-900 text-rose-300 text-sm font-semibold px-3 py-2 rounded-lg border border-rose-800/50 transition cursor-pointer"
                    title="ลบแมตช์"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

      </div>
    </div>
  );
}