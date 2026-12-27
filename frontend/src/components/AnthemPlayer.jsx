import React, { useEffect, useRef, useState } from "react";
import { useLanguage } from "../context/LanguageContext";
import { Music, Pause, Play, Volume2, VolumeX, Download } from "lucide-react";

const ANTHEM_SRC = "/audio/namma-kannada-akv-anthem.mp3";

export const AnthemPlayer = () => {
  const { lang } = useLanguage();
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isAvailable, setIsAvailable] = useState(true);
  const [userPaused, setUserPaused] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return undefined;

    audio.volume = 0.22; // Light background sound
    audio.loop = true;

    const tryPlay = () => {
      if (userPaused) return;
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {
          // Autoplay blocked by browser until first user gesture
          setIsPlaying(false);
        });
    };

    tryPlay();

    const onFirstGesture = () => {
      if (!userPaused && audio.paused) {
        tryPlay();
      }
      window.removeEventListener("pointerdown", onFirstGesture);
      window.removeEventListener("keydown", onFirstGesture);
    };

    window.addEventListener("pointerdown", onFirstGesture, { passive: true });
    window.addEventListener("keydown", onFirstGesture, { passive: true });

    return () => {
      window.removeEventListener("pointerdown", onFirstGesture);
      window.removeEventListener("keydown", onFirstGesture);
    };
  }, [userPaused]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      setUserPaused(false);
      audio.volume = 0.22;
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    } else {
      setUserPaused(true);
      audio.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = !audio.muted;
    setIsMuted(audio.muted);
  };

  if (!isAvailable) return null;

  return (
    <>
      <audio
        ref={audioRef}
        src={ANTHEM_SRC}
        loop
        preload="auto"
        onError={() => setIsAvailable(false)}
      />

      <div className="fixed bottom-4 right-4 z-40 flex items-center gap-2 px-3 py-2 rounded-2xl bg-stone-900/95 text-white border border-amber-400/35 shadow-2xl backdrop-blur-md max-w-[calc(100vw-2rem)]">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-kar-red to-amber-500 flex items-center justify-center shrink-0">
          <Music className={`w-4 h-4 text-white ${isPlaying && !isMuted ? "animate-pulse" : ""}`} />
        </div>

        <div className="min-w-0 mr-1 hidden sm:block">
          <p className="text-[11px] font-extrabold text-amber-300 leading-tight truncate">
            {lang === "kn" ? "ನಮ್ಮ ಕನ್ನಡ ಎಕೆವಿ ಗೀತೆ" : "Namma Kannada AKV Anthem"}
          </p>
          <p className="text-[10px] text-stone-400 leading-tight">
            {isPlaying ? (lang === "kn" ? "ಹಿನ್ನೆಲೆ ಸಂಗೀತ" : "Playing softly") : (lang === "kn" ? "ಕೇಳಲು ಪ್ಲೇ ಮಾಡಿ" : "Tap play to listen")}
          </p>
        </div>

        <button
          type="button"
          onClick={togglePlay}
          className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          aria-label={isPlaying ? "Pause anthem" : "Play anthem"}
          title={isPlaying ? "Pause" : "Play"}
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          onClick={toggleMute}
          className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          aria-label={isMuted ? "Unmute anthem" : "Mute anthem"}
          title={isMuted ? "Unmute" : "Mute"}
        >
          {isMuted ? <VolumeX className="w-3.5 h-3.5 text-red-400" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>

        <a
          href={ANTHEM_SRC}
          download="Namma Kannada AKV Anthem.mp3"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-kar-yellow hover:brightness-110 text-stone-950 text-[11px] font-extrabold transition-all shadow-sm shrink-0"
          title="Download Namma Kannada AKV Anthem"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{lang === "kn" ? "ಗೀತೆ ಡೌನ್‌ಲೋಡ್" : "Download Anthem"}</span>
        </a>
      </div>
    </>
  );
};
