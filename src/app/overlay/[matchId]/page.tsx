'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';

function OverlayContent() {
  const { matchId } = useParams();
  const [match, setMatch] = useState<any>(null);
  const [frame, setFrame] = useState<any>(null);

  useEffect(() => {
    if (!matchId) return;

    const fetchData = async () => {
      const { data: matchData } = await supabase
        .from('matches')
        .select('*')
        .eq('id', matchId)
        .single();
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

    fetchData();

    const channel = supabase
      .channel(`overlay-${matchId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'matches', filter: `id=eq.${matchId}` },
        (payload: any) => setMatch(payload.new)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'frames', filter: `match_id=eq.${matchId}` },
        (payload: any) => setFrame(payload.new)
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [matchId]);

  if (!match || !frame) return null;

  return (
    <div className="min-h-screen bg-transparent flex items-end justify-center pb-10 font-sans select-none">
      <div className="flex items-center shadow-2xl rounded-lg overflow-hidden border border-white/20 text-white">
        {/* ฝั่งผู้เล่น 1 */}
        <div className="flex items-center bg-slate-900/95 px-5 py-3 gap-3">
          <span className={`w-3 h-3 rounded-full ${frame.current_turn === 1 ? 'bg-amber-400 animate-pulse' : 'bg-transparent'}`} />
          <span className="text-lg font-bold tracking-wide uppercase">{match.player1_name}</span>
          <span className="text-3xl font-extrabold text-amber-400 ml-3 min-w-[44px] text-right">
            {frame.p1_score}
          </span>
        </div>

        {/* จำนวนเฟรมตรงกลาง */}
        <div className="flex items-center bg-emerald-800 px-4 py-3 gap-2 font-bold text-lg border-x border-white/15">
          <span>{match.p1_frames}</span>
          <span className="text-xs text-emerald-200 px-1">({match.best_of})</span>
          <span>{match.p2_frames}</span>
        </div>

        {/* ฝั่งผู้เล่น 2 */}
        <div className="flex items-center bg-slate-900/95 px-5 py-3 gap-3">
          <span className="text-3xl font-extrabold text-amber-400 mr-3 min-w-[44px] text-left">
            {frame.p2_score}
          </span>
          <span className="text-lg font-bold tracking-wide uppercase">{match.player2_name}</span>
          <span className={`w-3 h-3 rounded-full ${frame.current_turn === 2 ? 'bg-amber-400 animate-pulse' : 'bg-transparent'}`} />
        </div>
      </div>
    </div>
  );
}

export default function OverlayPage() {
  return (
    <Suspense fallback={null}>
      <OverlayContent />
    </Suspense>
  );
}