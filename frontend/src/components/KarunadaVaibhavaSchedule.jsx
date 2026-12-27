import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useLanguage } from "../context/LanguageContext";
import { siteConfig } from "../config/siteConfig";
import { formatKannadaDate, formatKannadaTime, formatKannadaVenue } from "../utils/kannadaUtils";
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Sparkles, 
  Flag, 
  BookOpen, 
  Theater, 
  Store, 
  Trophy, 
  Rocket, 
  Maximize2, 
  X, 
  ArrowRight,
  CheckCircle2,
  Loader2
} from "lucide-react";
import { api } from "../services/api";
import { useHistoryModal } from "../utils/useHistoryModal";

export const KarunadaVaibhavaSchedule = ({ onRegisterClick }) => {
  const { lang, t } = useLanguage();
  const [selectedYear, setSelectedYear] = useState("2027");
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [posterModalOpen, setPosterModalOpen] = useState(false);
  const [activeDialogDay, setActiveDialogDay] = useState(null);

  useHistoryModal(posterModalOpen, () => setPosterModalOpen(false));
  useHistoryModal(Boolean(activeDialogDay), () => setActiveDialogDay(null));

  const [scheduleDays, setScheduleDays] = useState(() => {
    const cached = api.getCachedFestivalSchedule();
    return cached?.schedule || siteConfig.festival.schedule || [];
  });

  useEffect(() => {
    api.getFestivalSchedule()
      .then((data) => {
        if (data?.schedule && data.schedule.length > 0) {
          setScheduleDays(data.schedule);
        }
      })
      .catch(() => {});
  }, []);

  const getDayIcon = (index) => {
    switch (index) {
      case 0: return <Rocket className="w-5 h-5 text-kar-red" />;
      case 1: return <BookOpen className="w-5 h-5 text-amber-600" />;
      case 2: return <Flag className="w-5 h-5 text-kar-red" />;
      case 3: return <Theater className="w-5 h-5 text-purple-600" />;
      case 4: return <Store className="w-5 h-5 text-amber-600" />;
      case 5: return <Trophy className="w-5 h-5 text-kar-yellow-gold" />;
      default: return <Sparkles className="w-5 h-5 text-kar-red" />;
    }
  };

  const selectedDay = scheduleDays[selectedDayIndex] || scheduleDays[0];
  const localizedTagline = (day) => {
    const canonicalTaglines = {
      "ಉದ್ಘಾಟನೆ": { en: "Kala Karunadu", kn: "ಕಲಾ ಕರುನಾಡು", oldEn: "Inaugural Day", oldKn: "ಉದ್ಘಾಟನಾ ಸಮಾರಂಭ" },
      "ಕಲಾರಂಗ": { en: "Yuva Karunadu", kn: "ಯುವ ಕರುನಾಡು", oldEn: "Theatre & Performing Arts", oldKn: "ರಂಗಭೂಮಿ & ಪ್ರದರ್ಶನ ಕಲೆ" },
      "ಜಾತ್ರೆ": { en: "Karunada Jatre", kn: "ಕರುನಾಡ ಜಾತ್ರೆ", oldEn: "Village Fair & Carnival", oldKn: "ಗ್ರಾಮೀಣ ಜಾತ್ರೆ & ಮೇಳ" },
      "ಮಹಾ ಸಮಾರೋಪ ದಿನ": { en: "Samskruthika Karunadu", kn: "ಸಾಂಸ್ಕೃತಿಕ ಕರುನಾಡು", oldEn: "Grand Valedictory & Concert", oldKn: "ಮಹಾ ಸಮಾರೋಪ & ಸಂಗೀತ ಸಂಜೆ" },
    };
    const canonical = canonicalTaglines[day?.titleKn];
    const isLegacyEnglishTag = canonical && [canonical.en, canonical.oldEn].includes(day.tag);
    const isLegacyKannadaTag = canonical && [canonical.en, canonical.oldKn].includes(day.tagKn);
    if (lang === "kn" && isLegacyKannadaTag) return canonical.kn;
    if (lang !== "kn" && isLegacyEnglishTag) return canonical.en;
    return lang === "kn" ? day?.tagKn : day?.tag;
  };
  return (
    <section className="py-10 sm:py-14 bg-stone-50 text-stone-100 relative overflow-hidden" id="schedule">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="relative rounded-3xl bg-gradient-to-br from-stone-900 via-stone-950 to-red-950/95 p-5 sm:p-10 shadow-2xl border border-amber-400/25 overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 karnataka-ribbon" />
          <div className="absolute -top-24 -right-24 w-72 h-72 bg-red-600/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10">
            {/* Compact Section Header */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 mb-8 pb-6 border-b border-white/10">
              <div>
                <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[11px] font-black bg-gradient-to-r from-kar-red to-kar-yellow text-white shadow tracking-wider uppercase mb-3">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {lang === "kn" ? "ಅಧಿಕೃತ ಕಾರ್ಯಕ್ರಮ ಪಟ್ಟಿ" : "Official Festival Schedule"}
                  </span>
                </div>

                <h2 className="text-2xl sm:text-4xl font-black text-white font-display tracking-tight flex flex-wrap items-baseline gap-x-3">
                  <span className="text-amber-400">
                    {lang === "kn" ? "ನುಡಿತರಂಗ" : "Nuditaranga"}
                  </span>
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-kar-yellow via-amber-300 to-kar-yellow-light font-kannada-serif font-bold">
                    ಕರುನಾಡ ವೈಭವ
                  </span>
                </h2>

                <p className="text-stone-300 text-xs sm:text-sm font-medium font-kannada mt-1.5">
                  {lang === "kn"
                    ? "ಆಚಾರ್ಯ ಕ್ಯಾಂಪಸ್‌ನಲ್ಲಿ ನಡೆಯುವ ಭವ್ಯ ಸಾಂಸ್ಕೃತಿಕ ಸಂಭ್ರಮದ ರೂಪುರೇಷೆ"
                    : "Grand Heritage & Cultural Confluence at Acharya Institutes"}
                </p>
              </div>

              {/* Year Selector Tabs (2026 / 2027) */}
              <div className="inline-flex items-center p-1.5 rounded-2xl bg-black/40 border border-white/10 self-start lg:self-center shrink-0">
                {["2026", "2027"].map((yr) => {
                  const active = selectedYear === yr;
                  return (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setSelectedYear(yr)}
                      className={`px-5 py-2 rounded-xl text-xs sm:text-sm font-black tracking-wider transition-all cursor-pointer ${
                        active
                          ? "bg-gradient-to-r from-kar-red to-amber-500 text-white shadow-md"
                          : "text-stone-300 hover:text-white"
                      }`}
                    >
                      {yr === "2026"
                        ? lang === "kn"
                          ? "೨೦೨೬"
                          : "2026"
                        : lang === "kn"
                        ? "೨೦೨೭ (ಹೊಸದು)"
                        : "2027"}
                    </button>
                  );
                })}
              </div>
            </div>

        {selectedYear === "2027" ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
            <div className="lg:col-span-2 rounded-2xl bg-white/5 border border-amber-400/25 p-6 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center gap-5">
              <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center shrink-0">
                <Loader2 className="w-6 h-6 text-amber-300 animate-spin" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-lg sm:text-xl font-black text-white font-display">
                  {lang === "kn" ? "ನುಡಿತರಂಗ ೨೦೨೭" : "Nuditaranga 2027"}
                </h3>
                <p className="text-sm font-bold text-amber-300">
                  {lang === "kn" ? "ಉತ್ಸಾಹದಿಂದ ಲೋಡ್ ಆಗುತ್ತಿದೆ...." : "Loading with excitement...."}
                </p>
                <p className="text-xs text-stone-300 leading-relaxed">
                  {lang === "kn"
                    ? "ಸಾಂಸ್ಕೃತಿಕ ಸ್ಪರ್ಧೆಗಳು, ಜಾನಪದ ಮೆರವಣಿಗೆ, ಸಾಹಿತ್ಯ ಗೋಷ್ಠಿ ಮತ್ತು ಸಂಗೀತ ಸಂಜೆಯ ಸಂಪೂರ್ಣ ವೇಳಾಪಟ್ಟಿ ಶೀಘ್ರದಲ್ಲೇ ಪ್ರಕಟವಾಗಲಿದೆ."
                    : "5 days of cultural competitions, folk procession, literary conclave, and musical nites are being curated for 2027."}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-black/30 border border-white/10 p-6 flex flex-col justify-between gap-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300 block mb-1">
                  {lang === "kn" ? "ಹಿಂದಿನ ಆವೃತ್ತಿ" : "Previous Edition"}
                </span>
                <p className="text-xs text-stone-300">
                  {lang === "kn"
                    ? "೨೦೨೬ ರ ೫ ದಿನಗಳ ಸಂಪೂರ್ಣ ಕಾರ್ಯಕ್ರಮ ಪಟ್ಟಿ ಮತ್ತು ಮೂಲ ಪೋಸ್ಟರ್ ವೀಕ್ಷಿಸಿ."
                    : "Explore the complete 5-day 2026 schedule and official draft poster."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedYear("2026")}
                className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-amber-400/40 text-amber-200 text-xs font-extrabold transition-all cursor-pointer"
              >
                <span>{lang === "kn" ? "೨೦೨೬ ಕಾರ್ಯಕ್ರಮ ವೀಕ್ಷಿಸಿ" : "View 2026 Schedule"}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <>
        {/* 2026 Tab Action: View Official Draft Poster */}
        <div className="flex items-center justify-center mb-6">
          <button
            type="button"
            onClick={() => setPosterModalOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-amber-400/40 text-amber-300 hover:text-white text-xs font-extrabold transition-all shadow-sm group cursor-pointer"
          >
            <Maximize2 className="w-4 h-4 text-kar-yellow group-hover:scale-110 transition-transform" />
            <span>{lang === "kn" ? "ಮೂಲ ಪೋಸ್ಟರ್ ವೀಕ್ಷಿಸಿ" : "View Official Draft Poster"}</span>
          </button>
        </div>

        {/* Mobile View: Event cards */}
        <div className="flex sm:hidden flex-col gap-3 mb-8">
          {scheduleDays.map((item, idx) => {
            const isDay3Rajyotsava = idx === 1;

            return (
              <div
                key={idx}
                onClick={() => setActiveDialogDay(item)}
                className={`cursor-pointer rounded-2xl p-4 transition-all duration-300 relative border flex flex-col justify-between bg-stone-900/80 hover:bg-stone-800/90 border-stone-800 active:scale-[0.99] ${
                  isDay3Rajyotsava ? "ring-1 ring-amber-400/50" : ""
                }`}
              >
                {isDay3Rajyotsava && (
                  <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full text-[9px] font-black bg-kar-red text-white uppercase tracking-wider shadow">
                    {lang === "kn" ? "ರಾಜ್ಯೋತ್ಸವ" : "Rajyotsava"}
                  </span>
                )}

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-mono font-bold text-amber-400">
                      {lang === "kn" ? item.dayKn : item.day}
                    </span>
                    <span className="p-1 rounded-lg bg-white/5">
                      {getDayIcon(idx)}
                    </span>
                  </div>

                  <h3 className="font-extrabold text-white text-sm leading-snug">
                    {lang === "kn" ? item.titleKn : item.title}
                  </h3>
                  {localizedTagline(item) && (
                    <p className="mt-1 text-[11px] font-bold tracking-wide text-amber-300">
                      {localizedTagline(item)}
                    </p>
                  )}
                </div>

                <div className="mt-3 pt-2 border-t border-stone-800/80 flex items-center justify-between text-[11px] text-stone-400">
                  <span className="font-mono">{lang === "kn" ? (item.dateKn || formatKannadaDate(item.date)) : item.date}</span>
                  <span className="text-amber-400 text-[10px] font-bold flex items-center gap-1">
                    {lang === "kn" ? "ವಿವರ ವೀಕ್ಷಿಸಿ ↗" : "View Details ↗"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Laptop/Desktop Programme grid / tabs */}
        <div className="hidden sm:grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 mb-10">
          {scheduleDays.map((item, idx) => {
            const isSelected = idx === selectedDayIndex;
            const isDay3Rajyotsava = idx === 1; // Day 2: 1 November Rajyotsava

            return (
              <div
                key={idx}
                onClick={() => {
                  setSelectedDayIndex(idx);
                  setActiveDialogDay(item);
                }}
                className={`cursor-pointer rounded-2xl p-4 transition-all duration-300 relative border flex flex-col justify-between ${
                  isSelected
                    ? "bg-gradient-to-b from-amber-500/20 to-red-600/20 border-amber-400 shadow-xl shadow-amber-500/10 transform -translate-y-1"
                    : "bg-stone-900/80 hover:bg-stone-800/90 border-stone-800 hover:border-stone-700"
                } ${isDay3Rajyotsava ? "ring-1 ring-amber-400/50" : ""}`}
              >
                {isDay3Rajyotsava && (
                  <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full text-[9px] font-black bg-kar-red text-white uppercase tracking-wider shadow">
                    {lang === "kn" ? "ರಾಜ್ಯೋತ್ಸವ" : "Rajyotsava"}
                  </span>
                )}

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-mono font-bold text-amber-400">
                      {lang === "kn" ? item.dayKn : item.day}
                    </span>
                    <span className="p-1 rounded-lg bg-white/5">
                      {getDayIcon(idx)}
                    </span>
                  </div>

                  <h3 className="font-extrabold text-white text-sm sm:text-base leading-snug line-clamp-2 min-h-10">
                    {lang === "kn" ? item.titleKn : item.title}
                  </h3>
                  {localizedTagline(item) && (
                    <p className="mt-1 text-[10px] font-bold tracking-wide text-amber-300 truncate">
                      {localizedTagline(item)}
                    </p>
                  )}
                </div>

                <div className="mt-3 pt-2 border-t border-stone-800/80 flex items-center justify-between text-[11px] text-stone-400">
                  <span className="font-mono">{lang === "kn" ? (item.dateKn || formatKannadaDate(item.date)) : item.date}</span>
                  {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-kar-yellow" />}
                </div>
              </div>
            );
          })}
        </div>

        {/* Laptop/Desktop Selected Day Spotlight Card */}
        {selectedDay && (
          <div className="hidden sm:block bg-stone-900/90 rounded-3xl border-2 border-amber-400/30 p-6 sm:p-10 shadow-2xl relative overflow-hidden backdrop-blur-md">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-kar-red via-kar-yellow to-kar-red" />
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
              {/* Left Details */}
              <div className="lg:col-span-2 space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="px-3.5 py-1 rounded-xl text-xs font-black bg-kar-red text-white uppercase tracking-wider">
                    {lang === "kn" ? selectedDay.dayKn : selectedDay.day}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs text-stone-300 font-mono">
                    <Calendar className="w-3.5 h-3.5 text-kar-yellow" />
                    <span>{lang === "kn" ? (selectedDay.dateKn || formatKannadaDate(selectedDay.date)) : selectedDay.date}</span>
                  </span>
                </div>

                <h3 className="text-2xl sm:text-4xl font-black text-white font-display">
                  {lang === "kn" ? selectedDay.titleKn : selectedDay.title}
                </h3>
                {localizedTagline(selectedDay) && (
                  <p className="text-amber-300 font-bold tracking-wide">
                    {localizedTagline(selectedDay)}
                  </p>
                )}

                <p className="text-stone-300 text-sm sm:text-base font-kannada leading-relaxed">
                  {lang === "kn" ? selectedDay.descKn : selectedDay.descEn}
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-6 text-xs text-stone-300">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-kar-red" />
                    <span>{lang === "kn" ? (selectedDay.venueKn || formatKannadaVenue(selectedDay.venue)) : (selectedDay.venueEn || selectedDay.venue)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-kar-yellow" />
                    <span>{lang === "kn" ? (selectedDay.timeKn || formatKannadaTime("9:00 AM Onwards")) : (selectedDay.timeEn || "9:00 AM Onwards")}</span>
                  </div>
                </div>
              </div>

              {/* Right Visual Badge with Dual Logos */}
              <div className="flex flex-col items-center justify-center p-6 rounded-2xl bg-white/5 border border-white/10 text-center space-y-4">
                <div className="flex items-center justify-center gap-4">
                  <img 
                    src="/images/acharya-logo-white.png?v=2026" 
                    alt="Acharya Institutes" 
                    className="h-14 w-auto object-contain drop-shadow"
                  />
                  <div className="h-10 w-[1px] bg-stone-700" />
                  <img 
                    src="/images/akv-logo.png" 
                    alt="Acharya Kannada Vedike" 
                    className="h-16 w-auto object-contain drop-shadow"
                  />
                </div>

                <div>
                  <h4 className="text-white font-extrabold text-sm">
                    {lang === "kn" ? "ಆಚಾರ್ಯ ಕನ್ನಡ ವೇದಿಕೆ" : "Acharya Kannada Vedike"}
                  </h4>
                  <p className="text-[11px] text-amber-400 font-medium">
                    {lang === "kn" ? "ನುಡಿತರಂಗ - ೨೦೨೬" : "Nuditaranga - 2026"}
                  </p>
                </div>

                {onRegisterClick && (
                  <button
                    onClick={onRegisterClick}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-kar-red to-kar-yellow text-white text-xs font-black shadow hover:opacity-95 transition-opacity"
                  >
                    {lang === "kn" ? "ಈ ದಿನದ ಸ್ಪರ್ಧೆಗೆ ನೋಂದಣಿ" : "Register for Day Events"}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

          </>
        )}
          </div>
        </div>
      </div>

      {/* Centered Dialogue Box Modal for Schedule Day Details */}
      {activeDialogDay && typeof document !== "undefined" && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md animate-fade-in overflow-y-auto"
          onClick={() => setActiveDialogDay(null)}
        >
          <div
            className="relative w-[92%] sm:w-full max-w-lg bg-stone-950 rounded-3xl overflow-hidden border-2 border-amber-400/50 shadow-2xl my-auto max-h-[84dvh] sm:max-h-[88vh] flex flex-col animate-scale-up text-left"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Karnataka Ribbon */}
            <div className="h-1.5 w-full karnataka-ribbon shrink-0" />

            {/* Header */}
            <div className="p-4 sm:p-6 bg-stone-900/90 border-b border-stone-800 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <span className="px-3 py-1 rounded-xl text-xs font-black bg-kar-red text-white uppercase tracking-wider">
                  {lang === "kn" ? activeDialogDay.dayKn : activeDialogDay.day}
                </span>
                <span className="text-xs text-stone-300 font-mono flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-kar-yellow" />
                  {lang === "kn" ? (activeDialogDay.dateKn || formatKannadaDate(activeDialogDay.date)) : activeDialogDay.date}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveDialogDay(null)}
                className="p-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white transition-colors cursor-pointer shrink-0"
                aria-label={lang === "kn" ? "ಮುಚ್ಚಿ" : "Close"}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain space-y-4 flex-1">
              <div>
                <h3 className="text-lg sm:text-2xl font-black text-white font-display">
                  {lang === "kn" ? activeDialogDay.titleKn : activeDialogDay.title}
                </h3>
                {localizedTagline(activeDialogDay) && (
                  <p className="mt-1 text-xs sm:text-sm font-bold tracking-wide text-amber-300">
                    {localizedTagline(activeDialogDay)}
                  </p>
                )}
              </div>

              <p className="text-stone-300 text-xs sm:text-sm font-kannada leading-relaxed">
                {lang === "kn" ? activeDialogDay.descKn : activeDialogDay.descEn}
              </p>

              <div className="p-3 sm:p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-2 text-xs text-stone-300">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-kar-red shrink-0" />
                  <span>{lang === "kn" ? (activeDialogDay.venueKn || formatKannadaVenue(activeDialogDay.venue)) : (activeDialogDay.venueEn || activeDialogDay.venue)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-kar-yellow shrink-0" />
                  <span>{lang === "kn" ? (activeDialogDay.timeKn || formatKannadaTime("9:00 AM Onwards")) : (activeDialogDay.timeEn || "9:00 AM Onwards")}</span>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-3.5 sm:p-5 bg-stone-900/90 border-t border-stone-800 flex items-center justify-between gap-3 shrink-0">
              {onRegisterClick ? (
                <button
                  type="button"
                  onClick={() => {
                    setActiveDialogDay(null);
                    onRegisterClick();
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-kar-red to-kar-yellow text-white text-xs font-black shadow hover:opacity-95 transition-opacity"
                >
                  {lang === "kn" ? "ಈ ದಿನದ ಸ್ಪರ್ಧೆಗೆ ನೋಂದಣಿ" : "Register for Day Events"}
                </button>
              ) : (
                <div />
              )}
              <button
                type="button"
                onClick={() => setActiveDialogDay(null)}
                className="px-5 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-bold transition-colors cursor-pointer"
              >
                {lang === "kn" ? "ಮುಚ್ಚಿ" : "Close"}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Modal for Full-Size Poster Inspection */}
      {posterModalOpen && typeof document !== "undefined" && createPortal(
        <div 
          className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md animate-fade-in overflow-y-auto"
          onClick={() => setPosterModalOpen(false)}
        >
          {/* Mobile version: Coming soon... with close option */}
          <div 
            className="block sm:hidden relative max-w-sm w-[92%] bg-stone-950 rounded-3xl overflow-hidden border border-amber-400/40 shadow-2xl p-6 text-center my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setPosterModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-xl hover:bg-stone-800 text-stone-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-400/30 flex items-center justify-center mx-auto mb-4 text-amber-400">
              <Sparkles className="w-7 h-7" />
            </div>
            <h4 className="text-base font-bold text-white mb-2">
              {lang === "kn" ? "ಕರಡು ಪೋಸ್ಟರ್" : "Official Draft Poster"}
            </h4>
            <p className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-kar-yellow via-amber-300 to-kar-red font-mono tracking-wider mb-2">
              Coming soon.......
            </p>
            <p className="text-xs text-stone-400 font-kannada mb-5">
              {lang === "kn" 
                ? "ಅಧಿಕೃತ ಕರಡು ಪೋಸ್ಟರ್ ಶೀಘ್ರದಲ್ಲೇ ಅಪ್‌ಲೋಡ್ ಆಗಲಿದೆ." 
                : "The official draft poster will be updated and released shortly."}
            </p>
            <button
              onClick={() => setPosterModalOpen(false)}
              className="w-full py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              {lang === "kn" ? "ಮುಚ್ಚಿ" : "Close"}
            </button>
          </div>

          {/* Desktop/Laptop version: Unchanged with original poster image */}
          <div 
            className="hidden sm:flex relative max-w-2xl w-full bg-stone-950 rounded-3xl overflow-hidden border border-amber-400/40 shadow-2xl flex-col max-h-[90vh] my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 bg-stone-900 border-b border-stone-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-kar-red" />
                <h4 className="text-sm font-bold text-white">
                  {lang === "kn" ? "ಕರುನಾಡ ವೈಭವ ೨೦೨೬ - ಅಧಿಕೃತ ಕರಡು ಪೋಸ್ಟರ್" : "Karunada Vaibhava 2026 - Official Draft Plan Poster"}
                </h4>
              </div>
              <button
                onClick={() => setPosterModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-stone-800 text-stone-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex items-center justify-center bg-black flex-1">
              <img
                src="/images/rajyotsava-draft-poster.jpg"
                alt="Nuditaranga 2026 Karunada Vaibhava Plan"
                className="max-h-[75vh] w-auto rounded-xl shadow-lg border border-stone-800"
                loading="lazy"
                decoding="async"
              />
            </div>

            <div className="p-3 bg-stone-900 border-t border-stone-800 text-center text-xs text-stone-400 shrink-0">
              {lang === "kn" 
                ? "ಆಚಾರ್ಯ ಇನ್‌ಸ್ಟಿಟ್ಯೂಟ್ಸ್ • ಆಚಾರ್ಯ ಕನ್ನಡ ವೇದಿಕೆ • ೩೦/೧೦/೨೦೨೬ ರಿಂದ ೦೪/೧೧/೨೦೨೬"
                : "Acharya Institutes • Acharya Kannada Vedike • 30/10/2026 to 04/11/2026"}
            </div>
          </div>
        </div>,
        document.body
      )}
    </section>
  );
};
