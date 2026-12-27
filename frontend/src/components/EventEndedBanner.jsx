import React from "react";
import { useLanguage } from "../context/LanguageContext";
import { EVENT_ENDED_CONFIG } from "../config/maintenanceConfig";
import { Sparkles, Camera, CalendarClock } from "lucide-react";

export const EventEndedBanner = ({ onOpenGallery }) => {
  const { lang } = useLanguage();

  if (!EVENT_ENDED_CONFIG.enabled) return null;

  return (
    <div className="bg-gradient-to-r from-stone-900 via-red-950 to-stone-900 text-white border-b border-amber-400/25">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-center sm:text-left">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-amber-400/15 text-amber-300 border border-amber-400/30 shrink-0">
            <CalendarClock className="w-3.5 h-3.5" />
            {lang === "kn" ? EVENT_ENDED_CONFIG.badgeKn : EVENT_ENDED_CONFIG.badgeEn}
          </span>
          <p className="text-xs sm:text-sm text-stone-200 leading-snug">
            <strong className="text-white">
              {lang === "kn" ? EVENT_ENDED_CONFIG.titleKn : EVENT_ENDED_CONFIG.titleEn}
            </strong>{" "}
            <span className="text-stone-300 hidden md:inline">
              — {lang === "kn"
                ? `${EVENT_ENDED_CONFIG.nextEventName} ನವೀಕರಣಗಳಿಗಾಗಿ ಕಾಯಿರಿ.`
                : `Wait for ${EVENT_ENDED_CONFIG.nextEventName} updates.`}
            </span>
          </p>
        </div>

        {onOpenGallery && (
          <button
            type="button"
            onClick={onOpenGallery}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-extrabold transition-colors cursor-pointer shrink-0 shadow-sm"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>{lang === "kn" ? "ಸಮುದಾಯ ಚಿತ್ರಶಾಲೆ" : "Community Gallery"}</span>
            <Sparkles className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
};
