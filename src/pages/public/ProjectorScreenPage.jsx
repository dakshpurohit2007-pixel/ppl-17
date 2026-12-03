import { useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Volume2, VolumeX } from 'lucide-react';
import SlideRenderer from '../../components/auction/SlideRenderer';
import LoadingScreen from '../../components/common/LoadingScreen';
import { useTournament } from '../../context/TournamentContext';
import { useLiveAuctionData } from '../../hooks/useLiveAuctionData';
import { playBidSound, playSoldHammerSound, playUnsoldSound } from '../../lib/sound';

export default function ProjectorScreenPage() {
  const { settings, stats } = useTournament();
  const {
    auction,
    currentAuctionPlayer,
    teams,
    bids,
    auctionPlayers,
    teamSquads,
    secondsLeft,
    loading,
  } = useLiveAuctionData();

  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const prevBidRef = useRef(0);
  const prevSlideRef = useRef(1);

  useEffect(() => {
    function onFsChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Audio reactions synced to live database state changes
  useEffect(() => {
    const effectiveMuted = muted || auction?.sound_enabled === false;
    const curBid = currentAuctionPlayer?.current_bid || 0;
    const curSlide = auction?.current_slide || 1;

    if (curBid > prevBidRef.current && curBid > 0) {
      playBidSound(effectiveMuted);
    }
    prevBidRef.current = curBid;

    if (curSlide !== prevSlideRef.current) {
      if (curSlide === 6) playSoldHammerSound(effectiveMuted);
      if (curSlide === 7) playUnsoldSound(effectiveMuted);
      prevSlideRef.current = curSlide;
    }
  }, [currentAuctionPlayer?.current_bid, auction?.current_slide, auction?.sound_enabled, muted]);

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }

  useEffect(() => {
    function onKey(e) {
      if (e.key.toLowerCase() === 'f') toggleFullscreen();
      if (e.key.toLowerCase() === 'm') setMuted((v) => !v);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080B14] flex items-center justify-center">
        <LoadingScreen label="Syncing Public Projector Display..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black flex items-center justify-center relative group">
      <div className="w-full max-w-[1920px]">
        <SlideRenderer
          slideNumber={auction?.current_slide || 1}
          settings={settings}
          stats={stats}
          auction={auction}
          currentAuctionPlayer={currentAuctionPlayer}
          teams={teams}
          teamSquads={teamSquads}
          auctionPlayers={auctionPlayers}
          bids={bids}
          secondsLeft={secondsLeft}
        />
      </div>

      {/* Subtle corner controls (auto-fade unless hovered) */}
      <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 opacity-25 hover:opacity-100 transition-opacity">
        <button
          type="button"
          onClick={() => setMuted((v) => !v)}
          className="p-2.5 rounded-xl bg-[#111827]/90 border border-white/15 text-white hover:border-[#D4AF37]"
          title="Toggle Sound (M)"
        >
          {muted ? <VolumeX className="h-4 w-4 text-red-400" /> : <Volume2 className="h-4 w-4 text-[#22C55E]" />}
        </button>
        <button
          type="button"
          onClick={toggleFullscreen}
          className="p-2.5 rounded-xl bg-[#111827]/90 border border-white/15 text-white hover:border-[#D4AF37]"
          title="Toggle Fullscreen (F)"
        >
          {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}
