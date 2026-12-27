import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { useModalAlert } from "../context/ModalAlertContext";
import { api } from "../services/api";
import { siteConfig } from "../config/siteConfig";
import { AnimatedCounter } from "../components/AnimatedCounter";
import {
  ShieldAlert,
  Users,
  UserCheck,
  Calendar,
  Download,
  Search,
  Filter,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  BarChart3,
  Clock,
  Eye,
  LogOut,
  FileSpreadsheet,
  FileText,
  RefreshCw,
  Sparkles,
  MapPin,
  Check,
  X,
  Compass,
  ChevronRight,
  ShieldCheck,
  UserX,
  Film,
  Share2,
  Heart,
  ExternalLink,
  History,
  Image as ImageIcon,
  Lock,
  Unlock,
  RotateCcw,
  CheckCheck,
  CheckSquare,
  Briefcase,
  UserPlus,
  Trophy,
  Scan,
  Copy,
  EyeOff,
  QrCode,
  KeyRound,
  Cpu,
  Bell,
  Flame,
  ArrowUp,
  ArrowDown,
  Upload
} from "lucide-react";
import { Instagram } from "../components/InstagramIcon";
import { festivalHighlights } from "../config/highlightsData";
import { EventImageUpload } from "../components/EventImageUpload";
import { MyProfileAttendance } from "../components/MyProfileAttendance";
import { CameraQRScanner } from "../components/CameraQRScanner";
import { RoleUpdatesBanner } from "../components/RoleUpdatesBanner";
import { AKV_DOMAINS } from "../config/institutesData";
import { DeveloperSuperAdminManager } from "../components/DeveloperSuperAdminManager";
import { DeveloperDiagnostics } from "../components/DeveloperDiagnostics";
import { DeveloperGoogleSheetsSync } from "../components/DeveloperGoogleSheetsSync";
import { AttendanceScanResultModal } from "../components/AttendanceScanResultModal";
import { EditAdminModal } from "../components/EditAdminModal";
import { EditVolunteerModal } from "../components/EditVolunteerModal";
import { VolunteerIDCardModal } from "../components/VolunteerIDCardModal";

export const SuperAdminDashboard = ({ onNavigateHome, isDeveloperMode = false }) => {
  const { user, logout, refreshUser } = useAuth();
  const { showError, showWarning, showSuccess, showInfo } = useModalAlert();
  const isDev = Boolean(
    isDeveloperMode ||
    user?.role === "DEVELOPER" ||
    user?.username?.toLowerCase() === "nanu"
  );
  const [activeSection, setActiveSection] = useState(isDev ? "superadmin-manager" : "overview");
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [editingVolunteer, setEditingVolunteer] = useState(null);
  // Sections: overview, admins, students, volunteers, attendance, exports, events, audit-logs, superadmin-manager, developer-health, google-sheets

  // 6 Authorized Superadmin Usernames lockdown
  const AUTHORIZED_SUPERADMINS = ["akvsadayt", "akvsapriya", "akvsaarjun", "akvsaculturals", "akvsatejas", "akvsarakshi"];
  const isAuthorizedSuperadmin = Boolean(
    isDev ||
    (user &&
      user.role === "SUPERADMIN" &&
      user.username &&
      AUTHORIZED_SUPERADMINS.includes(user.username.toLowerCase()))
  );

  // First-Time Setup State for Credentials 5 & 6 (Mr. Tejas K & Mrs. Rakshitha B. T)
  const isFirstTimeSetupRequired = Boolean(
    user?.first_time_setup_required && 
    user?.username?.toLowerCase() !== "akvsaculturals"
  );
  const [setupCompleted, setSetupCompleted] = useState(false);
  const [onboardingForm, setOnboardingForm] = useState({
    email: user?.email && !user?.email.includes("placeholder") ? user.email : "",
    auid: user?.auid && !user?.auid.startsWith("SA-") ? user.auid : (user?.faculty_id || ""),
    phone: user?.phone || "",
    department: user?.department || ""
  });
  const [onboardingSubmitting, setOnboardingSubmitting] = useState(false);
  const [onboardingError, setOnboardingError] = useState("");

  useEffect(() => {
    if (user) {
      setOnboardingForm(prev => ({
        email: prev.email || (user.email && !user.email.includes("placeholder") ? user.email : ""),
        auid: prev.auid || (user.auid && !user.auid.startsWith("SA-") ? user.auid : (user.faculty_id || "")),
        phone: prev.phone || user.phone || "",
        department: prev.department || user.department || ""
      }));
    }
  }, [user]);

  const handleCompleteFirstTimeSetup = async (e) => {
    e.preventDefault();
    setOnboardingError("");

    const emailClean = onboardingForm.email.trim().toLowerCase();
    const auidClean = onboardingForm.auid.trim().toUpperCase();

    if (!emailClean) {
      setOnboardingError("Official Acharya Institutional Email is required.");
      return;
    }
    if (!emailClean.endsWith("@acharya.ac.in")) {
      setOnboardingError("Email must end with @acharya.ac.in (Official Acharya Institutional Email ID).");
      return;
    }
    if (!auidClean) {
      setOnboardingError("AUID / Faculty ID is required.");
      return;
    }

    try {
      setOnboardingSubmitting(true);
      await api.superadminFirstTimeSetup({
        email: emailClean,
        auid: auidClean,
        faculty_id: auidClean,
        phone: onboardingForm.phone.trim() || undefined,
        department: onboardingForm.department.trim() || undefined
      });
      setSetupCompleted(true);
      showSuccess("Super Administrator profile verified successfully! Welcome to the portal.");
      if (refreshUser) {
        await refreshUser();
      }
    } catch (err) {
      setOnboardingError(err.message || "Failed to update profile details.");
    } finally {
      setOnboardingSubmitting(false);
    }
  };

  const [loading, setLoading] = useState(false);
  const [metrics, setMetrics] = useState(() => api.getCachedSuperAdminStats()?.metrics || null);
  const [myAccountData, setMyAccountData] = useState(null);
  const [myAccountLoading, setMyAccountLoading] = useState(false);
  const [myAccountError, setMyAccountError] = useState("");
  const [adminsList, setAdminsList] = useState(() => api.getCachedAdmins() || []);
  const [studentsData, setStudentsData] = useState(() => api.getCachedStudents() || { total: 0, students: [] });
  const [volunteersList, setVolunteersList] = useState(() => api.getCachedVolunteers() || []);
  const [attendanceData, setAttendanceData] = useState(() => api.getCachedSuperAdminAttendance() || { records: [], available_dates: [] });
  const [eventsList, setEventsList] = useState(() => api.getCachedEvents("all", false));
  const [festivalSchedule, setFestivalSchedule] = useState(() => api.getCachedFestivalSchedule()?.schedule || siteConfig.festival?.schedule || []);
  const [scheduleSaving, setScheduleSaving] = useState(false);
  const [scheduleLoading, setScheduleLoading] = useState(false);
  const [auditLogs, setAuditLogs] = useState(() => api.getCachedAuditLogs() || []);
  const [auditLogsLoading, setAuditLogsLoading] = useState(false);
  const [adminsLoading, setAdminsLoading] = useState(false);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [volunteersLoading, setVolunteersLoading] = useState(false);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [isMasterRefreshing, setIsMasterRefreshing] = useState(false);

  // Major Activities State (v2.1.0)
  const [activitiesList, setActivitiesList] = useState(() => api.getCachedActivities("all", false));
  const [activitiesLoading, setActivitiesLoading] = useState(false);
  const [activityModal, setActivityModal] = useState(null); // null, "new", "edit"
  const [currentActivity, setCurrentActivity] = useState({
    id: null,
    title: "",
    title_kn: "",
    activity_date: "",
    description: "",
    desc_kn: "",
    image_url: "",
    category: "Major Activity"
  });

  // Reels & Social Posts State (v2.1.0)
  const [reelsList, setReelsList] = useState(() => api.getCachedReels("all"));
  const [reelsLoading, setReelsLoading] = useState(false);
  const [reelModal, setReelModal] = useState(null); // null, "new", "edit"
  const [currentReel, setCurrentReel] = useState({
    id: null,
    type: "REEL",
    url: "",
    likes: 0,
    description: "",
    cover_image: "",
    views: "",
    comments: "",
    is_active: true
  });

  // Nuditaranga 2026 Festival Highlights State (Superadmin Managed)
  const [highlightsList, setHighlightsList] = useState(() => api.getCachedHighlights() || festivalHighlights);
  const [highlightsLoading, setHighlightsLoading] = useState(false);
  const [highlightsSaving, setHighlightsSaving] = useState(false);
  const [highlightModal, setHighlightModal] = useState(null); // null, "new", "edit"
  const [currentHighlight, setCurrentHighlight] = useState({
    id: null,
    category: "heritage",
    titleEn: "",
    titleKn: "",
    subtitleEn: "",
    subtitleKn: "",
    tagEn: "",
    tagKn: "",
    dateEn: "",
    dateKn: "",
    venueEn: "",
    venueKn: "",
    descEn: "",
    descKn: "",
    fullDescEn: "",
    fullDescKn: "",
    image: "",
    badgesEn: "",
    badgesKn: "",
    scheduleDay: "DAY 01",
    color: "from-red-600/90 to-amber-600/90"
  });
  const [importJsonModal, setImportJsonModal] = useState(false);
  const [importJsonText, setImportJsonText] = useState("");

  // Search & Filters
  const [studentSearch, setStudentSearch] = useState("");
  const [studentRoleFilter, setStudentRoleFilter] = useState("PARTICIPANT");
  const [attendanceDateFilter, setAttendanceDateFilter] = useState("");
  const [attendanceDeptFilter, setAttendanceDeptFilter] = useState("all");
  const [auditActionFilter, setAuditActionFilter] = useState("all");
  const [adminApprovalFilter, setAdminApprovalFilter] = useState("all"); // "all", "pending", "approved"
  const [idCardRecords, setIdCardRecords] = useState(() => api.getCachedSuperAdminIdCards()?.cards || []);
  const [idCardSearch, setIdCardSearch] = useState("");
  const [idCardsLoading, setIdCardsLoading] = useState(false);
  const [idCardDownloading, setIdCardDownloading] = useState("");
  const [registrationExportEvent, setRegistrationExportEvent] = useState("all");
  const [registrationExportLoading, setRegistrationExportLoading] = useState(false);
  const [reelContestExportLoading, setReelContestExportLoading] = useState(false);

  // Cultural Event Registrations State
  const [eventRegistrations, setEventRegistrations] = useState(() => api.getCachedRegistrations() || []);
  const [eventRegLoading, setEventRegLoading] = useState(false);
  const [eventRegSearch, setEventRegSearch] = useState("");
  const [eventRegFilter, setEventRegFilter] = useState("all");
  const [registrationEditor, setRegistrationEditor] = useState(null);
  const [registrationSaving, setRegistrationSaving] = useState(false);
  const [selectedGroupRegistration, setSelectedGroupRegistration] = useState(null);

  // Volunteer Details & Password Modal State (v2.3.8)
  const [selectedVolunteer, setSelectedVolunteer] = useState(null);
  const [showVolunteerPassword, setShowVolunteerPassword] = useState(false);
  const [copiedVolunteerPassword, setCopiedVolunteerPassword] = useState(false);
  const [editingVolunteerPassword, setEditingVolunteerPassword] = useState(false);
  const [newVolunteerPasswordInput, setNewVolunteerPasswordInput] = useState("");
  const [passwordUpdating, setPasswordUpdating] = useState(false);
  const [passwordSuccessMsg, setPasswordSuccessMsg] = useState("");

  // Admin Details & Password Modal State (v2.3.9)
  const [selectedAdmin, setSelectedAdmin] = useState(null);
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [copiedAdminPassword, setCopiedAdminPassword] = useState(false);
  const [editingAdminPassword, setEditingAdminPassword] = useState(false);
  const [newAdminPasswordInput, setNewAdminPasswordInput] = useState("");

  // Volunteer Attendance QR Scanner State (v2.3.8)
  const [showSuperAdminVolunteerScanner, setShowSuperAdminVolunteerScanner] = useState(false);
  const [superAdminScannedVolunteer, setSuperAdminScannedVolunteer] = useState(null);
  const [superAdminScannerFeedback, setSuperAdminScannerFeedback] = useState("");

  // Attendance Cutoff Rule: 05/11/2026
  const ATTENDANCE_CUTOFF_DATE = "2026-11-05";
  const todayIstStr = api.getTodayIstDate ? api.getTodayIstDate() : new Date().toISOString().slice(0, 10);

  // Official Multi-Day Attendance State (v2.1.2)
  const [attendanceConfigDates, setAttendanceConfigDates] = useState(() => {
    const cached = api.getCachedAttendanceConfigDates();
    return cached?.dates || [];
  });
  const [selectedOfficialDate, setSelectedOfficialDate] = useState(() => {
    const todayIst = api.getTodayIstDate ? api.getTodayIstDate() : new Date().toISOString().slice(0, 10);
    const cached = api.getCachedAttendanceConfigDates();
    if (cached?.dates && cached.dates.length > 0) {
      const todayItem = cached.dates.find(d => d.date === todayIst || d.is_today);
      if (todayItem) return todayItem.date;
      if (cached.current_date === todayIst) return cached.current_date;
    }
    return todayIst;
  });

  const isAttendanceCutoffPassed = Boolean(
    todayIstStr > ATTENDANCE_CUTOFF_DATE || 
    (selectedOfficialDate && selectedOfficialDate > ATTENDANCE_CUTOFF_DATE)
  );

  const [officialAttendanceRoster, setOfficialAttendanceRoster] = useState(() => api.getCachedAttendance()?.participants || []);
  const [officialAttendanceSession, setOfficialAttendanceSession] = useState({
    is_submitted: false,
    submitted_at: null,
    submitted_by: null,
    is_unlocked: false
  });
  const [officialAttendanceSummary, setOfficialAttendanceSummary] = useState({
    total_participants: 0,
    checked_in: 0,
    completed: 0,
    not_marked: 0,
    is_submitted: false
  });
  const [attendanceSearchQuery, setAttendanceSearchQuery] = useState("");
  const [attendanceAkvDeptFilter, setAttendanceAkvDeptFilter] = useState("all");
  const [attendanceStatusFilter, setAttendanceStatusFilter] = useState("all");
  const [attendanceAuditLogs, setAttendanceAuditLogs] = useState([]);
  const [activeAuditTab, setActiveAuditTab] = useState("attendance"); // "attendance" or "security"
  const [editRecordModal, setEditRecordModal] = useState(null);
  const [unlockModal, setUnlockModal] = useState(null);
  const [resetModal, setResetModal] = useState(null);
  const [attendanceActionLoading, setAttendanceActionLoading] = useState(false);
  const [attendanceMarkingIds, setAttendanceMarkingIds] = useState([]);
  const [officialExportLoading, setOfficialExportLoading] = useState(false);
  const [csvExportLoading, setCsvExportLoading] = useState(false);

  // Google Sheets Live Sync State (v2.3.26)
  const [googleSheetsConfig, setGoogleSheetsConfig] = useState(null);
  const [googleSheetsLoading, setGoogleSheetsLoading] = useState(false);
  const [googleSheetsSyncing, setGoogleSheetsSyncing] = useState(false);
  const [googleSheetsWebhookInput, setGoogleSheetsWebhookInput] = useState("");
  const [showAppsScriptModal, setShowAppsScriptModal] = useState(false);
  const [appsScriptCode, setAppsScriptCode] = useState("");
  const [appsScriptLoading, setAppsScriptLoading] = useState(false);
  const [showPayloadModal, setShowPayloadModal] = useState(false);
  const [syncPayloadData, setSyncPayloadData] = useState(null);
  const [superAdminScanResultData, setSuperAdminScanResultData] = useState(null);
  const [showSuperAdminScanResultModal, setShowSuperAdminScanResultModal] = useState(false);
  const [superAdminScanProcessing, setSuperAdminScanProcessing] = useState(false);
  const [superAdminScanCheckOutLoading, setSuperAdminScanCheckOutLoading] = useState(false);
  const [showSuperAdminManualModal, setShowSuperAdminManualModal] = useState(false);
  const [superAdminManualSearch, setSuperAdminManualSearch] = useState("");
  const superAdminScanInProgressRef = useRef(false);
  const superAdminLastScanTimeRef = useRef(0);

  // QR Scan Handler for Volunteers in Superadmin Attendance
  const handleSuperAdminScanVolunteerQR = async (decodedText) => {
    const now = Date.now();
    if (!decodedText || superAdminScanInProgressRef.current || (now - superAdminLastScanTimeRef.current < 2500)) {
      return;
    }
    superAdminScanInProgressRef.current = true;
    superAdminLastScanTimeRef.current = now;
    setSuperAdminScanProcessing(true);

    // Immediately close camera scanner modal so video feed is stopped instantly
    setShowSuperAdminVolunteerScanner(false);
    setSuperAdminScannedVolunteer(null);
    setSuperAdminScannerFeedback("");

    try {
      const res = await api.scanAttendanceQR(decodedText, selectedOfficialDate);
      setSuperAdminScanResultData(res);
      setShowSuperAdminScanResultModal(true);

      if (res.volunteer && res.record) {
        setOfficialAttendanceRoster(prev => {
          const exists = prev.some(p => p.user_id === res.volunteer.user_id);
          if (exists) {
            return prev.map(p => {
              if (p.user_id === res.volunteer.user_id) {
                return {
                  ...p,
                  status: res.record.status,
                  check_in_time: res.record.check_in_time || p.check_in_time,
                  check_out_time: res.record.check_out_time || p.check_out_time,
                  record_id: res.record.id || p.record_id,
                  check_out_available: res.action === "READY_FOR_CHECK_OUT",
                  lock_remaining_minutes: res.lock_remaining_minutes || 0
                };
              }
              return p;
            });
          } else {
            return [{
              id: res.record.id,
              record_id: res.record.id,
              user_id: res.volunteer.user_id,
              reg_id: res.volunteer.registration_id,
              name: res.volunteer.name,
              auid: res.volunteer.auid,
              department: res.volunteer.department,
              akv_dept: res.volunteer.domain,
              volunteer_domain: res.volunteer.domain,
              check_in_time: res.record.check_in_time,
              check_out_time: res.record.check_out_time,
              status: res.record.status,
              check_out_available: false,
              lock_remaining_minutes: res.lock_remaining_minutes || 0
            }, ...prev];
          }
        });

        if (res.action === "CHECK_IN") {
          setOfficialAttendanceSummary(prev => ({
            ...prev,
            checked_in: prev.checked_in + 1,
            not_marked: Math.max(0, prev.not_marked - 1)
          }));
        } else if (res.action === "CHECK_OUT") {
          setOfficialAttendanceSummary(prev => ({
            ...prev,
            checked_in: Math.max(0, prev.checked_in - 1),
            completed: prev.completed + 1
          }));
        }
      }
    } catch (err) {
      setSuperAdminScanResultData({
        success: false,
        action: "ERROR",
        message: err.message || "Failed to mark attendance for volunteer.",
        detail: err.message || "Volunteer scan error.",
        volunteer: null
      });
      setShowSuperAdminScanResultModal(true);
    } finally {
      setTimeout(() => {
        superAdminScanInProgressRef.current = false;
        setSuperAdminScanProcessing(false);
      }, 1500);
    }
  };

  const handleSuperAdminConfirmScanCheckOut = async (participantUserId) => {
    if (!participantUserId || superAdminScanCheckOutLoading) return;
    setSuperAdminScanCheckOutLoading(true);
    try {
      const res = await api.markAttendanceCheckOut(participantUserId, selectedOfficialDate);
      setOfficialAttendanceRoster(prev => prev.map(p => {
        if (p.user_id === participantUserId) {
          return {
            ...p,
            status: "COMPLETED",
            check_out_time: res.record?.check_out_time || p.check_out_time,
            can_mark: false,
            check_out_available: false,
            lock_remaining_minutes: 0
          };
        }
        return p;
      }));
      setOfficialAttendanceSummary(prev => ({
        ...prev,
        checked_in: Math.max(0, prev.checked_in - 1),
        completed: prev.completed + 1
      }));
      setSuperAdminScanResultData({
        success: true,
        action: "CHECK_OUT",
        status: "COMPLETED",
        message: "Checkout successful and attendance is submitted for today",
        volunteer: res.volunteer || superAdminScanResultData?.volunteer,
        record: res.record,
        check_in_time: res.check_in_time || superAdminScanResultData?.check_in_time,
        check_out_time: res.check_out_time || res.record?.check_out_time,
        duration_hours: res.duration_hours || superAdminScanResultData?.duration_hours,
        date: selectedOfficialDate
      });
      notify("success", res.message || "Checkout successful and attendance is submitted for today");
    } catch (err) {
      notify("error", err.message || "Failed to confirm check-out.");
    } finally {
      setSuperAdminScanCheckOutLoading(false);
    }
  };

  const loadFestivalSchedule = async (forceFresh = false) => {
    try {
      setScheduleLoading(true);
      const data = await api.getFestivalSchedule(forceFresh);
      setFestivalSchedule(data.schedule || []);
    } catch (err) {
      notify("error", err.message || "Unable to load Karunada Vaibhava schedule.");
    } finally {
      setScheduleLoading(false);
    }
  };

  const saveFestivalSchedule = async () => {
    setScheduleSaving(true);
    try {
      const data = await api.updateFestivalSchedule(festivalSchedule);
      setFestivalSchedule(data.schedule || []);
      notify("success", "Karunada Vaibhava schedule updated.");
    } catch (err) {
      notify("error", err.message || "Unable to update Karunada Vaibhava schedule.");
    } finally {
      setScheduleSaving(false);
    }
  };

  // Highlights Management Handlers (Superadmin Client-Side Managed)
  const loadHighlights = async (forceFresh = false) => {
    try {
      setHighlightsLoading(true);
      const data = await api.getHighlights(forceFresh);
      setHighlightsList(data.highlights || []);
    } catch (err) {
      notify("error", err.message || "Unable to load festival highlights.");
    } finally {
      setHighlightsLoading(false);
    }
  };

  const handleSaveHighlight = async (e) => {
    e.preventDefault();
    if (!currentHighlight.titleEn?.trim() || !currentHighlight.descEn?.trim()) {
      notify("error", "Please provide English Title and Description.");
      return;
    }
    if (!currentHighlight.image?.trim()) {
      notify("error", "Please upload or specify a banner image for the highlight.");
      return;
    }

    try {
      setHighlightsSaving(true);
      const parseBadges = (val) => {
        if (Array.isArray(val)) return val;
        if (typeof val === "string") {
          return val.split(",").map((s) => s.trim()).filter(Boolean);
        }
        return [];
      };

      const titleEn = currentHighlight.titleEn.trim();
      const titleKn = currentHighlight.titleKn?.trim() || titleEn;
      const descEn = currentHighlight.descEn.trim();
      const descKn = currentHighlight.descKn?.trim() || descEn;

      const highlightToSave = {
        id: currentHighlight.id || `highlight-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        category: currentHighlight.category || "heritage",
        titleEn,
        titleKn,
        subtitleEn: (currentHighlight.subtitleEn || "").trim(),
        subtitleKn: (currentHighlight.subtitleKn || "").trim(),
        tagEn: (currentHighlight.tagEn || "").trim() || "Attraction",
        tagKn: (currentHighlight.tagKn || "").trim() || "ವಿಶೇಷ ಆಕರ್ಷಣೆ",
        dateEn: (currentHighlight.dateEn || "").trim(),
        dateKn: (currentHighlight.dateKn || "").trim(),
        venueEn: (currentHighlight.venueEn || "").trim(),
        venueKn: (currentHighlight.venueKn || "").trim(),
        descEn,
        descKn,
        fullDescEn: (currentHighlight.fullDescEn || "").trim() || descEn,
        fullDescKn: (currentHighlight.fullDescKn || "").trim() || descKn,
        image: currentHighlight.image.trim(),
        badgesEn: parseBadges(currentHighlight.badgesEn),
        badgesKn: parseBadges(currentHighlight.badgesKn),
        scheduleDay: currentHighlight.scheduleDay || "ALL DAYS",
        color: currentHighlight.color || "from-red-600/90 to-amber-600/90"
      };

      let updatedList;
      if (highlightModal === "new") {
        updatedList = [highlightToSave, ...highlightsList];
        notify("success", `New Highlight '${titleEn}' added!`);
      } else {
        updatedList = highlightsList.map((item) =>
          item.id === currentHighlight.id ? highlightToSave : item
        );
        notify("success", `Highlight '${titleEn}' updated!`);
      }

      await api.updateHighlights(updatedList);
      setHighlightsList(updatedList);
      setHighlightModal(null);
    } catch (err) {
      notify("error", err.message || "Failed to save festival highlight.");
    } finally {
      setHighlightsSaving(false);
    }
  };

  const handleDeleteHighlight = async (id, title) => {
    if (!window.confirm(`Permanently remove highlight '${title}'?`)) return;
    try {
      const updatedList = highlightsList.filter((item) => item.id !== id);
      await api.updateHighlights(updatedList);
      setHighlightsList(updatedList);
      notify("success", `Highlight '${title}' deleted.`);
    } catch (err) {
      notify("error", err.message || "Failed to delete highlight.");
    }
  };

  const handleMoveHighlight = async (index, direction) => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= highlightsList.length) return;
    const newList = [...highlightsList];
    const temp = newList[index];
    newList[index] = newList[targetIndex];
    newList[targetIndex] = temp;
    try {
      await api.updateHighlights(newList);
      setHighlightsList(newList);
      notify("success", "Highlight order updated.");
    } catch (err) {
      notify("error", "Failed to update highlight order.");
    }
  };

  const handleResetHighlights = async () => {
    if (!window.confirm("Reset all festival highlights? This will clear all highlights and reset the catalog to empty.")) return;
    try {
      setHighlightsSaving(true);
      const res = await api.resetHighlightsToDefault();
      setHighlightsList(res.highlights || []);
      notify("success", "Festival highlights cleared.");
    } catch (err) {
      notify("error", err.message || "Failed to reset highlights.");
    } finally {
      setHighlightsSaving(false);
    }
  };

  const handleExportHighlights = () => {
    try {
      const json = JSON.stringify(highlightsList, null, 2);
      navigator.clipboard?.writeText(json);
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `nuditaranga_highlights_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      notify("success", "Highlights exported! JSON copied to clipboard and downloaded.");
    } catch (err) {
      notify("error", "Could not export highlights: " + err.message);
    }
  };

  const handleApplyImportJson = async () => {
    try {
      const parsed = JSON.parse(importJsonText);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        notify("error", "Imported JSON must be a non-empty array of highlights.");
        return;
      }
      await api.updateHighlights(parsed);
      setHighlightsList(parsed);
      setImportJsonModal(false);
      setImportJsonText("");
      notify("success", `Successfully imported ${parsed.length} highlights!`);
    } catch (err) {
      notify("error", "Invalid JSON format: " + err.message);
    }
  };

  // Dedicated Working Committee Attendance State
  const [wcAttendanceRoster, setWcAttendanceRoster] = useState([]);
  const [wcAttendanceSession, setWcAttendanceSession] = useState({
    is_submitted: false,
    submitted_at: null,
    submitted_by: null
  });
  const [wcAttendanceSummary, setWcAttendanceSummary] = useState({
    total_members: 0,
    checked_in: 0,
    completed: 0,
    not_marked: 0,
    is_submitted: false
  });
  const [wcCombinedStats, setWcCombinedStats] = useState({
    working_committee: { total_members: 0, checked_in: 0, completed: 0, not_marked: 0, is_submitted: false, submitted_label: "NO" },
    department_members: { total_members: 0, checked_in: 0, completed: 0, not_marked: 0 },
    combined: { total_members: 0, checked_in: 0, completed: 0, not_marked: 0 }
  });
  const [wcSearchQuery, setWcSearchQuery] = useState("");
  const [wcRoleFilter, setWcRoleFilter] = useState("all");
  const [wcStatusFilter, setWcStatusFilter] = useState("all");
  const [wcActionLoading, setWcActionLoading] = useState(false);
  const [wcExportLoading, setWcExportLoading] = useState(false);
  const [wcEditRecordModal, setWcEditRecordModal] = useState(null);
  const [wcUnlockModal, setWcUnlockModal] = useState(null);
  const [wcResetModal, setWcResetModal] = useState(null);
  const [wcAddMemberModal, setWcAddMemberModal] = useState(false);
  const [wcAddMemberData, setWcAddMemberData] = useState({
    user_id: "",
    name: "",
    phone: "",
    auid: "",
    institute: "Acharya Institute of Technology",
    department: "",
    working_committee_role: "Coordinator",
    registration_id: ""
  });

  // Modals & Edit States
  const [volunteerCardPreview, setVolunteerCardPreview] = useState(null);
  const [editStudent, setEditStudent] = useState(null);
  const [editAttendance, setEditAttendance] = useState(null);
  const [markAttendanceModal, setMarkAttendanceModal] = useState(false);
  const [markData, setMarkData] = useState({ volunteer_user_id: "", date: new Date().toISOString().split("T")[0], status: "PRESENT", notes: "" });
  const [eventModal, setEventModal] = useState(null); // null, "new", or "edit"
  const [editEvent, setEditEvent] = useState(null);
  const [isSavingEvent, setIsSavingEvent] = useState(false);
  const [newEvent, setNewEvent] = useState({
    title_en: "",
    title_kn: "",
    category: "cultural",
    category_kn: "ಸಾಂಸ್ಕೃತಿಕ",
    description_en: "",
    description_kn: "",
    venue: "Main Auditorium, Acharya IT",
    venue_kn: "ಮುಖ್ಯ ಸಭಾಂಗಣ, ಆಚಾರ್ಯ ಐ.ಟಿ",
    event_date: "November 01, 2026",
    event_time: "10:00 AM - 01:00 PM",
    reporting_time: "09:30 AM",
    max_slots: 50,
    format: "solo",
    is_team: false,
    min_team_size: 1,
    max_team_size: 1,
    rules_en: "1. Respect all event time limits.\n2. Judge decisions are final.",
    rules_kn: "೧. ಸಮಯ ಮಿತಿಯನ್ನು ಪಾಲಿಸಬೇಕು.\n೨. ತೀರ್ಪುಗಾರರ ತೀರ್ಮಾನವೇ ಅಂತಿಮ."
  });

  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const notify = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback({ type: "", text: "" }), 5000);
    if (type === "error") {
      showError(text, "Error / ತೊಂದರೆ");
    } else if (type === "warning") {
      showWarning(text, "Attention / ಎಚ್ಚರಿಕೆ");
    } else if (type === "info") {
      showInfo(text, "Information / ಮಾಹಿತಿ");
    }
  };

  const [broadcastLoading, setBroadcastLoading] = useState(false);
  const [resetEditsLoading, setResetEditsLoading] = useState(false);

  const handleBroadcastReopenNotice = async (roleFilter = "ALL") => {
    if (!window.confirm("Broadcast email notification to all registered users that the profile edit window has been reopened till October 10, 2026, 11:59 PM IST?")) {
      return;
    }
    try {
      setBroadcastLoading(true);
      const res = await api.broadcastProfileEditReopened(roleFilter);
      notify("success", res.message || "Broadcast notification successfully dispatched to registered users!");
    } catch (err) {
      notify("error", err.message || "Failed to dispatch broadcast notification.");
    } finally {
      setBroadcastLoading(false);
    }
  };

  const handleResetAllProfileEdits = async () => {
    if (!window.confirm("Unlock and reset profile edit locks for all users? This will allow every user to update their details again.")) {
      return;
    }
    try {
      setResetEditsLoading(true);
      const res = await api.resetAllProfileEdits();
      notify("success", res.message || "Profile edit locks successfully reset!");
      loadStats(true);
      loadStudents(true);
      loadVolunteers(true);
    } catch (err) {
      notify("error", err.message || "Failed to reset profile edit locks.");
    } finally {
      setResetEditsLoading(false);
    }
  };

  // Load section-specific data
  const loadStats = async (forceFresh = false) => {
    try {
      const res = await api.getSuperAdminStats(forceFresh);
      if (res.success) setMetrics(res.metrics);
    } catch (e) {
      console.error(e);
    }
  };

  const loadAdmins = async (forceFresh = false) => {
    try {
      if (!adminsList.length || forceFresh) setAdminsLoading(true);
      const data = await api.listAdmins(forceFresh);
      setAdminsList(data);
    } catch (e) {
      console.error(e);
    } finally {
      setAdminsLoading(false);
    }
  };

  const loadStudents = async (forceFresh = false) => {
    try {
      if (!studentsData.students?.length || forceFresh) setStudentsLoading(true);
      const data = await api.listStudents({
        search: studentSearch,
        role: studentRoleFilter
      }, forceFresh);
      setStudentsData(data);
    } catch (e) {
      console.error(e);
    } finally {
      setStudentsLoading(false);
    }
  };

  const loadVolunteers = async (forceFresh = false) => {
    try {
      if (!volunteersList.length || forceFresh) setVolunteersLoading(true);
      const data = await api.listAllVolunteers(forceFresh);
      setVolunteersList(data);
    } catch (e) {
      console.error(e);
    } finally {
      setVolunteersLoading(false);
    }
  };

  const loadIdCards = async (search = idCardSearch, forceFresh = false) => {
    try {
      if (!idCardRecords.length || forceFresh) setIdCardsLoading(true);
      const data = await api.getSuperAdminIdCards(search, forceFresh);
      setIdCardRecords(data.cards || []);
    } catch (err) {
      notify("error", err.message || "Failed to load ID cards.");
    } finally {
      setIdCardsLoading(false);
    }
  };

  const loadOfficialAttendance = async (dateOverride = null, forceFresh = false) => {
    try {
      if (!officialAttendanceRoster.length || forceFresh) setAttendanceActionLoading(true);
      let activeDate = dateOverride || selectedOfficialDate;
      const datesRes = await api.getAttendanceConfigDates(forceFresh).catch(() => null);
      if (datesRes && datesRes.dates) {
        setAttendanceConfigDates(datesRes.dates);
        const todayIst = api.getTodayIstDate ? api.getTodayIstDate() : (datesRes.current_date || "");
        const todayItem = datesRes.dates.find(d => d.date === todayIst || d.is_today);
        const defaultDate = todayItem ? todayItem.date : (datesRes.current_date || datesRes.dates[0]?.date || "");
        if (!activeDate || !datesRes.dates.some(d => d.date === activeDate)) {
          activeDate = defaultDate;
          setSelectedOfficialDate(defaultDate);
        }
      }
      if (!activeDate) return;

      const res = await api.getAttendance({
        date: activeDate,
        search: attendanceSearchQuery,
        department: attendanceDeptFilter !== "all" ? attendanceDeptFilter : "",
        akv_dept: attendanceAkvDeptFilter !== "all" ? attendanceAkvDeptFilter : "",
        status_filter: attendanceStatusFilter !== "all" ? attendanceStatusFilter : ""
      }, forceFresh);

      if (res && res.success) {
        setOfficialAttendanceRoster(res.participants || []);
        setOfficialAttendanceSession(res.session || {
          is_submitted: false,
          submitted_at: null,
          submitted_by: null,
          is_unlocked: false
        });
        setOfficialAttendanceSummary(res.summary || {
          total_participants: res.participants?.length || 0,
          checked_in: 0,
          completed: 0,
          not_marked: 0,
          is_submitted: false
        });
      }
    } catch (err) {
      console.error("Superadmin attendance loading error:", err);
    } finally {
      setAttendanceActionLoading(false);
    }
  };

  const loadAttendance = async (dateOverride = null, forceFresh = false) => {
    loadOfficialAttendance(dateOverride, forceFresh);
    try {
      const data = await api.getSuperAdminAttendance({
        date: attendanceDateFilter || "all",
        department: attendanceDeptFilter !== "all" ? attendanceDeptFilter : ""
      }, forceFresh);
      setAttendanceData(data);
    } catch (e) {
      console.error(e);
    }
  };

  const loadWcAttendance = async (dateOverride = null, forceFresh = false) => {
    try {
      setWcActionLoading(true);
      let activeDate = dateOverride || selectedOfficialDate;
      const datesRes = await api.getAttendanceConfigDates(forceFresh).catch(() => null);
      if (datesRes && datesRes.dates) {
        setAttendanceConfigDates(datesRes.dates);
        const todayIst = api.getTodayIstDate ? api.getTodayIstDate() : (datesRes.current_date || "");
        const todayItem = datesRes.dates.find(d => d.date === todayIst || d.is_today);
        const defaultDate = todayItem ? todayItem.date : (datesRes.current_date || datesRes.dates[0]?.date || "");
        if (!activeDate || !datesRes.dates.some(d => d.date === activeDate)) {
          activeDate = defaultDate;
          setSelectedOfficialDate(defaultDate);
        }
      }
      if (!activeDate) return;

      const [wcRes, statsRes] = await Promise.all([
        api.getWorkingCommitteeAttendance({
          date: activeDate,
          search: wcSearchQuery,
          role_filter: wcRoleFilter !== "all" ? wcRoleFilter : "",
          status_filter: wcStatusFilter !== "all" ? wcStatusFilter : ""
        }, forceFresh).catch(err => {
          console.error("WC attendance fetch error:", err);
          return null;
        }),
        api.getWorkingCommitteeStats(activeDate, forceFresh).catch(() => null)
      ]);

      if (wcRes && wcRes.success) {
        setWcAttendanceRoster(wcRes.members || []);
        setWcAttendanceSession(wcRes.session || {
          is_submitted: false,
          submitted_at: null,
          submitted_by: null
        });
        setWcAttendanceSummary(wcRes.summary || {
          total_members: wcRes.members?.length || 0,
          checked_in: 0,
          completed: 0,
          not_marked: 0,
          is_submitted: false
        });
      }

      if (statsRes && statsRes.success) {
        setWcCombinedStats(statsRes);
      }
    } catch (err) {
      console.error("Working Committee attendance loading error:", err);
    } finally {
      setWcActionLoading(false);
    }
  };

  const loadEvents = async (forceFresh = false) => {
    try {
      if (!eventsList.length || forceFresh) setEventsLoading(true);
      const data = await api.getEvents("all", false, forceFresh);
      setEventsList(data);
    } catch (e) {
      console.error(e);
    } finally {
      setEventsLoading(false);
    }
  };

  const loadAuditLogs = async (forceFresh = false) => {
    try {
      if (!auditLogs.length || forceFresh) setAuditLogsLoading(true);
      const [generalLogs, attendanceAuditRes, wcAuditRes] = await Promise.all([
        api.getAuditLogs({ action: auditActionFilter !== "all" ? auditActionFilter : "" }, forceFresh).catch(() => []),
        api.getAttendanceAudit({}, forceFresh).catch(() => ({ audit_logs: [] })),
        api.getWorkingCommitteeAudit({}, forceFresh).catch(() => ({ audit_logs: [] }))
      ]);
      setAuditLogs(generalLogs || []);
      setAttendanceAuditLogs([
        ...(attendanceAuditRes?.audit_logs || []),
        ...(wcAuditRes?.audit_logs || [])
      ].sort((a, b) => String(b.modified_at_ist || "").localeCompare(String(a.modified_at_ist || ""))));
    } catch (e) {
      console.error(e);
    } finally {
      setAuditLogsLoading(false);
    }
  };

  const loadActivities = async (forceFresh = false) => {
    try {
      if (!activitiesList.length || forceFresh) setActivitiesLoading(true);
      const data = await api.getActivities("all", false, forceFresh);
      setActivitiesList(data || []);
    } catch (e) {
      console.error("Error loading activities:", e);
    } finally {
      setActivitiesLoading(false);
    }
  };

  const loadReels = async (forceFresh = false) => {
    try {
      if (!reelsList.length || forceFresh) setReelsLoading(true);
      const data = await api.getReels("all", forceFresh);
      setReelsList(data || []);
    } catch (e) {
      console.error("Error loading reels:", e);
    } finally {
      setReelsLoading(false);
    }
  };

  const loadEventRegistrations = async (forceFresh = false) => {
    try {
      if (!eventRegistrations.length || forceFresh) setEventRegLoading(true);
      const params = {};
      if (eventRegFilter && eventRegFilter !== "all") params.event_id = eventRegFilter;
      if (eventRegSearch) params.search = eventRegSearch;
      const data = await api.listRegistrations(params, forceFresh);
      setEventRegistrations(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error("Error loading event registrations:", e);
    } finally {
      setEventRegLoading(false);
    }
  };

  const openRegistrationEditor = (registration = null) => {
    let teamMembers = [];
    if (registration?.team_members) {
      try { teamMembers = typeof registration.team_members === "string" ? JSON.parse(registration.team_members) : registration.team_members; } catch { teamMembers = []; }
    }
    setRegistrationEditor({
      id: registration?.id || null,
      registration_id: registration?.registration_id || "",
      event_id: registration?.event_id || eventsList[0]?.id || "",
      full_name: registration?.full_name || "",
      auid: registration?.auid || "",
      usn: registration?.usn || "",
      institute: registration?.institute || "Acharya Institute of Technology",
      department: registration?.department || "",
      semester: registration?.semester || 1,
      section: registration?.section || "A",
      email: registration?.email || "",
      phone: registration?.phone || "",
      gender: registration?.gender || "Other",
      is_team: Boolean(registration?.is_team),
      team_name: registration?.team_name || "",
      team_members_json: JSON.stringify(Array.isArray(teamMembers) ? teamMembers : [], null, 2),
      instagram_username: registration?.instagram_username || "",
      instagram_profile_link: registration?.instagram_profile_link || "",
      status: registration?.status || "Registered"
    });
  };

  const handleSaveEventRegistration = async (e) => {
    e.preventDefault();
    if (!registrationEditor) return;
    setRegistrationSaving(true);
    try {
      const teamMembers = registrationEditor.team_members_json.trim() ? JSON.parse(registrationEditor.team_members_json) : [];
      if (!Array.isArray(teamMembers)) throw new Error("Team members must be a JSON array.");
      const payload = {
        event_id: registrationEditor.event_id,
        full_name: registrationEditor.full_name.trim(),
        auid: registrationEditor.auid.trim().toUpperCase(),
        usn: registrationEditor.usn.trim().toUpperCase() || registrationEditor.auid.trim().toUpperCase(),
        institute: registrationEditor.institute.trim(),
        department: registrationEditor.department.trim(),
        semester: Number(registrationEditor.semester),
        section: registrationEditor.section.trim().toUpperCase() || "A",
        email: registrationEditor.email.trim().toLowerCase(),
        phone: registrationEditor.phone.trim(),
        gender: registrationEditor.gender,
        is_team: Boolean(registrationEditor.is_team),
        team_name: registrationEditor.team_name.trim() || null,
        team_members: registrationEditor.is_team ? teamMembers : [],
        instagram_username: registrationEditor.instagram_username?.trim() || null,
        instagram_profile_link: registrationEditor.instagram_profile_link?.trim() || null
      };
      if (registrationEditor.id) {
        payload.status = registrationEditor.status;
        await api.updateSuperAdminRegistration(registrationEditor.id, payload);
      } else {
        await api.createSuperAdminRegistration(payload);
      }
      notify("success", registrationEditor.id ? "Event registration updated." : "Event registration added.");
      setRegistrationEditor(null);
      await loadEventRegistrations(true);
      await loadEvents(true);
    } catch (err) {
      notify("error", err.message || "Failed to save event registration.");
    } finally {
      setRegistrationSaving(false);
    }
  };

  const handleDeleteEventRegistration = async (registration) => {
    if (!window.confirm(`Delete registration ${registration.registration_id} for ${registration.full_name}? This cannot be undone.`)) return;
    try {
      await api.deleteSuperAdminRegistration(registration.id);
      notify("success", `Registration ${registration.registration_id} deleted.`);
      await loadEventRegistrations(true);
      await loadEvents(true);
    } catch (err) {
      notify("error", err.message || "Failed to delete event registration.");
    }
  };

  const handleDeleteEvent = async (ev) => {
    if (!ev || !ev.id) return;
    const eventTitle = ev.title_en || ev.id;
    if (!window.confirm(`Are you sure you want to delete '${eventTitle}' (${ev.id})?\n\nThis will permanently remove the event and all associated participant registrations. This action cannot be undone.`)) {
      return;
    }
    try {
      setEventsList(prev => prev.filter(item => item.id !== ev.id));
      if (eventModal === "edit") {
        setEventModal(null);
        setEditEvent(null);
      }
      await api.deleteEvent(ev.id);
      notify("success", `Event '${eventTitle}' (${ev.id}) deleted permanently.`);
      await Promise.all([
        loadEvents(true),
        loadEventRegistrations(true).catch(() => {})
      ]);
    } catch (err) {
      notify("error", err.message || "Failed to delete event");
      await loadEvents(true);
    }
  };

  const loadMyAccount = async (forceFresh = false) => {
    setMyAccountLoading(true);
    setMyAccountError("");
    try {
      const data = await api.getStudentDashboard(forceFresh);
      setMyAccountData(data);
    } catch (err) {
      setMyAccountError(err.message || "Could not load your profile and attendance.");
    } finally {
      setMyAccountLoading(false);
    }
  };

  // Master refresh depending on active section
  const refreshCurrentSection = async (forceFresh = false) => {
    if (forceFresh) setIsMasterRefreshing(true);
    try {
      if (activeSection === "overview") await loadStats(forceFresh);
      else if (activeSection === "my-account") await loadMyAccount(forceFresh);
      else if (activeSection === "admins") { await Promise.all([loadStats(forceFresh), loadAdmins(forceFresh)]); }
      else if (activeSection === "activities") await loadActivities(forceFresh);
      else if (activeSection === "reels") await loadReels(forceFresh);
      else if (activeSection === "students") await loadStudents(forceFresh);
      else if (activeSection === "event-registrations") { await Promise.all([loadEvents(forceFresh), loadEventRegistrations(forceFresh)]); }
      else if (activeSection === "volunteers") await loadVolunteers(forceFresh);
      else if (activeSection === "attendance") await loadAttendance(null, forceFresh);
      else if (activeSection === "working-committee") await loadWcAttendance(null, forceFresh);
      else if (activeSection === "events" || activeSection === "exports" || activeSection === "google-sheets") await Promise.all([loadEvents(forceFresh), loadGoogleSheetsConfig()]);
      else if (activeSection === "id-cards") await loadIdCards(idCardSearch, forceFresh);
      else if (activeSection === "festival-schedule") await loadFestivalSchedule(forceFresh);
      else if (activeSection === "festival-highlights") await loadHighlights(forceFresh);
      else if (activeSection === "audit-logs") await loadAuditLogs(forceFresh);
    } catch (err) {
      console.warn("Master refresh error:", err);
    } finally {
      if (forceFresh) setIsMasterRefreshing(false);
    }
  };

  useEffect(() => {
    refreshCurrentSection();
  }, [activeSection, studentRoleFilter, attendanceDateFilter, attendanceDeptFilter, auditActionFilter, wcRoleFilter, wcStatusFilter, eventRegFilter]);

  useEffect(() => {
    loadMyAccount();
  }, []);

  useEffect(() => {
    if (activeSection !== "id-cards") return undefined;
    const timer = setTimeout(() => loadIdCards(idCardSearch), 250);
    return () => clearTimeout(timer);
  }, [idCardSearch]);

  const handleIdCardDownload = async (card) => {
    const key = `${card.source_type}:${card.source_id}`;
    setIdCardDownloading(key);
    try {
      await api.downloadSuperAdminIdCard(card.source_type, card.source_id);
      notify("success", `ID card downloaded for ${card.name}.`);
    } catch (err) {
      notify("error", err.message || "Failed to download the ID card.");
    } finally {
      setIdCardDownloading("");
    }
  };

  const handleEventRegistrationExport = async () => {
    setRegistrationExportLoading(true);
    try {
      await api.exportEventRegistrationsXlsx(registrationExportEvent);
      notify("success", "Event registration workbook downloaded.");
    } catch (err) {
      notify("error", err.message || "Failed to export event registrations.");
    } finally {
      setRegistrationExportLoading(false);
    }
  };

  const handleReelContestExcelExport = async () => {
    setReelContestExportLoading(true);
    try {
      await api.downloadReelContestXlsx();
      notify("success", "Reel Contest evaluation workbook (.xlsx) downloaded successfully!");
    } catch (err) {
      notify("error", err.message || "Failed to export Reel Contest Excel sheet.");
    } finally {
      setReelContestExportLoading(false);
    }
  };

  // Handlers for Admin Approvals
  const handleApproveAdmin = async (id, uname) => {
    try {
      await api.approveAdmin(id);
      notify("success", `Admin '${uname}' approved successfully.`);
      loadAdmins();
      loadStats();
    } catch (err) {
      notify("error", err.message || "Approval failed.");
    }
  };

  const handleRejectAdmin = async (id, uname) => {
    try {
      await api.rejectAdmin(id);
      notify("success", `Admin '${uname}' rejected.`);
      loadAdmins();
      loadStats();
    } catch (err) {
      notify("error", err.message || "Rejection failed.");
    }
  };

  const handleToggleAdmin = async (id) => {
    try {
      const res = await api.toggleAdminStatus(id);
      notify("success", res.message || "Status updated.");
      loadAdmins();
    } catch (err) {
      notify("error", err.message);
    }
  };

  const handleDeleteAdmin = async (id, uname, role) => {
    if (role === "SUPERADMIN") {
      notify("error", "The Super Administrator profile cannot be deleted.");
      return;
    }
    if (!window.confirm(`Permanently remove admin '${uname}'?`)) return;
    try {
      await api.deleteAdmin(id);
      notify("success", `Admin '${uname}' removed.`);
      loadAdmins();
    } catch (err) {
      notify("error", err.message);
    }
  };

  // Handlers for Major Activities (v2.1.0)
  const handleSaveActivity = async (e) => {
    e.preventDefault();
    if (!currentActivity.title || !currentActivity.description || !currentActivity.activity_date) {
      notify("error", "Please fill in Activity Name, Date of Activity, and Description.");
      return;
    }
    if (!currentActivity.image_url) {
      notify("error", "Please upload or provide an Activity Image.");
      return;
    }
    try {
      const payload = {
        title: currentActivity.title.trim(),
        title_en: currentActivity.title.trim(),
        title_kn: (currentActivity.title_kn || "").trim(),
        description: currentActivity.description.trim(),
        desc_en: currentActivity.description.trim(),
        desc_kn: (currentActivity.desc_kn || "").trim(),
        activity_date: currentActivity.activity_date,
        image: currentActivity.image_url,
        image_url: currentActivity.image_url,
        category: currentActivity.category || "Major Activity",
        external_link: (currentActivity.external_link || "").trim(),
      };

      if (activityModal === "new") {
        await api.createActivity(payload);
        notify("success", "Major Activity added successfully!");
      } else if (activityModal === "edit") {
        await api.updateActivity(currentActivity.id, payload);
        notify("success", "Major Activity updated successfully!");
      }
      setActivityModal(null);
      loadActivities();
    } catch (err) {
      notify("error", err.message || "Failed to save activity.");
    }
  };

  const handleDeleteActivity = async (id, title) => {
    if (!window.confirm(`Permanently remove major activity '${title}'?`)) return;
    try {
      await api.deleteActivity(id);
      notify("success", `Activity '${title}' removed.`);
      loadActivities();
    } catch (err) {
      notify("error", err.message || "Failed to delete activity.");
    }
  };

  // Handlers for Reels & Posts (v2.1.0)
  const handleSaveReel = async (e) => {
    e.preventDefault();
    if (!currentReel.url || !currentReel.description) {
      notify("error", "Please provide Reel/Post Link and Description.");
      return;
    }
    if (currentReel.type === "REEL" && !currentReel.cover_image) {
      notify("error", "A Cover Image is required when adding a Reel.");
      return;
    }
    try {
      const payload = {
        type: currentReel.type,
        url: currentReel.url.trim(),
        likes: parseInt(currentReel.likes) || 0,
        description: currentReel.description.trim(),
        cover_image: currentReel.cover_image || null,
        views: currentReel.views ? String(currentReel.views) : null,
        comments: currentReel.comments ? String(currentReel.comments) : null,
        is_active: currentReel.is_active !== false
      };

      if (reelModal === "new") {
        await api.createReel(payload);
        notify("success", `${currentReel.type === "REEL" ? "Reel" : "Post"} added successfully!`);
      } else if (reelModal === "edit") {
        await api.updateReel(currentReel.id, payload);
        notify("success", `${currentReel.type === "REEL" ? "Reel" : "Post"} updated successfully!`);
      }
      setReelModal(null);
      loadReels();
    } catch (err) {
      notify("error", err.message || "Failed to save reel/post.");
    }
  };

  const handleDeleteReel = async (id) => {
    if (!window.confirm("Permanently remove this Reel/Post?")) return;
    try {
      await api.deleteReel(id);
      notify("success", "Reel/Post removed.");
      loadReels();
    } catch (err) {
      notify("error", err.message || "Failed to delete reel.");
    }
  };

  // Handlers for Students
  const handleSaveStudentEdit = async (e) => {
    e.preventDefault();
    try {
      await api.updateStudent(editStudent.id, {
        name: editStudent.name,
        email: editStudent.email,
        phone: editStudent.phone,
        department: editStudent.department,
        role: editStudent.role,
        account_status: editStudent.account_status
      });
      notify("success", "Student updated successfully.");
      setEditStudent(null);
      loadStudents();
    } catch (err) {
      notify("error", err.message);
    }
  };

  const handleDeleteStudent = async (id, name) => {
    if (!window.confirm(`Permanently delete account for '${name}'? This cannot be undone.`)) return;
    try {
      await api.deleteStudent(id);
      notify("success", `Student '${name}' deleted.`);
      loadStudents();
    } catch (err) {
      notify("error", err.message);
    }
  };

  // Handlers for Attendance Edit
  const handleSaveAttendanceEdit = async (e) => {
    e.preventDefault();
    try {
      await api.updateAttendanceRecord(editAttendance.id, editAttendance.status, editAttendance.notes || "Super Admin edit");
      notify("success", "Attendance record updated.");
      setEditAttendance(null);
      loadAttendance();
    } catch (err) {
      notify("error", err.message);
    }
  };

  const handleMarkAttendanceSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.markAttendanceForDate(
        markData.volunteer_user_id,
        markData.date,
        markData.status,
        markData.notes
      );
      notify("success", "Attendance record saved.");
      setMarkAttendanceModal(false);
      loadAttendance();
    } catch (err) {
      notify("error", err.message);
    }
  };

  // Official Multi-Day Attendance Action Handlers (v2.1.2)
  const handleSuperAdminCheckIn = async (participantUserId) => {
    if (isAttendanceCutoffPassed) {
      notify("error", "Attendance marking disabled. The deadline was 05/11/2026.");
      return;
    }
    if (attendanceMarkingIds.includes(participantUserId)) return;
    setAttendanceMarkingIds((ids) => [...ids, participantUserId]);
    try {
      const res = await api.markAttendanceCheckIn(participantUserId, selectedOfficialDate);
      notify("success", res.message || "Check-In recorded in IST.");
      setOfficialAttendanceRoster((rows) => rows.map((row) => row.user_id === participantUserId ? {
        ...row,
        id: res.record?.id ?? row.id,
        record_id: res.record?.id ?? row.record_id,
        status: "CHECKED_IN",
        check_in_time: res.record?.check_in_time || row.check_in_time,
        check_out_time: null,
      } : row));
      setOfficialAttendanceSummary((summary) => ({
        ...summary,
        checked_in: summary.checked_in + 1,
        not_marked: Math.max(0, summary.not_marked - 1),
      }));
    } catch (err) {
      notify("error", err.message || "Check-In failed.");
    } finally {
      setAttendanceMarkingIds((ids) => ids.filter((id) => id !== participantUserId));
    }
  };

  const handleSuperAdminCheckOut = async (participantUserId) => {
    if (isAttendanceCutoffPassed) {
      notify("error", "Attendance marking disabled. The deadline was 05/11/2026.");
      return;
    }
    if (attendanceMarkingIds.includes(participantUserId)) return;
    setAttendanceMarkingIds((ids) => [...ids, participantUserId]);
    try {
      const res = await api.markAttendanceCheckOut(participantUserId, selectedOfficialDate);
      notify("success", res.message || "Check-Out recorded in IST.");
      setOfficialAttendanceRoster((rows) => rows.map((row) => row.user_id === participantUserId ? {
        ...row,
        id: res.record?.id ?? row.id,
        record_id: res.record?.id ?? row.record_id,
        status: "COMPLETED",
        check_in_time: res.record?.check_in_time || row.check_in_time,
        check_out_time: res.record?.check_out_time || row.check_out_time,
        can_mark: false,
      } : row));
      setOfficialAttendanceSummary((summary) => ({
        ...summary,
        checked_in: Math.max(0, summary.checked_in - 1),
        completed: summary.completed + 1,
      }));
    } catch (err) {
      notify("error", err.message || "Check-Out failed.");
    } finally {
      setAttendanceMarkingIds((ids) => ids.filter((id) => id !== participantUserId));
    }
  };

  const handleSaveOfficialAttendanceEdit = async (e) => {
    e.preventDefault();
    if (!editRecordModal?.record_id) return;
    try {
      await api.editAttendanceRecord(editRecordModal.record_id, {
        check_in_time: editRecordModal.check_in_time || null,
        check_out_time: editRecordModal.check_out_time || null,
        reason: editRecordModal.reason || "Superadmin correction"
      });
      notify("success", "Attendance times updated and logged to audit trail.");
      setEditRecordModal(null);
      loadOfficialAttendance();
      loadAuditLogs();
    } catch (err) {
      notify("error", err.message || "Failed to update record.");
    }
  };

  const handleConfirmReset = async (e) => {
    e.preventDefault();
    if (!resetModal?.record_id) return;
    try {
      await api.resetAttendanceRecord(resetModal.record_id, resetModal.reason || "Superadmin reset");
      notify("success", "Attendance record reset to NOT MARKED.");
      setResetModal(null);
      loadOfficialAttendance();
      loadAuditLogs();
    } catch (err) {
      notify("error", err.message || "Failed to reset record.");
    }
  };

  const handleConfirmUnlock = async (e) => {
    e.preventDefault();
    if (!unlockModal?.date) return;
    try {
      await api.unlockAttendanceSession(unlockModal.date, unlockModal.reason || "Superadmin unlocked session");
      notify("success", `Attendance for ${unlockModal.date} unlocked! Normal admins can now mark attendance.`);
      setUnlockModal(null);
      loadOfficialAttendance();
      loadAuditLogs();
    } catch (err) {
      notify("error", err.message || "Failed to unlock session.");
    }
  };

  const handleSuperAdminSubmitAttendance = async () => {
    if (!window.confirm(`Submit and lock official volunteer attendance for ${selectedOfficialDate}? Normal admins will no longer be able to mark or edit records.`)) return;
    try {
      const res = await api.submitAttendance(selectedOfficialDate, "Official Attendance finalized by Super Admin");
      notify("success", res.message || "Attendance submitted and locked!");
      loadOfficialAttendance();
      loadAuditLogs();
    } catch (err) {
      notify("error", err.message || "Failed to submit attendance.");
    }
  };

  const handleOfficialExcelExport = async () => {
    setOfficialExportLoading(true);
    try {
      await api.exportOfficialAttendanceExcel({
        department: attendanceDeptFilter !== "all" ? attendanceDeptFilter : "",
        akv_dept: attendanceAkvDeptFilter !== "all" ? attendanceAkvDeptFilter : ""
      });
      notify("success", "Official Attendance Excel sheet downloaded!");
    } catch (err) {
      notify("error", err.message || "Failed to export Excel report.");
    } finally {
      setOfficialExportLoading(false);
    }
  };

  // Google Sheets Live Sync Handlers (v2.3.26)
  const loadGoogleSheetsConfig = async () => {
    try {
      setGoogleSheetsLoading(true);
      const cfg = await api.getGoogleSheetsConfig();
      setGoogleSheetsConfig(cfg);
      if (cfg?.webhook_url) {
        setGoogleSheetsWebhookInput(cfg.webhook_url);
      }
    } catch (err) {
      console.warn("Could not load Google Sheets config:", err);
    } finally {
      setGoogleSheetsLoading(false);
    }
  };

  const handleSaveGoogleSheetsConfig = async (e) => {
    if (e) e.preventDefault();
    const cleanUrl = (googleSheetsWebhookInput || "").trim();
    if (!cleanUrl) {
      notify("error", "Please enter a Google Apps Script Webhook URL.");
      return;
    }
    if (cleanUrl.includes("docs.google.com/spreadsheets") || cleanUrl.includes("spreadsheets/d/")) {
      notify(
        "error",
        "That is your Google Spreadsheet document link, NOT a Webhook URL! Click 'Apps Script Code' above to copy Code.gs, deploy it via Extensions > Apps Script > Deploy > New deployment > Web app, and paste the resulting Web App URL ending in /exec."
      );
      return;
    }
    if (cleanUrl.endsWith("/dev")) {
      notify(
        "error",
        "That is a '/dev' test URL. Google Apps Script test URLs require owner Google login and cannot receive automated syncs. Please deploy via Deploy > New deployment > Web app and paste the production '/exec' URL."
      );
      return;
    }
    if (!cleanUrl.startsWith("https://script.google.com/macros/s/")) {
      notify(
        "error",
        "Invalid URL format. Expected a Google Apps Script Web App URL starting with 'https://script.google.com/macros/s/.../exec'."
      );
      return;
    }
    try {
      setGoogleSheetsLoading(true);
      const res = await api.updateGoogleSheetsConfig({
        webhook_url: cleanUrl
      });
      notify("success", "Google Sheets Webhook URL saved successfully!");
      setGoogleSheetsConfig(res.config);
    } catch (err) {
      notify("error", err.message || "Failed to save Google Sheets configuration.");
    } finally {
      setGoogleSheetsLoading(false);
    }
  };

  const handleSyncToGoogleSheets = async () => {
    const activeUrl = (googleSheetsConfig?.webhook_url || googleSheetsWebhookInput || "").trim();
    if (!activeUrl) {
      notify("error", "Google Apps Script Webhook URL is not configured. Please paste your deployed Web App URL first.");
      return;
    }
    if (activeUrl.includes("docs.google.com/spreadsheets") || activeUrl.includes("spreadsheets/d/")) {
      notify(
        "error",
        "The configured Webhook URL is a Google Spreadsheet document link, NOT a Webhook URL! Click 'Apps Script Code' to deploy Code.gs and paste the Web App /exec URL."
      );
      return;
    }
    try {
      setGoogleSheetsSyncing(true);
      const res = await api.syncGoogleSheets();
      notify("success", res.message || "Volunteer roster & attendance synced to Google Spreadsheet!");
      await loadGoogleSheetsConfig();
    } catch (err) {
      notify("error", err.message || "Google Sheets synchronization failed. Ensure Webhook URL is deployed.");
    } finally {
      setGoogleSheetsSyncing(false);
    }
  };

  const handleOpenAppsScriptModal = async () => {
    setShowAppsScriptModal(true);
    if (!appsScriptCode) {
      try {
        setAppsScriptLoading(true);
        const res = await api.getGoogleSheetsScript();
        setAppsScriptCode(res.script || "");
      } catch (err) {
        notify("error", "Could not load Apps Script source.");
      } finally {
        setAppsScriptLoading(false);
      }
    }
  };

  const handlePreviewSyncPayload = async () => {
    try {
      const payload = await api.getGoogleSheetsPayload();
      setSyncPayloadData(payload);
      setShowPayloadModal(true);
    } catch (err) {
      notify("error", "Failed to generate sync payload preview.");
    }
  };

  const [wcMarkingIds, setWcMarkingIds] = useState([]);

  // Working Committee Attendance Handlers (PRESENT / ABSENT marking)
  const handleWcMarkAttendance = async (memberUserId, status) => {
    try {
      setWcMarkingIds(prev => [...prev, memberUserId]);
      const res = await api.markWorkingCommitteeAttendance(memberUserId, status, selectedOfficialDate);
      notify("success", res.message || `Working Committee marked ${status}.`);
      await loadWcAttendance();
    } catch (err) {
      notify("error", err.message || `Failed to mark ${status}.`);
    } finally {
      setWcMarkingIds(prev => prev.filter(id => id !== memberUserId));
    }
  };

  const handleWcCheckIn = async (memberUserId) => handleWcMarkAttendance(memberUserId, "PRESENT");
  const handleWcCheckOut = async (memberUserId) => handleWcMarkAttendance(memberUserId, "PRESENT");

  const handleSubmitWcAttendance = async () => {
    if (!window.confirm(`Submit and lock Working Committee attendance for ${selectedOfficialDate}?`)) return;
    try {
      const res = await api.submitWorkingCommitteeAttendance(selectedOfficialDate, "Official Working Committee Finalization");
      notify("success", res.message || "Working Committee attendance submitted and locked.");
      loadWcAttendance();
    } catch (err) {
      notify("error", err.message || "Submission failed.");
    }
  };

  const handleSaveWcAttendanceEdit = async (e) => {
    e.preventDefault();
    if (!wcEditRecordModal?.record_id) return;
    try {
      await api.editWorkingCommitteeRecord(wcEditRecordModal.record_id, {
        check_in_time: wcEditRecordModal.check_in_time || null,
        check_out_time: wcEditRecordModal.check_out_time || null,
        status: wcEditRecordModal.status || undefined,
        reason: wcEditRecordModal.reason || "Superadmin Working Committee correction"
      });
      notify("success", "Working Committee record updated.");
      setWcEditRecordModal(null);
      loadWcAttendance();
    } catch (err) {
      notify("error", err.message || "Failed to update Working Committee record.");
    }
  };

  const handleConfirmWcReset = async (e) => {
    e.preventDefault();
    if (!wcResetModal?.record_id) return;
    try {
      await api.resetWorkingCommitteeRecord(wcResetModal.record_id, wcResetModal.reason || "Superadmin Working Committee reset");
      notify("success", "Working Committee attendance reset to NOT MARKED.");
      setWcResetModal(null);
      loadWcAttendance();
    } catch (err) {
      notify("error", err.message || "Failed to reset Working Committee record.");
    }
  };

  const handleConfirmWcUnlock = async (e) => {
    e.preventDefault();
    if (!wcUnlockModal?.date) return;
    try {
      await api.unlockWorkingCommitteeSession(wcUnlockModal.date, wcUnlockModal.reason || "Superadmin unlocked Working Committee session");
      notify("success", `Working Committee attendance for ${wcUnlockModal.date} unlocked!`);
      setWcUnlockModal(null);
      loadWcAttendance();
    } catch (err) {
      notify("error", err.message || "Failed to unlock Working Committee session.");
    }
  };

  const handleWcExcelExport = async () => {
    setWcExportLoading(true);
    try {
      await api.exportWorkingCommitteeExcel();
      notify("success", "Working Committee Attendance Excel downloaded!");
    } catch (err) {
      notify("error", err.message || "Failed to export Working Committee Excel.");
    } finally {
      setWcExportLoading(false);
    }
  };

  const handleCsvExport = async () => {
    setCsvExportLoading(true);
    try {
      await api.exportAttendanceCsv(attendanceDateFilter || "all");
      notify("success", "Attendance CSV report downloaded!");
    } catch (err) {
      notify("error", err.message || "Failed to export CSV report.");
    } finally {
      setCsvExportLoading(false);
    }
  };

  const handleAddWcMember = async (e) => {
    e.preventDefault();
    try {
      await api.addWorkingCommitteeMember(wcAddMemberData);
      notify("success", "Working Committee member added successfully.");
      setWcAddMemberModal(false);
      setWcAddMemberData({
        user_id: "",
        name: "",
        phone: "",
        auid: "",
        institute: "Acharya Institute of Technology",
        department: "",
        working_committee_role: "Coordinator",
        registration_id: ""
      });
      loadWcAttendance();
    } catch (err) {
      notify("error", err.message || "Failed to add Working Committee member.");
    }
  };

  const handleUpdateUserPassword = async (userId, targetType) => {
    const inputVal = targetType === "volunteer" ? newVolunteerPasswordInput.trim() : newAdminPasswordInput.trim();
    if (!inputVal || inputVal.length < 4) {
      notify("error", "Password must be at least 4 characters long.");
      return;
    }
    setPasswordUpdating(true);
    setPasswordSuccessMsg("");
    try {
      const res = await api.setSuperAdminUserPassword(userId, inputVal);
      const msg = res.message || "Password updated successfully!";
      setPasswordSuccessMsg(msg);
      notify("success", msg);
      if (targetType === "volunteer") {
        setSelectedVolunteer(prev => prev ? { ...prev, plain_password: inputVal } : null);
        setVolunteersList(prev => prev.map(v => (v.id === userId || v.user_id === userId) ? { ...v, plain_password: inputVal } : v));
        setEditingVolunteerPassword(false);
        setNewVolunteerPasswordInput("");
      } else if (targetType === "admin") {
        setSelectedAdmin(prev => prev ? { ...prev, plain_password: inputVal } : null);
        setAdminsList(prev => prev.map(a => (a.user_id === userId || a.id === userId) ? { ...a, plain_password: inputVal } : a));
        setEditingAdminPassword(false);
        setNewAdminPasswordInput("");
      }
      setTimeout(() => setPasswordSuccessMsg(""), 3500);
    } catch (err) {
      notify("error", err.message || "Failed to update password.");
    } finally {
      setPasswordUpdating(false);
    }
  };

  const categoryMapping = {
    cultural: "ಸಾಂಸ್ಕೃತಿಕ",
    traditional: "ಜಾನಪದ & ಸಾಂಪ್ರದಾಯಿಕ",
    literary: "ಸಾಹಿತ್ಯ",
    fine_arts: "ಲಲಿತಕಲೆ",
    theatre: "ರಂಗಭೂಮಿ",
    music: "ಸಂಗೀತ"
  };

  const handleCreateEventSubmit = async (e) => {
    e.preventDefault();
    try {
      const isTeam = newEvent.format === "group" || newEvent.format === "both" || newEvent.format === "duet";
      const payload = {
        ...newEvent,
        is_team: isTeam,
        min_team_size: newEvent.format === "solo" ? 1 : (newEvent.format === "duet" ? 2 : (parseInt(newEvent.min_team_size) || (newEvent.format === "both" ? 1 : 2))),
        max_team_size: newEvent.format === "solo" ? 1 : (newEvent.format === "duet" ? 2 : (parseInt(newEvent.max_team_size) || 15)),
        category_kn: categoryMapping[newEvent.category] || newEvent.category_kn || "ಸಾಂಸ್ಕೃತಿಕ",
        venue_kn: newEvent.venue_kn || newEvent.venue,
        description_kn: newEvent.description_kn || newEvent.description_en,
        rules_kn: newEvent.rules_kn || newEvent.rules_en
      };
      const created = await api.createEvent(payload);
      if (created) {
        setEventsList(prev => [...prev.filter(ev => ev.id !== created.id), created]);
      }
      notify("success", `Event '${newEvent.title_en}' created successfully.`);
      setEventModal(null);
      setNewEvent({
        title_en: "",
        title_kn: "",
        category: "cultural",
        category_kn: "ಸಾಂಸ್ಕೃತಿಕ",
        description_en: "",
        description_kn: "",
        venue: "Main Auditorium, Acharya IT",
        venue_kn: "ಮುಖ್ಯ ಸಭಾಂಗಣ, ಆಚಾರ್ಯ ಐ.ಟಿ",
        event_date: "November 01, 2026",
        event_time: "10:00 AM - 01:00 PM",
        reporting_time: "09:30 AM",
        max_slots: 50,
        format: "solo",
        is_team: false,
        min_team_size: 1,
        max_team_size: 1,
        rules_en: "1. Respect all event time limits.\n2. Judge decisions are final.",
        rules_kn: "೧. ಸಮಯ ಮಿತಿಯನ್ನು ಪಾಲಿಸಬೇಕು.\n೨. ತೀರ್ಪುಗಾರರ ತೀರ್ಮಾನವೇ ಅಂತಿಮ."
      });
      await loadEvents(true);
    } catch (err) {
      notify("error", err.message || "Failed to create event");
      loadEvents(true);
    }
  };

  const handleEditEventSubmit = async (e) => {
    e.preventDefault();
    if (!editEvent || !editEvent.id) return;
    setIsSavingEvent(true);
    try {
      const isTeam = editEvent.format === "group" || editEvent.format === "both" || editEvent.format === "duet" || Boolean(editEvent.is_team);
      const updatePayload = {
        title_en: editEvent.title_en,
        title_kn: editEvent.title_kn,
        category: editEvent.category,
        category_kn: editEvent.category_kn || categoryMapping[editEvent.category] || "ಸಾಂಸ್ಕೃತಿಕ",
        description_en: editEvent.description_en,
        description_kn: editEvent.description_kn,
        venue: editEvent.venue,
        venue_kn: editEvent.venue_kn || editEvent.venue,
        event_date: editEvent.event_date,
        event_time: editEvent.event_time,
        reporting_time: editEvent.reporting_time,
        max_slots: Number(editEvent.max_slots) || 50,
        format: editEvent.format,
        is_team: isTeam,
        min_team_size: editEvent.format === "solo" ? 1 : (editEvent.format === "duet" ? 2 : (parseInt(editEvent.min_team_size) || (editEvent.format === "both" ? 1 : 2))),
        max_team_size: editEvent.format === "solo" ? 1 : (editEvent.format === "duet" ? 2 : (parseInt(editEvent.max_team_size) || 15)),
        rules_en: editEvent.rules_en,
        rules_kn: editEvent.rules_kn,
        is_active: Boolean(editEvent.is_active)
      };
      // Optimistically update React state immediately
      setEventsList(prev => prev.map(item => item.id === editEvent.id ? { ...item, ...updatePayload } : item));
      const res = await api.updateEvent(editEvent.id, updatePayload);
      if (res) {
        setEventsList(prev => prev.map(item => item.id === editEvent.id ? { ...item, ...res } : item));
      }
      notify("success", `Event '${editEvent.title_en}' updated successfully.`);
      setEventModal(null);
      setEditEvent(null);
      await loadEvents(true);
    } catch (err) {
      notify("error", err.message || "Failed to update event");
      loadEvents(true);
    } finally {
      setIsSavingEvent(false);
    }
  };

  const departments = [
    "Computer Science & Engineering",
    "Information Science & Engineering",
    "Electronics & Communication Engineering",
    "Mechanical Engineering",
    "Civil Engineering",
    "Artificial Intelligence & Machine Learning",
    "Master of Computer Applications (MCA)",
    "Master of Business Administration (MBA)"
  ];

  if (!isAuthorizedSuperadmin) {
    return (
      <div className="min-h-screen bg-stone-900 text-white flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-stone-800 border border-stone-700 rounded-3xl p-8 text-center shadow-2xl">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-red-950 border border-red-800 flex items-center justify-center text-red-500 mb-4">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-stone-100">Super Administrator Access Restricted</h2>
          <p className="mt-2 text-xs text-stone-400 leading-relaxed">
            Access to this portal is strictly restricted to the 6 authorized AKV Super Administrators. Your account does not possess Super Administrator authorization.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <button
              onClick={() => {
                logout();
                if (onNavigateHome) onNavigateHome();
              }}
              className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs transition cursor-pointer"
            >
              Sign In with Authorized Credentials
            </button>
            <button
              onClick={onNavigateHome}
              className="w-full py-2 text-stone-400 hover:text-stone-200 text-xs font-semibold cursor-pointer"
            >
              Return to Public Portal
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col font-sans">
      {/* Super Admin Top Banner */}
      <header className="bg-stone-900 text-white border-b border-stone-800 sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className={`w-9 h-9 rounded-xl ${isDev ? "bg-gradient-to-br from-emerald-600 to-teal-700" : "bg-gradient-to-br from-kar-red to-red-700"} flex items-center justify-center text-white shadow-xs`}>
              {isDev ? <Cpu className="w-5 h-5 text-amber-300" /> : <ShieldAlert className="w-5 h-5 text-amber-300" />}
            </div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-base tracking-tight text-white">
                {isDev ? "Developer Portal" : "Superadmin Portal"}
              </span>
              {isDev && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-black tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  ROOT // NANU
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => refreshCurrentSection(true)}
              disabled={isMasterRefreshing}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-stone-200 bg-stone-800 hover:bg-stone-700 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              title="Refresh Current Section"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-amber-400 ${isMasterRefreshing ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              onClick={onNavigateHome}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-stone-300 bg-stone-800 hover:bg-stone-700 rounded-xl transition-colors"
            >
              <Compass className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">View Public Website</span>
            </button>

            <button
              onClick={logout}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-kar-red hover:bg-red-700 rounded-xl transition-colors shadow-xs"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Layout: Sidebar + Workspace */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 flex flex-col md:flex-row gap-6">

        {/* Navigation Sidebar */}
        <aside className="w-full md:w-64 shrink-0 space-y-1 bg-white p-3 rounded-3xl border border-stone-200 shadow-xs self-start">
          <div className="px-3 py-2 text-[11px] font-extrabold uppercase tracking-wider text-stone-400">
            {isDev ? "Developer & Master Modules" : "System Modules"}
          </div>

          {(isDev ? [
            { id: "superadmin-manager", label: "Superadmin Profiles Manager", icon: KeyRound, isDev: true },
            { id: "developer-health", label: "Developer Diagnostics & Health", icon: Cpu, isDev: true },
            { id: "google-sheets", label: "Google Sheets Live Sync", icon: FileSpreadsheet, isDev: true },
            { id: "overview", label: "Dashboard Overview", icon: BarChart3 },
            { id: "admins", label: `Admins & Faculty Directory ${metrics?.pending_admins ? `(${metrics.pending_admins})` : ""}`, icon: ShieldCheck, alert: metrics?.pending_admins > 0 },
            { id: "volunteers", label: "Volunteers Directory", icon: UserCheck },
            { id: "students", label: "Participants Directory", icon: Users },
            { id: "working-committee", label: "Working Committee Directory", icon: Briefcase },
            { id: "event-registrations", label: "Event Registrations", icon: Trophy },
            { id: "attendance", label: "Volunteer Attendance", icon: UserCheck },
            { id: "id-cards", label: "Participant ID Cards", icon: ShieldCheck },
            { id: "activities", label: "Major Vedike Activities", icon: Sparkles },
            { id: "reels", label: "Reels & Posts", icon: Film },
            { id: "exports", label: "Attendance & Data Exports", icon: FileSpreadsheet },
            { id: "events", label: "Event Configurations", icon: Calendar },
            { id: "festival-schedule", label: "Karunada Vaibhava Schedule", icon: MapPin },
            { id: "festival-highlights", label: "Nuditaranga Highlights", icon: Flame },
            { id: "audit-logs", label: "Security Audit Trail", icon: History }
          ] : [
            { id: "overview", label: "Dashboard Overview", icon: BarChart3 },
            { id: "my-account", label: "My Profile & Attendance", icon: UserPlus },
            { id: "attendance", label: "Volunteer Attendance", icon: UserCheck },
            { id: "working-committee", label: "Working Committee Directory", icon: Briefcase },
            { id: "event-registrations", label: "Event Registrations", icon: Trophy },
            { id: "reels", label: "Reels & Posts", icon: Film },
            { id: "events", label: "Event Configurations", icon: Calendar },
            { id: "festival-schedule", label: "Karunada Vaibhava Schedule", icon: MapPin },
            { id: "festival-highlights", label: "Nuditaranga Highlights", icon: Flame }
          ]).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSection(tab.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all ${isActive
                  ? tab.isDev
                    ? "bg-gradient-to-r from-emerald-600 to-teal-700 text-white shadow-sm"
                    : "bg-gradient-to-r from-kar-red to-red-600 text-white shadow-sm"
                  : "text-stone-700 hover:bg-stone-50"
                  }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${isActive ? "text-amber-200" : tab.isDev ? "text-emerald-600" : "text-stone-500"}`} />
                  <span>{tab.label}</span>
                </div>
                {tab.isDev && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                )}
                {tab.alert && (
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                )}
              </button>
            );
          })}
        </aside>

        {/* Workspace Content */}
        <main className="flex-1 space-y-6">

          {/* Role-Specific Updates Banner */}
          <RoleUpdatesBanner role={isDev ? "DEVELOPER" : "SUPERADMIN"} />

          {/* Notifications */}
          {feedback.text && (
            <div className={`p-4 rounded-2xl flex items-center justify-between text-xs sm:text-sm font-bold shadow-xs ${feedback.type === "success"
              ? "bg-emerald-50 text-emerald-900 border border-emerald-200"
              : "bg-red-50 text-red-900 border border-red-200"
              }`}>
              <div className="flex items-center gap-2">
                {feedback.type === "success" ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : <AlertCircle className="w-5 h-5 text-kar-red" />}
                <span>{feedback.text}</span>
              </div>
              <button onClick={() => setFeedback({ type: "", text: "" })}>
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* ==================================================== */}
          {/* DEVELOPER SECTION 1: SUPERADMIN PROFILES MANAGER     */}
          {/* ==================================================== */}
          {isDev && activeSection === "superadmin-manager" && (
            <DeveloperSuperAdminManager
              showError={showError}
              showSuccess={showSuccess}
            />
          )}

          {/* ==================================================== */}
          {/* DEVELOPER SECTION 2: SYSTEM DIAGNOSTICS & TELEMETRY */}
          {/* ==================================================== */}
          {isDev && activeSection === "developer-health" && (
            <DeveloperDiagnostics
              showError={showError}
              showSuccess={showSuccess}
            />
          )}

          {/* ==================================================== */}
          {/* DEVELOPER SECTION 3: GOOGLE SHEETS LIVE SYNC         */}
          {/* ==================================================== */}
          {isDev && activeSection === "google-sheets" && (
            <DeveloperGoogleSheetsSync
              showError={showError}
              showSuccess={showSuccess}
            />
          )}

          {/* ==================================================== */}
          {/* SECTION 1: OVERVIEW METRICS                          */}
          {/* ==================================================== */}
          {activeSection === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-3xl border border-stone-200 shadow-xs">
                  <span className="text-[11px] font-bold text-stone-400 uppercase">Total Students</span>
                  <p className="text-2xl font-extrabold text-stone-900 mt-1">
                    <AnimatedCounter value={metrics?.total_students || 0} />
                  </p>
                  <span className="text-[10px] text-stone-500 font-semibold">Registered in Portal</span>
                </div>

                <div className="bg-white p-5 rounded-3xl border border-stone-200 shadow-xs">
                  <span className="text-[11px] font-bold text-stone-400 uppercase">Volunteers</span>
                  <p className="text-2xl font-extrabold text-kar-red mt-1">
                    <AnimatedCounter value={metrics?.total_volunteers || 0} />
                  </p>
                  <span className="text-[10px] text-stone-500 font-semibold">Automatic Volunteer Roster</span>
                </div>

                <div className="bg-white p-5 rounded-3xl border border-stone-200 shadow-xs">
                  <span className="text-[11px] font-bold text-stone-400 uppercase">Participants</span>
                  <p className="text-2xl font-extrabold text-amber-600 mt-1">
                    <AnimatedCounter value={metrics?.total_participants || 0} />
                  </p>
                  <span className="text-[10px] text-stone-500 font-semibold">Fest Competitors</span>
                </div>

                <div 
                  onClick={() => setActiveSection("event-registrations")}
                  className="bg-white p-5 rounded-3xl border border-stone-200 shadow-xs cursor-pointer hover:border-amber-400 hover:shadow-md transition-all"
                >
                  <span className="text-[11px] font-bold text-stone-400 uppercase">Event Passes</span>
                  <p className="text-2xl font-extrabold text-stone-700 mt-1">
                    <AnimatedCounter value={metrics?.total_event_registrations || metrics?.total_participants || 0} />
                  </p>
                  <span className="text-[10px] text-amber-600 font-bold">View Registrations &rarr;</span>
                </div>
              </div>

              {/* Profile Details Reopened Window & Broadcast Notice Control */}
              <div className="bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 rounded-3xl p-5 sm:p-6 text-white shadow-lg border border-amber-300 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-1 max-w-2xl text-left">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-white text-amber-950">
                      PROFILE EDIT WINDOW ACTIVE
                    </span>
                    <span className="text-xs font-black text-amber-100 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      Reopened Till October 10, 2026, 11:59 PM IST (10/10/2026 23:59 IST)
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-black tracking-tight text-white">
                    One-Time Profile Details Window Reopened
                  </h3>
                  <p className="text-xs text-amber-50 leading-relaxed font-medium">
                    Registered students, volunteers, and coordinators can update Name, AUID, Phone, Department, Year of Study, Domain, and Photo in their profile until October 10, 2026, 11:59 PM IST.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-end md:self-center">
                  <button
                    type="button"
                    onClick={() => handleBroadcastReopenNotice("ALL")}
                    disabled={broadcastLoading}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white hover:bg-stone-100 text-stone-900 text-xs font-black shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
                  >
                    <Bell className="w-4 h-4 text-amber-600" />
                    <span>{broadcastLoading ? "Broadcasting..." : "Send Notification to All Users"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResetAllProfileEdits}
                    disabled={resetEditsLoading}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-amber-950/40 hover:bg-amber-950/60 border border-amber-200/40 text-white text-xs font-black shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="w-4 h-4 text-amber-200" />
                    <span>{resetEditsLoading ? "Resetting..." : "Unlock All Profile Locks"}</span>
                  </button>
                </div>
              </div>

              {/* Today's Attendance & Admin Approval Queue Card */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                    <h3 className="font-extrabold text-sm text-stone-900 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-kar-red" />
                      <span>Today's Volunteer Attendance</span>
                    </h3>
                    <span className="text-xs font-mono font-bold text-stone-400">
                      {metrics?.today_attendance?.date}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-100">
                      <span className="block text-xl font-extrabold text-emerald-700">
                        <AnimatedCounter value={metrics?.today_attendance?.present || 0} />
                      </span>
                      <span className="text-[10px] font-bold uppercase text-emerald-800">Present</span>
                    </div>

                    <div className="p-3 bg-red-50 rounded-2xl border border-red-100">
                      <span className="block text-xl font-extrabold text-kar-red">
                        <AnimatedCounter value={metrics?.today_attendance?.absent || 0} />
                      </span>
                      <span className="text-[10px] font-bold uppercase text-red-800">Absent</span>
                    </div>

                    <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200">
                      <span className="block text-xl font-extrabold text-stone-700">
                        <AnimatedCounter value={metrics?.today_attendance?.total_volunteers || 0} />
                      </span>
                      <span className="text-[10px] font-bold uppercase text-stone-500">Total Volunteers</span>
                    </div>
                  </div>

                  <button
                    onClick={() => setActiveSection("attendance")}
                    className="w-full py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                  >
                    <span>View Complete Attendance Records &rarr;</span>
                  </button>
                </div>

                <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                    <h3 className="font-extrabold text-sm text-stone-900 flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-amber-500" />
                      <span>Admin Approval Queue</span>
                    </h3>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${metrics?.pending_admins > 0 ? "bg-amber-100 text-amber-900" : "bg-stone-100 text-stone-500"
                      }`}>
                      {metrics?.pending_admins || 0} Pending
                    </span>
                  </div>

                  <p className="text-xs text-stone-600 leading-relaxed">
                    Faculty coordinators and committee heads who submit admin registration must be approved before gaining access to coordinator desks.
                  </p>

                  <button
                    onClick={() => setActiveSection("admins")}
                    className="w-full py-2.5 rounded-xl bg-stone-900 hover:bg-black text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                  >
                    <span>Manage Admin Approvals ({metrics?.pending_admins || 0})</span>
                  </button>
                </div>
              </div>

              {/* Working Committee & Combined Attendance Statistics Cards (v2.1.3) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Working Committee Attendance Card */}
                <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                    <h3 className="font-extrabold text-sm text-stone-900 flex items-center gap-2">
                      <Briefcase className="w-4 h-4 text-purple-600" />
                      <span>Working Committee Attendance</span>
                    </h3>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono font-bold text-stone-400">
                        {wcCombinedStats?.date || selectedOfficialDate}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${wcCombinedStats?.working_committee?.is_submitted
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                        }`}>
                        Submitted: {wcCombinedStats?.working_committee?.submitted_label || "NO"}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2 text-center">
                    <div className="p-2.5 bg-stone-50 rounded-2xl border border-stone-200">
                      <span className="block text-lg font-extrabold text-stone-800">
                        {wcCombinedStats?.working_committee?.total_members || 0}
                      </span>
                      <span className="text-[9px] font-bold uppercase text-stone-500">Total</span>
                    </div>
                    <div className="p-2.5 bg-amber-50 rounded-2xl border border-amber-100">
                      <span className="block text-lg font-extrabold text-amber-700">
                        {wcCombinedStats?.working_committee?.checked_in || 0}
                      </span>
                      <span className="text-[9px] font-bold uppercase text-amber-800">Checked In</span>
                    </div>
                    <div className="p-2.5 bg-emerald-50 rounded-2xl border border-emerald-100">
                      <span className="block text-lg font-extrabold text-emerald-700">
                        {wcCombinedStats?.working_committee?.completed || 0}
                      </span>
                      <span className="text-[9px] font-bold uppercase text-emerald-800">Completed</span>
                    </div>
                    <div className="p-2.5 bg-red-50 rounded-2xl border border-red-100">
                      <span className="block text-lg font-extrabold text-kar-red">
                        {wcCombinedStats?.working_committee?.not_marked || 0}
                      </span>
                      <span className="text-[9px] font-bold uppercase text-red-800">Not Marked</span>
                    </div>
                  </div>

                  <button
                    onClick={() => setActiveSection("working-committee")}
                    className="w-full py-2.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-800 text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>Manage Working Committee Attendance &rarr;</span>
                  </button>
                </div>

                {/* Combined Attendance Statistics Card */}
                <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                    <h3 className="font-extrabold text-sm text-stone-900 flex items-center gap-2">
                      <Users className="w-4 h-4 text-blue-600" />
                      <span>Combined Attendance Statistics</span>
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-100 text-blue-800">
                      Official Consolidated
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200">
                      <span className="block text-xl font-extrabold text-stone-800">
                        {wcCombinedStats?.department_members?.total_members || 0}
                      </span>
                      <span className="text-[10px] font-bold uppercase text-stone-500">Dept Members</span>
                    </div>
                    <div className="p-3 bg-purple-50 rounded-2xl border border-purple-100">
                      <span className="block text-xl font-extrabold text-purple-700">
                        {wcCombinedStats?.working_committee?.total_members || 0}
                      </span>
                      <span className="text-[10px] font-bold uppercase text-purple-800">Working Comm</span>
                    </div>
                    <div className="p-3 bg-blue-50 rounded-2xl border border-blue-200">
                      <span className="block text-xl font-extrabold text-blue-700">
                        {wcCombinedStats?.combined?.total_members || 0}
                      </span>
                      <span className="text-[10px] font-bold uppercase text-blue-900">Total Members</span>
                    </div>
                  </div>

                  <div className="p-3 rounded-2xl bg-stone-50 border border-stone-100 flex items-center justify-between text-xs text-stone-600">
                    <span>Active Status:</span>
                    <span className="font-bold text-stone-800">
                      {wcCombinedStats?.combined?.completed || 0} Completed &bull; {wcCombinedStats?.combined?.checked_in || 0} In Progress
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================================================== */}
          {/* SECTION 2: ADMIN APPROVALS & ROSTER                 */}
          {/* ==================================================== */}
          {activeSection === "admins" && (() => {
            const validAdmins = adminsList.filter((a) => a.username !== "akv-nt-2026" && a.email !== "akv@acharya.ac.in");
            const pendingAdminsCount = validAdmins.filter((a) => a.approval_status === "PENDING_APPROVAL").length;
            const approvedAdminsCount = validAdmins.filter((a) => a.approval_status === "APPROVED").length;
            const filteredAdminsList = validAdmins.filter((adm) => {
              if (adminApprovalFilter === "pending") return adm.approval_status === "PENDING_APPROVAL";
              if (adminApprovalFilter === "approved") return adm.approval_status === "APPROVED";
              return true;
            });

            return (
              <div className="bg-white p-6 sm:p-7 rounded-3xl border border-stone-200 shadow-xs space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-100 pb-4">
                  <div>
                    <h3 className="font-extrabold text-base text-stone-900 flex items-center gap-2">
                      <span>Administrator Approval Workflow</span>
                      {pendingAdminsCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300 animate-pulse">
                          {pendingAdminsCount} Awaiting Review
                        </span>
                      )}
                    </h3>
                    <p className="text-xs text-stone-500">Authorize or reject faculty coordinators and committee head registrations</p>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="inline-flex rounded-xl bg-stone-100 p-1 border border-stone-200">
                      <button
                        onClick={() => setAdminApprovalFilter("all")}
                        className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${adminApprovalFilter === "all"
                          ? "bg-white text-stone-900 shadow-xs"
                          : "text-stone-600 hover:text-stone-900"
                          }`}
                      >
                        All ({validAdmins.length})
                      </button>
                      <button
                        onClick={() => setAdminApprovalFilter("pending")}
                        className={`px-3 py-1 text-xs font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer ${adminApprovalFilter === "pending"
                          ? "bg-amber-500 text-white shadow-xs"
                          : pendingAdminsCount > 0
                            ? "text-amber-800 bg-amber-100/70 hover:bg-amber-100"
                            : "text-stone-600 hover:text-stone-900"
                          }`}
                      >
                        <span>Pending</span>
                        {pendingAdminsCount > 0 && (
                          <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${adminApprovalFilter === "pending" ? "bg-white text-amber-700" : "bg-amber-500 text-white"
                            }`}>
                            {pendingAdminsCount}
                          </span>
                        )}
                      </button>
                      <button
                        onClick={() => setAdminApprovalFilter("approved")}
                        className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${adminApprovalFilter === "approved"
                          ? "bg-white text-stone-900 shadow-xs"
                          : "text-stone-600 hover:text-stone-900"
                          }`}
                      >
                        Approved ({approvedAdminsCount})
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => loadAdmins(true)}
                      disabled={adminsLoading}
                      className="p-2 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50 cursor-pointer disabled:opacity-50"
                      title="Refresh List"
                    >
                      <RefreshCw className={`w-4 h-4 ${adminsLoading ? "animate-spin text-kar-red" : ""}`} />
                    </button>
                  </div>
                </div>

                {pendingAdminsCount > 0 && (
                  <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-900">
                    <div className="flex items-center gap-2.5">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span className="font-semibold">
                        <strong>{pendingAdminsCount} admin request{pendingAdminsCount === 1 ? "" : "s"}</strong> awaiting superadmin review. Approving an account immediately grants access to department coordinators.
                      </span>
                    </div>
                    {adminApprovalFilter !== "pending" && (
                      <button
                        onClick={() => setAdminApprovalFilter("pending")}
                        className="px-3 py-1 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold shrink-0 self-start sm:self-auto cursor-pointer"
                      >
                        View Pending Queue &rarr;
                      </button>
                    )}
                  </div>
                )}

                {validAdmins.length === 0 ? (
                  <p className="text-xs text-stone-400 py-6 text-center italic">No registered administrators found.</p>
                ) : filteredAdminsList.length === 0 ? (
                  <p className="text-xs text-stone-400 py-6 text-center italic">No administrators match the selected filter ({adminApprovalFilter}).</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-stone-200 text-stone-400 uppercase tracking-wider font-extrabold">
                          <th className="py-3 px-3">Admin</th>
                          <th className="py-3 px-3">College AUID / Faculty ID</th>
                          <th className="py-3 px-3">Department</th>
                          <th className="py-3 px-3">Contact</th>
                          <th className="py-3 px-3">Approval Status</th>
                          <th className="py-3 px-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {filteredAdminsList.map((adm) => {
                          const isSuperAdmin = adm.role === "SUPERADMIN";
                          return (
                            <tr 
                              key={adm.id} 
                              onClick={() => {
                                setSelectedAdmin(adm);
                                setShowAdminPassword(false);
                                setCopiedAdminPassword(false);
                                setEditingAdminPassword(false);
                                setNewAdminPasswordInput("");
                              }}
                              className="hover:bg-amber-50/50 cursor-pointer transition-colors"
                            >
                              <td className="py-3 px-3">
                                <div className="flex items-center gap-2.5">
                                  {adm.photo_url ? (
                                    <img
                                      src={adm.photo_url}
                                      alt={adm.full_name}
                                      className="w-9 h-9 rounded-xl object-cover border border-stone-200 shadow-2xs shrink-0"
                                    />
                                  ) : (
                                    <div className="w-9 h-9 rounded-xl bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-500 font-bold text-xs shrink-0">
                                      {(adm.full_name || "A").charAt(0).toUpperCase()}
                                    </div>
                                  )}
                                  <div>
                                    <span className="font-bold text-stone-900 block">{adm.full_name}</span>
                                    <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                                      <span className="text-[11px] text-stone-400">{adm.email}</span>
                                      {adm.admin_type === "FACULTY_COORDINATOR" ? (
                                        <span className="px-1.5 py-0.2 rounded text-[9px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200">
                                          Faculty ({adm.faculty_id || "ID N/A"})
                                        </span>
                                      ) : isSuperAdmin ? (
                                        <span className="px-1.5 py-0.2 rounded text-[9px] font-extrabold bg-red-50 text-kar-red border border-red-200">
                                          Super Admin
                                        </span>
                                      ) : (
                                        <span className="px-1.5 py-0.2 rounded text-[9px] font-extrabold bg-stone-100 text-stone-700 border border-stone-200">
                                          Committee Member{(adm.akv_domain || adm.volunteer_domain || adm.akv_dept) ? ` (${adm.akv_domain || adm.volunteer_domain || adm.akv_dept})` : ""}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-3 font-mono font-bold text-stone-800">
                                <div>{adm.admin_type === "FACULTY_COORDINATOR" ? (adm.faculty_id || adm.auid || "N/A") : (adm.auid || "N/A")}</div>
                              </td>
                              <td className="py-3 px-3 text-stone-600 font-medium">
                                <div>{adm.institute || "Acharya"}</div>
                                <div className="text-[11px] text-stone-400">{adm.department}</div>
                              </td>
                              <td className="py-3 px-3 text-stone-600 font-mono">
                                {adm.phone}
                              </td>
                              <td className="py-3 px-3">
                                <span className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${adm.approval_status === "APPROVED"
                                  ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                                  : adm.approval_status === "PENDING_APPROVAL"
                                    ? "bg-amber-100 text-amber-900 border border-amber-300 animate-pulse"
                                    : "bg-red-100 text-red-800 border border-red-200"
                                  }`}>
                                  {adm.approval_status}
                                </span>
                              </td>
                              <td className="py-3 px-3 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  {/* View Details & Password Button */}
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedAdmin(adm);
                                      setShowAdminPassword(false);
                                      setCopiedAdminPassword(false);
                                      setEditingAdminPassword(false);
                                      setNewAdminPasswordInput("");
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-amber-400 text-[11px] font-bold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer active:scale-95"
                                    title="View Details & Password"
                                  >
                                    <Eye className="w-3.5 h-3.5 text-amber-400" />
                                    <span className="text-white">View Details</span>
                                  </button>

                                  {/* Edit Profile Button */}
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setEditingAdmin(adm);
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-[11px] font-bold flex items-center gap-1 shadow-2xs transition-all cursor-pointer active:scale-95"
                                    title="Edit Administrator Profile"
                                  >
                                    <Pencil className="w-3.5 h-3.5 text-amber-700" />
                                    <span>Edit</span>
                                  </button>

                                  {adm.approval_status === "PENDING_APPROVAL" && (
                                    <>
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleApproveAdmin(adm.id, adm.full_name || adm.auid);
                                        }}
                                        className="p-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-bold flex items-center gap-1 shadow-xs cursor-pointer"
                                        title="Approve Admin"
                                      >
                                        <Check className="w-3.5 h-3.5" />
                                        <span>Approve</span>
                                      </button>
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleRejectAdmin(adm.id, adm.full_name || adm.auid);
                                        }}
                                        className="p-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-kar-red text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                                        title="Reject Admin"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                        <span>Reject</span>
                                      </button>
                                    </>
                                  )}

                                  {adm.approval_status === "APPROVED" && !isSuperAdmin && (
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleToggleAdmin(adm.id);
                                      }}
                                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${adm.account_status === "ACTIVE"
                                        ? "border-stone-300 text-stone-600 hover:bg-stone-100"
                                        : "border-red-300 text-red-700 bg-red-50 hover:bg-red-100"
                                        }`}
                                    >
                                      {adm.account_status === "ACTIVE" ? "Deactivate" : "Activate"}
                                    </button>
                                  )}

                                  {!isSuperAdmin ? (
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDeleteAdmin(adm.id, adm.full_name || adm.auid, adm.role);
                                      }}
                                      className="p-1.5 text-stone-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                                      title="Delete Admin"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  ) : (
                                    <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-stone-100 text-stone-500 border border-stone-200">
                                      Protected
                                    </span>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Admin Details & Password Modal */}
                {selectedAdmin && (
                  <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in"
                    onClick={(e) => e.target === e.currentTarget && setSelectedAdmin(null)}
                  >
                    <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[90vh] animate-scale-in">
                      {/* Modal Header */}
                      <div className="p-5 bg-gradient-to-r from-stone-900 to-stone-800 text-white flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {selectedAdmin.photo_url ? (
                            <img
                              src={selectedAdmin.photo_url}
                              alt={selectedAdmin.full_name}
                              className="w-11 h-11 rounded-2xl object-cover border-2 border-amber-400/60 shadow-md shrink-0"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-2xl bg-amber-500 text-stone-950 font-black text-base flex items-center justify-center shadow-md shrink-0">
                              {(selectedAdmin.full_name || "A").charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <h4 className="font-extrabold text-base text-white flex items-center gap-2">
                              <span>{selectedAdmin.full_name || "Admin"}</span>
                            </h4>
                            <div className="flex items-center gap-2 text-xs text-stone-300">
                              <span className="font-mono">{selectedAdmin.username || selectedAdmin.auid}</span>
                              <span>•</span>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-400/20 text-amber-300 border border-amber-400/30">
                                {selectedAdmin.admin_type === "FACULTY_COORDINATOR"
                                  ? "Faculty Coordinator"
                                  : selectedAdmin.role === "SUPERADMIN"
                                    ? "Super Admin"
                                    : "Working Committee"}
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedAdmin(null)}
                          className="p-2 rounded-xl text-stone-400 hover:text-white hover:bg-stone-800 transition-colors cursor-pointer"
                          aria-label="Close"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>

                      {/* Modal Body */}
                      <div className="p-4 sm:p-6 space-y-4 overflow-y-auto">
                        {/* Account Password Card */}
                        <div className="bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-amber-300/80 rounded-2xl p-4 shadow-xs space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-black uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                              <Lock className="w-3.5 h-3.5 text-amber-700" />
                              <span>Administrator Account Password</span>
                            </span>
                            <span className="text-[10px] font-bold text-amber-800 bg-amber-200/60 px-2 py-0.5 rounded-full">
                              Superadmin Access Only
                            </span>
                          </div>

                          <div className="flex items-center gap-2 bg-white p-2.5 rounded-xl border border-amber-200">
                            <div className="flex-1 font-mono text-sm font-bold text-stone-900 select-all truncate">
                              {selectedAdmin.plain_password ? (
                                showAdminPassword ? selectedAdmin.plain_password : "••••••••••••"
                              ) : (
                                <span className="text-xs text-amber-700 italic font-sans font-medium">
                                  [Password Hashed - Use "Assign New Password" below to set & view]
                                </span>
                              )}
                            </div>

                            {selectedAdmin.plain_password && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setShowAdminPassword(!showAdminPassword)}
                                  className="p-1.5 rounded-lg text-stone-600 hover:bg-amber-100 transition-colors cursor-pointer"
                                  title={showAdminPassword ? "Hide Password" : "Show Password"}
                                >
                                  {showAdminPassword ? <EyeOff className="w-4 h-4 text-stone-700" /> : <Eye className="w-4 h-4 text-stone-700" />}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(selectedAdmin.plain_password);
                                    setCopiedAdminPassword(true);
                                    setTimeout(() => setCopiedAdminPassword(false), 2000);
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold text-xs flex items-center gap-1 transition-all cursor-pointer shadow-xs active:scale-95"
                                  title="Copy Password"
                                >
                                  {copiedAdminPassword ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                                  <span>{copiedAdminPassword ? "Copied" : "Copy"}</span>
                                </button>
                              </>
                            )}
                          </div>

                          {/* Password Reset / Edit Action */}
                          {!editingAdminPassword ? (
                            <div className="flex items-center justify-between pt-1">
                              <p className="text-[10px] text-amber-800">
                                Password recorded for administrative access and credential recovery.
                              </p>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingAdminPassword(true);
                                    setNewAdminPasswordInput(selectedAdmin.plain_password || "AkvAdmin@2026");
                                  }}
                                  className="text-[11px] font-bold text-amber-900 hover:text-kar-red underline cursor-pointer"
                                >
                                  {selectedAdmin.plain_password ? "Change Password" : "Assign New Password"}
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="pt-2 border-t border-amber-200/80 space-y-2">
                              <label className="block text-[11px] font-bold text-stone-800">
                                Set New Administrator Password:
                              </label>
                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  value={newAdminPasswordInput}
                                  onChange={(e) => setNewAdminPasswordInput(e.target.value)}
                                  placeholder="Enter new password (min 4 chars)"
                                  className="flex-1 px-3 py-1.5 rounded-xl border border-stone-300 text-xs font-mono focus:ring-2 focus:ring-amber-500 focus:outline-hidden bg-white"
                                />
                                <button
                                  type="button"
                                  disabled={passwordUpdating}
                                  onClick={() => handleUpdateUserPassword(selectedAdmin.user_id || selectedAdmin.id, "admin")}
                                  className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold text-xs cursor-pointer shadow-xs disabled:opacity-50"
                                >
                                  {passwordUpdating ? "Saving..." : "Save Password"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingAdminPassword(false)}
                                  className="px-2.5 py-1.5 rounded-xl bg-stone-200 hover:bg-stone-300 text-stone-700 font-bold text-xs cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                              <div className="flex items-center gap-1.5 pt-1">
                                <span className="text-[10px] text-stone-500">Quick suggestions:</span>
                                <button
                                  type="button"
                                  onClick={() => setNewAdminPasswordInput("AkvAdmin@2026")}
                                  className="text-[10px] px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-mono font-bold hover:bg-amber-200 cursor-pointer"
                                >
                                  AkvAdmin@2026
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setNewAdminPasswordInput("Akv@2026")}
                                  className="text-[10px] px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-mono font-bold hover:bg-amber-200 cursor-pointer"
                                >
                                  Akv@2026
                                </button>
                              </div>
                              {passwordSuccessMsg && (
                                <p className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                                  <Check className="w-3.5 h-3.5" />
                                  <span>{passwordSuccessMsg}</span>
                                </p>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Full Details Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                          <div className="bg-stone-50 p-3 rounded-xl border border-stone-200 space-y-1">
                            <span className="text-[10px] font-extrabold uppercase text-stone-400 block">Username</span>
                            <p className="font-mono font-bold text-stone-900">{selectedAdmin.username || "N/A"}</p>
                          </div>

                          <div className="bg-stone-50 p-3 rounded-xl border border-stone-200 space-y-1">
                            <span className="text-[10px] font-extrabold uppercase text-stone-400 block">
                              {selectedAdmin.admin_type === "FACULTY_COORDINATOR" ? "Faculty ID / AUID" : "AUID"}
                            </span>
                            <p className="font-mono font-bold text-stone-900">
                              {selectedAdmin.faculty_id || selectedAdmin.auid || "N/A"}
                            </p>
                          </div>

                          <div className="bg-stone-50 p-3 rounded-xl border border-stone-200 space-y-1">
                            <span className="text-[10px] font-extrabold uppercase text-stone-400 block">Email</span>
                            <p className="font-bold text-stone-800 truncate">
                              <a href={`mailto:${selectedAdmin.email}`} className="text-kar-red hover:underline">
                                {selectedAdmin.email || "N/A"}
                              </a>
                            </p>
                          </div>

                          <div className="bg-stone-50 p-3 rounded-xl border border-stone-200 space-y-1">
                            <span className="text-[10px] font-extrabold uppercase text-stone-400 block">Contact Phone</span>
                            <p className="font-mono font-bold text-stone-800">
                              <a href={`tel:${selectedAdmin.phone}`} className="hover:text-kar-red">
                                {selectedAdmin.phone || "N/A"}
                              </a>
                            </p>
                          </div>

                          <div className="bg-stone-50 p-3 rounded-xl border border-stone-200 space-y-1">
                            <span className="text-[10px] font-extrabold uppercase text-stone-400 block">Institute</span>
                            <p className="font-bold text-stone-800">{selectedAdmin.institute || "Acharya"}</p>
                          </div>

                          <div className="bg-stone-50 p-3 rounded-xl border border-stone-200 space-y-1">
                            <span className="text-[10px] font-extrabold uppercase text-stone-400 block">Department</span>
                            <p className="font-bold text-stone-800">{selectedAdmin.department || "N/A"}</p>
                          </div>

                          <div className="bg-stone-50 p-3 rounded-xl border border-stone-200 space-y-1">
                            <span className="text-[10px] font-extrabold uppercase text-stone-400 block">Approval Status</span>
                            <p className="font-bold">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                selectedAdmin.approval_status === "APPROVED"
                                  ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                                  : selectedAdmin.approval_status === "PENDING_APPROVAL"
                                    ? "bg-amber-100 text-amber-900 border border-amber-300"
                                    : "bg-red-100 text-red-800 border border-red-200"
                              }`}>
                                {selectedAdmin.approval_status || "PENDING"}
                              </span>
                            </p>
                          </div>

                          <div className="bg-stone-50 p-3 rounded-xl border border-stone-200 space-y-1">
                            <span className="text-[10px] font-extrabold uppercase text-stone-400 block">Account Status</span>
                            <p className="font-bold">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-stone-100 text-stone-700 border border-stone-200">
                                {selectedAdmin.account_status || "ACTIVE"}
                              </span>
                            </p>
                          </div>
                        </div>

                        {/* Approval / Status Actions */}
                        {selectedAdmin.approval_status === "PENDING_APPROVAL" && (
                          <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-between gap-3">
                            <span className="text-xs font-bold text-amber-900">
                              This administrator account is awaiting approval.
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  handleApproveAdmin(selectedAdmin.id, selectedAdmin.full_name || selectedAdmin.auid);
                                  setSelectedAdmin(prev => prev ? { ...prev, approval_status: "APPROVED" } : null);
                                }}
                                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1 shadow-xs cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Approve</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  handleRejectAdmin(selectedAdmin.id, selectedAdmin.full_name || selectedAdmin.auid);
                                  setSelectedAdmin(prev => prev ? { ...prev, approval_status: "REJECTED" } : null);
                                }}
                                className="px-3 py-1.5 rounded-xl bg-red-100 hover:bg-red-200 text-kar-red font-bold text-xs flex items-center gap-1 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>Reject</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Modal Footer */}
                      <div className="p-4 bg-stone-50 border-t border-stone-200 flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingAdmin(selectedAdmin)}
                          className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer transition-all active:scale-95"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit Profile</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedAdmin(null)}
                          className="px-5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs shadow-xs cursor-pointer transition-all active:scale-95"
                        >
                          Close Details
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Edit Admin Modal */}
                {editingAdmin && (
                  <EditAdminModal
                    admin={editingAdmin}
                    isOpen={Boolean(editingAdmin)}
                    onClose={() => setEditingAdmin(null)}
                    onSuccess={(updated) => {
                      setAdminsList((prev) =>
                        prev.map((a) =>
                          a.id === updated.id || a.user_id === updated.user_id
                            ? { ...a, ...updated }
                            : a
                        )
                      );
                      if (
                        selectedAdmin &&
                        (selectedAdmin.id === updated.id ||
                          selectedAdmin.user_id === updated.user_id)
                      ) {
                        setSelectedAdmin((prev) => ({ ...prev, ...updated }));
                      }
                      loadAdmins(true);
                    }}
                    isDeveloperMode={isDev}
                    showError={showError}
                    showSuccess={showSuccess}
                  />
                )}
              </div>
            );
          })()}

          {/* ==================================================== */}
          {/* SECTION: MAJOR VEDIKE ACTIVITIES (v2.1.0)             */}
          {/* ==================================================== */}
          {activeSection === "activities" && (
            <div className="bg-white p-6 sm:p-7 rounded-3xl border border-stone-200 shadow-xs space-y-5 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-4">
                <div>
                  <h3 className="font-extrabold text-base text-stone-900 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-amber-500" />
                    <span>Major Vedike Activities ({activitiesList.length})</span>
                  </h3>
                  <p className="text-xs text-stone-500">
                    Manage key flagship activities, cultural drives, and annual milestones displayed across the website.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => loadActivities(true)}
                    disabled={activitiesLoading}
                    className="p-2 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50 cursor-pointer disabled:opacity-50"
                    title="Refresh List"
                  >
                    <RefreshCw className={`w-4 h-4 ${activitiesLoading ? "animate-spin text-kar-red" : ""}`} />
                  </button>
                  <button
                    onClick={() => {
                      setCurrentActivity({
                        id: null,
                        title: "",
                        title_kn: "",
                        activity_date: new Date().toISOString().split("T")[0],
                        description: "",
                        desc_kn: "",
                        image_url: "",
                        category: "Major Activity"
                      });
                      setActivityModal("new");
                    }}
                    className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-kar-red to-red-600 text-white font-extrabold text-xs shadow-md hover:shadow-lg transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Major Activity</span>
                  </button>
                </div>
              </div>

              {activitiesLoading ? (
                <div className="py-12 text-center text-stone-400 text-sm">
                  Loading activities...
                </div>
              ) : activitiesList.length === 0 ? (
                <div className="py-12 text-center text-stone-400 text-sm">
                  No major activities configured yet. Click "Add Major Activity" to create one.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {activitiesList.map((act) => (
                    <div
                      key={act.id}
                      className="rounded-2xl border border-stone-200 bg-stone-50/50 hover:shadow-md transition-shadow overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        <div className="relative h-44 w-full bg-stone-900 overflow-hidden">
                          <img
                            src={act.image || act.image_url || "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=800&q=80"}
                            alt={act.title || act.title_en}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover"
                          />
                          {act.activity_date && (
                            <span className="absolute bottom-2 left-2 px-2.5 py-1 rounded-md text-[10px] font-bold bg-black/75 text-white backdrop-blur-xs flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-amber-400" />
                              {act.activity_date}
                            </span>
                          )}
                        </div>
                        <div className="p-4 space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-extrabold text-stone-900 text-sm">
                              {act.title || act.title_en}
                            </h4>
                            {(act.title_kn || act.titleKn) && (
                              <span className="shrink-0 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300 font-kannada">
                                ಕನ್ನಡ
                              </span>
                            )}
                          </div>
                          {(act.title_kn || act.titleKn) && (
                            <p className="text-xs font-bold text-amber-800 font-kannada">
                              {act.title_kn || act.titleKn}
                            </p>
                          )}
                          <p className="text-xs text-stone-600 line-clamp-2 leading-relaxed">
                            {act.description || act.desc_en}
                          </p>
                          {(act.desc_kn || act.descKn) && (
                            <p className="text-[11px] text-stone-500 font-kannada line-clamp-2 italic border-l-2 border-amber-400 pl-2 mt-1">
                              {act.desc_kn || act.descKn}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="p-4 pt-0 border-t border-stone-200/60 mt-3 flex items-center justify-between">
                        <span className="text-[10px] font-bold text-stone-400 uppercase">
                          {act.category || "Major Activity"}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              setCurrentActivity({
                                id: act.id,
                                title: act.title || act.title_en || "",
                                title_kn: act.title_kn || act.titleKn || "",
                                activity_date: act.activity_date || "",
                                description: act.description || act.desc_en || "",
                                desc_kn: act.desc_kn || act.descKn || "",
                                image_url: act.image || act.image_url || "",
                                category: act.category || "Major Activity"
                              });
                              setActivityModal("edit");
                            }}
                            className="p-1.5 rounded-lg border border-stone-200 hover:bg-stone-200 text-stone-700 cursor-pointer"
                            title="Edit Activity"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteActivity(act.id, act.title || act.title_en)}
                            className="p-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-red-600 cursor-pointer"
                            title="Delete Activity"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ==================================================== */}
          {/* SECTION: REELS & SOCIAL POSTS (v2.1.0)               */}
          {/* ==================================================== */}
          {activeSection === "reels" && (
            <div className="bg-white p-6 sm:p-7 rounded-3xl border border-stone-200 shadow-xs space-y-5 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-4">
                <div>
                  <h3 className="font-extrabold text-base text-stone-900 flex items-center gap-2">
                    <Film className="w-5 h-5 text-pink-600" />
                    <span>Instagram Reels & Social Posts ({reelsList.length})</span>
                  </h3>
                  <p className="text-xs text-stone-500">
                    Add, edit, or remove featured Instagram reels and cultural posts displayed in the social section.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => loadReels(true)}
                    disabled={reelsLoading}
                    className="p-2 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50 cursor-pointer disabled:opacity-50"
                    title="Refresh List"
                  >
                    <RefreshCw className={`w-4 h-4 ${reelsLoading ? "animate-spin text-kar-red" : ""}`} />
                  </button>
                  <button
                    onClick={() => {
                      setCurrentReel({
                        id: null,
                        type: "REEL",
                        url: "",
                        likes: 1200,
                        description: "",
                        cover_image: "",
                        views: "15K",
                        comments: "45",
                        is_active: true
                      });
                      setReelModal("new");
                    }}
                    className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 via-pink-600 to-amber-500 text-white font-extrabold text-xs shadow-md hover:shadow-lg transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Reel / Post</span>
                  </button>
                </div>
              </div>

              {reelsLoading ? (
                <div className="py-12 text-center text-stone-400 text-sm">
                  Loading reels...
                </div>
              ) : reelsList.length === 0 ? (
                <div className="py-12 text-center text-stone-400 text-sm">
                  No custom reels or posts added yet. Default fest reels are shown on the website.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {reelsList.map((post) => (
                    <div
                      key={post.id}
                      className="rounded-2xl border border-stone-200 bg-stone-50/50 hover:shadow-md transition-shadow overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        {/* Cover Image for Reel */}
                        <div className="relative h-48 w-full bg-stone-900 overflow-hidden">
                          {post.cover_image ? (
                            <img
                              src={post.cover_image}
                              alt="Reel Cover"
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-stone-500 gap-1 bg-gradient-to-br from-stone-800 to-stone-950">
                              <Film className="w-8 h-8 text-pink-500" />
                              <span className="text-[11px]">No Cover Image</span>
                            </div>
                          )}
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-extrabold bg-black/75 text-white uppercase backdrop-blur-xs">
                            {post.type}
                          </span>
                          <div className="absolute bottom-2 right-2 flex items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-pink-600/90 text-white backdrop-blur-xs flex items-center gap-1 shadow-xs">
                              <Heart className="w-3 h-3 fill-current" />
                              {post.likes ? Number(post.likes).toLocaleString() : 0} Likes
                            </span>
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-black/75 text-white backdrop-blur-xs flex items-center gap-1 shadow-xs">
                              <Eye className="w-3 h-3 text-pink-400" />
                              {post.views || 0} Views
                            </span>
                          </div>
                        </div>

                        <div className="p-4 space-y-2">
                          <p className="text-xs text-stone-700 line-clamp-3 leading-relaxed">
                            {post.description}
                          </p>
                          <a
                            href={post.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-pink-600 hover:text-pink-700 underline truncate max-w-full"
                          >
                            <span>Watch on Instagram</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        </div>
                      </div>

                      <div className="p-4 pt-0 border-t border-stone-200/60 mt-2 flex items-center justify-between">
                        <span className="text-[10px] text-stone-400">
                          {post.views ? `${post.views} views` : "Active"}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              setCurrentReel({
                                id: post.id,
                                type: post.type || "REEL",
                                url: post.url || "",
                                likes: post.likes || 0,
                                description: post.description || "",
                                cover_image: post.cover_image || "",
                                views: post.views || "",
                                comments: post.comments || "",
                                is_active: post.is_active !== false
                              });
                              setReelModal("edit");
                            }}
                            className="p-1.5 rounded-lg border border-stone-200 hover:bg-stone-200 text-stone-700 cursor-pointer"
                            title="Edit Reel"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteReel(post.id)}
                            className="p-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-red-600 cursor-pointer"
                            title="Delete Reel"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ==================================================== */}
          {/* SECTION 3: STUDENT MANAGEMENT                       */}
          {/* ==================================================== */}
          {activeSection === "students" && (
            <div className="bg-white p-6 sm:p-7 rounded-3xl border border-stone-200 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-4">
                <div>
                  <h3 className="font-extrabold text-base text-stone-900">Student Directory & Profiles</h3>
                  <p className="text-xs text-stone-500">Manage student roles, credentials, and participation status</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                    <input
                      type="text"
                      placeholder="Search AUID, Name, Dept..."
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && loadStudents()}
                      className="pl-8 pr-3 py-1.5 rounded-xl border border-stone-300 text-xs w-48 sm:w-56 focus:outline-hidden"
                    />
                  </div>

                  <select
                    value={studentRoleFilter}
                    onChange={(e) => setStudentRoleFilter(e.target.value)}
                    className="py-1.5 px-3 rounded-xl border border-stone-300 text-xs bg-white font-bold text-stone-700"
                  >
                    <option value="ALL">All Roles</option>
                    <option value="VOLUNTEER">Volunteer</option>
                    <option value="PARTICIPANT">Participant</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => loadStudents(true)}
                    disabled={studentsLoading}
                    className="p-1.5 rounded-xl border border-stone-300 text-stone-600 hover:bg-stone-50 cursor-pointer disabled:opacity-50"
                    title="Refresh Student Directory"
                  >
                    <RefreshCw className={`w-4 h-4 ${studentsLoading ? "animate-spin text-kar-red" : ""}`} />
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-stone-200 text-stone-400 uppercase tracking-wider font-extrabold">
                      <th className="py-3 px-3">Student Name</th>
                      <th className="py-3 px-3">AUID</th>
                      <th className="py-3 px-3">Department</th>
                      <th className="py-3 px-3">Contact</th>
                      <th className="py-3 px-3">Role</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {(() => {
                      const studentList = Array.isArray(studentsData) ? studentsData : (studentsData?.students || []);
                      if (studentList.length === 0) {
                        return (
                          <tr>
                            <td colSpan={7} className="py-8 text-center text-stone-400 text-xs">
                              No students registered yet matching criteria.
                            </td>
                          </tr>
                        );
                      }
                      return studentList.map((st) => (
                        <tr key={st.id} className="hover:bg-stone-50/80">
                          <td className="py-3 px-3">
                            <span className="font-bold text-stone-900 block">{st.name}</span>
                            <span className="text-[11px] text-stone-400 font-mono">{st.registration_id}</span>
                          </td>
                          <td className="py-3 px-3 font-mono font-bold text-stone-800">
                            {st.auid}
                          </td>
                          <td className="py-3 px-3 text-stone-600">
                            {st.department}
                          </td>
                          <td className="py-3 px-3 text-stone-600 font-mono">
                            {st.phone}
                          </td>
                          <td className="py-3 px-3">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                              st.role === "VOLUNTEER"
                                ? "bg-red-100 text-kar-red"
                                : "bg-amber-100 text-amber-900"
                            }`}>
                              {st.role}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              st.account_status === "ACTIVE"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-red-100 text-red-800"
                            }`}>
                              {st.account_status}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => setEditStudent({ ...st })}
                                className="p-1.5 rounded-lg border border-stone-200 text-stone-600 hover:text-kar-red hover:border-kar-red cursor-pointer"
                                title="Edit Student"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteStudent(st.id, st.name)}
                                className="p-1.5 rounded-lg border border-stone-200 text-stone-400 hover:text-red-600 hover:border-red-300 cursor-pointer"
                                title="Delete Student"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ));
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================================================== */}
          {/* SECTION: CULTURAL EVENT REGISTRATIONS                */}
          {/* ==================================================== */}
          {activeSection === "event-registrations" && (
            <div className="bg-white p-6 sm:p-7 rounded-3xl border border-stone-200 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-4">
                <div>
                  <h3 className="font-extrabold text-base text-stone-900 flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-amber-600" />
                    <span>Cultural Event Registrations</span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-amber-100 text-amber-900">
                      {eventRegistrations.length}
                    </span>
                  </h3>
                  <p className="text-xs text-stone-500">Live roster of students registered for solo and group competitions</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openRegistrationEditor()}
                    disabled={!eventsList.length}
                    className="px-3 py-2 rounded-xl bg-amber-600 text-white text-xs font-extrabold hover:bg-amber-700 disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5 inline mr-1" />Add Registration
                  </button>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                    <input
                      type="text"
                      placeholder="Search AUID, Name, Reg ID, Team..."
                      value={eventRegSearch}
                      onChange={(e) => setEventRegSearch(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && loadEventRegistrations()}
                      className="pl-8 pr-3 py-1.5 rounded-xl border border-stone-300 text-xs w-48 sm:w-64 focus:outline-hidden"
                    />
                  </div>

                  <select
                    value={eventRegFilter}
                    onChange={(e) => setEventRegFilter(e.target.value)}
                    className="py-1.5 px-3 rounded-xl border border-stone-300 text-xs bg-white font-bold text-stone-700"
                  >
                    <option value="all">All Events</option>
                    {eventsList.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.title_en || ev.id}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => loadEventRegistrations(true)}
                    disabled={eventRegLoading}
                    className="p-1.5 rounded-xl border border-stone-300 text-stone-600 hover:bg-stone-50 cursor-pointer disabled:opacity-50"
                    title="Refresh Registrations"
                  >
                    <RefreshCw className={`w-4 h-4 ${eventRegLoading ? "animate-spin text-kar-red" : ""}`} />
                  </button>
                </div>
              </div>

              {eventRegLoading ? (
                <div className="py-12 text-center text-stone-400 text-xs">
                  Loading event registrations...
                </div>
              ) : eventRegistrations.length === 0 ? (
                <div className="py-12 text-center text-stone-400 text-xs bg-stone-50 rounded-2xl border border-dashed border-stone-200">
                  No event registrations found matching current filter or search.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-stone-200 text-stone-400 uppercase tracking-wider font-extrabold">
                        <th className="py-3 px-3">Reg ID</th>
                        <th className="py-3 px-3">Event</th>
                        <th className="py-3 px-3">Participant / Lead</th>
                        <th className="py-3 px-3">AUID</th>
                        <th className="py-3 px-3">Format & Team Members</th>
                        <th className="py-3 px-3">Department & Institute</th>
                        <th className="py-3 px-3 text-right">Status</th>
                        <th className="py-3 px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {eventRegistrations.map((reg) => {
                        let members = [];
                        if (reg.is_team && reg.team_members) {
                          try {
                            members = typeof reg.team_members === "string" ? JSON.parse(reg.team_members) : reg.team_members;
                          } catch (e) {
                            members = [];
                          }
                        }

                        const eventObj = eventsList.find(e => e.id === reg.event_id);
                        const eventTitle = eventObj ? (eventObj.title_en || eventObj.title_kn || reg.event_id) : reg.event_id;

                        return (
                            <tr 
                              key={reg.id || reg.registration_id} 
                              onClick={() => {
                                if (reg.is_team) setSelectedGroupRegistration(reg);
                              }}
                              className={`transition-colors ${reg.is_team ? "hover:bg-purple-50/40 cursor-pointer" : "hover:bg-amber-50/20"}`}
                            >
                              <td className="py-3 px-3 font-mono font-bold text-amber-900">
                                {reg.registration_id}
                              </td>
                              <td className="py-3 px-3">
                                <span className="font-extrabold text-stone-900 block leading-tight">{eventTitle}</span>
                                <span className="text-[10px] font-mono text-kar-red font-bold bg-red-50 border border-red-100 px-1.5 py-0.5 rounded-md inline-block mt-1">
                                  ID: {reg.event_id}
                                </span>
                                <span className="text-[10px] text-stone-400 block mt-0.5">
                                  {new Date(reg.created_at || Date.now()).toLocaleDateString("en-IN")}
                                </span>
                              </td>
                              <td className="py-3 px-3">
                                <span className="font-bold text-stone-900 block">{reg.full_name}</span>
                                <span className="text-[11px] text-stone-500 font-mono">
                                  {reg.phone} {reg.email ? `• ${reg.email}` : ""}
                                </span>
                                {reg.instagram_username && (
                                  <div className="mt-1 flex items-center gap-1.5 text-[11px]">
                                    <span className="font-bold text-pink-700 bg-pink-50 border border-pink-200 px-1.5 py-0.5 rounded-md inline-flex items-center gap-1">
                                      <Instagram className="w-3 h-3 text-pink-600" />
                                      {reg.instagram_username.startsWith("@") ? reg.instagram_username : `@${reg.instagram_username}`}
                                    </span>
                                    {reg.instagram_profile_link && (
                                      <a
                                        href={reg.instagram_profile_link}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-pink-600 hover:text-pink-900 underline text-[10px]"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        Profile ↗
                                      </a>
                                    )}
                                  </div>
                                )}
                              </td>
                              <td className="py-3 px-3 font-mono font-bold text-stone-800">
                                {reg.auid || reg.usn}
                              </td>
                              <td className="py-3 px-3">
                                {reg.is_team ? (
                                  <div className="space-y-1">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedGroupRegistration(reg);
                                      }}
                                      className="px-2.5 py-1 rounded-xl text-[10px] font-black bg-purple-100 hover:bg-purple-200 text-purple-900 border border-purple-200 inline-flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer text-left"
                                      title="Click to view full group details"
                                    >
                                      <Users className="w-3.5 h-3.5 text-purple-700" />
                                      <span>Team: {reg.team_name || "Group"} ({members.length + 1} members)</span>
                                      <span className="text-purple-600 font-bold ml-0.5">↗</span>
                                    </button>
                                    {members.length > 0 && (
                                      <div className="text-[10px] text-stone-600 bg-stone-50 p-1.5 rounded-lg border border-stone-200 space-y-0.5 max-w-xs">
                                        {members.slice(0, 2).map((m, idx) => (
                                          <div key={idx} className="truncate">
                                            • <strong className="text-stone-800">{m.name}</strong> ({m.auid || m.usn || m.faculty_id || "ID"}) - {m.department || "Dept"}
                                          </div>
                                        ))}
                                        {members.length > 2 && (
                                          <div className="text-[9px] text-stone-400 font-semibold italic">
                                            +{members.length - 2} more members (Tap to view full roster)
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900">
                                    Solo Participant
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-3 text-stone-600">
                                <span className="font-semibold block">{reg.department}</span>
                                <span className="text-[10px] text-stone-400 block truncate max-w-xs">{reg.institute}</span>
                              </td>
                              <td className="py-3 px-3 text-right">
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                  {reg.status || "Registered"}
                                </span>
                              </td>
                              <td className="py-3 px-3 text-right whitespace-nowrap">
                                <button type="button" onClick={(e) => { e.stopPropagation(); openRegistrationEditor(reg); }} className="p-1.5 rounded-lg text-stone-600 hover:bg-amber-100 hover:text-amber-800" title="Edit registration" aria-label={`Edit ${reg.registration_id}`}>
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button type="button" onClick={(e) => { e.stopPropagation(); handleDeleteEventRegistration(reg); }} className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-100" title="Delete registration" aria-label={`Delete ${reg.registration_id}`}>
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

              {registrationEditor && (
                <div className="fixed inset-0 z-[100] bg-stone-950/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && setRegistrationEditor(null)}>
                  <form onSubmit={handleSaveEventRegistration} className="bg-white w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-3xl shadow-2xl p-5 sm:p-7 space-y-4">
                    <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                      <div>
                        <h3 className="text-lg font-extrabold text-stone-900">{registrationEditor.id ? "Modify Cultural Event Registration" : "Add Cultural Event Registration"}</h3>
                        {registrationEditor.registration_id && <p className="text-xs text-stone-500 font-mono mt-1">{registrationEditor.registration_id}</p>}
                      </div>
                      <button type="button" onClick={() => setRegistrationEditor(null)} className="p-2 rounded-xl hover:bg-stone-100" aria-label="Close"><X className="w-5 h-5" /></button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="text-xs font-bold text-stone-700">Event
                        <select required value={registrationEditor.event_id} onChange={(e) => setRegistrationEditor({ ...registrationEditor, event_id: e.target.value })} className="w-full mt-1 p-2.5 border border-stone-300 rounded-xl bg-white">
                          {eventsList.map((ev) => <option key={ev.id} value={ev.id}>{ev.title_en || ev.id}</option>)}
                        </select>
                      </label>
                      <label className="text-xs font-bold text-stone-700">Participant name
                        <input required minLength="2" maxLength="100" value={registrationEditor.full_name} onChange={(e) => setRegistrationEditor({ ...registrationEditor, full_name: e.target.value })} className="w-full mt-1 p-2.5 border border-stone-300 rounded-xl" />
                      </label>
                      <label className="text-xs font-bold text-stone-700">AUID
                        <input required minLength="3" value={registrationEditor.auid} onChange={(e) => setRegistrationEditor({ ...registrationEditor, auid: e.target.value })} className="w-full mt-1 p-2.5 border border-stone-300 rounded-xl" />
                      </label>
                      <label className="text-xs font-bold text-stone-700">USN
                        <input value={registrationEditor.usn} onChange={(e) => setRegistrationEditor({ ...registrationEditor, usn: e.target.value })} className="w-full mt-1 p-2.5 border border-stone-300 rounded-xl" />
                      </label>
                      <label className="text-xs font-bold text-stone-700">Institute
                        <input required value={registrationEditor.institute} onChange={(e) => setRegistrationEditor({ ...registrationEditor, institute: e.target.value })} className="w-full mt-1 p-2.5 border border-stone-300 rounded-xl" />
                      </label>
                      <label className="text-xs font-bold text-stone-700">Department
                        <input required value={registrationEditor.department} onChange={(e) => setRegistrationEditor({ ...registrationEditor, department: e.target.value })} className="w-full mt-1 p-2.5 border border-stone-300 rounded-xl" />
                      </label>
                      <label className="text-xs font-bold text-stone-700">Email
                        <input required type="email" value={registrationEditor.email} onChange={(e) => setRegistrationEditor({ ...registrationEditor, email: e.target.value })} className="w-full mt-1 p-2.5 border border-stone-300 rounded-xl" />
                      </label>
                      <label className="text-xs font-bold text-stone-700">Phone
                        <input required type="tel" value={registrationEditor.phone} onChange={(e) => setRegistrationEditor({ ...registrationEditor, phone: e.target.value })} className="w-full mt-1 p-2.5 border border-stone-300 rounded-xl" />
                      </label>
                      <label className="text-xs font-bold text-stone-700">Year of study
                        <select value={registrationEditor.semester} onChange={(e) => setRegistrationEditor({ ...registrationEditor, semester: e.target.value })} className="w-full mt-1 p-2.5 border border-stone-300 rounded-xl bg-white">
                          {[1, 2, 3, 4, 5, 6].map((year) => <option key={year} value={year}>{year}</option>)}
                        </select>
                      </label>
                      <label className="text-xs font-bold text-stone-700">Section
                        <input value={registrationEditor.section} onChange={(e) => setRegistrationEditor({ ...registrationEditor, section: e.target.value })} className="w-full mt-1 p-2.5 border border-stone-300 rounded-xl" />
                      </label>
                      <label className="text-xs font-bold text-stone-700">Gender
                        <select value={registrationEditor.gender} onChange={(e) => setRegistrationEditor({ ...registrationEditor, gender: e.target.value })} className="w-full mt-1 p-2.5 border border-stone-300 rounded-xl bg-white">
                          {["Other", "Male", "Female"].map((gender) => <option key={gender}>{gender}</option>)}
                        </select>
                      </label>
                      <label className="text-xs font-bold text-stone-700">Instagram Username
                        <input value={registrationEditor.instagram_username || ""} onChange={(e) => setRegistrationEditor({ ...registrationEditor, instagram_username: e.target.value })} placeholder="e.g. your_handle" className="w-full mt-1 p-2.5 border border-stone-300 rounded-xl" />
                      </label>
                      <label className="text-xs font-bold text-stone-700">Instagram Profile Link
                        <input value={registrationEditor.instagram_profile_link || ""} onChange={(e) => setRegistrationEditor({ ...registrationEditor, instagram_profile_link: e.target.value })} placeholder="https://instagram.com/your_handle" className="w-full mt-1 p-2.5 border border-stone-300 rounded-xl" />
                      </label>
                      {registrationEditor.id && <label className="text-xs font-bold text-stone-700">Registration status
                        <select value={registrationEditor.status} onChange={(e) => setRegistrationEditor({ ...registrationEditor, status: e.target.value })} className="w-full mt-1 p-2.5 border border-stone-300 rounded-xl bg-white">
                          {["Registered", "Checked In", "Cancelled"].map((value) => <option key={value}>{value}</option>)}
                        </select>
                      </label>}
                      <label className="flex items-center gap-2 text-xs font-bold text-stone-700 sm:col-span-2">
                        <input type="checkbox" checked={registrationEditor.is_team} onChange={(e) => setRegistrationEditor({ ...registrationEditor, is_team: e.target.checked })} /> Team registration
                      </label>
                      {registrationEditor.is_team && <>
                        <label className="text-xs font-bold text-stone-700">Team name
                          <input value={registrationEditor.team_name} onChange={(e) => setRegistrationEditor({ ...registrationEditor, team_name: e.target.value })} className="w-full mt-1 p-2.5 border border-stone-300 rounded-xl" />
                        </label>
                        <label className="text-xs font-bold text-stone-700 sm:col-span-2">Additional team members (JSON array)
                          <textarea rows="4" value={registrationEditor.team_members_json} onChange={(e) => setRegistrationEditor({ ...registrationEditor, team_members_json: e.target.value })} placeholder='[{"name":"Member name","auid":"AIT...","department":"CSE"}]' className="w-full mt-1 p-2.5 border border-stone-300 rounded-xl font-mono text-xs" />
                        </label>
                      </>}
                    </div>
                    <div className="flex justify-end gap-2 border-t border-stone-100 pt-4">
                      <button type="button" onClick={() => setRegistrationEditor(null)} className="px-4 py-2.5 rounded-xl border border-stone-300 text-sm font-bold text-stone-600">Cancel</button>
                      <button type="submit" disabled={registrationSaving} className="px-5 py-2.5 rounded-xl bg-amber-600 text-white text-sm font-extrabold hover:bg-amber-700 disabled:opacity-50">{registrationSaving ? "Saving…" : "Save Registration"}</button>
                    </div>
                  </form>
                </div>
              )}

              {/* Group Event Registration Details Popup Modal (v2.3.8) */}
              {selectedGroupRegistration && (() => {
                let parsedMembers = [];
                if (selectedGroupRegistration.team_members) {
                  try {
                    parsedMembers = typeof selectedGroupRegistration.team_members === "string" 
                      ? JSON.parse(selectedGroupRegistration.team_members) 
                      : selectedGroupRegistration.team_members;
                  } catch (e) {
                    parsedMembers = [];
                  }
                }
                const ev = eventsList.find(e => e.id === selectedGroupRegistration.event_id);
                const evName = ev ? (ev.title_en || ev.title_kn || selectedGroupRegistration.event_id) : selectedGroupRegistration.event_id;

                return (
                  <div 
                    className="fixed inset-0 z-[110] bg-stone-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
                    onClick={(e) => e.target === e.currentTarget && setSelectedGroupRegistration(null)}
                  >
                    <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[92vh]">
                      {/* Modal Header */}
                      <div className="bg-gradient-to-r from-purple-900 via-stone-900 to-stone-950 p-4 sm:p-5 text-white flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-2xl bg-purple-600 flex items-center justify-center text-white shadow-sm shrink-0">
                            <Users className="w-5 h-5 text-purple-200" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-black text-base text-white">
                                {selectedGroupRegistration.team_name || "Group Event Registration"}
                              </h3>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-purple-400 text-purple-950 uppercase">
                                Group Event
                              </span>
                            </div>
                            <p className="text-xs text-stone-300 mt-0.5">
                              Event: <strong className="text-amber-300">{evName}</strong> (ID: <span className="font-mono">{selectedGroupRegistration.event_id}</span>)
                            </p>
                          </div>
                        </div>
                        <button 
                          onClick={() => setSelectedGroupRegistration(null)} 
                          className="p-2 rounded-xl text-stone-400 hover:text-white hover:bg-stone-800 transition-colors cursor-pointer"
                          aria-label="Close"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>

                      {/* Modal Body */}
                      <div className="p-4 sm:p-6 space-y-5 overflow-y-auto">
                        {/* Summary Badges */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                          <div className="bg-stone-50 p-3 rounded-xl border border-stone-200">
                            <span className="text-[10px] font-extrabold uppercase text-stone-400 block">Registration ID</span>
                            <span className="font-mono font-bold text-stone-900">{selectedGroupRegistration.registration_id}</span>
                          </div>
                          <div className="bg-stone-50 p-3 rounded-xl border border-stone-200">
                            <span className="text-[10px] font-extrabold uppercase text-stone-400 block">Status</span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200 inline-block mt-0.5">
                              {selectedGroupRegistration.status || "Registered"}
                            </span>
                          </div>
                          <div className="bg-stone-50 p-3 rounded-xl border border-stone-200">
                            <span className="text-[10px] font-extrabold uppercase text-stone-400 block">Total Team Size</span>
                            <span className="font-black text-stone-900">{parsedMembers.length + 1} Members</span>
                          </div>
                          <div className="bg-stone-50 p-3 rounded-xl border border-stone-200">
                            <span className="text-[10px] font-extrabold uppercase text-stone-400 block">Registered On</span>
                            <span className="font-bold text-stone-700">{new Date(selectedGroupRegistration.created_at || Date.now()).toLocaleDateString("en-IN")}</span>
                          </div>
                        </div>

                        {/* Team Leader Card */}
                        <div className="bg-purple-50/70 border border-purple-200 rounded-2xl p-4 space-y-2">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-black uppercase tracking-wider text-purple-900 flex items-center gap-1.5">
                              <Trophy className="w-4 h-4 text-purple-700" />
                              <span>Team Leader / Primary Registrant</span>
                            </h4>
                            <span className="text-[10px] font-extrabold text-purple-700 bg-purple-200/60 px-2 py-0.5 rounded-full">
                              Lead Contact
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-xs">
                            <div>
                              <span className="text-[10px] text-stone-500 block">Full Name:</span>
                              <strong className="text-stone-900 text-sm">{selectedGroupRegistration.full_name}</strong>
                            </div>
                            <div>
                              <span className="text-[10px] text-stone-500 block">AUID / USN:</span>
                              <strong className="font-mono text-stone-900">{selectedGroupRegistration.auid || selectedGroupRegistration.usn || "N/A"}</strong>
                            </div>
                            <div>
                              <span className="text-[10px] text-stone-500 block">Phone:</span>
                              <span className="font-mono text-stone-800">{selectedGroupRegistration.phone}</span>
                            </div>
                            <div>
                              <span className="text-[10px] text-stone-500 block">Email:</span>
                              <span className="text-stone-800 truncate block">{selectedGroupRegistration.email || "N/A"}</span>
                            </div>
                            <div>
                              <span className="text-[10px] text-stone-500 block">Institute:</span>
                              <span className="text-stone-800">{selectedGroupRegistration.institute}</span>
                            </div>
                            <div>
                              <span className="text-[10px] text-stone-500 block">Department & Semester:</span>
                              <span className="text-stone-800">{selectedGroupRegistration.department} {selectedGroupRegistration.semester ? `(Sem ${selectedGroupRegistration.semester})` : ""}</span>
                            </div>
                          </div>
                        </div>

                        {/* Additional Team Members Roster */}
                        <div className="space-y-2.5">
                          <h4 className="text-xs font-black uppercase tracking-wider text-stone-700 flex items-center justify-between">
                            <span>Team Members Roster ({parsedMembers.length})</span>
                            <span className="text-[11px] font-normal text-stone-400">All registered squad members</span>
                          </h4>

                          {parsedMembers.length === 0 ? (
                            <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 text-center text-xs text-stone-500">
                              No additional team members listed.
                            </div>
                          ) : (
                            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                              {parsedMembers.map((m, idx) => (
                                <div key={idx} className="p-3 bg-stone-50 hover:bg-stone-100/80 rounded-xl border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs transition-colors">
                                  <div className="flex items-center gap-2.5">
                                    <span className="w-6 h-6 rounded-lg bg-stone-200 text-stone-700 font-black text-xs flex items-center justify-center shrink-0">
                                      {idx + 2}
                                    </span>
                                    <div>
                                      <strong className="text-stone-900 text-sm block">{m.name}</strong>
                                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-stone-500 mt-0.5">
                                        <span className="font-mono font-bold text-stone-700 bg-white px-1.5 py-0.5 rounded border border-stone-200">
                                          {m.auid || m.usn || m.faculty_id || "ID"}
                                        </span>
                                        <span>•</span>
                                        <span>{m.department || "Dept"}</span>
                                        {m.institute && <span>({m.institute})</span>}
                                      </div>
                                    </div>
                                  </div>
                                  {(m.phone || m.email) && (
                                    <div className="text-[11px] font-mono text-stone-600 sm:text-right shrink-0">
                                      {m.phone && <div>{m.phone}</div>}
                                      {m.email && <div className="text-stone-400 text-[10px]">{m.email}</div>}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Modal Footer */}
                      <div className="bg-stone-50 p-3 sm:p-4 border-t border-stone-200 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setSelectedGroupRegistration(null)}
                          className="px-5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs cursor-pointer transition-colors shadow-xs"
                        >
                          Close Details
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* ==================================================== */}
          {/* SECTION 4: VOLUNTEER ROSTER (AUTO-GENERATED)         */}
          {/* ==================================================== */}
          {activeSection === "volunteers" && (
            <div className="bg-white p-6 sm:p-7 rounded-3xl border border-stone-200 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-4">
                <div>
                  <h3 className="font-extrabold text-base text-stone-900">Volunteer Directory (Auto-Populated)</h3>
                  <p className="text-xs text-stone-500">
                    Sourced directly from student registrations where <code>role = VOLUNTEER</code>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => loadVolunteers(true)}
                  disabled={volunteersLoading}
                  className="p-2 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50 cursor-pointer disabled:opacity-50 self-start"
                  title="Refresh Volunteer Directory"
                >
                  <RefreshCw className={`w-4 h-4 ${volunteersLoading ? "animate-spin text-kar-red" : ""}`} />
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-stone-200 text-stone-400 uppercase tracking-wider font-extrabold">
                      <th className="py-3 px-3">Volunteer Name</th>
                      <th className="py-3 px-3">AUID</th>
                      <th className="py-3 px-3">Domain</th>
                      <th className="py-3 px-3">Department</th>
                      <th className="py-3 px-3">Contact</th>
                      <th className="py-3 px-3">Today's Status</th>
                      <th className="py-3 px-3">Days Present</th>
                      <th className="py-3 px-3 text-right">Profile & Password</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {volunteersList.map((vol) => (
                      <tr 
                        key={vol.user_id} 
                        onClick={() => {
                          setSelectedVolunteer(vol);
                          setShowVolunteerPassword(false);
                          setCopiedVolunteerPassword(false);
                        }}
                        className="hover:bg-red-50/40 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-3 font-bold text-stone-900">
                          {vol.name}
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-stone-700">
                          {vol.auid}
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-extrabold text-kar-red bg-red-50 border border-red-100 px-2 py-0.5 rounded-md text-[11px]">
                            {vol.volunteer_domain || "General"}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-stone-600">
                          {vol.department}
                        </td>
                        <td className="py-3 px-3 font-mono text-stone-600">
                          {vol.phone}
                        </td>
                        <td className="py-3 px-3">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${vol.today_attendance === "PRESENT"
                            ? "bg-emerald-100 text-emerald-800"
                            : vol.today_attendance === "ABSENT"
                              ? "bg-red-100 text-red-800"
                              : "bg-stone-100 text-stone-500"
                            }`}>
                            {vol.today_attendance}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-extrabold text-stone-800">
                          {vol.total_days_present} days
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedVolunteer(vol);
                                setShowVolunteerPassword(false);
                                setCopiedVolunteerPassword(false);
                              }}
                              className="px-2.5 py-1 rounded-xl text-[11px] font-black bg-stone-900 hover:bg-stone-800 text-white inline-flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer active:scale-95"
                            >
                              <Eye className="w-3.5 h-3.5 text-amber-400" />
                              <span>View Details</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingVolunteer(vol);
                              }}
                              className="px-2.5 py-1 rounded-xl text-[11px] font-black bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 inline-flex items-center gap-1 shadow-2xs transition-all cursor-pointer active:scale-95"
                              title="Edit Volunteer Profile"
                            >
                              <Pencil className="w-3.5 h-3.5 text-amber-700" />
                              <span>Edit</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Volunteer Registration Details & Account Password Popup Modal (v2.3.8) */}
              {selectedVolunteer && (
                <div 
                  className="fixed inset-0 z-[110] bg-stone-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
                  onClick={(e) => e.target === e.currentTarget && setSelectedVolunteer(null)}
                >
                  <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[92vh]">
                    {/* Modal Header */}
                    <div className="bg-gradient-to-r from-stone-900 to-stone-950 p-4 sm:p-5 text-white flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-kar-red to-red-600 flex items-center justify-center text-white font-black text-sm shadow-sm overflow-hidden shrink-0">
                          {selectedVolunteer.photo_url ? (
                            <img src={selectedVolunteer.photo_url} alt={selectedVolunteer.name} className="w-full h-full object-cover" />
                          ) : (
                            <span>{selectedVolunteer.name?.slice(0, 2)?.toUpperCase() || "VO"}</span>
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-black text-base text-white">
                              {selectedVolunteer.name}
                            </h3>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-400 text-stone-950">
                              VOLUNTEER
                            </span>
                          </div>
                          <p className="text-xs text-stone-300 font-mono mt-0.5">
                            AUID: <strong className="text-amber-300">{selectedVolunteer.auid}</strong>
                            {selectedVolunteer.registration_id && (
                              <span> • Reg ID: <strong className="text-stone-200">{selectedVolunteer.registration_id}</strong></span>
                            )}
                          </p>
                        </div>
                      </div>
                      <button 
                        onClick={() => setSelectedVolunteer(null)} 
                        className="p-2 rounded-xl text-stone-400 hover:text-white hover:bg-stone-800 transition-colors cursor-pointer"
                        aria-label="Close"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    {/* Modal Body */}
                    <div className="p-4 sm:p-6 space-y-4 overflow-y-auto">
                      {/* Account Password Card */}
                      <div className="bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-amber-300/80 rounded-2xl p-4 shadow-xs space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-black uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                            <Lock className="w-3.5 h-3.5 text-amber-700" />
                            <span>Volunteer Account Password</span>
                          </span>
                          <span className="text-[10px] font-bold text-amber-800 bg-amber-200/60 px-2 py-0.5 rounded-full">
                            Superadmin Access Only
                          </span>
                        </div>

                        <div className="flex items-center gap-2 bg-white p-2.5 rounded-xl border border-amber-200">
                          <div className="flex-1 font-mono text-sm font-bold text-stone-900 select-all truncate">
                            {selectedVolunteer.plain_password ? (
                              showVolunteerPassword ? selectedVolunteer.plain_password : "••••••••••••"
                            ) : (
                              <span className="text-xs text-amber-700 italic font-sans font-medium">
                                [Password Hashed - Use "Assign New Password" below to set & view]
                              </span>
                            )}
                          </div>

                          {selectedVolunteer.plain_password && (
                            <>
                              <button
                                type="button"
                                onClick={() => setShowVolunteerPassword(!showVolunteerPassword)}
                                className="p-1.5 rounded-lg text-stone-600 hover:bg-amber-100 transition-colors cursor-pointer"
                                title={showVolunteerPassword ? "Hide Password" : "Show Password"}
                              >
                                {showVolunteerPassword ? <EyeOff className="w-4 h-4 text-stone-700" /> : <Eye className="w-4 h-4 text-stone-700" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(selectedVolunteer.plain_password);
                                  setCopiedVolunteerPassword(true);
                                  setTimeout(() => setCopiedVolunteerPassword(false), 2000);
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold text-xs flex items-center gap-1 transition-all cursor-pointer shadow-xs active:scale-95"
                                title="Copy Password"
                              >
                                {copiedVolunteerPassword ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                                <span>{copiedVolunteerPassword ? "Copied" : "Copy"}</span>
                              </button>
                            </>
                          )}
                        </div>
                        {/* Password Reset / Edit Action */}
                        {!editingVolunteerPassword ? (
                          <div className="flex items-center justify-between pt-1">
                            <p className="text-[10px] text-amber-800">
                              Password recorded for administrative support and recovery.
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingVolunteerPassword(true);
                                setNewVolunteerPasswordInput(selectedVolunteer.plain_password || "Akv@2026");
                              }}
                              className="text-[11px] font-bold text-amber-900 hover:text-kar-red underline cursor-pointer shrink-0"
                            >
                              {selectedVolunteer.plain_password ? "Change Password" : "Assign New Password"}
                            </button>
                          </div>
                        ) : (
                          <div className="pt-2 border-t border-amber-200/80 space-y-2">
                            <label className="block text-[11px] font-bold text-stone-800">
                              Set New Password:
                            </label>
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={newVolunteerPasswordInput}
                                onChange={(e) => setNewVolunteerPasswordInput(e.target.value)}
                                placeholder="Enter new password (min 4 chars)"
                                className="flex-1 px-3 py-1.5 rounded-xl border border-stone-300 text-xs font-mono focus:ring-2 focus:ring-amber-500 focus:outline-hidden bg-white"
                              />
                              <button
                                type="button"
                                disabled={passwordUpdating}
                                onClick={() => handleUpdateUserPassword(selectedVolunteer.id || selectedVolunteer.user_id, "volunteer")}
                                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold text-xs cursor-pointer shadow-xs disabled:opacity-50"
                              >
                                {passwordUpdating ? "Saving..." : "Save Password"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingVolunteerPassword(false)}
                                className="px-2.5 py-1.5 rounded-xl bg-stone-200 hover:bg-stone-300 text-stone-700 font-bold text-xs cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                            <div className="flex items-center gap-1.5 pt-1">
                              <span className="text-[10px] text-stone-500">Quick suggestion:</span>
                              <button
                                type="button"
                                onClick={() => setNewVolunteerPasswordInput("Akv@2026")}
                                className="text-[10px] px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-mono font-bold hover:bg-amber-200 cursor-pointer"
                              >
                                Akv@2026
                              </button>
                            </div>
                            {passwordSuccessMsg && (
                              <p className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                                <Check className="w-3.5 h-3.5" />
                                <span>{passwordSuccessMsg}</span>
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Full Details Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                        <div className="bg-stone-50 p-3 rounded-xl border border-stone-200 space-y-1">
                          <span className="text-[10px] font-extrabold uppercase text-stone-400 block">Volunteer Domain</span>
                          <p className="font-black text-kar-red text-sm">
                            {selectedVolunteer.volunteer_domain || "General Volunteer"}
                          </p>
                        </div>

                        <div className="bg-stone-50 p-3 rounded-xl border border-stone-200 space-y-1">
                          <span className="text-[10px] font-extrabold uppercase text-stone-400 block">Account Status</span>
                          <p className="font-extrabold text-stone-900">
                            <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-100 text-emerald-800 border border-emerald-200">
                              {selectedVolunteer.account_status || "Active"}
                            </span>
                          </p>
                        </div>

                        <div className="bg-stone-50 p-3 rounded-xl border border-stone-200 space-y-1">
                          <span className="text-[10px] font-extrabold uppercase text-stone-400 block">Phone Number</span>
                          <p className="font-bold font-mono text-stone-900">{selectedVolunteer.phone || "Not provided"}</p>
                        </div>

                        <div className="bg-stone-50 p-3 rounded-xl border border-stone-200 space-y-1">
                          <span className="text-[10px] font-extrabold uppercase text-stone-400 block">Email Address</span>
                          <p className="font-medium text-stone-800 truncate" title={selectedVolunteer.email}>{selectedVolunteer.email || "Not provided"}</p>
                        </div>

                        <div className="bg-stone-50 p-3 rounded-xl border border-stone-200 space-y-1">
                          <span className="text-[10px] font-extrabold uppercase text-stone-400 block">Institute</span>
                          <p className="font-bold text-stone-900">{selectedVolunteer.institute || "Acharya Institutes"}</p>
                        </div>

                        <div className="bg-stone-50 p-3 rounded-xl border border-stone-200 space-y-1">
                          <span className="text-[10px] font-extrabold uppercase text-stone-400 block">Department / Branch</span>
                          <p className="font-bold text-stone-900">{selectedVolunteer.department || "N/A"}</p>
                        </div>

                        <div className="bg-stone-50 p-3 rounded-xl border border-stone-200 space-y-1">
                          <span className="text-[10px] font-extrabold uppercase text-stone-400 block">Semester & Section</span>
                          <p className="font-bold text-stone-900">
                            Semester {selectedVolunteer.semester || "N/A"} • Section {selectedVolunteer.section || "N/A"}
                          </p>
                        </div>

                        <div className="bg-stone-50 p-3 rounded-xl border border-stone-200 space-y-1">
                          <span className="text-[10px] font-extrabold uppercase text-stone-400 block">Gender</span>
                          <p className="font-bold text-stone-900">{selectedVolunteer.gender || "Not specified"}</p>
                        </div>

                        <div className="bg-stone-50 p-3 rounded-xl border border-stone-200 space-y-1">
                          <span className="text-[10px] font-extrabold uppercase text-stone-400 block">Today's Attendance</span>
                          <p className="font-bold">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                              selectedVolunteer.today_attendance === "PRESENT"
                                ? "bg-emerald-100 text-emerald-800"
                                : selectedVolunteer.today_attendance === "ABSENT"
                                ? "bg-red-100 text-red-800"
                                : "bg-stone-200 text-stone-600"
                            }`}>
                              {selectedVolunteer.today_attendance || "NOT MARKED"}
                            </span>
                          </p>
                        </div>

                        <div className="bg-stone-50 p-3 rounded-xl border border-stone-200 space-y-1">
                          <span className="text-[10px] font-extrabold uppercase text-stone-400 block">Total Days Present</span>
                          <p className="font-black text-stone-900">{selectedVolunteer.total_days_present || 0} Days</p>
                        </div>
                      </div>

                      {selectedVolunteer.created_at && (
                        <div className="text-[11px] text-stone-400 text-center font-mono">
                          Registration Date: {new Date(selectedVolunteer.created_at).toLocaleString("en-IN")}
                        </div>
                      )}
                    </div>

                    {/* Modal Footer */}
                    <div className="bg-stone-50 p-3 sm:p-4 border-t border-stone-200 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingVolunteer(selectedVolunteer)}
                        className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer transition-all active:scale-95"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit Profile</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedVolunteer(null)}
                        className="px-5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs cursor-pointer transition-colors shadow-xs"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Edit Volunteer Modal */}
              {editingVolunteer && (
                <EditVolunteerModal
                  volunteer={editingVolunteer}
                  isOpen={Boolean(editingVolunteer)}
                  onClose={() => setEditingVolunteer(null)}
                  onSuccess={(updated) => {
                    setVolunteersList((prev) =>
                      prev.map((v) =>
                        v.id === updated.id || v.user_id === updated.user_id
                          ? { ...v, ...updated }
                          : v
                      )
                    );
                    if (
                      selectedVolunteer &&
                      (selectedVolunteer.id === updated.id ||
                        selectedVolunteer.user_id === updated.user_id)
                    ) {
                      setSelectedVolunteer((prev) => ({ ...prev, ...updated }));
                    }
                    loadVolunteers(true);
                  }}
                  isDeveloperMode={isDev}
                  showError={showError}
                  showSuccess={showSuccess}
                />
              )}
            </div>
          )}

          {/* ==================================================== */}
          {/* SECTION 5: OFFICIAL ATTENDANCE OVERSIGHT & EDIT      */}
          {/* ==================================================== */}
          {activeSection === "attendance" && (
            <div className="bg-white p-6 sm:p-7 rounded-3xl border border-stone-200 shadow-xs space-y-6">
              {/* Header & Controls */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-stone-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-base sm:text-lg text-stone-900 flex items-center gap-2">
                      <Clock className="w-5 h-5 text-kar-red" />
                      <span>Volunteer Attendance — {selectedOfficialDate || "Select Date"}</span>
                    </h3>
                    {officialAttendanceSession.is_submitted ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-red-100 text-red-800 border border-red-200 flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        <span>SUBMITTED & LOCKED</span>
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>OPEN FOR MARKING</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Superadmin controls: Mark check-in and check-out for volunteers via QR scan or manual entry, Indian Standard Time (IST) timestamps, edit times, and unlock sessions.
                  </p>
                </div>

                {/* Superadmin Actions: Scan QR, Export & Unlock */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSuperAdminScannedVolunteer(null);
                      setSuperAdminScannerFeedback("");
                      setShowSuperAdminVolunteerScanner(true);
                    }}
                    disabled={isAttendanceCutoffPassed}
                    className="px-3.5 py-2 rounded-xl text-xs font-black text-white bg-emerald-600 hover:bg-emerald-700 flex items-center gap-1.5 transition-all shadow-xs cursor-pointer active:scale-95 disabled:opacity-50"
                    title="Scan Volunteer QR Pass"
                  >
                    <Scan className="w-4 h-4 text-emerald-200" />
                    <span>Scan Volunteer QR</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowSuperAdminManualModal(true)}
                    disabled={isAttendanceCutoffPassed}
                    className="px-3.5 py-2 rounded-xl text-xs font-black text-stone-950 bg-amber-400 hover:bg-amber-500 flex items-center gap-1.5 transition-all shadow-xs cursor-pointer active:scale-95 disabled:opacity-50"
                    title="Manual Check-In / Out Entry"
                  >
                    <UserCheck className="w-4 h-4 text-stone-950" />
                    <span>Manual Check-In / Out</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleOfficialExcelExport}
                    disabled={officialExportLoading}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold text-stone-700 bg-white border border-stone-300 hover:bg-stone-50 flex items-center gap-1.5 transition-all shadow-xs disabled:opacity-50 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                    <span>{officialExportLoading ? "Exporting..." : "Export Attendance Excel"}</span>
                  </button>

                  {officialAttendanceSession.is_submitted ? (
                    <button
                      type="button"
                      onClick={() => setUnlockModal({ date: selectedOfficialDate, reason: "" })}
                      className="px-3.5 py-2 rounded-xl text-xs font-extrabold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                    >
                      <Unlock className="w-4 h-4 text-amber-700" />
                      <span>Unlock Session</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSuperAdminSubmitAttendance}
                      disabled={isAttendanceCutoffPassed}
                      className="px-3.5 py-2 rounded-xl text-xs font-extrabold text-white bg-kar-red hover:bg-red-700 flex items-center gap-1.5 transition-all shadow-xs cursor-pointer disabled:opacity-50"
                      title="Submit & Lock Volunteer Attendance for this Date (Superadmin Only)"
                    >
                      <Lock className="w-3.5 h-3.5 text-amber-300" />
                      <span>Submit & Lock Attendance</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Attendance Cutoff Notice (05/11/2026) */}
              {isAttendanceCutoffPassed && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-3 text-xs text-red-900 max-w-4xl xl:max-w-5xl">
                  <AlertCircle className="w-5 h-5 text-kar-red shrink-0" />
                  <div>
                    <span className="font-extrabold text-sm block">Attendance Marking Closed (05/11/2026 Cutoff Reached)</span>
                    <span className="text-stone-600">
                      Attendance marking for Nuditaranga 2026 was active until 5th November 2026. Marking attendance has been disabled.
                    </span>
                  </div>
                </div>
              )}

              {/* Event Date Selector Pills */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-4xl xl:max-w-5xl">
                <span className="text-xs font-extrabold text-stone-400 uppercase tracking-wider whitespace-nowrap mr-1">
                  Event Date:
                </span>
                {attendanceConfigDates.map((d) => (
                  <button
                    key={d.date}
                    type="button"
                    onClick={() => {
                      setSelectedOfficialDate(d.date);
                      loadOfficialAttendance(d.date);
                    }}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${selectedOfficialDate === d.date
                      ? "bg-stone-900 text-white shadow-xs"
                      : "bg-stone-100 text-stone-600 hover:bg-stone-200/80"
                      }`}
                  >
                    <Calendar className="w-3.5 h-3.5 text-amber-400" />
                    <span>{d.dmy || d.date_dmy || d.date_formatted || d.date}</span>
                    {d.label && <span className="text-[10px] opacity-75 font-normal">({d.label})</span>}
                    {d.is_today && (
                      <span className="px-1.5 py-0.5 text-[9px] font-black bg-emerald-500 text-white rounded-full ml-1 tracking-wider uppercase" title="Today">
                        TODAY
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* Submission Status Banner */}
              {officialAttendanceSession.is_submitted && (
                <div className="p-4 bg-amber-50/90 border border-amber-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-950 max-w-4xl xl:max-w-5xl">
                  <div className="flex items-start gap-2.5">
                    <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-extrabold block text-sm">Attendance Submitted & Locked for Normal Admins</span>
                      <span className="text-stone-600 mt-0.5 block">
                        Submitted by <strong>{officialAttendanceSession.submitted_by || "Admin"}</strong> on{" "}
                        <strong>{officialAttendanceSession.submitted_at_ist || officialAttendanceSession.submitted_at || "Recorded Time"}</strong>.
                        Normal admins cannot modify. As Superadmin, you can edit times, reset records, or unlock this session.
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setUnlockModal({ date: selectedOfficialDate, reason: "" })}
                    className="px-3.5 py-1.5 bg-amber-200 hover:bg-amber-300 text-amber-900 font-extrabold rounded-xl shrink-0 transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Unlock className="w-3.5 h-3.5" />
                    <span>Unlock For Admins</span>
                  </button>
                </div>
              )}

              {/* Metrics Dashboard */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 max-w-4xl xl:max-w-5xl">
                <div className="bg-stone-50 p-3.5 rounded-2xl border border-stone-200">
                  <span className="text-[10px] font-extrabold text-stone-400 uppercase tracking-wider block">
                    Total Participants
                  </span>
                  <p className="text-xl font-extrabold text-stone-900 mt-1">
                    {officialAttendanceSummary.total_participants}
                  </p>
                </div>

                <div className="bg-emerald-50/60 p-3.5 rounded-2xl border border-emerald-100">
                  <span className="text-[10px] font-extrabold text-emerald-700 uppercase tracking-wider block">
                    Checked In
                  </span>
                  <p className="text-xl font-extrabold text-emerald-800 mt-1">
                    {officialAttendanceSummary.checked_in}
                  </p>
                </div>

                <div className="bg-blue-50/60 p-3.5 rounded-2xl border border-blue-100">
                  <span className="text-[10px] font-extrabold text-blue-700 uppercase tracking-wider block">
                    Completed
                  </span>
                  <p className="text-xl font-extrabold text-blue-800 mt-1">
                    {officialAttendanceSummary.completed}
                  </p>
                </div>

                <div className="bg-stone-100/60 p-3.5 rounded-2xl border border-stone-200">
                  <span className="text-[10px] font-extrabold text-stone-500 uppercase tracking-wider block">
                    Not Marked
                  </span>
                  <p className="text-xl font-extrabold text-stone-700 mt-1">
                    {officialAttendanceSummary.not_marked}
                  </p>
                </div>

                <div className={`p-3.5 rounded-2xl border ${officialAttendanceSession.is_submitted
                  ? "bg-red-50 border-red-200 text-red-900"
                  : "bg-amber-50 border-amber-200 text-amber-900"
                  }`}>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider block">
                    Attendance Status
                  </span>
                  <p className="text-sm font-extrabold mt-1.5 flex items-center gap-1.5">
                    {officialAttendanceSession.is_submitted ? (
                      <>
                        <Lock className="w-3.5 h-3.5 text-kar-red" />
                        <span>SUBMITTED</span>
                      </>
                    ) : (
                      <>
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        <span>OPEN FOR MARKING</span>
                      </>
                    )}
                  </p>
                </div>
              </div>

              {/* Filters */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100 max-w-4xl xl:max-w-5xl">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                    <input
                      type="text"
                      placeholder="Search Reg ID, Name, AUID, Phone..."
                      value={attendanceSearchQuery}
                      onChange={(e) => setAttendanceSearchQuery(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && loadOfficialAttendance()}
                      className="pl-8 pr-3 py-1.5 rounded-xl border border-stone-300 text-xs w-48 sm:w-56"
                    />
                  </div>

                  <select
                    value={attendanceDeptFilter}
                    onChange={(e) => setAttendanceDeptFilter(e.target.value)}
                    className="py-1.5 px-2.5 rounded-xl border border-stone-300 text-xs bg-white font-bold text-stone-700"
                    title="College Academic Department"
                  >
                    <option value="all">All Academic Depts</option>
                    <option value="Computer Science & Engineering">CSE</option>
                    <option value="Information Science & Engineering">ISE</option>
                    <option value="Electronics & Communication Engineering">ECE</option>
                    <option value="Mechanical Engineering">ME</option>
                    <option value="Civil Engineering">Civil</option>
                    <option value="Artificial Intelligence & Machine Learning">AIML</option>
                    <option value="Master of Computer Applications (MCA)">MCA</option>
                    <option value="Master of Business Administration (MBA)">MBA</option>
                  </select>

                  <select
                    value={attendanceAkvDeptFilter}
                    onChange={(e) => setAttendanceAkvDeptFilter(e.target.value)}
                    className="py-1.5 px-2.5 rounded-xl border border-stone-300 text-xs bg-white font-bold text-stone-700"
                    title="AKV Domain"
                  >
                    <option value="all">All AKV Domains</option>
                    {AKV_DOMAINS.map((dom) => (
                      <option key={dom} value={dom}>{dom}</option>
                    ))}
                  </select>

                  <select
                    value={attendanceStatusFilter}
                    onChange={(e) => setAttendanceStatusFilter(e.target.value)}
                    className="py-1.5 px-2.5 rounded-xl border border-stone-300 text-xs bg-white font-bold text-stone-700"
                  >
                    <option value="all">All Statuses</option>
                    <option value="NOT_MARKED">Not Marked</option>
                    <option value="CHECKED_IN">Checked In</option>
                    <option value="COMPLETED">Completed</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => loadAttendance(null, true)}
                    disabled={attendanceActionLoading}
                    className="p-1.5 rounded-xl border border-stone-300 text-stone-600 hover:bg-stone-50 cursor-pointer disabled:opacity-50"
                    title="Refresh Attendance Roster & Statistics"
                  >
                    <RefreshCw className={`w-4 h-4 ${attendanceActionLoading ? "animate-spin text-kar-red" : ""}`} />
                  </button>
                </div>

                <div className="text-xs text-stone-500 font-medium whitespace-nowrap">
                  Showing <strong>{officialAttendanceRoster.length}</strong> participants
                </div>
              </div>

              {/* Roster Table */}
              {officialAttendanceRoster.length === 0 ? (
                <div className="text-center py-12 space-y-2 bg-stone-50/50 rounded-2xl border border-stone-100 max-w-4xl xl:max-w-5xl">
                  <Users className="w-9 h-9 text-stone-300 mx-auto" />
                  <p className="text-sm font-bold text-stone-700">No participants found</p>
                  <p className="text-xs text-stone-500">Try adjusting your filters or date selection.</p>
                </div>
              ) : (
                <>
                  {/* Mobile View: Rearranged Card Layout (< sm) */}
                  <div className="sm:hidden space-y-3 max-w-4xl xl:max-w-5xl">
                    {officialAttendanceRoster.map((p) => (
                      <div key={p.user_id} className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <h4 className="text-sm font-extrabold text-stone-900 truncate" title={p.name}>
                              {p.name}
                            </h4>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                              <span className="font-mono text-xs font-bold text-stone-700 bg-stone-100 px-2 py-0.5 rounded border border-stone-200">
                                {p.auid}
                              </span>
                              {p.akv_dept && (
                                <span className="text-[10px] font-extrabold text-kar-red bg-red-50 border border-red-100 px-2 py-0.5 rounded">
                                  {p.akv_dept}
                                </span>
                              )}
                            </div>
                          </div>
                          <span className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                            p.status === "COMPLETED"
                              ? "bg-blue-100 text-blue-800 border border-blue-200"
                              : p.status === "CHECKED_IN"
                                ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                                : "bg-stone-100 text-stone-600"
                          }`}>
                            {p.status === "COMPLETED" ? "COMPLETED" : p.status === "CHECKED_IN" ? "CHECKED IN" : "NOT MARKED"}
                          </span>
                        </div>

                        {(p.check_in_time || p.check_out_time) && (
                          <div className="flex items-center gap-3 text-xs text-stone-600 font-mono bg-stone-50 p-2.5 rounded-xl border border-stone-100">
                            {p.check_in_time && (
                              <span>In: <strong className="text-stone-900">{p.check_in_time}</strong></span>
                            )}
                            {p.check_out_time && (
                              <span>Out: <strong className="text-stone-900">{p.check_out_time}</strong></span>
                            )}
                          </div>
                        )}

                        {/* Mobile Action Controls */}
                        <div className="flex items-center gap-2 pt-1 border-t border-stone-100">
                          {p.status === "NOT_MARKED" && (
                            <button
                              type="button"
                              onClick={() => handleSuperAdminCheckIn(p.user_id)}
                              disabled={isAttendanceCutoffPassed || attendanceMarkingIds.includes(p.user_id)}
                              className="flex-1 py-2.5 px-3 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>{attendanceMarkingIds.includes(p.user_id) ? "Checking In…" : "Check In"}</span>
                            </button>
                          )}
                          {p.status === "CHECKED_IN" && (
                            <button
                              type="button"
                              onClick={() => handleSuperAdminCheckOut(p.user_id)}
                              disabled={isAttendanceCutoffPassed || attendanceMarkingIds.includes(p.user_id)}
                              className="flex-1 py-2.5 px-3 rounded-xl text-xs font-black bg-amber-500 hover:bg-amber-600 text-stone-950 shadow-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                            >
                              <Clock className="w-3.5 h-3.5" />
                              <span>{attendanceMarkingIds.includes(p.user_id) ? "Checking Out…" : "Check Out"}</span>
                            </button>
                          )}
                          {p.status === "COMPLETED" && (
                            <div className="flex-1 py-2 px-3 rounded-xl text-xs font-bold text-center bg-blue-50 text-blue-800 border border-blue-100">
                              Completed
                            </div>
                          )}

                          {p.record_id && (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => setEditRecordModal({
                                  record_id: p.record_id,
                                  user_id: p.user_id,
                                  name: p.name,
                                  reg_id: p.reg_id,
                                  auid: p.auid,
                                  date: selectedOfficialDate,
                                  check_in_time: p.check_in_time || "",
                                  check_out_time: p.check_out_time || "",
                                  reason: ""
                                })}
                                className="p-2 rounded-xl border border-stone-200 hover:bg-stone-100 text-stone-700 cursor-pointer"
                                title="Edit Timestamps"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setResetModal({
                                  record_id: p.record_id,
                                  name: p.name,
                                  auid: p.auid,
                                  date: selectedOfficialDate,
                                  reason: ""
                                })}
                                className="p-2 rounded-xl border border-stone-200 hover:bg-red-50 text-red-600 cursor-pointer"
                                title="Reset Record"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop View: Wide Table Layout (hidden sm:block) */}
                  <div className="hidden sm:block overflow-x-auto rounded-2xl border border-stone-200 bg-white max-w-4xl xl:max-w-5xl shadow-2xs">
                    <table className="w-full min-w-[620px] text-left text-xs table-fixed">
                      <colgroup>
                        <col className="w-[36%]" />
                        <col className="w-[22%]" />
                        <col className="w-[18%]" />
                        <col className="w-[24%]" />
                      </colgroup>
                      <thead className="bg-stone-50 text-stone-600 uppercase tracking-wider font-extrabold border-b border-stone-200">
                        <tr>
                          <th className="py-2.5 px-3.5">Name</th>
                          <th className="py-2.5 px-3.5">AUID</th>
                          <th className="py-2.5 px-3.5">Status</th>
                          <th className="py-2.5 px-3.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100 bg-white">
                        {officialAttendanceRoster.map((p) => (
                          <tr key={p.user_id} className="hover:bg-stone-50/80 transition-colors">
                            <td className="py-2.5 px-3.5 font-bold text-stone-900 truncate" title={p.name}>
                              <span className="truncate block">{p.name}</span>
                            </td>
                            <td className="py-2.5 px-3.5 font-mono font-bold text-stone-700 truncate" title={p.auid}>
                              {p.auid}
                            </td>
                            <td className="py-2.5 px-3.5">
                              <div className="flex flex-col items-start gap-0.5">
                                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold inline-block ${p.status === "COMPLETED"
                                  ? "bg-blue-100 text-blue-800 border border-blue-200"
                                  : p.status === "CHECKED_IN"
                                    ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                                    : "bg-stone-100 text-stone-500"
                                  }`}>
                                  {p.status === "COMPLETED" && "COMPLETED"}
                                  {p.status === "CHECKED_IN" && "CHECKED IN"}
                                  {p.status === "NOT_MARKED" && "NOT MARKED"}
                                </span>
                                {p.check_in_time && (
                                  <span className="text-[10px] text-stone-400 font-mono font-semibold pl-0.5">
                                    In: {p.check_in_time}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-2.5 px-3.5 text-right">
                              <div className="flex items-center justify-end gap-1 flex-nowrap">
                                {/* Quick Mark controls for Superadmin */}
                                {p.status === "NOT_MARKED" && (
                                  <button
                                    type="button"
                                    onClick={() => handleSuperAdminCheckIn(p.user_id)}
                                    disabled={isAttendanceCutoffPassed || attendanceMarkingIds.includes(p.user_id)}
                                    className="px-2 py-1 rounded-lg text-[10px] font-extrabold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer transition-all active:scale-95 disabled:opacity-50"
                                    title="Superadmin Check-In"
                                  >
                                    {attendanceMarkingIds.includes(p.user_id) ? "…" : "Check In"}
                                  </button>
                                )}
                                {p.status === "CHECKED_IN" && (
                                  <button
                                    type="button"
                                    onClick={() => handleSuperAdminCheckOut(p.user_id)}
                                    disabled={isAttendanceCutoffPassed || attendanceMarkingIds.includes(p.user_id)}
                                    className="px-2 py-1 rounded-lg text-[10px] font-extrabold bg-amber-500 hover:bg-amber-600 text-stone-950 shadow-xs cursor-pointer transition-all active:scale-95 disabled:opacity-50"
                                    title="Superadmin Check-Out"
                                  >
                                    {attendanceMarkingIds.includes(p.user_id) ? "…" : "Check Out"}
                                  </button>
                                )}

                                {/* Edit Modal Button */}
                                {p.record_id && (
                                  <button
                                    type="button"
                                    onClick={() => setEditRecordModal({
                                      record_id: p.record_id,
                                      user_id: p.user_id,
                                      name: p.name,
                                      reg_id: p.reg_id,
                                      auid: p.auid,
                                      date: selectedOfficialDate,
                                      check_in_time: p.check_in_time || "",
                                      check_out_time: p.check_out_time || "",
                                      reason: ""
                                    })}
                                    className="p-1 rounded-md border border-stone-200 hover:bg-stone-100 text-stone-700 cursor-pointer transition-colors"
                                    title="Edit Timestamps"
                                  >
                                    <Pencil className="w-3 h-3" />
                                  </button>
                                )}

                                {/* Reset Button */}
                                {p.record_id && (
                                  <button
                                    type="button"
                                    onClick={() => setResetModal({
                                      record_id: p.record_id,
                                      name: p.name,
                                      auid: p.auid,
                                      date: selectedOfficialDate,
                                      reason: ""
                                    })}
                                    className="p-1 rounded-md border border-stone-200 hover:bg-red-50 text-red-600 cursor-pointer transition-colors"
                                    title="Reset Record"
                                  >
                                    <RotateCcw className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              {/* Volunteer Attendance QR Scanner Modal in Superadmin */}
              {showSuperAdminVolunteerScanner && (
                <div 
                  className="fixed inset-0 z-[110] bg-stone-950/70 backdrop-blur-sm flex items-center justify-center p-4"
                  onClick={(e) => e.target === e.currentTarget && setShowSuperAdminVolunteerScanner(false)}
                >
                  <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[92vh]">
                    <div className="bg-gradient-to-r from-stone-900 to-stone-950 p-4 sm:p-5 text-white flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Scan className="w-5 h-5 text-emerald-400" />
                        <h3 className="font-black text-sm sm:text-base text-white">
                          Scan Volunteer Attendance Pass
                        </h3>
                      </div>
                      <button 
                        onClick={() => { setShowSuperAdminVolunteerScanner(false); setSuperAdminScannedVolunteer(null); setSuperAdminScannerFeedback(""); }} 
                        className="p-1.5 rounded-lg text-stone-400 hover:text-white"
                        aria-label="Close"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="p-4 sm:p-6 space-y-4 overflow-y-auto">
                      {!superAdminScannedVolunteer ? (
                        <div>
                          <p className="text-xs text-stone-600 mb-3 text-center">
                            Scan the QR code displayed in the volunteer's profile pass to mark attendance:
                          </p>
                          <div className="rounded-2xl overflow-hidden border-2 border-dashed border-emerald-500/50 bg-stone-950/5 p-2">
                            <CameraQRScanner
                              onScanSuccess={handleSuperAdminScanVolunteerQR}
                              autoStart={true}
                            />
                          </div>
                          {superAdminScannerFeedback && (
                            <p className="mt-3 text-center text-xs font-bold text-amber-800 bg-amber-50 p-2.5 rounded-xl border border-amber-200">
                              {superAdminScannerFeedback}
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 space-y-2 text-center">
                            <CheckCircle2 className="w-9 h-9 text-emerald-600 mx-auto" />
                            <h4 className="text-base font-extrabold text-stone-900">{superAdminScannedVolunteer.name}</h4>
                            <div className="flex items-center justify-center gap-2 text-xs">
                              <span className="font-mono font-bold text-stone-700 bg-white px-2 py-0.5 rounded border border-stone-200">
                                {superAdminScannedVolunteer.auid}
                              </span>
                              <span className="text-stone-300">•</span>
                              <span className="font-extrabold text-kar-red bg-red-100/80 px-2 py-0.5 rounded">
                                {superAdminScannedVolunteer.akv_dept || "Volunteer"}
                              </span>
                            </div>
                            <div className="pt-2">
                              <span className={`px-3 py-1 rounded-full text-xs font-black uppercase inline-block ${
                                superAdminScannedVolunteer.status === "COMPLETED" 
                                  ? "bg-blue-100 text-blue-900 border border-blue-200" 
                                  : superAdminScannedVolunteer.status === "CHECKED_IN"
                                  ? "bg-emerald-100 text-emerald-900 border border-emerald-200"
                                  : "bg-stone-100 text-stone-700 border border-stone-200"
                              }`}>
                                Current Status: {superAdminScannedVolunteer.status}
                              </span>
                              {superAdminScannedVolunteer.check_in_time && (
                                <p className="text-xs text-stone-500 font-mono mt-1">
                                  Check-in Time: {superAdminScannedVolunteer.check_in_time}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3 pt-2">
                            <button
                              type="button"
                              onClick={async () => {
                                await handleSuperAdminCheckIn(superAdminScannedVolunteer.user_id);
                                setShowSuperAdminVolunteerScanner(false);
                                setSuperAdminScannedVolunteer(null);
                              }}
                              disabled={isAttendanceCutoffPassed}
                              className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 disabled:opacity-50"
                            >
                              <Check className="w-4 h-4" />
                              <span>Mark Check-In</span>
                            </button>

                            <button
                              type="button"
                              onClick={async () => {
                                await handleSuperAdminCheckOut(superAdminScannedVolunteer.user_id);
                                setShowSuperAdminVolunteerScanner(false);
                                setSuperAdminScannedVolunteer(null);
                              }}
                              disabled={isAttendanceCutoffPassed}
                              className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-stone-950 font-black text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 disabled:opacity-50"
                            >
                              <Clock className="w-4 h-4" />
                              <span>Mark Check-Out</span>
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setSuperAdminScannedVolunteer(null);
                              setSuperAdminScannerFeedback("");
                            }}
                            className="w-full py-2 text-xs font-bold text-stone-600 hover:text-stone-900 border border-stone-200 rounded-xl"
                          >
                            Scan Another Volunteer
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="bg-stone-50 p-3 sm:p-4 border-t border-stone-200 flex justify-end">
                      <button
                        type="button"
                        onClick={() => { setShowSuperAdminVolunteerScanner(false); setSuperAdminScannedVolunteer(null); }}
                        className="px-4 py-2 text-xs font-bold text-stone-600 hover:text-stone-900"
                      >
                        Close Scanner
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Attendance Scan Result Pop-up Modal (SuperAdmin) */}
              <AttendanceScanResultModal
                isOpen={showSuperAdminScanResultModal}
                onClose={() => {
                  setShowSuperAdminScanResultModal(false);
                  setSuperAdminScanResultData(null);
                }}
                onScanNext={() => {
                  superAdminScanInProgressRef.current = false;
                  setShowSuperAdminScanResultModal(false);
                  setSuperAdminScanResultData(null);
                  setShowSuperAdminVolunteerScanner(true);
                }}
                onConfirmCheckOut={handleSuperAdminConfirmScanCheckOut}
                checkOutLoading={superAdminScanCheckOutLoading}
                result={superAdminScanResultData}
                date={selectedOfficialDate}
              />

              {/* Manual Check-In / Check-Out Modal (SuperAdmin) */}
              {showSuperAdminManualModal && (
                <div 
                  className="fixed inset-0 z-[120] bg-stone-950/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
                  onClick={(e) => e.target === e.currentTarget && setShowSuperAdminManualModal(false)}
                >
                  <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[90vh] animate-scale-up">
                    <div className="bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 p-4 sm:p-5 text-stone-950 flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <UserCheck className="w-5 h-5 text-stone-950" />
                        <div>
                          <h4 className="font-extrabold text-sm sm:text-base text-stone-950">
                            SuperAdmin Manual Volunteer Check-In / Out
                          </h4>
                          <p className="text-[10px] text-stone-800 font-medium">
                            Select or search volunteer by AUID, USN, Reg ID, or Name
                          </p>
                        </div>
                      </div>
                      <button 
                        onClick={() => setShowSuperAdminManualModal(false)} 
                        className="p-1.5 rounded-lg text-stone-900 hover:bg-black/10 transition-colors cursor-pointer"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="p-4 sm:p-6 space-y-4 overflow-y-auto">
                      <div className="relative">
                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                        <input
                          type="text"
                          value={superAdminManualSearch}
                          onChange={(e) => setSuperAdminManualSearch(e.target.value)}
                          placeholder="Search volunteer by AUID, Name, or Reg ID..."
                          className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-kar-red"
                          autoFocus
                        />
                      </div>

                      <div className="space-y-2 max-h-72 overflow-y-auto divide-y divide-stone-100 pr-1">
                        {officialAttendanceRoster
                          .filter(p => {
                            if (!superAdminManualSearch.trim()) return true;
                            const q = superAdminManualSearch.toLowerCase();
                            return (
                              (p.name && p.name.toLowerCase().includes(q)) ||
                              (p.auid && p.auid.toLowerCase().includes(q)) ||
                              (p.reg_id && p.reg_id.toLowerCase().includes(q)) ||
                              (p.department && p.department.toLowerCase().includes(q)) ||
                              (p.akv_dept && p.akv_dept.toLowerCase().includes(q)) ||
                              (p.volunteer_domain && p.volunteer_domain.toLowerCase().includes(q))
                            );
                          })
                          .slice(0, 25)
                          .map(vol => (
                            <div key={vol.user_id} className="pt-2 pb-2 flex items-center justify-between gap-2 hover:bg-stone-50 p-2 rounded-xl">
                              <div className="min-w-0 flex-1">
                                <strong className="text-xs text-stone-900 block truncate">{vol.name}</strong>
                                <div className="flex items-center gap-1.5 text-[10px] text-stone-500 font-mono">
                                  <span>{vol.auid}</span>
                                  <span>•</span>
                                  <span className="text-kar-red font-sans font-bold">{vol.akv_dept || vol.volunteer_domain || "Domain"}</span>
                                </div>
                                {vol.check_in_time && (
                                  <span className="text-[10px] text-emerald-700 font-semibold block">
                                    In: {vol.check_in_time} {vol.check_out_time ? `| Out: ${vol.check_out_time}` : ""}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {vol.status === "NOT_MARKED" && (
                                  <button
                                    type="button"
                                    onClick={() => handleSuperAdminCheckIn(vol.user_id)}
                                    disabled={attendanceMarkingIds.includes(vol.user_id)}
                                    className="px-2.5 py-1.5 rounded-lg text-[10px] font-black bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer transition-all active:scale-95 disabled:opacity-50"
                                  >
                                    Check-In
                                  </button>
                                )}
                                {vol.status === "CHECKED_IN" && (
                                  <button
                                    type="button"
                                    onClick={() => handleSuperAdminCheckOut(vol.user_id)}
                                    disabled={attendanceMarkingIds.includes(vol.user_id)}
                                    className="px-2.5 py-1.5 rounded-lg text-[10px] font-black bg-amber-500 hover:bg-amber-600 text-stone-950 cursor-pointer transition-all active:scale-95 disabled:opacity-50"
                                  >
                                    Check-Out
                                  </button>
                                )}
                                {vol.status === "COMPLETED" && (
                                  <span className="px-2 py-1 rounded-md text-[10px] font-bold bg-blue-100 text-blue-800">
                                    Completed
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        {officialAttendanceRoster.filter(p => {
                          if (!superAdminManualSearch.trim()) return true;
                          const q = superAdminManualSearch.toLowerCase();
                          return (
                            (p.name && p.name.toLowerCase().includes(q)) ||
                            (p.auid && p.auid.toLowerCase().includes(q)) ||
                            (p.reg_id && p.reg_id.toLowerCase().includes(q))
                          );
                        }).length === 0 && (
                          <p className="text-center text-xs text-stone-400 py-6">
                            No volunteers found matching your query.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="bg-stone-50 p-3 sm:p-4 border-t border-stone-200 flex justify-end">
                      <button
                        type="button"
                        onClick={() => setShowSuperAdminManualModal(false)}
                        className="px-4 py-2 text-xs font-bold text-stone-600 hover:text-stone-900 cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ==================================================== */}
          {/* SECTION: WORKING COMMITTEE ATTENDANCE (SUPERADMIN)   */}
          {/* ==================================================== */}
          {activeSection === "working-committee" && (
            <div className="bg-white p-6 sm:p-7 rounded-3xl border border-stone-200 shadow-xs space-y-6 animate-fade-in">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-100 pb-5">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="p-2 rounded-xl bg-purple-100 text-purple-700">
                      <Briefcase className="w-5 h-5" />
                    </span>
                    <div>
                      <h3 className="font-extrabold text-lg text-stone-900">WORKING COMMITTEE ATTENDANCE</h3>
                      <p className="text-xs text-stone-500">
                        Super Admin exclusive attendance management. Logically separated from normal department records.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setWcAddMemberModal(true)}
                    className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>+ Add / Assign Member</span>
                  </button>

                  <button
                    onClick={handleWcExcelExport}
                    disabled={wcExportLoading}
                    className="px-3.5 py-2 rounded-xl border border-purple-200 bg-purple-50 text-purple-800 hover:bg-purple-100 font-bold text-xs shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-4 h-4" />
                    <span>{wcExportLoading ? "Exporting..." : "Export Sheet 14 (XLSX)"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => loadWcAttendance(null, true)}
                    disabled={wcActionLoading}
                    className="p-2 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50 cursor-pointer disabled:opacity-50"
                    title="Refresh Working Committee Roster & Stats"
                  >
                    <RefreshCw className={`w-4 h-4 ${wcActionLoading ? "animate-spin text-purple-600" : ""}`} />
                  </button>
                </div>
              </div>

              {/* Event Date Selector (Asia/Kolkata Calendar) */}
              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-purple-600" />
                  <span className="text-xs font-bold text-stone-700 uppercase tracking-wider">Date:</span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {attendanceConfigDates.map((d) => (
                    <button
                      key={d.date}
                      type="button"
                      onClick={() => {
                        setSelectedOfficialDate(d.date);
                        loadWcAttendance(d.date);
                      }}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${selectedOfficialDate === d.date
                        ? "bg-purple-700 text-white shadow-sm ring-2 ring-purple-300"
                        : "bg-white text-stone-700 hover:bg-stone-100 border border-stone-200"
                        }`}
                    >
                      <span>{d.dmy || d.date_dmy || d.date_formatted || d.date}</span>
                      {d.is_today && (
                        <span className="px-1.5 py-0.5 text-[9px] font-black bg-emerald-500 text-white rounded-full ml-1 tracking-wider uppercase" title="Today">
                          TODAY
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Submission & Lock Status Banner */}
              {wcAttendanceSession?.is_submitted ? (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-emerald-600 text-white rounded-xl shadow-xs">
                      <Lock className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-emerald-950 text-sm">SUBMITTED 🔒</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-200 text-emerald-900">
                          Session Locked
                        </span>
                      </div>
                      <p className="text-xs text-emerald-800 mt-0.5">
                        Submitted By: <span className="font-bold">{wcAttendanceSession.submitted_by || "Super Admin"}</span>
                        {wcAttendanceSession.submitted_at && (
                          <span> &bull; At: {wcAttendanceSession.submitted_at}</span>
                        )}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setWcUnlockModal({ date: selectedOfficialDate, reason: "" })}
                    className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer self-start sm:self-auto"
                  >
                    <Unlock className="w-4 h-4" />
                    <span>Unlock Working Committee Session</span>
                  </button>
                </div>
              ) : (
                <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-stone-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="font-bold">WORKING COMMITTEE ATTENDANCE OPEN 🟢</span>
                    <span className="text-stone-500">&bull; Marking enabled for Superadmin</span>
                  </div>
                  <span className="text-[11px] text-stone-500 font-mono">Date: {selectedOfficialDate}</span>
                </div>
              )}

              {/* Working Committee 4 Metrics Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200">
                  <span className="block text-2xl font-extrabold text-stone-800">
                    {wcAttendanceSummary.total_members}
                  </span>
                  <span className="text-[10px] font-bold uppercase text-stone-500">Total Members</span>
                </div>

                <div className="p-3.5 bg-emerald-50 rounded-2xl border border-emerald-200">
                  <span className="block text-2xl font-extrabold text-emerald-700">
                    {wcAttendanceSummary.count_present ?? (wcAttendanceSummary.completed + wcAttendanceSummary.checked_in)}
                  </span>
                  <span className="text-[10px] font-bold uppercase text-emerald-800">Present</span>
                </div>

                <div className="p-3.5 bg-red-50 rounded-2xl border border-red-200">
                  <span className="block text-2xl font-extrabold text-red-600">
                    {wcAttendanceSummary.count_absent ?? 0}
                  </span>
                  <span className="text-[10px] font-bold uppercase text-red-800">Absent</span>
                </div>

                <div className="p-3.5 bg-stone-100 rounded-2xl border border-stone-200">
                  <span className="block text-2xl font-extrabold text-stone-600">
                    {wcAttendanceSummary.count_not_marked ?? wcAttendanceSummary.not_marked}
                  </span>
                  <span className="text-[10px] font-bold uppercase text-stone-600">Not Marked</span>
                </div>
              </div>

              {/* Search & Filters */}
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 absolute left-3 top-3 text-stone-400" />
                  <input
                    type="text"
                    placeholder="Search by Reg ID, Name, AUID, Phone, Dept..."
                    value={wcSearchQuery}
                    onChange={(e) => setWcSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && loadWcAttendance()}
                    className="w-full pl-9 pr-4 py-2 rounded-xl border border-stone-200 text-xs focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <select
                  value={wcRoleFilter}
                  onChange={(e) => setWcRoleFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs focus:ring-2 focus:ring-purple-500 bg-white"
                >
                  <option value="all">All Roles</option>
                  <option value="Coordinator">Coordinator</option>
                  <option value="Convenor">Convenor</option>
                  <option value="Core Committee">Core Committee</option>
                  <option value="Faculty Incharge">Faculty Incharge</option>
                  <option value="Volunteer Head">Volunteer Head</option>
                </select>

                <select
                  value={wcStatusFilter}
                  onChange={(e) => setWcStatusFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs focus:ring-2 focus:ring-purple-500 bg-white"
                >
                  <option value="all">All Statuses</option>
                  <option value="PRESENT">Present</option>
                  <option value="ABSENT">Absent</option>
                  <option value="NOT_MARKED">Not Marked</option>
                </select>
              </div>

              {/* Working Committee Attendance Roster Table */}
              {wcActionLoading ? (
                <div className="py-12 text-center text-xs text-stone-500 flex items-center justify-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin text-purple-600" />
                  <span>Loading Working Committee attendance records...</span>
                </div>
              ) : wcAttendanceRoster.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <p className="text-xs text-stone-500 italic">No Working Committee members found matching criteria.</p>
                  <button
                    onClick={() => setWcAddMemberModal(true)}
                    className="text-xs font-bold text-purple-700 hover:underline cursor-pointer"
                  >
                    + Add first Working Committee member
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto border border-stone-200 rounded-2xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-stone-50 text-stone-600 uppercase border-b border-stone-200 font-bold">
                      <tr>
                        <th className="py-3 px-4">Name</th>
                        <th className="py-3 px-4">AUID</th>
                        <th className="py-3 px-4">Role / Domain</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {wcAttendanceRoster.map((m) => {
                        const isPresent = m.status === "PRESENT" || m.status === "COMPLETED" || m.status === "CHECKED_IN";
                        const isAbsent = m.status === "ABSENT";
                        const isNotMarked = !isPresent && !isAbsent;

                        return (
                          <tr key={m.user_id} className="hover:bg-purple-50/20 transition-colors">
                            <td className="py-3 px-4">
                              <p className="font-extrabold text-stone-900">{m.name}</p>
                            </td>
                            <td className="py-3 px-4 font-mono font-bold text-stone-700">
                              {m.auid || "--"}
                            </td>
                            <td className="py-3 px-4">
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800">
                                {m.role || m.working_committee_role || m.akv_dept || "Coordinator"}
                              </span>
                              {m.akv_dept && m.akv_dept !== "--" && m.akv_dept !== (m.role || m.working_committee_role) && (
                                <span className="text-[10px] text-stone-500 font-medium block mt-0.5">{m.akv_dept}</span>
                              )}
                            </td>
                            <td className="py-3 px-4">
                              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                                isPresent
                                  ? "bg-emerald-100 text-emerald-800"
                                  : isAbsent
                                    ? "bg-red-100 text-red-800"
                                    : "bg-stone-100 text-stone-600"
                              }`}>
                                {isPresent ? "Present" : isAbsent ? "Absent" : "Not Marked"}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {/* Direct Present / Absent Action Buttons */}
                                {(!wcAttendanceSession?.is_submitted || wcAttendanceSession?.is_unlocked || user?.role === "SUPERADMIN" || user?.role === "DEVELOPER" || isDeveloperMode) ? (
                                  <>
                                    <button
                                      type="button"
                                      disabled={wcMarkingIds.includes(m.user_id) || isAbsent}
                                      onClick={() => handleWcMarkAttendance(m.user_id, "PRESENT")}
                                      className={`px-3 py-1.5 rounded-lg font-extrabold text-[11px] shadow-xs flex items-center gap-1 transition-all ${
                                        isPresent
                                          ? "bg-emerald-700 text-white ring-2 ring-emerald-300 cursor-default"
                                          : isAbsent
                                            ? "bg-stone-100 text-stone-400 border border-stone-200 cursor-not-allowed opacity-40 shadow-none"
                                            : "bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white border border-emerald-300 cursor-pointer"
                                      } ${wcMarkingIds.includes(m.user_id) ? "opacity-50 cursor-wait" : ""}`}
                                      title={isAbsent ? "Disabled: Member marked Absent (Use Reset to change)" : isPresent ? "Marked Present" : "Mark Present"}
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      <span>PRESENT</span>
                                    </button>

                                    <button
                                      type="button"
                                      disabled={wcMarkingIds.includes(m.user_id) || isPresent}
                                      onClick={() => handleWcMarkAttendance(m.user_id, "ABSENT")}
                                      className={`px-3 py-1.5 rounded-lg font-extrabold text-[11px] shadow-xs flex items-center gap-1 transition-all ${
                                        isAbsent
                                          ? "bg-red-700 text-white ring-2 ring-red-300 cursor-default"
                                          : isPresent
                                            ? "bg-stone-100 text-stone-400 border border-stone-200 cursor-not-allowed opacity-40 shadow-none"
                                            : "bg-red-50 text-red-700 hover:bg-red-600 hover:text-white border border-red-300 cursor-pointer"
                                      } ${wcMarkingIds.includes(m.user_id) ? "opacity-50 cursor-wait" : ""}`}
                                      title={isPresent ? "Disabled: Member marked Present (Use Reset to change)" : isAbsent ? "Marked Absent" : "Mark Absent"}
                                    >
                                      <X className="w-3.5 h-3.5" />
                                      <span>ABSENT</span>
                                    </button>
                                  </>
                                ) : (
                                  <span className="px-2.5 py-1 rounded-lg bg-stone-100 text-stone-500 font-extrabold text-[10px] flex items-center gap-1">
                                    <Lock className="w-3 h-3" />
                                    <span>LOCKED</span>
                                  </span>
                                )}

                                {/* SUPERADMIN Override: Edit */}
                                <button
                                  onClick={() => setWcEditRecordModal({
                                    record_id: m.record_id,
                                    member_user_id: m.user_id,
                                    name: m.name,
                                    registration_id: m.registration_id,
                                    status: isPresent ? "PRESENT" : isAbsent ? "ABSENT" : "NOT_MARKED",
                                    reason: ""
                                  })}
                                  className="p-1.5 rounded-lg border border-stone-200 hover:bg-stone-100 text-stone-600 cursor-pointer"
                                  title="Superadmin Edit Record"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>

                                {/* SUPERADMIN Override: Reset */}
                                {m.record_id && (
                                  <button
                                    onClick={() => setWcResetModal({
                                      record_id: m.record_id,
                                      name: m.name,
                                      registration_id: m.registration_id,
                                      date: selectedOfficialDate,
                                      reason: ""
                                    })}
                                    className="p-1.5 rounded-lg border border-stone-200 hover:bg-red-50 text-red-600 cursor-pointer"
                                    title="Superadmin Reset Record"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Bottom Submit Action */}
              <div className="pt-4 border-t border-stone-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-xs text-stone-500">
                  Submitting finalizes and locks Working Committee attendance for <strong>{selectedOfficialDate}</strong>.
                </p>

                {wcAttendanceSession?.is_submitted ? (
                  <div className="flex items-center gap-2">
                    <span className="px-4 py-2.5 rounded-xl bg-stone-100 text-stone-600 font-extrabold text-xs flex items-center gap-1.5 border border-stone-200">
                      <Lock className="w-4 h-4" />
                      <span>WORKING COMMITTEE ATTENDANCE SUBMITTED 🔒</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setWcUnlockModal({ date: selectedOfficialDate, reason: "" })}
                      className="px-3.5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Unlock className="w-4 h-4" />
                      <span>Unlock Session</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmitWcAttendance}
                    className="w-full sm:w-auto px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <Lock className="w-4 h-4" />
                    <span>[ SUBMIT WORKING COMMITTEE ATTENDANCE ]</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {activeSection === "id-cards" && (
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-stone-200 shadow-xs space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h3 className="font-extrabold text-lg text-stone-900">Participant & Volunteer ID Cards</h3>
                  <p className="mt-1 text-xs text-stone-500">Find and download cards for participants, volunteers, and Working Committee members.</p>
                </div>
                <div className="relative w-full sm:max-w-sm">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <input
                    type="search"
                    value={idCardSearch}
                    onChange={(event) => setIdCardSearch(event.target.value)}
                    placeholder="Search name, AUID, role, or registration ID"
                    className="w-full rounded-xl border border-stone-300 py-2.5 pl-9 pr-3 text-sm"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-stone-500">
                <span>{idCardsLoading ? "Loading ID cards…" : `${idCardRecords.length} ID card records`}</span>
                <button
                  type="button"
                  onClick={() => loadIdCards(idCardSearch, true)}
                  disabled={idCardsLoading}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-1.5 font-bold hover:bg-stone-50 disabled:opacity-50 cursor-pointer"
                  title="Refresh ID Cards"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${idCardsLoading ? "animate-spin text-kar-red" : ""}`} />
                  <span>Refresh</span>
                </button>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-stone-200">
                <table className="w-full min-w-[780px] text-left text-xs">
                  <thead className="bg-stone-50 text-[10px] uppercase tracking-wider text-stone-500">
                    <tr>
                      <th className="px-4 py-3">Name / Registration</th>
                      <th className="px-4 py-3">AUID</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Event / Department</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3 text-right">ID Card</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {idCardRecords.map((card) => {
                      const key = `${card.source_type}:${card.source_id}`;
                      return (
                        <tr key={key} className="hover:bg-amber-50/40">
                          <td className="px-4 py-3">
                            <span className="block font-bold text-stone-900">{card.name}</span>
                            <span className="font-mono text-[10px] text-stone-500">{card.registration_id}</span>
                          </td>
                          <td className="px-4 py-3 font-mono font-semibold text-stone-700">{card.auid || "—"}</td>
                          <td className="px-4 py-3"><span className="rounded-full bg-amber-100 px-2 py-1 text-[10px] font-extrabold text-amber-900">{card.role}</span></td>
                          <td className="px-4 py-3 text-stone-600">{card.event || card.department || "—"}</td>
                          <td className="px-4 py-3 text-stone-600">{card.email}</td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setVolunteerCardPreview(card)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 font-bold text-stone-700 hover:bg-stone-50 hover:text-kar-red cursor-pointer shadow-xs transition-colors"
                                title="Preview & Print Official ID Card"
                              >
                                <Eye className="h-3.5 w-3.5 text-kar-red" />
                                <span>Preview</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleIdCardDownload(card)}
                                disabled={idCardDownloading === key}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-kar-red px-3 py-1.5 font-bold text-white hover:bg-red-800 disabled:opacity-50 cursor-pointer shadow-xs transition-colors"
                              >
                                <Download className="h-3.5 w-3.5" />
                                {idCardDownloading === key ? "Preparing…" : "Download PDF"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {!idCardsLoading && idCardRecords.length === 0 && (
                      <tr><td colSpan={6} className="px-4 py-10 text-center text-stone-500">No matching ID cards found.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeSection === "my-account" && (
            <MyProfileAttendance
              profile={myAccountData?.profile || user}
              attendanceData={myAccountData}
              loading={myAccountLoading}
              error={myAccountError}
              onRefresh={() => loadMyAccount(true)}
            />
          )}

          {/* ==================================================== */}
          {/* SECTION 6: ATTENDANCE & DATA EXPORTS                */}
          {/* ==================================================== */}
          {activeSection === "exports" && (
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-stone-200 shadow-xs space-y-6">
              <div>
                <h3 className="font-extrabold text-lg text-stone-900">Attendance & Festival Reports Export</h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Super Admin exclusive export suite. Standardized formats ready for festival committee audits.
                </p>
              </div>

              {/* GOOGLE SPREADSHEET LIVE ATTENDANCE & VOLUNTEER SYNC HERO SUITE */}
              <div className="p-6 sm:p-7 rounded-3xl border-2 border-emerald-300 bg-gradient-to-br from-emerald-50/80 via-white to-teal-50/60 shadow-sm space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-emerald-700 to-teal-600 text-white flex items-center justify-center shadow-lg shadow-emerald-700/20 shrink-0">
                      <FileSpreadsheet className="w-7 h-7" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-black text-lg text-stone-900 tracking-tight">Google Spreadsheet Live Attendance & Volunteer Sync</h4>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-[10px] tracking-wider uppercase border border-emerald-200">
                          Live Sync
                        </span>
                      </div>
                      <p className="text-xs text-stone-600 mt-1 max-w-2xl leading-relaxed">
                        Direct synchronization into Google Spreadsheet with 17 structured sheets: Volunteer Master Directory, 14 individual department attendance sheets, Working Committee roster, and Consolidated attendance with live photo previews (<code className="font-mono bg-emerald-100/70 text-emerald-900 px-1 py-0.5 rounded text-[11px]">=IMAGE()</code>) and direct URLs.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <a
                      href="https://docs.google.com/spreadsheets/d/1jDIzvpZSWe_PBFMzYAsR4wMaMcSvK4VO95URw7jsYAc/edit?usp=sharing"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2.5 rounded-xl bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 font-bold text-xs shadow-xs flex items-center gap-2 transition-all cursor-pointer"
                    >
                      <ExternalLink className="w-4 h-4 text-emerald-600" />
                      <span>Open Google Sheet</span>
                    </a>
                    <button
                      type="button"
                      onClick={handleOpenAppsScriptModal}
                      className="px-4 py-2.5 rounded-xl bg-emerald-100/80 hover:bg-emerald-200 text-emerald-900 border border-emerald-300 font-bold text-xs shadow-xs flex items-center gap-2 transition-all cursor-pointer"
                    >
                      <Copy className="w-4 h-4 text-emerald-700" />
                      <span>Apps Script Code</span>
                    </button>
                  </div>
                </div>

                {/* Status & Metrics Strip */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div className="p-3.5 rounded-2xl bg-white border border-emerald-200/80 shadow-2xs">
                    <div className="text-[10px] font-bold uppercase text-stone-500 tracking-wider">Spreadsheet ID</div>
                    <div className="font-mono font-bold text-stone-800 mt-0.5 truncate text-[11px]" title="1jDIzvpZSWe_PBFMzYAsR4wMaMcSvK4VO95URw7jsYAc">
                      1jDIzvpZSWe_PBF...
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-white border border-emerald-200/80 shadow-2xs">
                    <div className="text-[10px] font-bold uppercase text-stone-500 tracking-wider">Sheets Generated</div>
                    <div className="font-extrabold text-stone-900 mt-0.5">
                      17 Worksheets
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-white border border-emerald-200/80 shadow-2xs">
                    <div className="text-[10px] font-bold uppercase text-stone-500 tracking-wider">Live Photo Links</div>
                    <div className="font-extrabold text-emerald-700 mt-0.5 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>=IMAGE() & Direct</span>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-white border border-emerald-200/80 shadow-2xs">
                    <div className="text-[10px] font-bold uppercase text-stone-500 tracking-wider">Last Sync Status</div>
                    <div className="font-bold text-stone-800 mt-0.5 truncate text-[11px]">
                      {googleSheetsConfig?.last_synced_at ? (
                        <span className="text-emerald-700 font-extrabold">
                          {googleSheetsConfig.last_sync_status} • {new Date(googleSheetsConfig.last_synced_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      ) : (
                        <span className="text-amber-700 font-medium">Ready for Initial Sync</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Webhook Configuration & Sync Action Row */}
                <div className="p-4.5 rounded-2xl bg-emerald-900/5 border border-emerald-200/70 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex-1 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-stone-800 uppercase tracking-wider">Google Apps Script Webhook URL</span>
                      <span className="text-[11px] text-stone-500 font-medium">(Deploy &gt; Web app &gt; Anyone)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="url"
                        placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                        value={googleSheetsWebhookInput}
                        onChange={(e) => setGoogleSheetsWebhookInput(e.target.value)}
                        className={`flex-1 px-3.5 py-2 rounded-xl bg-white border text-stone-900 text-xs font-mono outline-none focus:ring-2 shadow-2xs ${
                          googleSheetsWebhookInput.includes("docs.google.com")
                            ? "border-rose-400 focus:ring-rose-500 bg-rose-50/20"
                            : googleSheetsWebhookInput.endsWith("/dev")
                            ? "border-amber-400 focus:ring-amber-500 bg-amber-50/20"
                            : "border-emerald-300 focus:ring-emerald-500"
                        }`}
                      />
                      <button
                        type="button"
                        onClick={handleSaveGoogleSheetsConfig}
                        disabled={googleSheetsLoading}
                        className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-extrabold text-xs shadow-xs transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                      >
                        {googleSheetsLoading ? "Saving..." : "Save Webhook"}
                      </button>
                    </div>

                    {/* Live URL Helper Status Badges */}
                    {googleSheetsWebhookInput.includes("docs.google.com") && (
                      <div className="flex items-start gap-1.5 text-[11px] text-rose-700 bg-rose-50 border border-rose-200 p-2 rounded-xl">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-600 mt-0.5" />
                        <span>
                          <b>Spreadsheet Link Detected:</b> That is your Google Spreadsheet URL. A <b>Google Apps Script Web App URL</b> is required here. Click <b>Apps Script Code</b> above to copy <code>Code.gs</code> and deploy it.
                        </span>
                      </div>
                    )}
                    {googleSheetsWebhookInput.endsWith("/dev") && (
                      <div className="flex items-start gap-1.5 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 p-2 rounded-xl">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 text-amber-600 mt-0.5" />
                        <span>
                          <b>Test URL Detected (/dev):</b> Test deployments require Google account authentication and cannot receive automated syncs. Please deploy via <b>Deploy &gt; New deployment &gt; Web app</b> and use the <b>/exec</b> URL.
                        </span>
                      </div>
                    )}
                    {googleSheetsWebhookInput.startsWith("https://script.google.com/macros/s/") && googleSheetsWebhookInput.includes("/exec") && (
                      <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Valid Google Apps Script Web App URL format</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0 pt-2 lg:pt-0">
                    <button
                      type="button"
                      onClick={handlePreviewSyncPayload}
                      className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-stone-50 text-stone-700 border border-stone-300 font-extrabold text-xs shadow-2xs transition-colors cursor-pointer"
                    >
                      Preview Payload
                    </button>
                    <button
                      type="button"
                      onClick={handleSyncToGoogleSheets}
                      disabled={googleSheetsSyncing}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-black text-xs shadow-md shadow-emerald-700/20 flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                    >
                      {googleSheetsSyncing ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Syncing to Google Sheet...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4 text-emerald-200" />
                          <span>Sync to Google Sheets Now</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5 items-stretch">
                {/* Excel XLSX Export Card */}
                <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl border-2 border-emerald-200 bg-emerald-50/40 space-y-4 flex flex-col justify-between h-full shadow-xs hover:shadow-md transition-shadow">
                  <div className="space-y-3 sm:space-y-4">
                    <div className="flex sm:block items-center gap-3">
                      <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shrink-0">
                        <FileSpreadsheet className="w-5 h-5 sm:w-6 sm:h-6" />
                      </div>
                      <h4 className="font-extrabold text-sm sm:text-base text-stone-900 sm:mt-3 leading-snug">
                        Official Festival Attendance Workbook (.xlsx)
                      </h4>
                    </div>
                    <p className="text-xs text-stone-600 leading-relaxed">
                      Standardized 15-sheet committee format (Sheets 1–13 Domains, Sheet 14 Working Committee Attendance, Sheet 15 Consolidated). Generates Indian Standard Time (IST) Time In & Time Out columns and Total Days Present.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleOfficialExcelExport}
                    disabled={officialExportLoading}
                    className="w-full py-3 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs shadow-md flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>{officialExportLoading ? "Generating Official Workbook..." : "Download Official XLSX (15 Sheets)"}</span>
                  </button>
                </div>

                <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl border-2 border-amber-200 bg-amber-50/50 space-y-4 flex flex-col justify-between h-full shadow-xs hover:shadow-md transition-shadow">
                  <div className="space-y-3 sm:space-y-4">
                    <div className="flex sm:block items-center gap-3">
                      <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-md shrink-0">
                        <Users className="w-5 h-5 sm:w-6 sm:h-6" />
                      </div>
                      <h4 className="font-extrabold text-sm sm:text-base text-stone-900 sm:mt-3 leading-snug">
                        Event Participant Details (.xlsx)
                      </h4>
                    </div>
                    <p className="text-xs leading-relaxed text-stone-600">
                      Exports every registration detail into separate sheets for each event. Choose one event or include all events.
                    </p>
                  </div>
                  <div className="space-y-2.5">
                    <select value={registrationExportEvent} onChange={(event) => setRegistrationExportEvent(event.target.value)} className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2.5 text-xs font-semibold text-stone-800">
                      <option value="all">All events — separate sheets</option>
                      {eventsList.map((event) => <option key={event.id} value={event.id}>{event.title_en || event.id}</option>)}
                    </select>
                    <button type="button" onClick={handleEventRegistrationExport} disabled={registrationExportLoading} className="w-full rounded-xl bg-amber-600 py-3 px-4 text-xs font-extrabold text-white shadow-md transition-colors hover:bg-amber-700 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer">
                      <Download className="w-4 h-4 shrink-0" />
                      <span>{registrationExportLoading ? "Building workbook…" : "Download Event Registrations"}</span>
                    </button>
                  </div>
                </div>

                {/* Working Committee Excel XLSX Export Card */}
                <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl border-2 border-purple-200 bg-purple-50/40 space-y-4 flex flex-col justify-between h-full shadow-xs hover:shadow-md transition-shadow">
                  <div className="space-y-3 sm:space-y-4">
                    <div className="flex sm:block items-center gap-3">
                      <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-purple-700 text-white flex items-center justify-center shadow-md shrink-0">
                        <Briefcase className="w-5 h-5 sm:w-6 sm:h-6" />
                      </div>
                      <h4 className="font-extrabold text-sm sm:text-base text-stone-900 sm:mt-3 leading-snug">
                        Working Committee Workbook (.xlsx)
                      </h4>
                    </div>
                    <p className="text-xs text-stone-600 leading-relaxed">
                      Dedicated working committee attendance sheet with full roster, roles, daily IST Check-In and Check-Out timestamps, and days present total.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleWcExcelExport}
                    disabled={wcExportLoading}
                    className="w-full py-3 px-4 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-extrabold text-xs shadow-md flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>{wcExportLoading ? "Generating WC Workbook..." : "Download Working Committee XLSX"}</span>
                  </button>
                </div>

                {/* Reel Contest Evaluation Excel XLSX Export Card */}
                <div className="p-6 rounded-3xl border-2 border-rose-200 bg-rose-50/50 space-y-4 flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-rose-600 to-amber-500 text-white flex items-center justify-center shadow-md">
                      <Film className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-extrabold text-base text-stone-900">Reel Contest Evaluations (.xlsx)</h4>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-200 text-rose-900 font-mono">
                          Nov 4, 17:30
                        </span>
                      </div>
                      <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                        Multi-sheet workbook containing all registered participants, uploaded Instagram reel links 1 to 4, reach & audience insights, and detailed community rating audit log.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleReelContestExcelExport}
                    disabled={reelContestExportLoading}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-rose-600 via-pink-600 to-amber-600 hover:brightness-110 text-white font-extrabold text-xs shadow-md flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-4 h-4" />
                    <span>{reelContestExportLoading ? "Generating Workbook..." : "Download Reel Contest XLSX"}</span>
                  </button>
                </div>

                {/* CSV Export Card */}
                <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-stone-200 bg-stone-50/50 space-y-4 flex flex-col justify-between h-full shadow-xs hover:shadow-md transition-shadow">
                  <div className="space-y-3 sm:space-y-4">
                    <div className="flex sm:block items-center gap-3">
                      <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-stone-900 text-white flex items-center justify-center shadow-md shrink-0">
                        <FileText className="w-5 h-5 sm:w-6 sm:h-6" />
                      </div>
                      <h4 className="font-extrabold text-sm sm:text-base text-stone-900 sm:mt-3 leading-snug">
                        Raw Attendance CSV (.csv)
                      </h4>
                    </div>
                    <p className="text-xs text-stone-600 leading-relaxed">
                      Clean CSV export containing raw volunteer check-in records, marked-by credentials, and exact UTC timestamps.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCsvExport}
                    disabled={csvExportLoading}
                    className="w-full py-3 px-4 rounded-xl bg-stone-900 hover:bg-black text-white font-extrabold text-xs shadow-md flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>{csvExportLoading ? "Downloading CSV..." : "Download CSV Attendance Data"}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ==================================================== */}
          {/* SECTION 7: EVENT MANAGEMENT                         */}
          {/* ==================================================== */}
          {activeSection === "events" && (
            <div className="bg-white p-6 sm:p-7 rounded-3xl border border-stone-200 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-4">
                <div>
                  <h3 className="font-extrabold text-base text-stone-900">Event Configuration & Capacity</h3>
                  <p className="text-xs text-stone-500">Enable/disable events, adjust slots, venues, and timings</p>
                </div>

                <div className="flex items-center gap-2 self-start">
                  <button
                    type="button"
                    onClick={() => loadEvents(true)}
                    disabled={eventsLoading}
                    className="p-2 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50 cursor-pointer disabled:opacity-50"
                    title="Refresh Events"
                  >
                    <RefreshCw className={`w-4 h-4 ${eventsLoading ? "animate-spin text-kar-red" : ""}`} />
                  </button>

                  <button
                    onClick={() => setEventModal("new")}
                    className="px-3.5 py-2 rounded-xl bg-kar-red text-white text-xs font-bold shadow-xs flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create New Event</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {eventsList
                  .filter(ev => !["AKV-NT-MEHENDI", "AKV-NT-PAINT", "AKV-NT-RANGOLI", "AKV-NT-SKETCH"].includes(String(ev.id).toUpperCase()))
                  .map((ev) => (
                  <div key={ev.id} className="p-4 rounded-2xl border border-stone-200 bg-stone-50/50 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-stone-500">{ev.id}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${ev.is_active ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"
                        }`}>
                        {ev.is_active ? "Active" : "Closed"}
                      </span>
                    </div>

                    <h4 className="font-extrabold text-sm text-stone-900">{ev.title_en}</h4>
                    <p className="text-xs text-amber-900 font-bold font-kannada">{ev.title_kn}</p>

                    <div className="text-[11px] text-stone-600 space-y-1 pt-1">
                      <p>Venue: <strong>{ev.venue}</strong></p>
                      <p>Date & Time: <strong>{ev.event_date} ({ev.event_time})</strong></p>
                      <p>Capacity: <strong>{ev.registered_count} / {ev.max_slots} slots</strong></p>
                      <p>Format: <strong className="uppercase text-amber-900">{ev.format === "both" ? "Both (Solo & Group)" : (ev.format || (ev.is_team ? "Group" : "Solo"))}</strong> {ev.is_team && `(${ev.min_team_size || (ev.format === "both" ? 1 : 2)}-${ev.max_team_size || 15} members)`}</p>
                    </div>

                    <div className="pt-3 border-t border-stone-200 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditEvent({ ...ev });
                          setEventModal("edit");
                        }}
                        className="px-3.5 py-1.5 rounded-xl text-xs font-black bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white flex items-center gap-1.5 shadow-sm transition-all cursor-pointer ring-1 ring-amber-600/30"
                        title="Edit Event Configuration & Details"
                        aria-label={`Edit ${ev.title_en || ev.id}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit Event</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const nextState = !ev.is_active;
                            setEventsList(prev => prev.map(item => item.id === ev.id ? { ...item, is_active: nextState } : item));
                            await api.updateEvent(ev.id, { is_active: nextState });
                            notify("success", `Registrations for '${ev.title_en}' are now ${nextState ? "open" : "closed"}.`);
                            await loadEvents(true);
                          } catch (err) {
                            notify("error", err.message || "Failed to update registration status");
                            await loadEvents(true);
                          }
                        }}
                        className="px-2.5 py-1 rounded-lg text-xs font-bold border border-stone-300 hover:bg-stone-100 transition-colors cursor-pointer"
                      >
                        {ev.is_active ? "Close Registrations" : "Re-open"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteEvent(ev)}
                        className="p-1.5 text-stone-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                        title="Delete Event"
                        aria-label={`Delete ${ev.title_en || ev.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeSection === "festival-schedule" && (
            <div className="bg-white p-5 sm:p-7 rounded-3xl border border-stone-200 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-4">
                <div>
                  <h3 className="font-extrabold text-base text-stone-900">Karunada Vaibhava Schedule</h3>
                  <p className="text-xs text-stone-500">Change each public programme’s date, time, title and location.</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => loadFestivalSchedule(true)}
                    disabled={scheduleLoading}
                    className="p-2.5 rounded-xl border border-stone-300 text-stone-700 hover:bg-stone-50 cursor-pointer disabled:opacity-50"
                    title="Refresh Schedule"
                  >
                    <RefreshCw className={`w-4 h-4 ${scheduleLoading ? "animate-spin text-kar-red" : ""}`} />
                  </button>
                  <button onClick={() => setFestivalSchedule((items) => [...items, { day: `DAY ${String(items.length + 1).padStart(2, "0")}`, dayKn: `ದಿನ ${String(items.length + 1).padStart(2, "0")}`, date: "", dateKn: "", title: "New programme", titleKn: "ಹೊಸ ಕಾರ್ಯಕ್ರಮ", tag: "", tagKn: "", descEn: "", descKn: "", venue: "", venueEn: "", venueKn: "", timeEn: "", timeKn: "" }])} className="px-4 py-2.5 rounded-xl border border-stone-300 text-stone-700 text-xs font-bold">Add Event</button>
                  <button onClick={saveFestivalSchedule} disabled={scheduleSaving || !festivalSchedule.length} className="px-4 py-2.5 rounded-xl bg-kar-red text-white text-xs font-bold disabled:opacity-50">
                    {scheduleSaving ? "Saving…" : "Save Schedule"}
                  </button>
                </div>
              </div>
              <div className="space-y-4">
                {festivalSchedule.map((day, index) => (
                  <div key={day.id || index} className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4 pr-14 rounded-2xl bg-stone-50 border border-stone-200">
                    <button type="button" onClick={() => setFestivalSchedule((items) => items.filter((_, i) => i !== index))} className="absolute top-3 right-3 px-2 py-1 rounded-lg text-xs font-bold text-red-700 hover:bg-red-50" aria-label={`Delete ${day.title || "event"}`}>Delete</button>
                    {[
                      ["Event title", "title"], ["Date (DD/MM/YYYY)", "date"], ["Time", "timeEn"], ["Location", "venueEn"]
                    ].map(([label, field]) => (
                      <label key={field} className="text-[10px] uppercase font-bold text-stone-500">{label}
                        <input value={day[field] || ""} onChange={(e) => setFestivalSchedule((items) => items.map((item, i) => i === index ? { ...item, [field]: e.target.value } : item))} className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-sm text-stone-900" />
                      </label>
                    ))}
                    <label className="text-[10px] uppercase font-bold text-stone-500 sm:col-span-2 lg:col-span-4">Kannada title
                      <input value={day.titleKn || ""} onChange={(e) => setFestivalSchedule((items) => items.map((item, i) => i === index ? { ...item, titleKn: e.target.value } : item))} className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-sm text-stone-900" />
                    </label>
                    {[["English tagline", "tag"], ["Kannada tagline", "tagKn"], ["Kannada date", "dateKn"], ["Kannada time", "timeKn"], ["Kannada location", "venueKn"]].map(([label, field]) => (
                      <label key={field} className="text-[10px] uppercase font-bold text-stone-500">{label}<input value={day[field] || ""} onChange={(e) => setFestivalSchedule((items) => items.map((item, i) => i === index ? { ...item, [field]: e.target.value } : item))} className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-sm text-stone-900" /></label>
                    ))}
                    {[["English description", "descEn"], ["Kannada description", "descKn"]].map(([label, field]) => (
                      <label key={field} className="text-[10px] uppercase font-bold text-stone-500 sm:col-span-2">{label}<textarea value={day[field] || ""} onChange={(e) => setFestivalSchedule((items) => items.map((item, i) => i === index ? { ...item, [field]: e.target.value } : item))} rows={3} className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-sm text-stone-900" /></label>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ==================================================== */}
          {/* SECTION: FESTIVAL HIGHLIGHTS (SUPERADMIN MANAGED)    */}
          {/* ==================================================== */}
          {activeSection === "festival-highlights" && (
            <div className="bg-white p-5 sm:p-7 rounded-3xl border border-stone-200 shadow-xs space-y-6 animate-fade-in">
              {/* Header & Controls */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-stone-100 pb-5">
                <div>
                  <h3 className="font-extrabold text-base sm:text-lg text-stone-900 flex items-center gap-2">
                    <Flame className="w-5 h-5 text-amber-500" />
                    <span>Nuditaranga 2026 Festival Highlights ({highlightsList.length})</span>
                  </h3>
                  <p className="text-xs text-stone-500 mt-1 max-w-2xl leading-relaxed">
                    Client-side management portal for Superadmins. Customize, add, edit, reorder, or delete festival highlights displayed across the public homepage and festival portal without backend database alterations.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => loadHighlights(true)}
                    disabled={highlightsLoading}
                    className="p-2.5 rounded-xl border border-stone-300 text-stone-700 hover:bg-stone-50 cursor-pointer disabled:opacity-50"
                    title="Refresh Highlights"
                  >
                    <RefreshCw className={`w-4 h-4 ${highlightsLoading ? "animate-spin text-kar-red" : ""}`} />
                  </button>
                  <button
                    type="button"
                    onClick={handleExportHighlights}
                    className="px-3 py-2 rounded-xl border border-stone-300 text-stone-700 text-xs font-bold hover:bg-stone-50 cursor-pointer flex items-center gap-1.5"
                    title="Export highlights data as JSON file"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setImportJsonText("");
                      setImportJsonModal(true);
                    }}
                    className="px-3 py-2 rounded-xl border border-stone-300 text-stone-700 text-xs font-bold hover:bg-stone-50 cursor-pointer flex items-center gap-1.5"
                    title="Import highlights from JSON"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Import JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleResetHighlights}
                    disabled={highlightsSaving}
                    className="px-3 py-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-xs font-bold hover:bg-amber-100 cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                    title="Clear all festival highlights"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-amber-700" />
                    <span>Clear All</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentHighlight({
                        id: null,
                        category: "heritage",
                        titleEn: "",
                        titleKn: "",
                        subtitleEn: "",
                        subtitleKn: "",
                        tagEn: "Special Attraction",
                        tagKn: "ವಿಶೇಷ ಆಕರ್ಷಣೆ",
                        dateEn: "November 01, 2026",
                        dateKn: "೦೧ ನವೆಂಬರ್ ೨೦೨೬",
                        venueEn: "Acharya Campus",
                        venueKn: "ಆಚಾರ್ಯ ಆವರಣ",
                        descEn: "",
                        descKn: "",
                        fullDescEn: "",
                        fullDescKn: "",
                        image: "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&w=1200&q=80",
                        badgesEn: "Flagship, Cultural, Grand Event",
                        badgesKn: "ಪ್ರಮುಖ, ಸಾಂಸ್ಕೃತಿಕ, ಭವ್ಯ ಕಾರ್ಯಕ್ರಮ",
                        scheduleDay: "DAY 01",
                        color: "from-red-600/90 to-amber-600/90"
                      });
                      setHighlightModal("new");
                    }}
                    className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-kar-red to-red-600 text-white font-extrabold text-xs shadow-md hover:shadow-lg transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add New Highlight</span>
                  </button>
                </div>
              </div>

              {/* Highlights Cards List */}
              {highlightsLoading ? (
                <div className="py-16 text-center text-stone-400 text-sm">
                  <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-amber-500" />
                  <span>Loading festival highlights...</span>
                </div>
              ) : highlightsList.length === 0 ? (
                <div className="py-16 text-center bg-stone-50 rounded-2xl border border-stone-200 p-8 max-w-lg mx-auto">
                  <Flame className="w-10 h-10 text-amber-500 mx-auto mb-3 opacity-60" />
                  <h4 className="font-extrabold text-stone-800 text-base">No Highlights Configured</h4>
                  <p className="text-xs text-stone-500 mt-1">
                    Click "Add New Highlight" to create a custom attraction or "Reset Defaults" to restore the official 6 flagship highlights.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {highlightsList.map((item, index) => {
                    const badgesEnList = Array.isArray(item.badgesEn) ? item.badgesEn : (item.badgesEn ? String(item.badgesEn).split(",") : []);
                    const badgesKnList = Array.isArray(item.badgesKn) ? item.badgesKn : (item.badgesKn ? String(item.badgesKn).split(",") : []);

                    return (
                      <div
                        key={item.id || index}
                        className="rounded-2xl border border-stone-200 bg-white hover:border-amber-400/60 hover:shadow-lg transition-all overflow-hidden flex flex-col justify-between group"
                      >
                        <div>
                          {/* Image Thumbnail with Overlay Badges */}
                          <div className="relative h-44 w-full bg-stone-900 overflow-hidden">
                            <img
                              src={item.image || "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&w=800&q=80"}
                              alt={item.titleEn}
                              loading="lazy"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />

                            {/* Top Left Day & Tag Badges */}
                            <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-stone-900/90 text-amber-300 border border-amber-400/30 backdrop-blur-xs">
                                {item.scheduleDay || "ALL DAYS"}
                              </span>
                              {item.tagEn && (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-kar-red/90 text-white backdrop-blur-xs">
                                  {item.tagEn}
                                </span>
                              )}
                            </div>

                            {/* Top Right Category Pill */}
                            <div className="absolute top-2.5 right-2.5">
                              <span className="px-2.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-white/95 text-stone-800 shadow-xs backdrop-blur-xs border border-stone-200">
                                {item.category || "attraction"}
                              </span>
                            </div>

                            {/* Date on bottom right of image */}
                            {item.dateEn && (
                              <div className="absolute bottom-2.5 right-2.5 text-[10px] font-bold text-amber-300 bg-black/75 px-2 py-0.5 rounded-md backdrop-blur-xs flex items-center gap-1 border border-white/10">
                                <Clock className="w-3 h-3 text-amber-400" />
                                <span className="line-clamp-1">{item.dateEn}</span>
                              </div>
                            )}
                          </div>

                          {/* Card Content */}
                          <div className="p-4 space-y-2">
                            <div>
                              <h4 className="font-extrabold text-sm text-stone-900 leading-snug line-clamp-1 group-hover:text-kar-red transition-colors">
                                {item.titleEn}
                              </h4>
                              {item.titleKn && (
                                <p className="text-xs font-bold text-stone-600 font-kannada line-clamp-1 mt-0.5">
                                  {item.titleKn}
                                </p>
                              )}
                            </div>

                            {item.subtitleEn && (
                              <p className="text-xs text-amber-800 font-semibold line-clamp-1">
                                {item.subtitleEn}
                              </p>
                            )}

                            {item.venueEn && (
                              <div className="flex items-center gap-1.5 text-[11px] text-stone-500 truncate">
                                <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                <span className="truncate">{item.venueEn}</span>
                              </div>
                            )}

                            <p className="text-xs text-stone-600 line-clamp-2 leading-relaxed">
                              {item.descEn}
                            </p>

                            {/* Key Badges preview */}
                            {badgesEnList.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-1">
                                {badgesEnList.slice(0, 3).map((b, bIdx) => (
                                  <span
                                    key={bIdx}
                                    className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-stone-100 text-stone-700 border border-stone-200"
                                  >
                                    {b.trim()}
                                  </span>
                                ))}
                                {badgesEnList.length > 3 && (
                                  <span className="text-[10px] text-stone-400 font-semibold self-center">
                                    +{badgesEnList.length - 3} more
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Card Action Toolbar */}
                        <div className="p-3 bg-stone-50 border-t border-stone-200 flex items-center justify-between gap-2">
                          {/* Order controls */}
                          <div className="flex items-center gap-1">
                            <span className="text-[10px] font-extrabold text-stone-400 px-1.5 py-0.5 bg-white border border-stone-200 rounded-md">
                              #{index + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleMoveHighlight(index, "up")}
                              disabled={index === 0}
                              className="p-1 rounded-lg border border-stone-200 text-stone-600 hover:bg-white disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                              title="Move Up"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveHighlight(index, "down")}
                              disabled={index === highlightsList.length - 1}
                              className="p-1 rounded-lg border border-stone-200 text-stone-600 hover:bg-white disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                              title="Move Down"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Edit & Delete */}
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setCurrentHighlight({
                                  ...item,
                                  badgesEn: Array.isArray(item.badgesEn) ? item.badgesEn.join(", ") : (item.badgesEn || ""),
                                  badgesKn: Array.isArray(item.badgesKn) ? item.badgesKn.join(", ") : (item.badgesKn || "")
                                });
                                setHighlightModal("edit");
                              }}
                              className="px-2.5 py-1.5 rounded-lg border border-stone-300 hover:border-amber-400 bg-white text-stone-700 hover:text-amber-800 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
                            >
                              <Pencil className="w-3 h-3 text-amber-600" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteHighlight(item.id, item.titleEn)}
                              className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                              title={`Delete ${item.titleEn}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ==================================================== */}
          {/* SECTION 8: AUDIT TRAIL                              */}
          {/* ==================================================== */}
          {activeSection === "audit-logs" && (
            <div className="bg-white p-6 sm:p-7 rounded-3xl border border-stone-200 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-4">
                <div>
                  <h3 className="font-extrabold text-base text-stone-900">Immutable Security & Attendance Audit Trail</h3>
                  <p className="text-xs text-stone-500">Official log of all attendance modifications, timestamp alterations, and security operations</p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex bg-stone-100 p-1 rounded-xl text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setActiveAuditTab("attendance")}
                      className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${activeAuditTab === "attendance" ? "bg-white text-stone-900 shadow-xs" : "text-stone-500 hover:text-stone-800"}`}
                    >
                      Attendance Modifications ({attendanceAuditLogs.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveAuditTab("security")}
                      className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${activeAuditTab === "security" ? "bg-white text-stone-900 shadow-xs" : "text-stone-500 hover:text-stone-800"}`}
                    >
                      Security Logs ({auditLogs.length})
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => loadAuditLogs(true)}
                    disabled={auditLogsLoading}
                    className="p-2 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50 self-start cursor-pointer disabled:opacity-50"
                    title="Refresh Audit Logs"
                  >
                    <RefreshCw className={`w-4 h-4 ${auditLogsLoading ? "animate-spin text-kar-red" : ""}`} />
                  </button>
                </div>
              </div>

              {activeAuditTab === "attendance" ? (
                attendanceAuditLogs.length === 0 ? (
                  <div className="py-12 text-center text-stone-400 text-sm">
                    No attendance modifications recorded yet. All changes by Superadmin will be logged here with reason and exact timestamps.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-stone-200 text-stone-400 uppercase tracking-wider font-extrabold">
                          <th className="py-3 px-3">Modified At (IST)</th>
                          <th className="py-3 px-3">Participant</th>
                          <th className="py-3 px-3">Working Committee Domain</th>
                          <th className="py-3 px-3">Event Date</th>
                          <th className="py-3 px-3">Action</th>
                          <th className="py-3 px-3">Old Time</th>
                          <th className="py-3 px-3">New Time</th>
                          <th className="py-3 px-3">Modified By</th>
                          <th className="py-3 px-3">Reason / Audit Note</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {attendanceAuditLogs.map((log) => (
                          <tr key={log.id} className="hover:bg-stone-50/80">
                            <td className="py-3 px-3 font-mono text-stone-600 font-bold whitespace-nowrap">
                              {log.modified_at_ist || log.modified_at}
                            </td>
                            <td className="py-3 px-3">
                              <span className="font-bold text-stone-900 block">{log.participant_name || log.user_name}</span>
                              <span className="text-[10px] text-stone-400 font-mono">{log.reg_id || log.auid}</span>
                            </td>
                            <td className="py-3 px-3 font-bold text-purple-700">
                              {log.akv_dept || "--"}
                            </td>
                            <td className="py-3 px-3 font-mono font-semibold text-stone-700">
                              {log.attendance_date_dmy || log.attendance_date}
                            </td>
                            <td className="py-3 px-3">
                              <span className={`px-2 py-0.5 rounded-md font-mono text-[10px] font-extrabold ${log.action === "SUPERADMIN_RESET" ? "bg-red-100 text-red-800" :
                                log.action === "SUPERADMIN_UNLOCK" ? "bg-amber-100 text-amber-900" :
                                  "bg-emerald-100 text-emerald-800"
                                }`}>
                                {log.action}
                              </span>
                            </td>
                            <td className="py-3 px-3 font-mono text-stone-500">
                              {log.old_check_in || log.old_check_out ? (
                                <span>In: {log.old_check_in || "--"} | Out: {log.old_check_out || "--"}</span>
                              ) : "--"}
                            </td>
                            <td className="py-3 px-3 font-mono text-stone-900 font-bold">
                              {log.new_check_in || log.new_check_out ? (
                                <span>In: {log.new_check_in || "--"} | Out: {log.new_check_out || "--"}</span>
                              ) : "--"}
                            </td>
                            <td className="py-3 px-3 font-medium text-stone-700">
                              {log.modified_by}
                            </td>
                            <td className="py-3 px-3 text-stone-600 italic">
                              {log.reason || "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-stone-200 text-stone-400 uppercase tracking-wider font-extrabold">
                        <th className="py-3 px-3">Timestamp</th>
                        <th className="py-3 px-3">Actor</th>
                        <th className="py-3 px-3">Action</th>
                        <th className="py-3 px-3">Previous Value</th>
                        <th className="py-3 px-3">New Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {auditLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-stone-50/80">
                          <td className="py-3 px-3 font-mono text-stone-500 whitespace-nowrap">
                            {log.timestamp}
                          </td>
                          <td className="py-3 px-3 font-bold text-stone-900">
                            {log.actor_name}
                          </td>
                          <td className="py-3 px-3">
                            <span className="px-2 py-0.5 rounded-md font-mono text-[10px] font-extrabold bg-stone-100 text-stone-800">
                              {log.action}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-stone-500 text-[11px] max-w-xs truncate">
                            {log.previous_value || "—"}
                          </td>
                          <td className="py-3 px-3 font-medium text-stone-800 text-[11px] max-w-xs truncate">
                            {log.new_value}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

        </main>
      </div>

      {/* Edit Student Modal */}
      {editStudent && (
        <div 
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-xs overflow-y-auto"
          onClick={() => setEditStudent(null)}
        >
          <div 
            className="bg-white rounded-3xl max-w-md w-full p-6 border border-stone-200 shadow-2xl relative animate-fade-in my-auto max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-200 pb-3 mb-4">
              <h3 className="font-extrabold text-base text-stone-900">Edit Student Information</h3>
              <button
                type="button"
                onClick={() => setEditStudent(null)}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg cursor-pointer transition-colors"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveStudentEdit} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-stone-700 uppercase">Full Name</label>
                <input
                  type="text"
                  required
                  value={editStudent.name}
                  onChange={(e) => setEditStudent({ ...editStudent, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 uppercase">Email</label>
                <input
                  type="email"
                  required
                  value={editStudent.email}
                  onChange={(e) => setEditStudent({ ...editStudent, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 uppercase">Phone</label>
                <input
                  type="tel"
                  required
                  value={editStudent.phone}
                  onChange={(e) => setEditStudent({ ...editStudent, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 uppercase">Role</label>
                <select
                  value={editStudent.role}
                  onChange={(e) => setEditStudent({ ...editStudent, role: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 bg-white"
                >
                  <option value="VOLUNTEER">VOLUNTEER</option>
                  <option value="PARTICIPANT">PARTICIPANT</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-stone-700 uppercase">Account Status</label>
                <select
                  value={editStudent.account_status}
                  onChange={(e) => setEditStudent({ ...editStudent, account_status: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 bg-white"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="DISABLED">DISABLED</option>
                </select>
              </div>

              <div className="flex items-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setEditStudent(null)}
                  className="flex-1 py-2 rounded-xl border border-stone-300 font-bold hover:bg-stone-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-kar-red text-white font-bold cursor-pointer hover:bg-red-700 transition-colors"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Attendance Record Modal */}
      {editAttendance && (
        <div 
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-xs overflow-y-auto"
          onClick={() => setEditAttendance(null)}
        >
          <div 
            className="bg-white rounded-3xl max-w-sm w-full p-6 border border-stone-200 shadow-2xl relative animate-fade-in my-auto max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-200 pb-3 mb-4">
              <div>
                <h3 className="font-extrabold text-base text-stone-900">Modify Attendance</h3>
                <p className="text-[11px] text-stone-500 font-medium">{editAttendance.volunteer_name} ({editAttendance.date})</p>
              </div>
              <button
                type="button"
                onClick={() => setEditAttendance(null)}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg cursor-pointer transition-colors"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAttendanceEdit} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-stone-700 uppercase">Status</label>
                <select
                  value={editAttendance.status}
                  onChange={(e) => setEditAttendance({ ...editAttendance, status: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 bg-white font-bold"
                >
                  <option value="PRESENT">PRESENT</option>
                  <option value="ABSENT">ABSENT</option>
                  <option value="LATE">LATE</option>
                  <option value="EXCUSED">EXCUSED</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-stone-700 uppercase">Reason / Audit Note</label>
                <input
                  type="text"
                  placeholder="e.g. Medical excuse or coordinator correction"
                  value={editAttendance.notes || ""}
                  onChange={(e) => setEditAttendance({ ...editAttendance, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1"
                />
              </div>

              <div className="flex items-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setEditAttendance(null)}
                  className="flex-1 py-2 rounded-xl border border-stone-300 font-bold hover:bg-stone-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-kar-red text-white font-bold cursor-pointer hover:bg-red-700 transition-colors"
                >
                  Update Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Log Attendance for Date Modal */}
      {markAttendanceModal && (
        <div 
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-xs overflow-y-auto"
          onClick={() => setMarkAttendanceModal(false)}
        >
          <div 
            className="bg-white rounded-3xl max-w-sm w-full p-6 border border-stone-200 shadow-2xl relative animate-fade-in my-auto max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-200 pb-3 mb-4">
              <h3 className="font-extrabold text-base text-stone-900">Log Volunteer Attendance</h3>
              <button
                type="button"
                onClick={() => setMarkAttendanceModal(false)}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg cursor-pointer transition-colors"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleMarkAttendanceSubmit} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-stone-700 uppercase">Select Volunteer</label>
                <select
                  required
                  value={markData.volunteer_user_id}
                  onChange={(e) => setMarkData({ ...markData, volunteer_user_id: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 bg-white"
                >
                  <option value="">-- Choose Volunteer --</option>
                  {volunteersList.map((v) => (
                    <option key={v.user_id} value={v.user_id}>{v.name} ({v.auid})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-stone-700 uppercase">Date (YYYY-MM-DD)</label>
                <input
                  type="date"
                  required
                  value={markData.date}
                  onChange={(e) => setMarkData({ ...markData, date: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 uppercase">Attendance Status</label>
                <select
                  value={markData.status}
                  onChange={(e) => setMarkData({ ...markData, status: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 bg-white font-bold"
                >
                  <option value="PRESENT">PRESENT</option>
                  <option value="ABSENT">ABSENT</option>
                  <option value="LATE">LATE</option>
                  <option value="EXCUSED">EXCUSED</option>
                </select>
              </div>

              <div className="flex items-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setMarkAttendanceModal(false)}
                  className="flex-1 py-2 rounded-xl border border-stone-300 font-bold hover:bg-stone-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-kar-red text-white font-bold cursor-pointer hover:bg-red-700 transition-colors"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create New Event Modal */}
      {eventModal === "new" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 border border-stone-200 shadow-2xl my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <h3 className="font-extrabold text-base text-stone-900">Create New Fest Event</h3>
              <button
                type="button"
                onClick={() => setEventModal(null)}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateEventSubmit} className="space-y-3.5 text-xs pt-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 uppercase">Title (English)</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Bhavageethe"
                    value={newEvent.title_en}
                    onChange={(e) => setNewEvent({ ...newEvent, title_en: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1"
                  />
                </div>
                <div>
                  <label className="font-bold text-stone-700 uppercase">Title (ಕನ್ನಡ)</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ಭಾವಗೀತೆ"
                    value={newEvent.title_kn}
                    onChange={(e) => setNewEvent({ ...newEvent, title_kn: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 font-kannada"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 uppercase">Category</label>
                  <select
                    value={newEvent.category}
                    onChange={(e) => setNewEvent({ ...newEvent, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 bg-white"
                  >
                    <option value="cultural">Cultural (ಸಾಂಸ್ಕೃತಿಕ)</option>
                    <option value="literary">Literary (ಸಾಹಿತ್ಯ)</option>
                    <option value="fine_arts">Fine Arts (ಲಲಿತಕಲೆ)</option>
                    <option value="theatre">Theatre (ರಂಗಭೂಮಿ)</option>
                    <option value="music">Music (ಸಂಗೀತ)</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-stone-700 uppercase">Format</label>
                  <select
                    value={newEvent.format}
                    onChange={(e) => {
                      const fmt = e.target.value;
                      const isTeam = fmt !== "solo";
                      setNewEvent({
                        ...newEvent,
                        format: fmt,
                        is_team: isTeam,
                        min_team_size: fmt === "duet" ? 2 : (fmt === "both" ? 1 : (isTeam ? 2 : 1)),
                        max_team_size: fmt === "duet" ? 2 : (isTeam ? 15 : 1)
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 bg-white font-medium"
                  >
                    <option value="solo">Solo</option>
                    <option value="group">Group</option>
                    <option value="both">Both (Solo & Group)</option>
                    <option value="duet">Duet</option>
                  </select>
                </div>
              </div>

              {/* Team Size configuration if team/group/both event */}
              {(newEvent.format === "group" || newEvent.format === "both") && (
                <div className="grid grid-cols-2 gap-3 p-3 rounded-2xl bg-amber-50/70 border border-amber-200">
                  <div>
                    <label className="font-bold text-amber-950 uppercase text-[10px]">
                      {newEvent.format === "both" ? "Min Team Members (for Group)" : "Min Team Members"}
                    </label>
                    <input
                      type="number"
                      min={newEvent.format === "both" ? "1" : "2"}
                      max="50"
                      value={newEvent.min_team_size || (newEvent.format === "both" ? 1 : 2)}
                      onChange={(e) => setNewEvent({ ...newEvent, min_team_size: parseInt(e.target.value) || 1 })}
                      className="w-full px-3 py-1.5 rounded-xl border border-amber-300 bg-white mt-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-amber-950 uppercase text-[10px]">Max Team Members</label>
                    <input
                      type="number"
                      min="2"
                      max="100"
                      value={newEvent.max_team_size || 15}
                      onChange={(e) => setNewEvent({ ...newEvent, max_team_size: parseInt(e.target.value) || 15 })}
                      className="w-full px-3 py-1.5 rounded-xl border border-amber-300 bg-white mt-1 text-xs"
                    />
                  </div>
                  {newEvent.format === "both" && (
                    <p className="col-span-2 text-[10px] text-amber-800 font-semibold italic">
                      * Allows participants to register either individually (Solo) or as a Team/Group.
                    </p>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 uppercase">Date</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. November 01, 2026"
                    value={newEvent.event_date}
                    onChange={(e) => setNewEvent({ ...newEvent, event_date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1"
                  />
                </div>
                <div>
                  <label className="font-bold text-stone-700 uppercase">Time</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 10:00 AM - 01:00 PM"
                    value={newEvent.event_time}
                    onChange={(e) => setNewEvent({ ...newEvent, event_time: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 uppercase">Venue</label>
                  <input
                    type="text"
                    required
                    placeholder="Main Auditorium"
                    value={newEvent.venue}
                    onChange={(e) => setNewEvent({ ...newEvent, venue: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1"
                  />
                </div>
                <div>
                  <label className="font-bold text-stone-700 uppercase">Max Slots</label>
                  <input
                    type="number"
                    min="0"
                    max="10000"
                    step="1"
                    required
                    value={newEvent.max_slots}
                    onChange={(e) => setNewEvent({ ...newEvent, max_slots: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-stone-700 uppercase">Description (English)</label>
                <textarea
                  rows="2"
                  value={newEvent.description_en}
                  onChange={(e) => setNewEvent({ ...newEvent, description_en: e.target.value })}
                  placeholder="Short description of the competition"
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 uppercase">Rules & Guidelines</label>
                <textarea
                  rows="3"
                  value={newEvent.rules_en}
                  onChange={(e) => setNewEvent({ ...newEvent, rules_en: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 font-mono text-[11px]"
                />
              </div>

              <div className="flex items-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setEventModal(null)}
                  className="flex-1 py-2.5 rounded-xl border border-stone-300 font-bold hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-kar-red hover:bg-red-700 text-white font-bold shadow-md transition-colors"
                >
                  Create Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Existing Event Modal */}
      {eventModal === "edit" && editEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 border border-stone-200 shadow-2xl my-8 max-h-[90vh] overflow-y-auto animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
                  <Pencil className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-stone-900">Edit Fest Event</h3>
                  <p className="text-[11px] font-mono text-stone-500 font-bold">{editEvent.id}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEventModal(null);
                  setEditEvent(null);
                }}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditEventSubmit} className="space-y-3.5 text-xs pt-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 uppercase">Title (English)</label>
                  <input
                    type="text"
                    required
                    value={editEvent.title_en || ""}
                    onChange={(e) => setEditEvent({ ...editEvent, title_en: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 font-semibold"
                  />
                </div>
                <div>
                  <label className="font-bold text-stone-700 uppercase">Title (ಕನ್ನಡ)</label>
                  <input
                    type="text"
                    required
                    value={editEvent.title_kn || ""}
                    onChange={(e) => setEditEvent({ ...editEvent, title_kn: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 font-kannada font-bold text-amber-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 uppercase">Category</label>
                  <select
                    value={editEvent.category || "cultural"}
                    onChange={(e) => {
                      const cat = e.target.value;
                      setEditEvent({
                        ...editEvent,
                        category: cat,
                        category_kn: categoryMapping[cat] || editEvent.category_kn
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 bg-white font-medium"
                  >
                    <option value="cultural">Cultural (ಸಾಂಸ್ಕೃತಿಕ)</option>
                    <option value="traditional">Traditional (ಜಾನಪದ & ಸಾಂಪ್ರದಾಯಿಕ)</option>
                    <option value="literary">Literary (ಸಾಹಿತ್ಯ)</option>
                    <option value="fine_arts">Fine Arts (ಲಲಿತಕಲೆ)</option>
                    <option value="theatre">Theatre (ರಂಗಭೂಮಿ)</option>
                    <option value="music">Music (ಸಂಗೀತ)</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-stone-700 uppercase">Format</label>
                  <select
                    value={editEvent.format || (editEvent.is_team ? "group" : "solo")}
                    onChange={(e) => {
                      const fmt = e.target.value;
                      const isTeam = fmt !== "solo";
                      setEditEvent({
                        ...editEvent,
                        format: fmt,
                        is_team: isTeam,
                        min_team_size: fmt === "duet" ? 2 : (fmt === "both" ? 1 : (isTeam ? (editEvent.min_team_size > 1 ? editEvent.min_team_size : 2) : 1)),
                        max_team_size: fmt === "duet" ? 2 : (isTeam ? (editEvent.max_team_size > 1 ? editEvent.max_team_size : 15) : 1)
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 bg-white font-medium"
                  >
                    <option value="solo">Solo</option>
                    <option value="group">Group</option>
                    <option value="both">Both (Solo & Group)</option>
                    <option value="duet">Duet</option>
                  </select>
                </div>
              </div>

              {/* Team Size configuration if team/group/both event */}
              {(editEvent.format === "group" || editEvent.format === "both" || (editEvent.is_team && editEvent.format !== "duet")) && (
                <div className="grid grid-cols-2 gap-3 p-3 rounded-2xl bg-amber-50/70 border border-amber-200">
                  <div>
                    <label className="font-bold text-amber-950 uppercase text-[10px]">
                      {editEvent.format === "both" ? "Min Team Members (for Group)" : "Min Team Members"}
                    </label>
                    <input
                      type="number"
                      min={editEvent.format === "both" ? "1" : "2"}
                      max="50"
                      value={editEvent.min_team_size || (editEvent.format === "both" ? 1 : 2)}
                      onChange={(e) => setEditEvent({ ...editEvent, min_team_size: parseInt(e.target.value) || 1 })}
                      className="w-full px-3 py-1.5 rounded-xl border border-amber-300 bg-white mt-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-amber-950 uppercase text-[10px]">Max Team Members</label>
                    <input
                      type="number"
                      min="2"
                      max="100"
                      value={editEvent.max_team_size || 15}
                      onChange={(e) => setEditEvent({ ...editEvent, max_team_size: parseInt(e.target.value) || 15 })}
                      className="w-full px-3 py-1.5 rounded-xl border border-amber-300 bg-white mt-1 text-xs"
                    />
                  </div>
                  {editEvent.format === "both" && (
                    <p className="col-span-2 text-[10px] text-amber-800 font-semibold italic">
                      * Allows participants to register either individually (Solo) or as a Team/Group.
                    </p>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 uppercase">Date</label>
                  <input
                    type="text"
                    required
                    value={editEvent.event_date || ""}
                    onChange={(e) => setEditEvent({ ...editEvent, event_date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1"
                  />
                </div>
                <div>
                  <label className="font-bold text-stone-700 uppercase">Time</label>
                  <input
                    type="text"
                    required
                    value={editEvent.event_time || ""}
                    onChange={(e) => setEditEvent({ ...editEvent, event_time: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 uppercase">Reporting Time</label>
                  <input
                    type="text"
                    value={editEvent.reporting_time || ""}
                    onChange={(e) => setEditEvent({ ...editEvent, reporting_time: e.target.value })}
                    placeholder="e.g. 09:30 AM"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1"
                  />
                </div>
                <div>
                  <label className="font-bold text-stone-700 uppercase">Max Slots Capacity</label>
                  <input
                    type="number"
                    min="0"
                    max="10000"
                    step="1"
                    required
                    value={editEvent.max_slots ?? 50}
                    onChange={(e) => setEditEvent({ ...editEvent, max_slots: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 uppercase">Venue (English)</label>
                  <input
                    type="text"
                    required
                    value={editEvent.venue || ""}
                    onChange={(e) => setEditEvent({ ...editEvent, venue: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1"
                  />
                </div>
                <div>
                  <label className="font-bold text-stone-700 uppercase">Venue (ಕನ್ನಡ)</label>
                  <input
                    type="text"
                    value={editEvent.venue_kn || ""}
                    onChange={(e) => setEditEvent({ ...editEvent, venue_kn: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 font-kannada"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-stone-700 uppercase">Description (English)</label>
                <textarea
                  rows="2"
                  value={editEvent.description_en || ""}
                  onChange={(e) => setEditEvent({ ...editEvent, description_en: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 uppercase">Description (ಕನ್ನಡ)</label>
                <textarea
                  rows="2"
                  value={editEvent.description_kn || ""}
                  onChange={(e) => setEditEvent({ ...editEvent, description_kn: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 font-kannada"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 uppercase">Rules & Guidelines (English)</label>
                <textarea
                  rows="3"
                  value={editEvent.rules_en || ""}
                  onChange={(e) => setEditEvent({ ...editEvent, rules_en: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 font-mono text-[11px]"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 uppercase">Rules & Guidelines (ಕನ್ನಡ)</label>
                <textarea
                  rows="3"
                  value={editEvent.rules_kn || ""}
                  onChange={(e) => setEditEvent({ ...editEvent, rules_kn: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 font-kannada text-[11px]"
                />
              </div>

              {/* Active / Closed Status Toggle */}
              <div className="flex items-center justify-between p-3 rounded-2xl bg-stone-100 border border-stone-200">
                <div>
                  <span className="font-bold text-stone-800 block text-xs">Event Registration Status</span>
                  <span className="text-[11px] text-stone-500">Allow or freeze new student registrations</span>
                </div>
                <button
                  type="button"
                  onClick={() => setEditEvent({ ...editEvent, is_active: !editEvent.is_active })}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer ${editEvent.is_active
                    ? "bg-emerald-600 text-white"
                    : "bg-red-600 text-white"
                    }`}
                >
                  {editEvent.is_active ? "Registration Open" : "Registration Closed"}
                </button>
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => handleDeleteEvent(editEvent)}
                  className="px-3 py-2.5 rounded-xl border border-rose-200 text-rose-600 font-bold hover:bg-rose-50 cursor-pointer flex items-center justify-center gap-1.5 transition-colors"
                  title="Delete this event"
                  aria-label={`Delete event ${editEvent.title_en || editEvent.id}`}
                >
                  <Trash2 className="w-4 h-4" />
                  <span className="hidden sm:inline">Delete</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEventModal(null);
                    setEditEvent(null);
                  }}
                  className="flex-1 py-2.5 rounded-xl border border-stone-300 font-bold hover:bg-stone-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingEvent}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-kar-red to-red-600 hover:from-red-700 hover:to-red-800 text-white font-bold shadow-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isSavingEvent ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Saving Changes...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Save Changes</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL: ADD / EDIT MAJOR ACTIVITY (v2.1.0)            */}
      {/* ==================================================== */}
      {activityModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 space-y-4 shadow-2xl border border-stone-200 animate-fade-in my-8">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <h3 className="font-extrabold text-base text-stone-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500" />
                <span>{activityModal === "new" ? "Add Major Vedike Activity" : "Edit Major Vedike Activity"}</span>
              </h3>
              <button
                type="button"
                onClick={() => setActivityModal(null)}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveActivity} className="space-y-4 text-xs">
              {/* Activity Image */}
              <EventImageUpload
                imageUrl={currentActivity.image_url}
                onImageChange={(url) => setCurrentActivity({ ...currentActivity, image_url: url })}
                label="Activity Image *"
                required={true}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 uppercase text-xs">Activity Name (English) *</label>
                  <input
                    type="text"
                    required
                    value={currentActivity.title}
                    onChange={(e) => setCurrentActivity({ ...currentActivity, title: e.target.value })}
                    placeholder="e.g. Grand Kannada Rajyotsava Celebrations"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm focus:ring-2 focus:ring-kar-red"
                  />
                </div>

                <div>
                  <label className="font-bold text-stone-700 uppercase text-xs">Activity Name (ಕನ್ನಡ / Kannada)</label>
                  <input
                    type="text"
                    value={currentActivity.title_kn || ""}
                    onChange={(e) => setCurrentActivity({ ...currentActivity, title_kn: e.target.value })}
                    placeholder="ಉದಾ. ಭವ್ಯ ಕನ್ನಡ ರಾಜ್ಯೋತ್ಸವ ಸಂಭ್ರಮ"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm font-kannada focus:ring-2 focus:ring-kar-red"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 uppercase text-xs">Date of Activity *</label>
                  <input
                    type="date"
                    required
                    value={currentActivity.activity_date}
                    onChange={(e) => setCurrentActivity({ ...currentActivity, activity_date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm focus:ring-2 focus:ring-kar-red"
                  />
                </div>

                <div>
                  <label className="font-bold text-stone-700 uppercase text-xs">Category / Tag</label>
                  <input
                    type="text"
                    value={currentActivity.category || "Major Activity"}
                    onChange={(e) => setCurrentActivity({ ...currentActivity, category: e.target.value })}
                    placeholder="e.g. Major Activity / Cultural"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm focus:ring-2 focus:ring-kar-red"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-stone-700 uppercase text-xs">Description (English) *</label>
                <textarea
                  rows={3}
                  required
                  value={currentActivity.description}
                  onChange={(e) => setCurrentActivity({ ...currentActivity, description: e.target.value })}
                  placeholder="Comprehensive details of the activity, participation highlights, or institutional significance..."
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm focus:ring-2 focus:ring-kar-red"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 uppercase text-xs">Description (ಕನ್ನಡ / Kannada)</label>
                <textarea
                  rows={3}
                  value={currentActivity.desc_kn || ""}
                  onChange={(e) => setCurrentActivity({ ...currentActivity, desc_kn: e.target.value })}
                  placeholder="ಕಾರ್ಯಕ್ರಮದ ಸಂಪೂರ್ಣ ವಿವರ, ವಿದ್ಯಾರ್ಥಿಗಳ ಭಾಗವಹಿಸುವಿಕೆ ಹಾಗೂ ಮಹತ್ವ..."
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm font-kannada focus:ring-2 focus:ring-kar-red"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 uppercase text-xs">External Link (Optional)</label>
                <input
                  type="url"
                  value={currentActivity.external_link || ""}
                  onChange={(e) => setCurrentActivity({ ...currentActivity, external_link: e.target.value })}
                  placeholder="https://example.com (optional link for details, video, or registration)"
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm focus:ring-2 focus:ring-kar-red"
                />
              </div>

              <div className="flex items-center gap-3 pt-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setActivityModal(null)}
                  className="flex-1 py-2.5 rounded-xl border border-stone-300 font-bold hover:bg-stone-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-kar-red to-red-600 hover:from-red-700 hover:to-red-800 text-white font-bold shadow-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{activityModal === "new" ? "Save Activity" : "Update Activity"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL: ADD / EDIT REEL / POST (v2.1.0)               */}
      {/* ==================================================== */}
      {reelModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 space-y-4 shadow-2xl border border-stone-200 animate-fade-in my-8">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <h3 className="font-extrabold text-base text-stone-900 flex items-center gap-2">
                <Film className="w-5 h-5 text-pink-600" />
                <span>{reelModal === "new" ? "Add Reel / Social Post" : "Edit Reel / Social Post"}</span>
              </h3>
              <button
                type="button"
                onClick={() => setReelModal(null)}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveReel} className="space-y-4 text-xs">
              {/* Type Switcher */}
              <div>
                <label className="font-bold text-stone-700 uppercase mb-1 block">Post Type</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCurrentReel({ ...currentReel, type: "REEL" })}
                    className={`py-2 rounded-xl font-bold border transition-colors cursor-pointer ${currentReel.type === "REEL"
                      ? "bg-pink-50 border-pink-500 text-pink-700 shadow-xs"
                      : "bg-white border-stone-200 text-stone-600"
                      }`}
                  >
                    Instagram Reel
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentReel({ ...currentReel, type: "POST" })}
                    className={`py-2 rounded-xl font-bold border transition-colors cursor-pointer ${currentReel.type === "POST"
                      ? "bg-pink-50 border-pink-500 text-pink-700 shadow-xs"
                      : "bg-white border-stone-200 text-stone-600"
                      }`}
                  >
                    Standard Post
                  </button>
                </div>
              </div>

              {/* Cover Image for Reels */}
              <EventImageUpload
                imageUrl={currentReel.cover_image}
                onImageChange={(url) => setCurrentReel({ ...currentReel, cover_image: url })}
                label={currentReel.type === "REEL" ? "Cover Image for Reel *" : "Post Image (Optional)"}
                required={currentReel.type === "REEL"}
              />

              <div>
                <label className="font-bold text-stone-700 uppercase">Reel / Post Link *</label>
                <input
                  type="url"
                  required
                  value={currentReel.url}
                  onChange={(e) => setCurrentReel({ ...currentReel, url: e.target.value })}
                  placeholder="https://www.instagram.com/reel/..."
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm focus:ring-2 focus:ring-pink-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 uppercase">Like Count *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={currentReel.likes}
                    onChange={(e) => setCurrentReel({ ...currentReel, likes: parseInt(e.target.value) || 0 })}
                    placeholder="e.g. 1850"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm focus:ring-2 focus:ring-pink-500"
                  />
                </div>

                <div>
                  <label className="font-bold text-stone-700 uppercase">Views Count *</label>
                  <input
                    type="text"
                    required
                    value={currentReel.views || ""}
                    onChange={(e) => setCurrentReel({ ...currentReel, views: e.target.value })}
                    placeholder="e.g. 15.2K"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm focus:ring-2 focus:ring-pink-500"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-stone-700 uppercase">Description / Caption *</label>
                <textarea
                  rows={3}
                  required
                  value={currentReel.description}
                  onChange={(e) => setCurrentReel({ ...currentReel, description: e.target.value })}
                  placeholder="Reel caption, performer credits, hashtags..."
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm focus:ring-2 focus:ring-pink-500"
                />
              </div>

              <div className="flex items-center gap-3 pt-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setReelModal(null)}
                  className="flex-1 py-2.5 rounded-xl border border-stone-300 font-bold hover:bg-stone-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 via-pink-600 to-amber-500 text-white font-bold shadow-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{reelModal === "new" ? "Save Reel / Post" : "Update Reel / Post"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL: ADD / EDIT FESTIVAL HIGHLIGHT (SUPERADMIN)    */}
      {/* ==================================================== */}
      {highlightModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 space-y-4 shadow-2xl border border-stone-200 animate-fade-in my-8 max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3 shrink-0">
              <h3 className="font-extrabold text-base text-stone-900 flex items-center gap-2">
                <Flame className="w-5 h-5 text-amber-500" />
                <span>{highlightModal === "new" ? "Add New Festival Highlight" : "Edit Festival Highlight"}</span>
              </h3>
              <button
                type="button"
                onClick={() => setHighlightModal(null)}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveHighlight} className="space-y-4 text-xs overflow-y-auto pr-1">
              {/* Highlight Image Upload */}
              <EventImageUpload
                imageUrl={currentHighlight.image}
                onImageChange={(url) => setCurrentHighlight({ ...currentHighlight, image: url })}
                label="Highlight Banner Image *"
                required={true}
              />

              {/* Category, Schedule Day & Gradient Accent */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-stone-700 uppercase">Category *</label>
                  <select
                    value={currentHighlight.category || "heritage"}
                    onChange={(e) => setCurrentHighlight({ ...currentHighlight, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm bg-white focus:ring-2 focus:ring-kar-red"
                  >
                    <option value="heritage">Karnataka Heritage & Flagship</option>
                    <option value="theatre">Theatre & Yakshagana</option>
                    <option value="jatre">Village Carnival (Jatre)</option>
                    <option value="literary">Literary Conclave & Quiz</option>
                    <option value="music">Music Concert & Gala</option>
                    <option value="competitions">Competitions & Battles</option>
                    <option value="other">Special Attraction</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-stone-700 uppercase">Schedule Day *</label>
                  <select
                    value={currentHighlight.scheduleDay || "ALL DAYS"}
                    onChange={(e) => setCurrentHighlight({ ...currentHighlight, scheduleDay: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm bg-white focus:ring-2 focus:ring-kar-red"
                  >
                    <option value="DAY 01">DAY 01</option>
                    <option value="DAY 02">DAY 02</option>
                    <option value="DAY 03">DAY 03</option>
                    <option value="DAY 04">DAY 04</option>
                    <option value="DAY 05">DAY 05</option>
                    <option value="DAY 06">DAY 06</option>
                    <option value="ALL DAYS">ALL DAYS</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-stone-700 uppercase">Card Glow Accent</label>
                  <select
                    value={currentHighlight.color || "from-red-600/90 to-amber-600/90"}
                    onChange={(e) => setCurrentHighlight({ ...currentHighlight, color: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm bg-white focus:ring-2 focus:ring-kar-red"
                  >
                    <option value="from-red-600/90 to-amber-600/90">Crimson & Amber (Flagship)</option>
                    <option value="from-purple-700/90 to-red-600/90">Royal Purple & Red (Theatre)</option>
                    <option value="from-amber-600/90 to-yellow-600/90">Warm Gold & Ochre (Jatre)</option>
                    <option value="from-blue-700/90 to-cyan-700/90">Royal Blue & Cyan (Literary)</option>
                    <option value="from-amber-500/90 to-red-700/90">Starfire Sunset (Music Gala)</option>
                    <option value="from-emerald-700/90 to-teal-800/90">Emerald & Teal (Competitions)</option>
                    <option value="from-rose-600/90 to-orange-600/90">Vibrant Coral</option>
                    <option value="from-indigo-600/90 to-violet-700/90">Cosmic Indigo</option>
                  </select>
                </div>
              </div>

              {/* Tag / Micro-Badge */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 uppercase">Badge / Tag (English)</label>
                  <input
                    type="text"
                    value={currentHighlight.tagEn || ""}
                    onChange={(e) => setCurrentHighlight({ ...currentHighlight, tagEn: e.target.value })}
                    placeholder="e.g. Day 03 Flagship / Mega Carnival"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm focus:ring-2 focus:ring-kar-red"
                  />
                </div>
                <div>
                  <label className="font-bold text-stone-700 uppercase">Badge / Tag (ಕನ್ನಡ / Kannada)</label>
                  <input
                    type="text"
                    value={currentHighlight.tagKn || ""}
                    onChange={(e) => setCurrentHighlight({ ...currentHighlight, tagKn: e.target.value })}
                    placeholder="ಉದಾ. ದಿನ ೦೩ ರ ಪ್ರಮುಖ ಆಕರ್ಷಣೆ"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm font-kannada focus:ring-2 focus:ring-kar-red"
                  />
                </div>
              </div>

              {/* Title (English & Kannada) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 uppercase">Title (English) *</label>
                  <input
                    type="text"
                    required
                    value={currentHighlight.titleEn || ""}
                    onChange={(e) => setCurrentHighlight({ ...currentHighlight, titleEn: e.target.value })}
                    placeholder="e.g. Karnataka Rajyotsava & Grand Cultural Rally"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm focus:ring-2 focus:ring-kar-red"
                  />
                </div>
                <div>
                  <label className="font-bold text-stone-700 uppercase">Title (ಕನ್ನಡ / Kannada)</label>
                  <input
                    type="text"
                    value={currentHighlight.titleKn || ""}
                    onChange={(e) => setCurrentHighlight({ ...currentHighlight, titleKn: e.target.value })}
                    placeholder="ಉದಾ. ಕರ್ನಾಟಕ ರಾಜ್ಯೋತ್ಸವ & ಭವ್ಯ ಸಾಂಸ್ಕೃತಿಕ ಮೆರವಣಿಗೆ"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm font-kannada focus:ring-2 focus:ring-kar-red"
                  />
                </div>
              </div>

              {/* Subtitle */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 uppercase">Subtitle (English)</label>
                  <input
                    type="text"
                    value={currentHighlight.subtitleEn || ""}
                    onChange={(e) => setCurrentHighlight({ ...currentHighlight, subtitleEn: e.target.value })}
                    placeholder="e.g. Ceremonial flag hoisting with Dollu Kunitha"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm focus:ring-2 focus:ring-kar-red"
                  />
                </div>
                <div>
                  <label className="font-bold text-stone-700 uppercase">Subtitle (ಕನ್ನಡ / Kannada)</label>
                  <input
                    type="text"
                    value={currentHighlight.subtitleKn || ""}
                    onChange={(e) => setCurrentHighlight({ ...currentHighlight, subtitleKn: e.target.value })}
                    placeholder="ಉದಾ. ಅಧಿಕೃತ ಕನ್ನಡ ಧ್ವಜಾರೋಹಣ, ಡೊಳ್ಳು ಕುಣಿತ ಮೆರವಣಿಗೆ"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm font-kannada focus:ring-2 focus:ring-kar-red"
                  />
                </div>
              </div>

              {/* Date & Time */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 uppercase">Date & Time (English)</label>
                  <input
                    type="text"
                    value={currentHighlight.dateEn || ""}
                    onChange={(e) => setCurrentHighlight({ ...currentHighlight, dateEn: e.target.value })}
                    placeholder="e.g. November 01, 2026 • 9:00 AM"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm focus:ring-2 focus:ring-kar-red"
                  />
                </div>
                <div>
                  <label className="font-bold text-stone-700 uppercase">Date & Time (ಕನ್ನಡ / Kannada)</label>
                  <input
                    type="text"
                    value={currentHighlight.dateKn || ""}
                    onChange={(e) => setCurrentHighlight({ ...currentHighlight, dateKn: e.target.value })}
                    placeholder="ಉದಾ. ೦೧ ನವೆಂಬರ್ ೨೦೨೬ • ಬೆಳಿಗ್ಗೆ ೦೯:೦೦"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm font-kannada focus:ring-2 focus:ring-kar-red"
                  />
                </div>
              </div>

              {/* Venue */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 uppercase">Venue / Location (English)</label>
                  <input
                    type="text"
                    value={currentHighlight.venueEn || ""}
                    onChange={(e) => setCurrentHighlight({ ...currentHighlight, venueEn: e.target.value })}
                    placeholder="e.g. Acharya Basketball Ground & Campus Boulevard"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm focus:ring-2 focus:ring-kar-red"
                  />
                </div>
                <div>
                  <label className="font-bold text-stone-700 uppercase">Venue / Location (ಕನ್ನಡ / Kannada)</label>
                  <input
                    type="text"
                    value={currentHighlight.venueKn || ""}
                    onChange={(e) => setCurrentHighlight({ ...currentHighlight, venueKn: e.target.value })}
                    placeholder="ಉದಾ. ಆಚಾರ್ಯ ಬ್ಯಾಸ್ಕೆಟ್‌ಬಾಲ್ ಮೈದಾನ & ಆವರಣ"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm font-kannada focus:ring-2 focus:ring-kar-red"
                  />
                </div>
              </div>

              {/* Short Descriptions (for card previews) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 uppercase">Short Summary (English) *</label>
                  <textarea
                    rows={2}
                    required
                    value={currentHighlight.descEn || ""}
                    onChange={(e) => setCurrentHighlight({ ...currentHighlight, descEn: e.target.value })}
                    placeholder="2-3 lines summarized attraction details for cards..."
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm focus:ring-2 focus:ring-kar-red"
                  />
                </div>
                <div>
                  <label className="font-bold text-stone-700 uppercase">Short Summary (ಕನ್ನಡ / Kannada)</label>
                  <textarea
                    rows={2}
                    value={currentHighlight.descKn || ""}
                    onChange={(e) => setCurrentHighlight({ ...currentHighlight, descKn: e.target.value })}
                    placeholder="ಕಾರ್ಡ್‌ನಲ್ಲಿ ಕಾಣುವ ೨-೩ ಸಾಲುಗಳ ಸಂಕ್ಷಿಪ್ತ ವಿವರಣೆ..."
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm font-kannada focus:ring-2 focus:ring-kar-red"
                  />
                </div>
              </div>

              {/* Full Detailed Description (for modal popup) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 uppercase">Detailed Overview (English)</label>
                  <textarea
                    rows={3}
                    value={currentHighlight.fullDescEn || ""}
                    onChange={(e) => setCurrentHighlight({ ...currentHighlight, fullDescEn: e.target.value })}
                    placeholder="Comprehensive background, historical significance, cultural highlights shown when visitors click 'Explore'..."
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm focus:ring-2 focus:ring-kar-red"
                  />
                </div>
                <div>
                  <label className="font-bold text-stone-700 uppercase">Detailed Overview (ಕನ್ನಡ / Kannada)</label>
                  <textarea
                    rows={3}
                    value={currentHighlight.fullDescKn || ""}
                    onChange={(e) => setCurrentHighlight({ ...currentHighlight, fullDescKn: e.target.value })}
                    placeholder="ವಿವರ ವೀಕ್ಷಣೆ ಮೊಡಾಲ್‌ನಲ್ಲಿ ಕಾಣಿಸುವ ಸಂಪೂರ್ಣ ಸಾಂಸ್ಕೃತಿಕ ಮಹತ್ವ ಹಾಗೂ ವೈಭವ..."
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm font-kannada focus:ring-2 focus:ring-kar-red"
                  />
                </div>
              </div>

              {/* Badges / Micro-tags (Comma separated) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 uppercase">Key Badges (English, Comma Separated)</label>
                  <input
                    type="text"
                    value={currentHighlight.badgesEn || ""}
                    onChange={(e) => setCurrentHighlight({ ...currentHighlight, badgesEn: e.target.value })}
                    placeholder="e.g. Dollu Kunitha, Veeragase, Heritage Rally"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm focus:ring-2 focus:ring-kar-red"
                  />
                </div>
                <div>
                  <label className="font-bold text-stone-700 uppercase">Key Badges (ಕನ್ನಡ, Comma Separated)</label>
                  <input
                    type="text"
                    value={currentHighlight.badgesKn || ""}
                    onChange={(e) => setCurrentHighlight({ ...currentHighlight, badgesKn: e.target.value })}
                    placeholder="ಉದಾ. ಡೊಳ್ಳು ಕುಣಿತ, ವೀರಗಾಸೆ ಮೆರವಣಿಗೆ, ಭವ್ಯ ಜಾಥಾ"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 mt-1 text-sm font-kannada focus:ring-2 focus:ring-kar-red"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3 pt-3 border-t border-stone-200 shrink-0">
                <button
                  type="button"
                  onClick={() => setHighlightModal(null)}
                  className="flex-1 py-2.5 rounded-xl border border-stone-300 font-bold hover:bg-stone-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={highlightsSaving}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-kar-red to-red-600 hover:from-red-700 hover:to-red-800 text-white font-bold shadow-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  <span>{highlightsSaving ? "Saving..." : highlightModal === "new" ? "Save Highlight" : "Update Highlight"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL: IMPORT HIGHLIGHTS JSON                        */}
      {/* ==================================================== */}
      {importJsonModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-stone-200 animate-fade-in my-8">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <h3 className="font-extrabold text-base text-stone-900 flex items-center gap-2">
                <Upload className="w-5 h-5 text-amber-500" />
                <span>Import Highlights (JSON)</span>
              </h3>
              <button
                type="button"
                onClick={() => setImportJsonModal(false)}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-stone-600 leading-relaxed">
              Paste an array of highlight JSON objects to update the highlights catalog. You can export the current catalog as a JSON backup template first.
            </p>

            <textarea
              rows={8}
              value={importJsonText}
              onChange={(e) => setImportJsonText(e.target.value)}
              placeholder="[&#10;  {&#10;    &quot;id&quot;: &quot;flag-hoisting-procession&quot;,&#10;    &quot;titleEn&quot;: &quot;Karnataka Rajyotsava&quot;,&#10;    &quot;titleKn&quot;: &quot;ಕರ್ನಾಟಕ ರಾಜ್ಯೋತ್ಸವ&quot;,&#10;    ...&#10;  }&#10;]"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 font-mono text-xs focus:ring-2 focus:ring-kar-red"
            />

            <div className="flex items-center gap-3 pt-2 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setImportJsonModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-stone-300 font-bold hover:bg-stone-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyImportJson}
                disabled={!importJsonText.trim()}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-kar-red to-red-600 hover:from-red-700 hover:to-red-800 text-white font-bold shadow-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                <span>Import & Apply</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL: EDIT ATTENDANCE RECORD (SUPERADMIN)           */}
      {/* ==================================================== */}
      {editRecordModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-stone-200 animate-fade-in my-8">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 bg-amber-100 text-amber-900 rounded-xl">
                  <Pencil className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-stone-900">Modify Attendance Timestamps</h3>
                  <p className="text-[11px] text-stone-500 font-mono">Date: {editRecordModal.date}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditRecordModal(null)}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-stone-500">Participant:</span>
                <strong className="text-stone-900">{editRecordModal.name}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Reg ID / AUID:</span>
                <strong className="text-stone-700 font-mono">{editRecordModal.reg_id} / {editRecordModal.auid}</strong>
              </div>
            </div>

            <form onSubmit={handleSaveOfficialAttendanceEdit} className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-stone-700 uppercase block mb-1">
                  Check-In Time (IST)
                </label>
                <input
                  type="text"
                  placeholder="e.g. 09:35:22 AM or 09:35:22"
                  value={editRecordModal.check_in_time || ""}
                  onChange={(e) => setEditRecordModal({ ...editRecordModal, check_in_time: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 font-mono text-sm focus:ring-2 focus:ring-amber-500"
                />
                <span className="text-[10px] text-stone-400 mt-0.5 block">Format: hh:mm:ss AM/PM</span>
              </div>

              <div>
                <label className="font-bold text-stone-700 uppercase block mb-1">
                  Check-Out Time (IST)
                </label>
                <input
                  type="text"
                  placeholder="e.g. 04:42:17 PM or 16:42:17"
                  value={editRecordModal.check_out_time || ""}
                  onChange={(e) => setEditRecordModal({ ...editRecordModal, check_out_time: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 font-mono text-sm focus:ring-2 focus:ring-amber-500"
                />
                <span className="text-[10px] text-stone-400 mt-0.5 block">Leave blank if check-out not applicable</span>
              </div>

              <div>
                <label className="font-bold text-stone-700 uppercase block mb-1">
                  Audit Reason / Correction Note *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Correction requested by coordinator / timing error"
                  value={editRecordModal.reason || ""}
                  onChange={(e) => setEditRecordModal({ ...editRecordModal, reason: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-amber-500"
                />
                <span className="text-[10px] text-stone-500 mt-0.5 block">This note is permanently recorded in the audit trail.</span>
              </div>

              <div className="flex items-center gap-3 pt-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setEditRecordModal(null)}
                  className="flex-1 py-2.5 rounded-xl border border-stone-300 font-bold hover:bg-stone-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-bold shadow-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Update & Log Audit</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL: UNLOCK ATTENDANCE SESSION                     */}
      {/* ==================================================== */}
      {unlockModal && (
        <div 
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          onClick={() => setUnlockModal(null)}
        >
          <div 
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-stone-200 animate-fade-in relative my-auto max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setUnlockModal(null)}
              className="absolute top-4 right-4 p-1.5 text-stone-400 hover:text-stone-700 rounded-lg cursor-pointer transition-colors"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-start gap-3.5 pr-8">
              <div className="p-3 bg-amber-100 text-amber-800 rounded-2xl shrink-0">
                <Unlock className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-extrabold text-base text-stone-900">
                  Unlock Attendance for {unlockModal.date}
                </h4>
                <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                  Unlocking this session will allow normal administrators to mark Check-In and Check-Out again until re-submitted.
                </p>
              </div>
            </div>

            <form onSubmit={handleConfirmUnlock} className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-stone-700 uppercase block mb-1">
                  Reason for Unlocking *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Additional volunteers reporting late / admin correction"
                  value={unlockModal.reason || ""}
                  onChange={(e) => setUnlockModal({ ...unlockModal, reason: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="flex items-center gap-3 pt-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setUnlockModal(null)}
                  className="flex-1 py-2.5 rounded-xl border border-stone-300 font-bold hover:bg-stone-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold shadow-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Unlock className="w-4 h-4" />
                  <span>Confirm Unlock</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL: RESET ATTENDANCE RECORD                       */}
      {/* ==================================================== */}
      {resetModal && (
        <div 
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          onClick={() => setResetModal(null)}
        >
          <div 
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-stone-200 animate-fade-in relative my-auto max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setResetModal(null)}
              className="absolute top-4 right-4 p-1.5 text-stone-400 hover:text-stone-700 rounded-lg cursor-pointer transition-colors"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-start gap-3.5 pr-8">
              <div className="p-3 bg-red-100 text-kar-red rounded-2xl shrink-0">
                <RotateCcw className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-extrabold text-base text-stone-900">
                  Reset Attendance for {resetModal.name}
                </h4>
                <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                  Resetting clears both Check-In and Check-Out timestamps for <strong>{resetModal.date}</strong> and returns status to <strong>NOT MARKED</strong>.
                </p>
              </div>
            </div>

            <form onSubmit={handleConfirmReset} className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-stone-700 uppercase block mb-1">
                  Reason for Resetting *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Accidental mark / student was absent"
                  value={resetModal.reason || ""}
                  onChange={(e) => setResetModal({ ...resetModal, reason: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-kar-red"
                />
              </div>

              <div className="flex items-center gap-3 pt-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setResetModal(null)}
                  className="flex-1 py-2.5 rounded-xl border border-stone-300 font-bold hover:bg-stone-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-kar-red hover:bg-red-700 text-white font-bold shadow-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Confirm Reset</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL: EDIT WORKING COMMITTEE RECORD (SUPERADMIN)    */}
      {/* ==================================================== */}
      {wcEditRecordModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-stone-200 animate-fade-in">
            <div className="flex items-start justify-between border-b border-stone-100 pb-3">
              <div>
                <h4 className="font-extrabold text-base text-stone-900">
                  Edit Working Committee Attendance
                </h4>
                <p className="text-xs text-stone-500 mt-0.5">
                  Member: <strong className="text-stone-800">{wcEditRecordModal.name}</strong> ({wcEditRecordModal.registration_id})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWcEditRecordModal(null)}
                className="p-1 rounded-lg text-stone-400 hover:text-stone-600 hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveWcAttendanceEdit} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 uppercase block mb-1">
                    Check-In (IST)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 09:30:00 AM or ISO"
                    value={wcEditRecordModal.check_in_time || ""}
                    onChange={(e) => setWcEditRecordModal({ ...wcEditRecordModal, check_in_time: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-purple-500 font-mono"
                  />
                  <span className="text-[10px] text-stone-400 mt-0.5 block">Leave empty/-- to clear</span>
                </div>

                <div>
                  <label className="font-bold text-stone-700 uppercase block mb-1">
                    Check-Out (IST)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 04:30:00 PM or ISO"
                    value={wcEditRecordModal.check_out_time || ""}
                    onChange={(e) => setWcEditRecordModal({ ...wcEditRecordModal, check_out_time: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-purple-500 font-mono"
                  />
                  <span className="text-[10px] text-stone-400 mt-0.5 block">Leave empty/-- to clear</span>
                </div>
              </div>

              <div>
                <label className="font-bold text-stone-700 uppercase block mb-1">
                  Attendance Status
                </label>
                <select
                  value={wcEditRecordModal.status || "PRESENT"}
                  onChange={(e) => setWcEditRecordModal({ ...wcEditRecordModal, status: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-purple-500 bg-white font-bold"
                >
                  <option value="PRESENT">PRESENT</option>
                  <option value="ABSENT">ABSENT</option>
                  <option value="NOT_MARKED">NOT MARKED</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-stone-700 uppercase block mb-1">
                  Reason for Superadmin Correction *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Manual correction due to network issue"
                  value={wcEditRecordModal.reason || ""}
                  onChange={(e) => setWcEditRecordModal({ ...wcEditRecordModal, reason: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="flex items-center gap-3 pt-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setWcEditRecordModal(null)}
                  className="flex-1 py-2.5 rounded-xl border border-stone-300 font-bold hover:bg-stone-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold shadow-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL: UNLOCK WORKING COMMITTEE SESSION              */}
      {/* ==================================================== */}
      {wcUnlockModal && (
        <div 
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          onClick={() => setWcUnlockModal(null)}
        >
          <div 
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-stone-200 animate-fade-in relative my-auto max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setWcUnlockModal(null)}
              className="absolute top-4 right-4 p-1.5 text-stone-400 hover:text-stone-700 rounded-lg cursor-pointer transition-colors"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-start gap-3.5 pr-8">
              <div className="p-3 bg-amber-100 text-amber-800 rounded-2xl shrink-0">
                <Unlock className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-extrabold text-base text-stone-900">
                  Unlock Working Committee Session
                </h4>
                <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                  Unlocking Working Committee attendance for <strong>{wcUnlockModal.date}</strong> allows editing and marking actions again.
                </p>
              </div>
            </div>

            <form onSubmit={handleConfirmWcUnlock} className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-stone-700 uppercase block mb-1">
                  Reason for Unlocking *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Committee meeting ran late / manual adjustments"
                  value={wcUnlockModal.reason || ""}
                  onChange={(e) => setWcUnlockModal({ ...wcUnlockModal, reason: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="flex items-center gap-3 pt-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setWcUnlockModal(null)}
                  className="flex-1 py-2.5 rounded-xl border border-stone-300 font-bold hover:bg-stone-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold shadow-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Unlock className="w-4 h-4" />
                  <span>Confirm Unlock</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL: RESET WORKING COMMITTEE ATTENDANCE RECORD     */}
      {/* ==================================================== */}
      {wcResetModal && (
        <div 
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          onClick={() => setWcResetModal(null)}
        >
          <div 
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-stone-200 animate-fade-in relative my-auto max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setWcResetModal(null)}
              className="absolute top-4 right-4 p-1.5 text-stone-400 hover:text-stone-700 rounded-lg cursor-pointer transition-colors"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-start gap-3.5 pr-8">
              <div className="p-3 bg-red-100 text-kar-red rounded-2xl shrink-0">
                <RotateCcw className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-extrabold text-base text-stone-900">
                  Reset Attendance for {wcResetModal.name}
                </h4>
                <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                  Resetting clears both Check-In and Check-Out timestamps for <strong>{wcResetModal.date}</strong> and returns status to <strong>NOT MARKED</strong>.
                </p>
              </div>
            </div>

            <form onSubmit={handleConfirmWcReset} className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-stone-700 uppercase block mb-1">
                  Reason for Resetting *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Accidental mark / committee member was absent"
                  value={wcResetModal.reason || ""}
                  onChange={(e) => setWcResetModal({ ...wcResetModal, reason: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-kar-red"
                />
              </div>

              <div className="flex items-center gap-3 pt-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setWcResetModal(null)}
                  className="flex-1 py-2.5 rounded-xl border border-stone-300 font-bold hover:bg-stone-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-kar-red hover:bg-red-700 text-white font-bold shadow-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Confirm Reset</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL: ADD / ASSIGN WORKING COMMITTEE MEMBER         */}
      {/* ==================================================== */}
      {wcAddMemberModal && (
        <div 
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          onClick={() => setWcAddMemberModal(false)}
        >
          <div 
            className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-stone-200 animate-fade-in my-auto max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-stone-100 pb-3">
              <div>
                <h4 className="font-extrabold text-base text-stone-900">
                  Add or Assign Working Committee Member
                </h4>
                <p className="text-xs text-stone-500 mt-0.5">
                  Creates or designates a member for Working Committee Sheet 14 & attendance roster.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWcAddMemberModal(false)}
                className="p-1 rounded-lg text-stone-400 hover:text-stone-600 hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddWcMember} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 uppercase block mb-1">
                    Member Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ayush Mane"
                    value={wcAddMemberData.name}
                    onChange={(e) => setWcAddMemberData({ ...wcAddMemberData, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="font-bold text-stone-700 uppercase block mb-1">
                    Contact Number (Phone) *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="e.g. 9876543210"
                    value={wcAddMemberData.phone}
                    onChange={(e) => setWcAddMemberData({ ...wcAddMemberData, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 uppercase block mb-1">
                    Working Committee Role *
                  </label>
                  <select
                    value={wcAddMemberData.working_committee_role}
                    onChange={(e) => setWcAddMemberData({ ...wcAddMemberData, working_committee_role: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-purple-500 bg-white font-medium"
                  >
                    <option value="Coordinator">Coordinator</option>
                    <option value="Convenor">Convenor</option>
                    <option value="Core Committee">Core Committee</option>
                    <option value="Faculty Incharge">Faculty Incharge</option>
                    <option value="Volunteer Head">Volunteer Head</option>
                    <option value="Student Coordinator">Student Coordinator</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-stone-700 uppercase block mb-1">
                    Registration ID (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. WC001 (Auto if empty)"
                    value={wcAddMemberData.registration_id}
                    onChange={(e) => setWcAddMemberData({ ...wcAddMemberData, registration_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-purple-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 uppercase block mb-1">
                    AUID (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. AIT23BEIS001"
                    value={wcAddMemberData.auid}
                    onChange={(e) => setWcAddMemberData({ ...wcAddMemberData, auid: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-purple-500 font-mono"
                  />
                </div>

                <div>
                  <label className="font-bold text-stone-700 uppercase block mb-1">
                    Academic Department (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. ISE / CSE / ECE"
                    value={wcAddMemberData.department}
                    onChange={(e) => setWcAddMemberData({ ...wcAddMemberData, department: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-stone-700 uppercase block mb-1">
                  Institute
                </label>
                <input
                  type="text"
                  placeholder="e.g. Acharya Institute of Technology"
                  value={wcAddMemberData.institute}
                  onChange={(e) => setWcAddMemberData({ ...wcAddMemberData, institute: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="flex items-center gap-3 pt-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setWcAddMemberModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-stone-300 font-bold hover:bg-stone-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold shadow-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Save Member</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Superadmin First-Time Onboarding Modal (Credentials 5 & 6: Mr. Tejas K & Mrs. Rakshitha B. T) */}
      {isFirstTimeSetupRequired && !setupCompleted && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/85 backdrop-blur-md">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 sm:p-8 border border-stone-200 text-stone-900 relative overflow-hidden">
            {/* Top decorative Karnataka red & gold gradient bar */}
            <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-red-600 via-amber-500 to-red-600" />
            
            <div className="text-center mb-6 pt-2">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 shadow-sm mb-3">
                <ShieldCheck className="w-8 h-8 text-amber-600" />
              </div>
              <h2 className="text-2xl font-black text-stone-900 tracking-tight">
                Super Administrator Setup
              </h2>
              <p className="text-xs font-semibold text-amber-700 uppercase tracking-widest mt-0.5">
                ಮೊದಲ ಬಾರಿಯ ಖಾತೆ ದೃಢೀಕರಣ (First-Time Verification)
              </p>
              <div className="mt-3 p-3 bg-stone-50 border border-stone-200 rounded-xl text-left text-xs text-stone-600 leading-relaxed">
                <p className="font-semibold text-stone-800">
                  Welcome, <span className="text-red-700">{user?.name || user?.email || "Super Administrator"}</span>!
                </p>
                <p className="mt-1">
                  To complete your Super Administrator activation, please enter your official Acharya College Email ID (<span className="font-mono text-stone-800">@acharya.ac.in</span>) and Faculty ID / AUID.
                </p>
              </div>
            </div>

            {onboardingError && (
              <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="font-medium">{onboardingError}</span>
              </div>
            )}

            <form onSubmit={handleCompleteFirstTimeSetup} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-stone-700 uppercase block mb-1.5 flex items-center justify-between">
                  <span>Official Acharya Email ID *</span>
                  <span className="text-[10px] text-amber-700 font-semibold lowercase">(@acharya.ac.in only)</span>
                </label>
                <input
                  type="email"
                  required
                  placeholder="e.g. tejask@acharya.ac.in"
                  value={onboardingForm.email}
                  onChange={(e) => {
                    setOnboardingError("");
                    setOnboardingForm({ ...onboardingForm, email: e.target.value });
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-stone-900 focus:ring-2 focus:ring-red-600 focus:border-red-600 outline-none text-xs font-medium"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 uppercase block mb-1.5 flex items-center justify-between">
                  <span>Faculty ID / AUID *</span>
                  <span className="text-[10px] text-stone-500 font-normal">Official Institutional ID</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. AIT12345 or FAC9821"
                  value={onboardingForm.auid}
                  onChange={(e) => {
                    setOnboardingError("");
                    setOnboardingForm({ ...onboardingForm, auid: e.target.value });
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-stone-900 focus:ring-2 focus:ring-red-600 focus:border-red-600 outline-none text-xs font-mono uppercase font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 uppercase block mb-1.5">
                    Phone Number (Optional)
                  </label>
                  <input
                    type="tel"
                    placeholder="10-digit mobile"
                    maxLength={10}
                    value={onboardingForm.phone}
                    onChange={(e) => setOnboardingForm({ ...onboardingForm, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-stone-900 focus:ring-2 focus:ring-red-600 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-stone-700 uppercase block mb-1.5">
                    Department (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Kannada / ISE"
                    value={onboardingForm.department}
                    onChange={(e) => setOnboardingForm({ ...onboardingForm, department: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-stone-900 focus:ring-2 focus:ring-red-600 text-xs"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-stone-100 flex flex-col gap-2">
                <button
                  type="submit"
                  disabled={onboardingSubmitting}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-700 hover:to-amber-700 text-white font-bold shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 text-sm"
                >
                  {onboardingSubmitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Verifying & Activating...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Complete Activation & Enter Portal</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={logout}
                  className="w-full py-2 text-stone-500 hover:text-stone-700 font-semibold text-xs flex items-center justify-center gap-1.5 hover:underline cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Cancel and Log Out</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* GOOGLE APPS SCRIPT CODE & DEPLOYMENT INSTRUCTIONS MODAL */}
      {/* ==================================================== */}
      {showAppsScriptModal && (
        <div className="fixed inset-0 z-[9999] bg-stone-900/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-6 bg-gradient-to-r from-emerald-800 via-teal-800 to-emerald-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
                  <FileSpreadsheet className="w-6 h-6 text-emerald-300" />
                </div>
                <div>
                  <h3 className="font-black text-lg">Google Apps Script Synchronization Code</h3>
                  <p className="text-xs text-emerald-200">
                    Deploy once inside your Google Spreadsheet to enable multi-sheet attendance and volunteer sync.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAppsScriptModal(false)}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick 4-Step Instructions Banner */}
            <div className="p-5 bg-emerald-50 border-b border-emerald-200/80 grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
              <div className="p-3 bg-white rounded-xl border border-emerald-200 shadow-2xs">
                <span className="font-extrabold text-emerald-800 block text-[11px]">Step 1: Open Sheet</span>
                <span className="text-[11px] text-stone-600 mt-0.5 block leading-tight">Open your Google Spreadsheet, then click <b>Extensions &gt; Apps Script</b>.</span>
              </div>
              <div className="p-3 bg-white rounded-xl border border-emerald-200 shadow-2xs">
                <span className="font-extrabold text-emerald-800 block text-[11px]">Step 2: Paste Code</span>
                <span className="text-[11px] text-stone-600 mt-0.5 block leading-tight">Replace everything in <code>Code.gs</code> with this code and click Save (💾).</span>
              </div>
              <div className="p-3 bg-white rounded-xl border border-emerald-200 shadow-2xs">
                <span className="font-extrabold text-emerald-800 block text-[11px]">Step 3: Deploy Web App</span>
                <span className="text-[11px] text-stone-600 mt-0.5 block leading-tight">Click <b>Deploy &gt; New deployment &gt; Web app</b>. Set <b>Who has access: Anyone</b>.</span>
              </div>
              <div className="p-3 bg-white rounded-xl border border-emerald-200 shadow-2xs">
                <span className="font-extrabold text-emerald-800 block text-[11px]">Step 4: Save Webhook</span>
                <span className="text-[11px] text-stone-600 mt-0.5 block leading-tight">Copy the Web App URL and paste it in the Webhook input on this dashboard!</span>
              </div>
            </div>

            {/* Troubleshooting Alert for HTTP 405 */}
            <div className="mx-5 my-3 p-4 bg-amber-50 rounded-2xl border border-amber-300/80 text-xs text-amber-900 space-y-1.5">
              <div className="flex items-center gap-2 font-black text-amber-950">
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                <span>Fixing "HTTP error 405: Method Not Allowed"</span>
              </div>
              <ul className="list-disc pl-5 space-y-1 text-[11px] leading-relaxed text-amber-900/90 font-medium">
                <li>
                  <b>Did you paste your Google Spreadsheet link?</b> Do NOT paste <code>https://docs.google.com/spreadsheets/...</code> into the Webhook field. Only paste the Web App URL (<code>https://script.google.com/macros/s/.../exec</code>) generated after clicking Deploy.
                </li>
                <li>
                  <b>Updating existing script:</b> If you deployed before saving <code>Code.gs</code>, you MUST publish a New Version! In Apps Script, click <b>Deploy &gt; Manage deployments &gt; ✏️ (Edit icon) &gt; Version dropdown: select "New version" &gt; click Deploy</b>.
                </li>
                <li>
                  <b>Permissions:</b> Verify that <b>Who has access</b> is set to <b>Anyone</b> (not "Only myself").
                </li>
              </ul>
            </div>

            {/* Code Box */}
            <div className="p-5 flex-1 overflow-y-auto space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-stone-600">
                <span>Code.gs (Google Apps Script Engine)</span>
                <button
                  type="button"
                  onClick={() => {
                    if (appsScriptCode) {
                      navigator.clipboard.writeText(appsScriptCode);
                      notify("success", "Google Apps Script code copied to clipboard!");
                    }
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Entire Code</span>
                </button>
              </div>

              {appsScriptLoading ? (
                <div className="py-20 text-center text-stone-400 flex flex-col items-center justify-center gap-3">
                  <RefreshCw className="w-6 h-6 animate-spin text-emerald-600" />
                  <span>Loading Apps Script source...</span>
                </div>
              ) : (
                <pre className="p-4 bg-stone-900 text-emerald-300 rounded-2xl text-[11px] font-mono leading-relaxed overflow-x-auto max-h-[46vh] border border-stone-800 select-all">
                  {appsScriptCode || "// Loading code..."}
                </pre>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-stone-50 border-t border-stone-200 flex items-center justify-between">
              <a
                href="https://docs.google.com/spreadsheets/d/1jDIzvpZSWe_PBFMzYAsR4wMaMcSvK4VO95URw7jsYAc/edit?usp=sharing"
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-700 hover:text-emerald-900 font-extrabold text-xs flex items-center gap-1.5"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Open Google Spreadsheet</span>
              </a>
              <button
                type="button"
                onClick={() => setShowAppsScriptModal(false)}
                className="px-5 py-2 rounded-xl bg-stone-800 hover:bg-black text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
              >
                Close Window
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* SYNC PAYLOAD PREVIEW MODAL                           */}
      {/* ==================================================== */}
      {showPayloadModal && (
        <div className="fixed inset-0 z-[9999] bg-stone-900/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-3xl rounded-3xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[88vh] animate-in fade-in zoom-in-95 duration-200">
            <div className="p-5 bg-stone-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-5 h-5 text-amber-400" />
                <h3 className="font-extrabold text-sm">Google Sheets Payload Inspection Preview</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPayloadModal(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 flex-1 overflow-y-auto space-y-3">
              <div className="text-xs text-stone-600">
                This exact JSON payload is transmitted to your Google Apps Script Webhook. It includes all volunteer profiles with live photo URLs (<code className="font-mono bg-stone-100 px-1 py-0.5 rounded text-[11px]">=IMAGE()</code>) and daily IST attendance mappings.
              </div>
              <pre className="p-4 bg-stone-950 text-emerald-400 rounded-2xl text-[11px] font-mono leading-relaxed overflow-x-auto max-h-[50vh] border border-stone-800 select-all">
                {JSON.stringify(syncPayloadData, null, 2)}
              </pre>
            </div>

            <div className="p-4 bg-stone-50 border-t border-stone-200 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  if (syncPayloadData) {
                    navigator.clipboard.writeText(JSON.stringify(syncPayloadData, null, 2));
                    notify("success", "Payload JSON copied to clipboard!");
                  }
                }}
                className="px-4 py-2 rounded-xl bg-stone-200 hover:bg-stone-300 text-stone-800 font-extrabold text-xs shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Payload JSON</span>
              </button>
              <button
                type="button"
                onClick={() => setShowPayloadModal(false)}
                className="px-5 py-2 rounded-xl bg-stone-900 hover:bg-black text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Official Volunteer & Candidate ID Card Modal */}
      <VolunteerIDCardModal
        volunteer={volunteerCardPreview}
        isOpen={Boolean(volunteerCardPreview)}
        onClose={() => setVolunteerCardPreview(null)}
      />

    </div>
  );
};
