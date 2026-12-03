'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';

const BALLS = [
  { name: 'แดง', points: 1, color: 'bg-red-600 text-white' },
  { name: 'เหลือง', points: 2, color: 'bg-yellow-400 text-black' },
  { name: 'เขียว', points: 3, color: 'bg-green-600 text-white' },
  { name: 'น้ำตาล', points: 4, color: 'bg-amber-800 text-white' },
  { name: 'น้ำเงิน', points: 5, color: 'bg-blue-600 text-white' },
  { name: 'ชมพู', points: 6, color: 'bg-pink-400 text-black' },
  { name: 'ดำ', points: 7, color: 'bg-zinc-900 text-white border border-zinc-600' },
];

function ControllerContent() {
  const { matchId } = useParams();
  const [match, setMatch] = useState<any>(null);
  const [frame, setFrame] = useState<any>(null);

  const fetchData = async () => {
    const { data: matchData } = await supabase.from('matches').select('*').eq('id', matchId).single();
    if (matchData) setMatch(matchData);

    const { data: frameData } = await supabase
      .from('frames')
      .select('*')
      .eq('match_id', matchId)
      .order('frame_number', { ascending: false })
      .limit(1)
      .single();
    if (frameData) setFrame(frameData);
  };

  useEffect(() => {
    if (matchId) fetchData();
  }, [matchId]);

  if (!match || !frame) return <div className="p-8 text-white bg-slate-950 min-h-screen">กำลังโหลดข้อมูลแมตช์...</div>;

  const addPoints = async (pts: number) => {
    const field = frame.current_turn === 1 ? 'p1_score' : 'p2_score';
    const newScore = Math.max(0, frame[field] + pts);
    setFrame({ ...frame, [field]: newScore });
    await supabase.from('frames').update({ [field]: newScore }).eq('id', frame.id);
  };

  const handleFoul = async (pts: number) => {
    const opponentField = frame.current_turn === 1 ? 'p2_score' : 'p1_score';
    const nextTurn = frame.current_turn === 1 ? 2 : 1;
    const newScore = frame[opponentField] + pts;
    setFrame({ ...frame, [opponentField]: newScore, current_turn: nextTurn });
    await supabase.from('frames').update({ [opponentField]: newScore, current_turn: nextTurn }).eq('id', frame.id);
  };

  const switchTurn = async () => {
    const nextTurn = frame.current_turn === 1 ? 2 : 1;
    setFrame({ ...frame, current_turn: nextTurn });
    await supabase.from('frames').update({ current_turn: nextTurn }).eq('id', frame.id);
  };

  const winFrame = async (winner: 1 | 2) => {
    const frameField = winner === 1 ? 'p1_frames' : 'p2_frames';
    const updatedFrames = match[frameField] + 1;

    await supabase.from('frames').update({ winner }).eq('id', frame.id);
    await supabase.from('matches').update({ [frameField]: updatedFrames }).eq('id', match.id);
    await supabase.from('frames').insert({
      match_id: match.id,
      frame_number: frame.frame_number + 1,
      p1_score: 0,
      p2_score: 0,
      current_turn: winner === 1 ? 2 : 1,
    });

    fetchData();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white p-4 max-w-md mx-auto flex flex-col gap-5">
      <div className="text-center border-b border-slate-800 pb-3">
        <p className="text-xs text-slate-400">FRAME {frame.frame_number} • BEST OF {match.best_of}</p>
        <h1 className="text-lg font-bold mt-1">Snooker Live Controller</h1>
      </div>

      {/* ป้ายคะแนน 2 ฝั่ง */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => frame.current_turn !== 1 && switchTurn()}
          className={`p-4 rounded-xl border-2 text-left transition ${
            frame.current_turn === 1 ? 'border-amber-400 bg-slate-900' : 'border-slate-800 bg-slate-900/40 opacity-60'
          }`}
        >
          <div className="text-xs text-amber-400 font-semibold">เฟรม: {match.p1_frames}</div>
          <div className="font-bold truncate">{match.player1_name}</div>
          <div className="text-4xl font-extrabold mt-2">{frame.p1_score}</div>
        </button>

        <button
          onClick={() => frame.current_turn !== 2 && switchTurn()}
          className={`p-4 rounded-xl border-2 text-left transition ${
            frame.current_turn === 2 ? 'border-amber-400 bg-slate-900' : 'border-slate-800 bg-slate-900/40 opacity-60'
          }`}
        >
          <div className="text-xs text-amber-400 font-semibold">เฟรม: {match.p2_frames}</div>
          <div className="font-bold truncate">{match.player2_name}</div>
          <div className="text-4xl font-extrabold mt-2">{frame.p2_score}</div>
        </button>
      </div>

      {/* ปุ่มลูกสี 1-7 แต้ม */}
      <div>
        <p className="text-xs text-slate-400 mb-2">
          เพิ่มคะแนนให้: <span className="text-amber-400 font-bold">{frame.current_turn === 1 ? match.player1_name : match.player2_name}</span>
        </p>
        <div className="grid grid-cols-4 gap-2">
          {BALLS.map((ball) => (
            <button
              key={ball.name}
              onClick={() => addPoints(ball.points)}
              className={`${ball.color} py-3 rounded-lg font-bold shadow active:scale-95 transition`}
            >
              +{ball.points} {ball.name}
            </button>
          ))}
          <button
            onClick={() => addPoints(-1)}
            className="bg-slate-800 text-slate-300 py-3 rounded-lg font-bold active:scale-95"
          >
            -1 แก้ไข
          </button>
        </div>
      </div>

      {/* ปุ่มฟาวล์ & สลับไม้ */}
      <div className="grid grid-cols-5 gap-2">
        {[4, 5, 6, 7].map((foulPts) => (
          <button
            key={foulPts}
            onClick={() => handleFoul(foulPts)}
            className="bg-rose-950 border border-rose-700 text-rose-200 py-2.5 rounded-lg text-sm font-semibold active:scale-95"
          >
            ฟาวล์ +{foulPts}
          </button>
        ))}
        <button
          onClick={switchTurn}
          className="bg-amber-500 text-black py-2.5 rounded-lg text-sm font-bold active:scale-95"
        >
          สลับไม้
        </button>
      </div>

      {/* ปุ่มจบเฟรม */}
      <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-800">
        <button
          onClick={() => winFrame(1)}
          className="bg-emerald-700 hover:bg-emerald-600 py-2.5 rounded-lg text-sm font-bold"
        >
          จบเฟรม ({match.player1_name} ชนะ)
        </button>
        <button
          onClick={() => winFrame(2)}
          className="bg-emerald-700 hover:bg-emerald-600 py-2.5 rounded-lg text-sm font-bold"
        >
          จบเฟรม ({match.player2_name} ชนะ)
        </button>
      </div>
    </div>
  );
}

export default function ControllerPage() {
  return (
    <Suspense fallback={<div className="p-8 text-white bg-slate-950 min-h-screen">กำลังโหลด...</div>}>
      <ControllerContent />
    </Suspense>
  );
}