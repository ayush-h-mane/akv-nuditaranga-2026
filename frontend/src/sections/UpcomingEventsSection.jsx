import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useLanguage } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import { useModalAlert } from "../context/ModalAlertContext";
import { api } from "../services/api";
import {
  Calendar,
  ExternalLink,
  Edit3,
  Plus,
  Trash2,
  Loader2,
  Sparkles,
  X,
  CheckCircle2,
  Info,
} from "lucide-react";

const FALLBACK_UPCOMING = [
  {
    id: "fallback-navodaya",
    title: "Navodaya-2027",
    title_kn: "ನವೋದಯ-೨೦೨೭",
    description: "",
    info: "",
    event_date: "",
    external_link: "",
    is_updated: false,
  },
  {
    id: "fallback-habba",
    title: "Habba-2027",
    title_kn: "ಹಬ್ಬ-೨೦೨೭",
    description: "",
    info: "",
    event_date: "",
    external_link: "https://acharyahabba.com",
    is_updated: false,
  },
  {
    id: "fallback-labours-day",
    title: "Labours day-2027",
    title_kn: "ಕಾರ್ಮಿಕರ ದಿನಾಚರಣೆ-೨೦೨೭",
    description: "",
    info: "",
    event_date: "",
    external_link: "",
    is_updated: false,
  },
  {
    id: "fallback-nuditaranga-2027",
    title: "Nuditaranga - 2027",
    title_kn: "ನುಡಿತರಂಗ - ೨೦೨೭",
    description: "Brewing a grand wave of Kannada pride, culture & celebration — loading soon!",
    info: "",
    event_date: "",
    external_link: "",
    is_updated: true,
  },
];

export const UpcomingEventsSection = () => {
  const { lang } = useLanguage();
  const { user, role } = useAuth();
  const { showSuccess, showError } = useModalAlert();

  const canManage =
    role === "ADMIN" ||
    role === "SUPERADMIN" ||
    role === "DEVELOPER" ||
    user?.role === "ADMIN" ||
    user?.role === "SUPERADMIN" ||
    user?.role === "DEVELOPER";

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    title_kn: "",
    description: "",
    info: "",
    event_date: "",
    external_link: "",
  });

  useEffect(() => {
    loadUpcoming();
  }, []);

  const loadUpcoming = async () => {
    setLoading(true);
    try {
      const data = await api.getUpcomingEvents();
      if (Array.isArray(data) && data.length > 0) {
        setEvents(data);
      } else {
        setEvents(FALLBACK_UPCOMING);
      }
    } catch {
      setEvents(FALLBACK_UPCOMING);
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingEvent(null);
    setForm({
      title: "",
      title_kn: "",
      description: "",
      info: "",
      event_date: "",
      external_link: "",
    });
    setModalOpen(true);
  };

  const openEditModal = (ev) => {
    setEditingEvent(ev);
    setForm({
      title: ev.title || "",
      title_kn: ev.title_kn || "",
      description: ev.description || "",
      info: ev.info || "",
      event_date: ev.event_date || "",
      external_link: ev.external_link || "",
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingEvent && typeof editingEvent.id === "number") {
        const updated = await api.updateUpcomingEvent(editingEvent.id, form);
        setEvents((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
        showSuccess("Upcoming event updated successfully.");
      } else {
        const created = await api.createUpcomingEvent(form);
        setEvents((prev) => [...prev, created]);
        showSuccess("Upcoming event added successfully.");
      }
      setModalOpen(false);
    } catch (err) {
      showError(err.message || "Failed to save upcoming event.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (ev) => {
    if (typeof ev.id !== "number") return;
    if (!window.confirm(`Remove "${ev.title}" from Upcoming Events?`)) return;
    try {
      await api.deleteUpcomingEvent(ev.id);
      setEvents((prev) => prev.filter((it) => it.id !== ev.id));
      showSuccess("Upcoming event removed.");
    } catch (err) {
      showError(err.message || "Failed to delete upcoming event.");
    }
  };

  return (
    <section id="upcoming-events" className="py-16 bg-white border-y border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-extrabold bg-amber-100 text-amber-900 border border-amber-300 uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-kar-red" />
              {lang === "kn" ? "ಮುಂಬರುವ ಕಾರ್ಯಕ್ರಮಗಳು • ೨೦೨೭" : "Upcoming Events • 2027"}
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-stone-900 font-display mt-3">
              {lang === "kn" ? "ಮುಂಬರುವ ಕಾರ್ಯಕ್ರಮಗಳ ಪಟ್ಟಿ" : "Upcoming Events"}
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 mt-1 flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 text-amber-600 animate-spin shrink-0" />
              <span>
                {lang === "kn"
                  ? "ಮುಂಬರುವ ಕಾರ್ಯಕ್ರಮಗಳ ವಿವರಗಳನ್ನು ಇನ್ನೂ ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ. ನವೀಕರಣಗಳಿಗಾಗಿ ಕಾಯಿರಿ."
                  : "Still loading full event updates — stay tuned as coordinators publish schedules & details."}
              </span>
            </p>
          </div>

          {canManage && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-kar-red to-red-600 text-white text-xs sm:text-sm font-bold shadow-md hover:brightness-110 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Upcoming Event</span>
            </button>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-3xl border border-stone-200 p-6 bg-stone-50 animate-pulse space-y-3"
              >
                <div className="h-5 bg-stone-200 rounded w-1/2" />
                <div className="h-4 bg-stone-200 rounded w-3/4" />
                <div className="h-3 bg-stone-100 rounded w-2/3" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {events.map((ev) => {
              const hasDetails = Boolean(
                ev.is_updated ||
                  (ev.description && ev.description.trim()) ||
                  (ev.info && ev.info.trim()) ||
                  (ev.event_date && ev.event_date.trim())
              );

              return (
                <div
                  key={ev.id || ev.slug || ev.title}
                  className="rounded-3xl border border-stone-200 bg-stone-50/70 hover:bg-white hover:shadow-lg transition-all p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-lg sm:text-xl font-extrabold text-stone-900 font-display">
                          {lang === "kn" && ev.title_kn ? ev.title_kn : ev.title}
                        </h3>
                        {ev.event_date ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-kar-red mt-1">
                            <Calendar className="w-3.5 h-3.5" />
                            <span>{ev.event_date}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-700 bg-amber-100/80 px-2.5 py-0.5 rounded-full mt-1.5">
                            <Loader2 className="w-3 h-3 animate-spin" />
                            <span>{lang === "kn" ? "ಮಾಹಿತಿ ಇನ್ನೂ ಲೋಡ್ ಆಗುತ್ತಿದೆ" : "Info Still loading"}</span>
                          </span>
                        )}
                      </div>

                      {canManage && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(ev)}
                            className="p-2 rounded-xl bg-white border border-stone-200 hover:border-amber-400 text-stone-700 hover:text-kar-red transition-colors cursor-pointer"
                            title="Edit upcoming event"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {typeof ev.id === "number" && (
                            <button
                              type="button"
                              onClick={() => handleDelete(ev)}
                              className="p-2 rounded-xl bg-white border border-stone-200 hover:border-red-400 text-stone-500 hover:text-red-600 transition-colors cursor-pointer"
                              title="Delete upcoming event"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {hasDetails ? (
                      <div className="space-y-2 text-xs sm:text-sm text-stone-700">
                        {ev.description && (
                          <p className="leading-relaxed">
                            {lang === "kn" && ev.description.includes("Brewing a grand wave of Kannada pride")
                              ? "ಕನ್ನಡದ ಹೆಮ್ಮೆ, ಸಂಸ್ಕೃತಿ ಮತ್ತು ಸಂಭ್ರಮದ ಭವ್ಯ ಅಲೆ ಸಿದ್ಧವಾಗುತ್ತಿದೆ — ಶೀಘ್ರದಲ್ಲೇ ಲೋಡ್ ಆಗಲಿದೆ!"
                              : ev.description}
                          </p>
                        )}
                        {ev.info && (
                          <div className="p-3 rounded-xl bg-white border border-stone-200 text-xs text-stone-600 flex items-start gap-2">
                            <Info className="w-4 h-4 text-kar-red shrink-0 mt-0.5" />
                            <span>{ev.info}</span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="p-3.5 rounded-2xl bg-white border border-dashed border-stone-300 text-xs text-stone-500 flex items-center gap-2">
                        <Loader2 className="w-4 h-4 text-amber-500 animate-spin shrink-0" />
                        <span>
                          {lang === "kn"
                            ? "ಮಾಹಿತಿ ಇನ್ನೂ ಲೋಡ್ ಆಗುತ್ತಿದೆ — ವಿವರ ಮತ್ತು ದಿನಾಂಕವನ್ನು ಶೀಘ್ರದಲ್ಲೇ ನವೀಕರಿಸಲಾಗುವುದು."
                            : "Info Still loading — event description, info, and date will be updated soon."}
                        </span>
                      </div>
                    )}
                  </div>

                  {ev.external_link && (
                    <a
                      href={ev.external_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-stone-900 to-stone-800 hover:from-kar-red hover:to-red-600 text-white text-xs font-bold transition-all shadow-sm"
                    >
                      <span>
                        {lang === "kn"
                          ? `${ev.external_link.replace(/^https?:\/\//, "")} ಗೆ ಭೇಟಿ ನೀಡಿ`
                          : `Visit ${ev.external_link.replace(/^https?:\/\//, "")}`}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Admin / Superadmin / Developer Edit Modal */}
      {modalOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
            onClick={() => setModalOpen(false)}
          >
            <form
              onSubmit={handleSave}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-stone-900">
                  {editingEvent ? `Edit ${editingEvent.title}` : "Add Upcoming Event"}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-1.5 rounded-full hover:bg-stone-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-600 mb-1">Event Title</label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder="e.g., Navodaya-2027"
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-600 mb-1">Event Date</label>
                  <input
                    type="text"
                    value={form.event_date}
                    onChange={(e) => setForm((f) => ({ ...f, event_date: e.target.value }))}
                    placeholder="e.g., May 2027 or 2027-05-01"
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Enter event description..."
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">
                  Additional Info (Venue, Timings, Guidelines)
                </label>
                <textarea
                  rows={2}
                  value={form.info}
                  onChange={(e) => setForm((f) => ({ ...f, info: e.target.value }))}
                  placeholder="Enter additional event info..."
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">
                  Live Website Link (Optional)
                </label>
                <input
                  type="url"
                  value={form.external_link}
                  onChange={(e) => setForm((f) => ({ ...f, external_link: e.target.value }))}
                  placeholder="https://acharyahabba.com"
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-stone-100 text-stone-700 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-kar-red text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{saving ? "Saving..." : "Save Event"}</span>
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}
    </section>
  );
};
