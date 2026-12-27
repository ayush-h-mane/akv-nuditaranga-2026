import React, { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { useLanguage } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import { useHistoryModal } from "../utils/useHistoryModal";
import { optimizePublicSupabaseImageUrl } from "../utils/imageUrl";
import { GallerySlideshowSkeleton } from "../components/SkeletonLoader";
import {
  X,
  ZoomIn,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  Heart,
  Upload,
  Grid,
  Pause,
  Play,
} from "lucide-react";

export const GallerySection = ({ onOpenGalleryPage }) => {
  const { lang, t } = useLanguage();
  const { user } = useAuth();
  const [selectedImage, setSelectedImage] = useState(null);
  const [gallery, setGallery] = useState(() => api.getCachedGallery());
  const [loading, setLoading] = useState(() => api.getCachedGallery().length === 0);
  const [slideIndex, setSlideIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [likedIds, setLikedIds] = useState(() => new Set());

  useHistoryModal(Boolean(selectedImage), () => setSelectedImage(null));

  useEffect(() => {
    loadGallery();
  }, []);

  // Poll live like counts every 5s when tab is visible
  useEffect(() => {
    const syncLikes = async () => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      try {
        const res = await api.getGalleryLikes();
        const likesMap = res?.likes;
        if (!likesMap) return;
        setGallery((prev) =>
          prev.map((item) => {
            const liveCount = likesMap[String(item.id)];
            return liveCount !== undefined && liveCount !== item.likes_count
              ? { ...item, likes_count: liveCount }
              : item;
          })
        );
        setSelectedImage((prev) => {
          if (!prev) return prev;
          const liveCount = likesMap[String(prev.id)];
          return liveCount !== undefined && liveCount !== prev.likes_count
            ? { ...prev, likes_count: liveCount }
            : prev;
        });
      } catch {
        // ignore transient polling error
      }
    };
    const timer = setInterval(syncLikes, 5000);
    return () => clearInterval(timer);
  }, []);

  const loadGallery = async () => {
    try {
      const data = await api.getGallery("all", true);
      if (data && Array.isArray(data)) {
        setGallery(data);
      }
    } catch (err) {
      console.warn("Failed to load gallery items:", err);
    } finally {
      setLoading(false);
    }
  };

  const slides = gallery.slice(0, 10);

  // Preload next slide image for instant slideshow transitions
  useEffect(() => {
    if (slides.length <= 1) return;
    const nextIdx = (slideIndex + 1) % slides.length;
    const nextSrc = slides[nextIdx]?.image || slides[nextIdx]?.image_url;
    if (nextSrc) {
      const preloader = new Image();
      preloader.src = nextSrc;
    }
  }, [slideIndex, slides]);

  const nextSlide = useCallback(() => {
    if (slides.length === 0) return;
    setSlideIndex((prev) => (prev + 1) % slides.length);
  }, [slides.length]);

  const prevSlide = useCallback(() => {
    if (slides.length === 0) return;
    setSlideIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

  useEffect(() => {
    if (slides.length <= 1 || isPaused) return undefined;
    const timer = setInterval(nextSlide, 4500);
    return () => clearInterval(timer);
  }, [slides.length, isPaused, nextSlide]);

  useEffect(() => {
    if (slideIndex >= slides.length && slides.length > 0) {
      setSlideIndex(0);
    }
  }, [slides.length, slideIndex]);

  // Optimistic UI like handler with rollback on error
  const handleOptimisticLike = async (e, photo) => {
    e.stopPropagation();
    if (!photo?.id) return;
    const alreadyLiked = likedIds.has(photo.id);
    if (alreadyLiked) return;

    setLikedIds((prev) => new Set(prev).add(photo.id));
    setGallery((prev) =>
      prev.map((item) =>
        item.id === photo.id
          ? { ...item, likes_count: (item.likes_count || 0) + 1 }
          : item
      )
    );
    if (selectedImage?.id === photo.id) {
      setSelectedImage((prev) =>
        prev ? { ...prev, likes_count: (prev.likes_count || 0) + 1 } : prev
      );
    }

    try {
      const updated = await api.likeGalleryItem(photo.id);
      setGallery((prev) =>
        prev.map((item) =>
          item.id === photo.id ? { ...item, likes_count: updated.likes_count } : item
        )
      );
    } catch {
      // Rollback optimistic update on failure
      setLikedIds((prev) => {
        const next = new Set(prev);
        next.delete(photo.id);
        return next;
      });
      setGallery((prev) =>
        prev.map((item) =>
          item.id === photo.id
            ? { ...item, likes_count: Math.max(0, (item.likes_count || 1) - 1) }
            : item
        )
      );
    }
  };

  const activeSlide = slides[slideIndex] || null;

  return (
    <section id="gallery" className="py-20 bg-stone-50 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <span className="px-3.5 py-1 rounded-full text-xs font-bold bg-red-50 text-kar-red border border-red-200 uppercase tracking-wider">
            {t("gallery.badge")}
          </span>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-stone-900 font-display mt-3 mb-2">
            {t("gallery.heading")}
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 font-kannada">
            {t("gallery.subheading")}
          </p>

          {/* Action Buttons: Upload & See All */}
          {onOpenGalleryPage && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onOpenGalleryPage("upload")}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-kar-red to-red-600 text-white text-xs sm:text-sm font-bold shadow-md hover:brightness-110 transition-all cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>
                  {user
                    ? lang === "kn"
                      ? "ನಿಮ್ಮ ಫೋಟೋ ಸೇರಿಸಿ"
                      : "Add Your Photo"
                    : lang === "kn"
                    ? "ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ"
                    : "Upload Memories"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onOpenGalleryPage("browse")}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-stone-100 text-stone-800 border border-stone-300 text-xs sm:text-sm font-bold shadow-sm transition-all cursor-pointer"
              >
                <Grid className="w-4 h-4 text-kar-red" />
                <span>
                  {lang === "kn"
                    ? `ಎಲ್ಲಾ ಫೋಟೋಗಳನ್ನು ನೋಡಿ (${gallery.length})`
                    : `See All Photos (${gallery.length})`}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Loading Skeleton */}
        {loading ? (
          <GallerySlideshowSkeleton />
        ) : slides.length > 0 && activeSlide ? (
          <div className="space-y-8">
            {/* Main Interactive Slideshow */}
            <div
              className="relative rounded-3xl overflow-hidden shadow-xl border border-stone-200 bg-stone-950 aspect-[16/9] max-h-[480px] w-full group"
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
            >
              <img
                key={activeSlide.id}
                src={optimizePublicSupabaseImageUrl(
                  activeSlide.image || activeSlide.image_url,
                  1200,
                  80
                )}
                alt={
                  lang === "kn"
                    ? activeSlide.title_kn || activeSlide.title_en
                    : activeSlide.title_en
                }
                className="w-full h-full object-cover transition-opacity duration-500 cursor-pointer"
                loading="lazy"
                decoding="async"
                onClick={() => setSelectedImage(activeSlide)}
              />

              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent pointer-events-none" />

              {/* Top Controls */}
              <div className="absolute top-4 right-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  className="p-2 rounded-full bg-black/55 hover:bg-black/80 text-white backdrop-blur-md transition-colors cursor-pointer"
                  aria-label={isPaused ? "Play slideshow" : "Pause slideshow"}
                >
                  {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedImage(activeSlide)}
                  className="p-2 rounded-full bg-black/55 hover:bg-black/80 text-white backdrop-blur-md transition-colors cursor-pointer"
                  aria-label="Zoom image"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>

              {/* Prev / Next Arrows */}
              {slides.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={prevSlide}
                    className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/55 hover:bg-black/85 text-white backdrop-blur-md transition-all cursor-pointer"
                    aria-label="Previous slide"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={nextSlide}
                    className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/55 hover:bg-black/85 text-white backdrop-blur-md transition-all cursor-pointer"
                    aria-label="Next slide"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}

              {/* Bottom Caption & Optimistic Like */}
              <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 flex items-end justify-between gap-4 text-white">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-400/20 text-amber-300 border border-amber-300/30">
                      {activeSlide.uploaded_by_name || "AKV Member"}
                    </span>
                    <span className="text-[11px] text-stone-300">
                      {slideIndex + 1} / {slides.length}
                    </span>
                  </div>
                  <h3 className="text-base sm:text-2xl font-bold font-display truncate">
                    {lang === "kn"
                      ? activeSlide.title_kn || activeSlide.title_en
                      : activeSlide.title_en}
                  </h3>
                  {(activeSlide.desc_en || activeSlide.desc_kn) && (
                    <p className="text-xs sm:text-sm text-stone-300 font-kannada line-clamp-1 mt-0.5">
                      {lang === "kn"
                        ? activeSlide.desc_kn || activeSlide.desc_en
                        : activeSlide.desc_en}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={(e) => handleOptimisticLike(e, activeSlide)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold backdrop-blur-md transition-all cursor-pointer shrink-0 ${
                    likedIds.has(activeSlide.id)
                      ? "bg-kar-red text-white"
                      : "bg-black/60 hover:bg-black/80 text-white"
                  }`}
                >
                  <Heart
                    className={`w-4 h-4 ${likedIds.has(activeSlide.id) ? "fill-white" : ""}`}
                  />
                  <span>{activeSlide.likes_count || 0}</span>
                </button>
              </div>
            </div>

            {/* Slide Indicators */}
            {slides.length > 1 && (
              <div className="flex items-center justify-center gap-2 flex-wrap">
                {slides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSlideIndex(idx)}
                    aria-label={`Go to slide ${idx + 1}`}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === slideIndex ? "w-8 bg-kar-red" : "w-2 bg-stone-300 hover:bg-stone-400"
                    }`}
                  />
                ))}
              </div>
            )}

            {/* Preview Thumbnail Strip (6 latest) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {gallery.slice(0, 6).map((photo, idx) => (
                <div
                  key={photo.id}
                  onClick={() => {
                    if (idx < slides.length) setSlideIndex(idx);
                    else setSelectedImage(photo);
                  }}
                  className={`relative aspect-[4/3] rounded-2xl overflow-hidden cursor-pointer border-2 transition-all bg-stone-900 ${
                    idx === slideIndex
                      ? "border-kar-red shadow-md scale-[1.02]"
                      : "border-transparent opacity-80 hover:opacity-100"
                  }`}
                >
                  <img
                    src={optimizePublicSupabaseImageUrl(photo.image || photo.image_url, 400, 70)}
                    alt={photo.title_en}
                    className="w-full h-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-center py-16 px-4 bg-white rounded-3xl border border-dashed border-stone-300 max-w-xl mx-auto shadow-sm">
            <ImageIcon className="w-12 h-12 text-stone-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-stone-800 mb-1">
              {lang === "kn"
                ? "ಚಿತ್ರಶಾಲೆಗೆ ಇನ್ನೂ ಫೋಟೋಗಳನ್ನು ಸೇರಿಸಲಾಗಿಲ್ಲ"
                : "No Photos in the Gallery Yet"}
            </h3>
            <p className="text-xs text-stone-500 font-kannada mb-4">
              {lang === "kn"
                ? "ಸದಸ್ಯರು ಅಪ್‌ಲೋಡ್ ಮಾಡಿದ ಫೋಟೋಗಳು ಇಲ್ಲಿ ಸ್ಲೈಡ್‌ಶೋನಲ್ಲಿ ಪ್ರದರ್ಶನಗೊಳ್ಳುತ್ತವೆ."
                : "Photos uploaded by community members will appear here in the slideshow."}
            </p>
            {onOpenGalleryPage && (
              <button
                type="button"
                onClick={() => onOpenGalleryPage("upload")}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-kar-red text-white text-xs font-bold hover:brightness-110 transition-all cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{lang === "kn" ? "ಮೊದಲ ಫೋಟೋ ಸೇರಿಸಿ" : "Upload First Photo"}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      {selectedImage &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md animate-fade-in overflow-y-auto"
            onClick={() => setSelectedImage(null)}
          >
            <div
              className="relative w-[92%] sm:w-full max-w-3xl bg-stone-950 rounded-3xl overflow-hidden border border-stone-800 shadow-2xl my-auto max-h-[88dvh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setSelectedImage(null)}
                className="absolute top-3 right-3 z-20 p-2 rounded-full bg-black/60 hover:bg-black/90 text-white transition-colors cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="bg-black flex items-center justify-center shrink-0 max-h-[55vh] overflow-hidden">
                <img
                  src={selectedImage.image || selectedImage.image_url}
                  alt={selectedImage.title_en}
                  className="w-full max-h-[55vh] object-contain"
                  decoding="async"
                />
              </div>

              <div className="p-5 bg-stone-900 text-white overflow-y-auto flex-1">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-bold text-amber-300">
                    {selectedImage.uploaded_by_name || "AKV Member"}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => handleOptimisticLike(e, selectedImage)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-stone-800 hover:bg-kar-red text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Heart
                      className={`w-3.5 h-3.5 ${
                        likedIds.has(selectedImage.id) ? "fill-white text-white" : ""
                      }`}
                    />
                    <span>{selectedImage.likes_count || 0}</span>
                  </button>
                </div>
                <h3 className="text-lg font-bold font-display mb-1">
                  {lang === "kn"
                    ? selectedImage.title_kn || selectedImage.title_en
                    : selectedImage.title_en}
                </h3>
                {(selectedImage.desc_en || selectedImage.desc_kn) && (
                  <p className="text-xs sm:text-sm text-stone-300 font-kannada leading-relaxed">
                    {lang === "kn"
                      ? selectedImage.desc_kn || selectedImage.desc_en
                      : selectedImage.desc_en}
                  </p>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
};
