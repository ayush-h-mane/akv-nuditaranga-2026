import React, { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { useLanguage } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import { useModalAlert } from "../context/ModalAlertContext";
import { api } from "../services/api";
import { useDebounce } from "../utils/useDebounce";
import { convertImageFileToWebP } from "../utils/webpConvert";
import { optimizePublicSupabaseImageUrl } from "../utils/imageUrl";
import { GalleryCardSkeleton } from "../components/SkeletonLoader";
import {
  Upload,
  Search,
  Heart,
  Edit3,
  Trash2,
  X,
  Image as ImageIcon,
  LogIn,
  CheckCircle2,
  ArrowLeft,
  Loader2,
} from "lucide-react";

const PAGE_SIZE = 12;

export const CommunityGalleryPage = ({ setCurrentView, onOpenAuthTab }) => {
  const { lang } = useLanguage();
  const { user, role } = useAuth();
  const { showSuccess, showError } = useModalAlert();

  const isModerator =
    role === "SUPERADMIN" ||
    role === "DEVELOPER" ||
    user?.role === "SUPERADMIN" ||
    user?.role === "DEVELOPER";

  const [showUploadPanel, setShowUploadPanel] = useState(() => {
    if (typeof window === "undefined") return false;
    const params = new URLSearchParams(window.location.search);
    return params.get("mode") === "upload";
  });

  const [items, setItems] = useState(() => api.getCachedGallery().slice(0, PAGE_SIZE));
  const [total, setTotal] = useState(() => api.getCachedGallery().length);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(() => api.getCachedGallery().length === 0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebounce(searchInput, 300);

  // Upload form state
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [descEn, setDescEn] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [uploading, setUploading] = useState(false);

  // Lightbox & Superadmin/Developer Edit state
  const [selectedItem, setSelectedItem] = useState(null);
  const [editingItem, setEditingItem] = useState(null);
  const [editForm, setEditForm] = useState({ title_en: "", desc_en: "", event_date: "" });
  const [savingEdit, setSavingEdit] = useState(false);
  const [likedIds, setLikedIds] = useState(() => new Set());

  const fetchPage = useCallback(
    async (offset = 0, append = false) => {
      if (append) setLoadingMore(true);
      else if (items.length === 0 || debouncedSearch) setLoading(true);
      try {
        const res = await api.getGalleryPaginated({
          limit: PAGE_SIZE,
          offset,
          search: debouncedSearch,
        });
        setItems((prev) => (append ? [...prev, ...(res.items || [])] : res.items || []));
        setTotal(res.total || 0);
        setHasMore(Boolean(res.has_more));
      } catch (err) {
        console.warn("Gallery fetch failed:", err);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [debouncedSearch]
  );

  useEffect(() => {
    fetchPage(0, false);
  }, [fetchPage]);

  // Live like counts polling every 5s when tab is visible
  useEffect(() => {
    const syncLikes = async () => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      try {
        const res = await api.getGalleryLikes();
        const likesMap = res?.likes;
        if (!likesMap) return;
        setItems((prev) =>
          prev.map((it) => {
            const liveCount = likesMap[String(it.id)];
            return liveCount !== undefined && liveCount !== it.likes_count
              ? { ...it, likes_count: liveCount }
              : it;
          })
        );
        setSelectedItem((prev) => {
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

  const handleFileSelect = (e) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    setFile(picked);
    const url = URL.createObjectURL(picked);
    setPreviewUrl(url);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      showError("Please select an image file first.");
      return;
    }
    setUploading(true);
    try {
      // Client-side WebP conversion for fast upload & viewing
      const webpFile = await convertImageFileToWebP(file, 1280, 0.75);
      const fd = new FormData();
      fd.append("file", webpFile);
      fd.append("title_en", titleEn.trim() || "Nuditaranga 2026 Memory");
      fd.append("desc_en", descEn.trim());
      fd.append("event_date", eventDate.trim());

      const idemKey = `gal-${user?.id || "u"}-${Date.now()}`;
      const created = await api.uploadCommunityGalleryImage(fd, idemKey);

      // Optimistic prepend so user sees it immediately
      setItems((prev) => [created, ...prev]);
      setTotal((t) => t + 1);
      setFile(null);
      setPreviewUrl("");
      setTitleEn("");
      setDescEn("");
      setEventDate("");
      showSuccess(
        lang === "kn"
          ? "ನಿಮ್ಮ ಫೋಟೋ ಸಮುದಾಯ ಚಿತ್ರಶಾಲೆಗೆ ಸೇರಿಸಲಾಗಿದೆ!"
          : "Your photo has been added to the Community Gallery!"
      );
    } catch (err) {
      showError(err.message || "Failed to upload photo.");
    } finally {
      setUploading(false);
    }
  };

  const handleOptimisticLike = async (e, photo) => {
    e.stopPropagation();
    if (likedIds.has(photo.id)) return;

    setLikedIds((prev) => new Set(prev).add(photo.id));
    setItems((prev) =>
      prev.map((it) =>
        it.id === photo.id ? { ...it, likes_count: (it.likes_count || 0) + 1 } : it
      )
    );
    try {
      const updated = await api.likeGalleryItem(photo.id);
      setItems((prev) =>
        prev.map((it) =>
          it.id === photo.id ? { ...it, likes_count: updated.likes_count } : it
        )
      );
    } catch {
      setLikedIds((prev) => {
        const next = new Set(prev);
        next.delete(photo.id);
        return next;
      });
      setItems((prev) =>
        prev.map((it) =>
          it.id === photo.id
            ? { ...it, likes_count: Math.max(0, (it.likes_count || 1) - 1) }
            : it
        )
      );
    }
  };

  const openEditModal = (e, item) => {
    e.stopPropagation();
    setEditingItem(item);
    setEditForm({
      title_en: item.title_en || "",
      desc_en: item.desc_en || "",
      event_date: item.event_date || "",
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingItem) return;
    setSavingEdit(true);
    try {
      const updated = await api.updateGalleryItem(editingItem.id, editForm);
      setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
      setEditingItem(null);
      showSuccess("Gallery item updated successfully.");
    } catch (err) {
      showError(err.message || "Failed to update gallery item.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (e, item) => {
    e.stopPropagation();
    if (!window.confirm(`Delete "${item.title_en}" from the gallery?`)) return;
    try {
      await api.deleteGalleryItem(item.id);
      setItems((prev) => prev.filter((it) => it.id !== item.id));
      setTotal((t) => Math.max(0, t - 1));
      if (selectedItem?.id === item.id) setSelectedItem(null);
      showSuccess("Gallery item deleted.");
    } catch (err) {
      showError(err.message || "Failed to delete gallery item.");
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 py-10 px-4 sm:px-6 lg:px-8 animate-fade-in">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <button
              type="button"
              onClick={() => setCurrentView("home")}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-500 hover:text-kar-red mb-2 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{lang === "kn" ? "ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ" : "Back to Home"}</span>
            </button>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-stone-900 font-display">
              {lang === "kn" ? "ಸಮುದಾಯ ಚಿತ್ರಶಾಲೆ" : "Community Photo Gallery"}
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 mt-1">
              {lang === "kn"
                ? "ನುಡಿತರಂಗ ೨೦೨೬ ರ ನೆನಪುಗಳನ್ನು ಎಲ್ಲರೊಂದಿಗೆ ಹಂಚಿಕೊಳ್ಳಿ ಮತ್ತು ವೀಕ್ಷಿಸಿ."
                : "Share and explore Nuditaranga 2026 moments uploaded by participants, volunteers, and coordinators."}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={lang === "kn" ? "ಫೋಟೋ ಹುಡುಕಿ..." : "Search photos or uploaders..."}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-kar-red/30 focus:border-kar-red"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowUploadPanel((v) => !v)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-kar-red to-red-600 text-white text-xs sm:text-sm font-bold shadow-sm hover:brightness-110 cursor-pointer shrink-0"
            >
              <Upload className="w-4 h-4" />
              <span>{showUploadPanel ? "Hide Upload" : "Add Photo"}</span>
            </button>
          </div>
        </div>

        {/* Upload Portal Card (Expanded when ?mode=upload or Add Photo clicked) */}
        {showUploadPanel && (
          <div className="bg-white rounded-3xl border border-stone-200 shadow-sm p-5 sm:p-7">
          {user ? (
            <form onSubmit={handleUpload} className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              <div className="lg:col-span-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
                  {lang === "kn" ? "ಚಿತ್ರ ಆಯ್ಕೆಮಾಡಿ (WebPಗೆ ಪರಿವರ್ತಿಸಲಾಗುತ್ತದೆ)" : "Select Photo (Auto-converted to WebP)"}
                </label>
                <label className="flex flex-col items-center justify-center aspect-[4/3] rounded-2xl border-2 border-dashed border-stone-300 hover:border-kar-red bg-stone-50 cursor-pointer overflow-hidden transition-colors">
                  {previewUrl ? (
                    <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <div className="text-center p-4">
                      <Upload className="w-8 h-8 text-stone-400 mx-auto mb-2" />
                      <p className="text-xs font-bold text-stone-700">Click to choose image</p>
                      <p className="text-[11px] text-stone-400 mt-0.5">JPEG, PNG, or WebP up to 10MB</p>
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="lg:col-span-2 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base sm:text-lg font-bold text-stone-900">
                    {lang === "kn" ? "ಹೊಸ ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ" : "Add a Photo to the Shared Gallery"}
                  </h2>
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Signed in as {user.name || user.auid}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-stone-600 mb-1">Title</label>
                    <input
                      type="text"
                      value={titleEn}
                      onChange={(e) => setTitleEn(e.target.value)}
                      placeholder="e.g., Dollu Kunitha Finale"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-kar-red/30"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-600 mb-1">Event Date (Optional)</label>
                    <input
                      type="date"
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-kar-red/30"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-600 mb-1">Caption / Description</label>
                  <textarea
                    rows={2}
                    value={descEn}
                    onChange={(e) => setDescEn(e.target.value)}
                    placeholder="Share the story behind this moment..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-kar-red/30"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={uploading || !file}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-kar-red to-red-600 text-white text-sm font-bold shadow-md hover:brightness-110 disabled:opacity-50 cursor-pointer"
                  >
                    {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                    <span>{uploading ? "Uploading WebP..." : "Publish to Gallery"}</span>
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-stone-900">
                  {lang === "kn" ? "ನಿಮ್ಮ ನೆನಪುಗಳನ್ನು ಹಂಚಿಕೊಳ್ಳಿ" : "Want to Upload Your Photos?"}
                </h2>
                <p className="text-xs sm:text-sm text-stone-600">
                  Sign in with your AKV Student, Volunteer, or Coordinator account to publish photos to the main slideshow & gallery.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenAuthTab && onOpenAuthTab("student", "login")}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-kar-red text-white text-xs sm:text-sm font-bold shadow-md hover:brightness-110 cursor-pointer shrink-0"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In to Upload</span>
              </button>
            </div>
          )}
          </div>
        )}

        {/* Gallery Grid */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-stone-500">
              {total} {total === 1 ? "Photo" : "Photos"}
              {isModerator && " • Superadmin/Developer Moderation Enabled"}
            </h2>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <GalleryCardSkeleton key={i} />
              ))}
            </div>
          ) : items.length > 0 ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {items.map((photo, idx) => (
                  <div
                    key={photo.id}
                    onClick={() => setSelectedItem(photo)}
                    className="group bg-white rounded-3xl overflow-hidden border border-stone-200 shadow-sm hover:shadow-xl transition-all cursor-pointer flex flex-col"
                  >
                    <div className="relative aspect-[4/3] w-full bg-stone-200 overflow-hidden">
                      <img
                        src={optimizePublicSupabaseImageUrl(photo.image || photo.image_url)}
                        alt={photo.title_en}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        loading={idx < 6 ? "eager" : "lazy"}
                        fetchPriority={idx < 3 ? "high" : "auto"}
                        decoding="async"
                      />
                      {isModerator && (
                        <div className="absolute top-3 right-3 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => openEditModal(e, photo)}
                            className="p-2 rounded-full bg-black/70 hover:bg-amber-500 text-white transition-colors cursor-pointer"
                            title="Edit photo details"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleDelete(e, photo)}
                            className="p-2 rounded-full bg-black/70 hover:bg-red-600 text-white transition-colors cursor-pointer"
                            title="Delete photo"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-stone-900 text-sm sm:text-base line-clamp-1">
                          {lang === "kn" ? photo.title_kn || photo.title_en : photo.title_en}
                        </h3>
                        {(photo.desc_en || photo.desc_kn) && (
                          <p className="text-xs text-stone-600 line-clamp-2 mt-1">
                            {lang === "kn" ? photo.desc_kn || photo.desc_en : photo.desc_en}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-stone-100 text-xs text-stone-500">
                        <span className="truncate font-medium">
                          By {photo.uploaded_by_name || "AKV Member"}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => handleOptimisticLike(e, photo)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold transition-colors cursor-pointer ${
                            likedIds.has(photo.id)
                              ? "bg-red-50 text-kar-red"
                              : "bg-stone-100 hover:bg-stone-200 text-stone-700"
                          }`}
                        >
                          <Heart
                            className={`w-3.5 h-3.5 ${
                              likedIds.has(photo.id) ? "fill-kar-red text-kar-red" : ""
                            }`}
                          />
                          <span>{photo.likes_count || 0}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {hasMore && (
                <div className="mt-8 text-center">
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={() => fetchPage(items.length, true)}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white border border-stone-300 hover:bg-stone-100 text-stone-800 text-xs sm:text-sm font-bold shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    {loadingMore && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{loadingMore ? "Loading..." : "Load More Photos"}</span>
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-16 px-4 bg-white rounded-3xl border border-dashed border-stone-300 max-w-xl mx-auto">
              <ImageIcon className="w-12 h-12 text-stone-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-stone-800 mb-1">
                {debouncedSearch ? "No matching photos found" : "No Photos Uploaded Yet"}
              </h3>
              <p className="text-xs text-stone-500">
                {debouncedSearch
                  ? "Try clearing your search filter to see all community memories."
                  : "Be the first to share a Nuditaranga 2026 memory above!"}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Superadmin / Developer Edit Modal */}
      {editingItem &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
            onClick={() => setEditingItem(null)}
          >
            <form
              onSubmit={handleSaveEdit}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-stone-900">Edit Gallery Photo</h3>
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="p-1.5 rounded-full hover:bg-stone-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">Title</label>
                <input
                  type="text"
                  value={editForm.title_en}
                  onChange={(e) => setEditForm((f) => ({ ...f, title_en: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={editForm.desc_en}
                  onChange={(e) => setEditForm((f) => ({ ...f, desc_en: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">Event Date</label>
                <input
                  type="date"
                  value={editForm.event_date}
                  onChange={(e) => setEditForm((f) => ({ ...f, event_date: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 rounded-xl bg-stone-100 text-stone-700 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-kar-red text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{savingEdit ? "Saving..." : "Save Changes"}</span>
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      {/* Lightbox Modal */}
      {selectedItem &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
            onClick={() => setSelectedItem(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-3xl bg-stone-950 rounded-3xl overflow-hidden border border-stone-800 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="absolute top-3 right-3 z-20 p-2 rounded-full bg-black/60 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <img
                src={selectedItem.image || selectedItem.image_url}
                alt={selectedItem.title_en}
                className="w-full max-h-[65vh] object-contain bg-black"
              />
              <div className="p-5 bg-stone-900 text-white">
                <h3 className="text-lg font-bold">{selectedItem.title_en}</h3>
                {selectedItem.desc_en && (
                  <p className="text-sm text-stone-300 mt-1">{selectedItem.desc_en}</p>
                )}
                <p className="text-xs text-amber-300 mt-2">
                  Uploaded by {selectedItem.uploaded_by_name || "AKV Member"}
                </p>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
