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
  const [userMuted, setUserMuted] = useState(false);
  const [autoMutedByBrowser, setAutoMutedByBrowser] = useState(false);
  const [progress, setProgress] = useState(0);

  const attemptImmediatePlay = async () => {
    const audio = audioRef.current;
    if (!audio || userPaused) return;

    audio.loop = true;
    audio.volume = 0.22;

    if (!userMuted && !autoMutedByBrowser) {
      audio.muted = false;
      try {
        await audio.play();
        setIsPlaying(true);
        setIsMuted(false);
        setAutoMutedByBrowser(false);
        return;
      } catch {
        // Browser blocked unmuted autoplay before first interaction:
        // start muted immediately so playback begins on load, then unmute on first gesture.
        audio.muted = true;
        setIsMuted(true);
        setAutoMutedByBrowser(true);
        try {
          await audio.play();
          setIsPlaying(true);
        } catch {
          setIsPlaying(false);
        }
        return;
      }
    }

    if (audio.paused) {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    }
  };

  useEffect(() => {
    attemptImmediatePlay();

    const onFirstGesture = () => {
      const audio = audioRef.current;
      if (!audio || userPaused) return;

      if (!userMuted) {
        audio.muted = false;
        audio.volume = 0.22;
        setIsMuted(false);
        setAutoMutedByBrowser(false);
      }

      if (audio.paused) {
        audio
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => {});
      }

      if (!audio.paused && (!audio.muted || userMuted)) {
        window.removeEventListener("pointerdown", onFirstGesture);
        window.removeEventListener("keydown", onFirstGesture);
        window.removeEventListener("touchstart", onFirstGesture);
        window.removeEventListener("click", onFirstGesture);
      }
    };

    window.addEventListener("pointerdown", onFirstGesture, { passive: true });
    window.addEventListener("keydown", onFirstGesture, { passive: true });
    window.addEventListener("touchstart", onFirstGesture, { passive: true });
    window.addEventListener("click", onFirstGesture, { passive: true });

    return () => {
      window.removeEventListener("pointerdown", onFirstGesture);
      window.removeEventListener("keydown", onFirstGesture);
      window.removeEventListener("touchstart", onFirstGesture);
      window.removeEventListener("click", onFirstGesture);
    };
  }, [userPaused, userMuted]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      setUserPaused(false);
      setAutoMutedByBrowser(false);
      if (!userMuted) {
        audio.muted = false;
        setIsMuted(false);
      }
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
    const nextMuted = !audio.muted;
    audio.muted = nextMuted;
    setUserMuted(nextMuted);
    setAutoMutedByBrowser(false);
    setIsMuted(nextMuted);
    if (!nextMuted && audio.paused && !userPaused) {
      audio.volume = 0.22;
      audio.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  const handleTimeUpdate = () => {
    const audio = audioRef.current;
    if (!audio || !audio.duration) return;
    setProgress(Math.min(100, (audio.currentTime / audio.duration) * 100));
  };

  if (!isAvailable) {
    return <div className="min-h-[82px]" aria-hidden="true" />;
  }

  return (
    <div className="w-full max-w-2xl mx-auto min-h-[82px]">
      <audio
        ref={audioRef}
        src={ANTHEM_SRC}
        autoPlay
        loop
        preload="auto"
        playsInline
        onLoadedData={attemptImmediatePlay}
        onCanPlay={attemptImmediatePlay}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onTimeUpdate={handleTimeUpdate}
        onError={() => setIsAvailable(false)}
      />

      <div className="relative overflow-hidden rounded-3xl bg-white/95 backdrop-blur-md border border-amber-200/90 shadow-[0_10px_35px_rgba(127,29,29,0.08)] px-4 sm:px-5 py-3.5 text-left transition-all hover:border-amber-300">
        {/* Subtle top Karnataka accent bar */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-kar-yellow via-amber-400 to-kar-red" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-0.5">
          {/* Left: Animated Music Badge & Title */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={autoMutedByBrowser ? toggleMute : togglePlay}
              className="relative w-11 h-11 rounded-2xl bg-gradient-to-br from-kar-red to-red-700 text-white flex items-center justify-center shrink-0 shadow-md hover:scale-105 active:scale-95 transition-transform cursor-pointer"
              aria-label={isPlaying ? "Pause anthem" : "Play anthem"}
            >
              {isPlaying && !isMuted ? (
                <span className="flex items-end gap-0.5 h-4">
                  <span className="w-1 bg-amber-300 rounded-full animate-[bounce_0.8s_ease-in-out_infinite] h-2.5" />
                  <span className="w-1 bg-white rounded-full animate-[bounce_0.6s_ease-in-out_infinite_0.15s] h-4" />
                  <span className="w-1 bg-amber-300 rounded-full animate-[bounce_0.9s_ease-in-out_infinite_0.3s] h-3" />
                </span>
              ) : (
                <Music className="w-5 h-5 text-amber-200" />
              )}
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs sm:text-sm font-black text-stone-900 truncate">
                  {lang === "kn" ? "ನಮ್ಮ ಕನ್ನಡ — ಎಕೆವಿ ಅಧಿಕೃತ ಗೀತೆ" : "Namma Kannada — Official AKV Anthem"}
                </span>
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                  isPlaying && !isMuted
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-amber-50 text-amber-800 border border-amber-200"
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${isPlaying && !isMuted ? "bg-emerald-500 animate-pulse" : "bg-amber-500"}`} />
                  {isPlaying
                    ? autoMutedByBrowser
                      ? (lang === "kn" ? "ಶಬ್ದಕ್ಕಾಗಿ ಎಲ್ಲಿಯಾದರೂ ಒತ್ತಿ" : "Tap anywhere for sound")
                      : isMuted
                        ? (lang === "kn" ? "ಮ್ಯೂಟ್" : "Muted")
                        : (lang === "kn" ? "ಪ್ಲೇ ಆಗುತ್ತಿದೆ" : "Playing softly")
                    : (lang === "kn" ? "ಕೇಳಲು ಪ್ಲೇ ಒತ್ತಿ" : "Tap play to listen")}
                </span>
              </div>

              {/* Smooth thin progress bar */}
              <div className="mt-1.5 h-1 w-full max-w-xs rounded-full bg-stone-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-kar-yellow via-amber-500 to-kar-red transition-[width] duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </div>

          {/* Right: Controls & Download */}
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <button
              type="button"
              onClick={togglePlay}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold transition-all cursor-pointer shadow-xs"
              aria-label={isPlaying ? "Pause anthem" : "Play anthem"}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? (lang === "kn" ? "ನಿಲ್ಲಿಸಿ" : "Pause") : (lang === "kn" ? "ಪ್ಲೇ" : "Play")}</span>
            </button>

            <button
              type="button"
              onClick={toggleMute}
              className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-200 transition-colors cursor-pointer"
              aria-label={isMuted ? "Unmute anthem" : "Mute anthem"}
              title={isMuted ? "Unmute" : "Mute"}
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-kar-red" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <a
              href={ANTHEM_SRC}
              download="Namma Kannada AKV Anthem.mp3"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-100 to-amber-200 hover:from-amber-200 hover:to-amber-300 text-amber-950 border border-amber-300/80 text-xs font-extrabold transition-all shadow-xs"
              title="Download Namma Kannada AKV Anthem"
            >
              <Download className="w-3.5 h-3.5 text-kar-red" />
              <span>{lang === "kn" ? "ಡೌನ್‌ಲೋಡ್" : "Download"}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnthemPlayer;
