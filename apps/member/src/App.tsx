import {
  startTransition,
  useDeferredValue,
  useEffect,
  useRef,
  useState,
} from "react";
import type { ChangeEvent, ReactNode } from "react";
import { App as CapacitorApp } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import {
  ArrowLeft,
  BadgeCheck,
  BellRing,
  BookOpen,
  BriefcaseBusiness,
  Camera,
  Check,
  Chrome,
  ChevronRight,
  Circle,
  Clock3,
  GraduationCap,
  Heart,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  Mail,
  MapPin,
  MessageCircleMore,
  Mic,
  MoreHorizontal,
  Phone,
  Search,
  SendHorizontal,
  Shield,
  ShieldCheck,
  Sparkles,
  Star,
  SunMedium,
  UserRound,
  X,
} from "lucide-react";
import {
  clearStoredSessionToken,
  getStoredSessionToken,
  memberApi,
  setStoredSessionToken,
} from "./api";
import "./App.css";
import {
  getSupabaseRedirectUrl,
  isNativePlatform,
  readSupabaseAuthCallback,
  supabase,
} from "./supabase";
import type {
  ConversationDetailResponse,
  ConversationPreview,
  ConversationsResponse,
  CurrentUserResponse,
  DailyMatchesResponse,
  MatchActionState,
  MatchCard,
  MemberProfileResponse,
  MyProfileResponse,
  NotificationsResponse,
  ProfileCoachResponse,
  ProfileUpdatePayload,
  RootTab,
  SessionSnapshot,
  VerificationSnapshot,
} from "./types";
import {
  BrandMark,
  DetailPhotoGrid,
  PhotoAvatar,
  PortraitPanel,
  ScenicCard,
} from "./visuals";

type MemberBundle = {
  conversations: ConversationsResponse;
  matches: DailyMatchesResponse;
  me: CurrentUserResponse;
  notifications: NotificationsResponse;
  profile: MyProfileResponse;
  session: SessionSnapshot;
  token: string;
  verification: VerificationSnapshot;
};

type AuthMode = "welcome" | "sign-in" | "verify-phone";

type PendingAuthTarget = {
  channel: "phone" | "email";
  target: string;
};

type ReportContext = {
  conversationId: string | null;
  fullName: string;
  reportedUserId: string;
  visualKey: string;
};

type ProfileDraft = {
  age: string;
  bio: string;
  city: string;
  diet: string;
  education: string;
  fullName: string;
  height: string;
  intent: string;
  interests: string[];
  languages: string[];
  occupation: string;
  preferredCities: string[];
  promptAnswer: string;
  religion: string;
  state: string;
};

const INTENT_OPTIONS = ["Life Partner", "Serious Relationship", "Long-term"];
const EDUCATION_OPTIONS = [
  "Masters in Design",
  "MBA",
  "B.Tech",
  "B.Arch",
  "BBA",
  "CA",
];
const OCCUPATION_OPTIONS = [
  "Product Designer",
  "Software Engineer",
  "Entrepreneur",
  "Architect",
  "Marketing Manager",
  "Consultant",
];
const CITY_OPTIONS = [
  "Bengaluru",
  "Mumbai",
  "Pune",
  "Delhi",
  "Gurugram",
  "Hyderabad",
  "Chennai",
];
const INTEREST_OPTIONS = [
  "Travel",
  "Music",
  "Reading",
  "Fitness",
  "Cooking",
  "Yoga",
  "Photography",
  "Art",
  "Coffee",
  "Writing",
];
const LANGUAGE_OPTIONS = [
  "English",
  "Hindi",
  "Kannada",
  "Tamil",
  "Marathi",
  "Gujarati",
];
const HEIGHT_OPTIONS = ["5'3\"", "5'4\"", "5'5\"", "5'6\"", "5'7\"", "5'8\""];
const RELIGION_OPTIONS = [
  "Hindu",
  "Sikh",
  "Muslim",
  "Christian",
  "Spiritual",
  "Prefer not to say",
];
const DIET_OPTIONS = [
  "Vegetarian",
  "Eggetarian",
  "Non-vegetarian",
  "Vegan",
];
const REPORT_REASONS = [
  "Inappropriate behaviour or language",
  "Fake profile or misleading information",
  "Harassment or bullying",
  "Not here for a serious relationship",
  "Spam or unwanted promotion",
  "Other reason",
];
const PROMPT_QUESTION = "What does a calm weekend look like for you?";

function App() {
  const [bundle, setBundle] = useState<MemberBundle | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode>("welcome");
  const [loadState, setLoadState] = useState<"booting" | "ready" | "error">("booting");
  const [errorMessage, setErrorMessage] = useState("");
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<RootTab>("for-you");
  const [skipVerification, setSkipVerification] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [manualVerification, setManualVerification] = useState(false);
  const [otpDraft, setOtpDraft] = useState({
    channel: "phone" as "phone" | "email",
    email: "",
    fullName: "",
    phoneNumber: "",
  });
  const [pendingAuthTarget, setPendingAuthTarget] = useState<PendingAuthTarget | null>(
    null,
  );
  const [phoneOtpCode, setPhoneOtpCode] = useState("");
  const [toastMessage, setToastMessage] = useState("");
  const [selectedCandidate, setSelectedCandidate] = useState<MatchCard | null>(null);
  const [candidateProfile, setCandidateProfile] = useState<MemberProfileResponse | null>(
    null,
  );
  const [selectedConversation, setSelectedConversation] =
    useState<ConversationPreview | null>(null);
  const [conversationDetail, setConversationDetail] =
    useState<ConversationDetailResponse | null>(null);
  const [messageDraft, setMessageDraft] = useState("");
  const [chatSearch, setChatSearch] = useState("");
  const [reportContext, setReportContext] = useState<ReportContext | null>(null);
  const bundleRef = useRef<MemberBundle | null>(null);
  const activeSupabaseAccessTokenRef = useRef<string | null>(null);
  const supabaseHydrationTokenRef = useRef<string | null>(null);
  const supabaseHydrationPromiseRef = useRef<Promise<boolean> | null>(null);

  const deferredChatSearch = useDeferredValue(chatSearch);

  useEffect(() => {
    const timer = toastMessage
      ? window.setTimeout(() => {
          setToastMessage("");
        }, 3400)
      : null;

    return () => {
      if (timer) {
        window.clearTimeout(timer);
      }
    };
  }, [toastMessage]);

  useEffect(() => {
    bundleRef.current = bundle;
  }, [bundle]);

  useEffect(() => {
    void bootstrapSession();
  }, []);

  useEffect(() => {
    if (!isNativePlatform()) {
      return;
    }

    let isActive = true;
    const listenerPromise = CapacitorApp.addListener("appUrlOpen", (event) => {
      if (!isActive) {
        return;
      }

      void handleNativeAuthCallback(event.url);
    });

    return () => {
      isActive = false;
      void listenerPromise.then((listener) => listener.remove());
    };
  }, []);

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const hasBundle = bundleRef.current !== null;

      if (event === "TOKEN_REFRESHED" && session?.access_token && hasBundle) {
        activeSupabaseAccessTokenRef.current = session.access_token;
        return;
      }

      if (
        (event === "SIGNED_IN" ||
          event === "TOKEN_REFRESHED" ||
          event === "INITIAL_SESSION") &&
        session?.access_token
      ) {
        const sameAccessToken =
          activeSupabaseAccessTokenRef.current === session.access_token;

        if (sameAccessToken && hasBundle) {
          return;
        }

        void hydrateFromSupabaseAccessToken(session.access_token, {
          initial: event === "INITIAL_SESSION" && !hasBundle,
          preserveTab: hasBundle || event !== "INITIAL_SESSION",
          suppressErrorState:
            event === "TOKEN_REFRESHED" ||
            (event === "INITIAL_SESSION" && hasBundle),
        });
      }

      if (event === "SIGNED_OUT") {
        activeSupabaseAccessTokenRef.current = null;
        bundleRef.current = null;
        clearStoredSessionToken();
        setBundle(null);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  async function bootstrapSession() {
    const restoredFromCallback = await handleSupabaseAuthCallback(window.location.href, {
      initial: true,
    });

    if (restoredFromCallback) {
      return;
    }

    const storedToken = getStoredSessionToken();

    if (storedToken) {
      const restoredFromApi = await hydrateSession(storedToken, {
        initial: true,
        suppressErrorState: true,
      });

      if (restoredFromApi) {
        return;
      }
    }

    const { data } = await supabase.auth.getSession();

    if (data.session?.access_token) {
      const restoredFromSupabase = await hydrateFromSupabaseAccessToken(
        data.session.access_token,
        {
          initial: true,
          suppressErrorState: true,
        },
      );

      if (restoredFromSupabase) {
        return;
      }
    }

    setErrorMessage("");
    setLoadState("ready");
  }

  async function hydrateSession(
    token: string,
    options: {
      initial?: boolean;
      preserveTab?: boolean;
      snapshot?: SessionSnapshot;
      suppressErrorState?: boolean;
    } = {},
  ) {
    if (options.initial) {
      setLoadState("booting");
    } else {
      setRefreshing(true);
    }

    setErrorMessage("");

    try {
      const sessionPromise = options.snapshot
        ? Promise.resolve(options.snapshot)
        : memberApi.getSession(token);
      const [session, me, profile, verification, matches, conversations, notifications] =
        await Promise.all([
          sessionPromise,
          memberApi.getMe(token),
          memberApi.getMyProfile(token),
          memberApi.getVerification(token),
          memberApi.getDailyMatches(token),
          memberApi.getConversations(token),
          memberApi.getNotifications(token),
        ]);

      setStoredSessionToken(token);
      const nextBundle = {
        conversations,
        matches,
        me,
        notifications,
        profile,
        session,
        token,
        verification,
      };

      bundleRef.current = nextBundle;
      setBundle(nextBundle);
      setPendingAuthTarget(null);
      setPhoneOtpCode("");
      setLoadState("ready");

      if (!options.preserveTab) {
        startTransition(() => {
          setActiveTab(conversations.items.length > 0 ? "for-you" : "profile");
        });
      }

      return true;
    } catch (error) {
      clearStoredSessionToken();

      if (!options.suppressErrorState) {
        bundleRef.current = null;
        setBundle(null);
        setPendingAuthTarget(null);
        setPhoneOtpCode("");
        setAuthMode("sign-in");
        setLoadState("error");
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "We could not load your SAANJH space right now.",
        );
      }

      return false;
    } finally {
      setRefreshing(false);
    }
  }

  async function hydrateFromSupabaseAccessToken(
    accessToken: string,
    options: {
      initial?: boolean;
      preserveTab?: boolean;
      suppressErrorState?: boolean;
    } = {},
  ) {
    if (
      supabaseHydrationTokenRef.current === accessToken &&
      supabaseHydrationPromiseRef.current
    ) {
      return supabaseHydrationPromiseRef.current;
    }

    const hydrationPromise = (async () => {
      if (options.initial) {
        setLoadState("booting");
      }

      try {
        const snapshot = await memberApi.exchangeSupabaseSession(accessToken);
        const restored = await hydrateSession(snapshot.sessionToken, {
          initial: options.initial,
          preserveTab: options.preserveTab,
          snapshot,
          suppressErrorState: options.suppressErrorState,
        });

        if (restored) {
          activeSupabaseAccessTokenRef.current = accessToken;
        }

        setSkipVerification(false);
        return restored;
      } catch (error) {
        activeSupabaseAccessTokenRef.current = null;
        await supabase.auth.signOut();

        if (options.initial) {
          setLoadState("ready");
        }

        if (!options.suppressErrorState) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "We could not finish signing you in.",
          );
        }

        return false;
      }
    })();

    supabaseHydrationTokenRef.current = accessToken;
    supabaseHydrationPromiseRef.current = hydrationPromise;

    try {
      return await hydrationPromise;
    } finally {
      if (supabaseHydrationPromiseRef.current === hydrationPromise) {
        supabaseHydrationPromiseRef.current = null;
        supabaseHydrationTokenRef.current = null;
      }
    }
  }

  async function handleSupabaseAuthCallback(
    url: string,
    options: {
      closeNativeBrowser?: boolean;
      initial?: boolean;
      preserveTab?: boolean;
    } = {},
  ) {
    const callback = readSupabaseAuthCallback(url);

    if (!callback) {
      return false;
    }

    setLoadState("booting");
    setErrorMessage("");

    try {
      let accessToken: string | null = null;

      if (callback.type === "pkce") {
        const { data, error } = await supabase.auth.exchangeCodeForSession(
          callback.authCode,
        );

        if (error || !data.session?.access_token) {
          throw error ?? new Error("We could not complete sign-in from that link.");
        }

        accessToken = data.session.access_token;
      } else {
        const { data, error } = await supabase.auth.setSession({
          access_token: callback.accessToken,
          refresh_token: callback.refreshToken,
        });

        if (error || !data.session?.access_token) {
          throw error ?? new Error("We could not complete sign-in from that link.");
        }

        accessToken = data.session.access_token;
      }

      if (!isNativePlatform()) {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.search = "";
        cleanUrl.hash = "";
        window.history.replaceState({}, document.title, cleanUrl.toString());
      }

      const restored = await hydrateFromSupabaseAccessToken(accessToken, {
        initial: options.initial,
        preserveTab: options.preserveTab,
      });

      if (restored && options.closeNativeBrowser) {
        await Browser.close();
      }

      return restored;
    } catch (error) {
      setLoadState("ready");
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "We could not complete sign-in from that link.",
      );

      return false;
    }
  }

  async function handleNativeAuthCallback(url: string) {
    await handleSupabaseAuthCallback(url, {
      closeNativeBrowser: true,
      initial: true,
    });
  }

  async function handleContinueAuth() {
    setBusyAction("send-otp");
    setErrorMessage("");

    try {
      const fullName = otpDraft.fullName.trim();

      if (otpDraft.channel === "phone") {
        const phoneNumber = normalizePhoneNumber(otpDraft.phoneNumber);
        const { error } = await supabase.auth.signInWithOtp({
          phone: phoneNumber,
          options: {
            data: fullName ? { full_name: fullName } : undefined,
          },
        });

        if (error) {
          throw error;
        }

        setPendingAuthTarget({
          channel: "phone",
          target: phoneNumber,
        });
        setPhoneOtpCode("");
        startTransition(() => {
          setAuthMode("verify-phone");
        });
        return;
      }

      const email = otpDraft.email.trim().toLowerCase();
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          data: fullName ? { full_name: fullName } : undefined,
          emailRedirectTo: getSupabaseRedirectUrl(),
        },
      });

      if (error) {
        throw error;
      }

      setPendingAuthTarget({
        channel: "email",
        target: email,
      });
      setToastMessage(
        isNativePlatform()
          ? "Open the secure sign-in link from your email to continue."
          : "Check your email for a secure sign-in link.",
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "We could not start sign-in right now.",
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function handleGoogleSignIn() {
    setBusyAction("provider-google");
    setErrorMessage("");

    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: getSupabaseRedirectUrl(),
          queryParams: {
            access_type: "offline",
            prompt: "consent",
          },
          skipBrowserRedirect: isNativePlatform(),
        },
      });

      if (error) {
        throw error;
      }

      if (isNativePlatform() && data.url) {
        await Browser.open({
          url: data.url,
        });
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "We could not continue with Google right now.",
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function handleVerifyPhoneOtp() {
    if (!pendingAuthTarget || pendingAuthTarget.channel !== "phone") {
      return;
    }

    setBusyAction("verify-otp");
    setErrorMessage("");

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        phone: pendingAuthTarget.target,
        token: phoneOtpCode.trim(),
        type: "sms",
      });

      if (error || !data.session?.access_token) {
        throw error ?? new Error("That verification code did not work.");
      }

      await hydrateFromSupabaseAccessToken(data.session.access_token);
      setToastMessage("You're in. Let's build your profile with care.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "That verification code did not work.",
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function handleLogout() {
    if (!bundle) {
      return;
    }

    setBusyAction("logout");

    try {
      await memberApi.logout(bundle.token);
    } finally {
      activeSupabaseAccessTokenRef.current = null;
      bundleRef.current = null;
      await supabase.auth.signOut();
      clearStoredSessionToken();
      setBundle(null);
      setOtpDraft({
        channel: "phone",
        email: "",
        fullName: "",
        phoneNumber: "",
      });
      setPendingAuthTarget(null);
      setPhoneOtpCode("");
      setSelectedCandidate(null);
      setCandidateProfile(null);
      setSelectedConversation(null);
      setConversationDetail(null);
      setReportContext(null);
      setEditingProfile(false);
      setManualVerification(false);
      setSkipVerification(false);
      setErrorMessage("");
      setLoadState("ready");
      setAuthMode("welcome");
      setBusyAction(null);
    }
  }

  async function handleProfileSave(payload: ProfileUpdatePayload) {
    if (!bundle) {
      return;
    }

    setBusyAction("save-profile");
    setErrorMessage("");

    try {
      const result = await memberApi.updateMyProfile(bundle.token, payload);
      const nextUserAge = result.profile.age;
      const nextUserCity = result.profile.city;
      const nextUserFullName = result.profile.fullName;
      const nextUserOccupation = result.profile.occupation;

      setBundle((current) => {
        if (!current) {
          return current;
        }

        return {
          ...current,
          me: {
            ...current.me,
            user: {
              ...current.me.user,
              age: nextUserAge,
              city: nextUserCity,
              fullName: nextUserFullName,
              occupation: nextUserOccupation,
            },
            workflow: {
              ...current.me.workflow,
              nextStep: result.workflow.nextStep,
              profileComplete: result.workflow.profileComplete,
              qualityScore: result.profile.qualityScore,
            },
          },
          profile: result.profile,
          session: {
            ...current.session,
            user: {
              ...current.session.user,
              age: nextUserAge,
              city: nextUserCity,
              fullName: nextUserFullName,
              occupation: nextUserOccupation,
            },
            workflow: {
              ...current.session.workflow,
              nextStep: result.workflow.nextStep,
              profileComplete: result.workflow.profileComplete,
              qualityScore: result.profile.qualityScore,
            },
          },
        };
      });
      setEditingProfile(false);
      setToastMessage(
        result.workflow.nextStep === "profile"
          ? "Progress saved. You can keep building your profile."
          : "Your profile now feels more complete and intentional.",
      );
    } catch (error) {
      throw new Error(
        error instanceof Error ? error.message : "We could not save your profile.",
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function handleAskCoach(input: {
    bio: string;
    city?: string;
    fullName?: string;
    interests: string[];
    intent?: string;
    occupation?: string;
    promptAnswer?: string;
  }) {
    if (!bundle) {
      throw new Error("Please sign in again.");
    }

    return memberApi.profileCoach(bundle.token, input);
  }

  async function handleVerificationSubmit(input: {
    consentAccepted?: boolean;
    selfieDataUrl?: string | null;
  }) {
    if (!bundle) {
      return;
    }

    setBusyAction("submit-verification");
    setErrorMessage("");

    try {
      await memberApi.submitVerification(bundle.token, input);
      setSkipVerification(true);
      setManualVerification(false);
      await hydrateSession(bundle.token, { preserveTab: true });
      setToastMessage("Verification submitted. You can keep exploring while we review it.");
    } catch (error) {
      throw new Error(
        error instanceof Error
          ? error.message
          : "We could not submit your verification.",
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function openCandidate(match: MatchCard) {
    if (!bundle) {
      return;
    }

    setBusyAction(`candidate-${match.candidateUserId}`);
    setSelectedCandidate(match);
    setCandidateProfile(null);

    try {
      const profile = await memberApi.getMemberProfile(bundle.token, match.candidateUserId);
      setCandidateProfile(profile);
    } catch (error) {
      setToastMessage(
        error instanceof Error
          ? error.message
          : "We could not load that profile right now.",
      );
      setSelectedCandidate(null);
    } finally {
      setBusyAction(null);
    }
  }

  async function handleMatchAction(match: MatchCard, action: MatchActionState) {
    if (!bundle) {
      return;
    }

    setBusyAction(`match-${match.recommendationId}`);

    try {
      const response = await memberApi.saveMatchAction(bundle.token, {
        action,
        recommendationId: match.recommendationId,
      });
      const [matches, conversations] = await Promise.all([
        memberApi.getDailyMatches(bundle.token),
        memberApi.getConversations(bundle.token),
      ]);

      setBundle((current) =>
        current
          ? {
              ...current,
              conversations,
              matches,
              session: {
                ...current.session,
                workflow: {
                  ...current.session.workflow,
                  hasConversations: conversations.items.length > 0,
                },
              },
            }
          : current,
      );

      if (response.conversationId) {
        const unlockedConversation =
          conversations.items.find(
            (item) => item.conversationId === response.conversationId,
          ) ?? null;

        setToastMessage(`Conversation unlocked with ${match.fullName}.`);

        if (unlockedConversation) {
          startTransition(() => {
            setActiveTab("chats");
          });
          await openConversation(unlockedConversation);
        }
      } else if (action === "interested") {
        setToastMessage(`${match.fullName} will see your interest when they open SAANJH.`);
      } else if (action === "maybe_later") {
        setToastMessage(`${match.fullName} is saved for a gentler revisit.`);
      } else if (action === "passed") {
        setToastMessage(`We’ll curate the next profile for you.`);
        if (selectedCandidate?.candidateUserId === match.candidateUserId) {
          setSelectedCandidate(null);
          setCandidateProfile(null);
        }
      }
    } catch (error) {
      setToastMessage(
        error instanceof Error ? error.message : "We could not save that choice yet.",
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function openConversation(preview: ConversationPreview) {
    if (!bundle) {
      return;
    }

    setBusyAction(`conversation-${preview.conversationId}`);
    setSelectedConversation(preview);
    setConversationDetail(null);
    setMessageDraft("");

    try {
      const detail = await memberApi.getConversation(bundle.token, preview.conversationId);
      setConversationDetail(detail);
    } catch (error) {
      setToastMessage(
        error instanceof Error
          ? error.message
          : "We could not open that conversation right now.",
      );
      setSelectedConversation(null);
    } finally {
      setBusyAction(null);
    }
  }

  async function handleSendMessage() {
    if (!bundle || !selectedConversation || !messageDraft.trim()) {
      return;
    }

    setBusyAction("send-message");

    try {
      const [detail, conversations] = await Promise.all([
        memberApi.sendMessage(
          bundle.token,
          selectedConversation.conversationId,
          messageDraft.trim(),
        ),
        memberApi.getConversations(bundle.token),
      ]);

      setConversationDetail(detail);
      setBundle((current) =>
        current
          ? {
              ...current,
              conversations,
            }
          : current,
      );
      setMessageDraft("");
    } catch (error) {
      setToastMessage(
        error instanceof Error ? error.message : "We could not send that message yet.",
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function handleSubmitReport(input: {
    blockAfterReport: boolean;
    conversationId?: string | null;
    detail?: string;
    reason: string;
    reportedUserId: string;
  }) {
    if (!bundle) {
      return;
    }

    setBusyAction("submit-report");

    try {
      await memberApi.createReport(bundle.token, input);

      if (input.blockAfterReport) {
        await memberApi.blockMember(bundle.token, input.reportedUserId);
      }

      const conversations = await memberApi.getConversations(bundle.token);
      setBundle((current) =>
        current
          ? {
              ...current,
              conversations,
            }
          : current,
      );
      setReportContext(null);
      setSelectedConversation(null);
      setConversationDetail(null);
      setToastMessage("Thank you. Our team will review this with care.");
    } catch (error) {
      throw new Error(
        error instanceof Error ? error.message : "We could not submit the report.",
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function handleBlockFromSafety(context: ReportContext) {
    if (!bundle) {
      return;
    }

    setBusyAction("block-member");

    try {
      await memberApi.blockMember(bundle.token, context.reportedUserId);
      const conversations = await memberApi.getConversations(bundle.token);
      setBundle((current) =>
        current
          ? {
              ...current,
              conversations,
            }
          : current,
      );
      setReportContext(null);
      setSelectedConversation(null);
      setConversationDetail(null);
      setToastMessage(`${context.fullName} has been blocked.`);
    } catch (error) {
      throw new Error(
        error instanceof Error ? error.message : "We could not block this member.",
      );
    } finally {
      setBusyAction(null);
    }
  }

  const needsProfile = Boolean(
    bundle && (!bundle.session.workflow.profileComplete || bundle.session.workflow.nextStep === "profile"),
  );
  const needsVerification = Boolean(
    bundle &&
      !skipVerification &&
      bundle.session.workflow.nextStep === "verification" &&
      bundle.verification.status === "unverified",
  );
  const filteredConversations =
    bundle?.conversations.items.filter((item) => {
      if (!deferredChatSearch.trim()) {
        return true;
      }

      const needle = deferredChatSearch.trim().toLowerCase();
      return (
        item.fullName.toLowerCase().includes(needle) ||
        item.occupation.toLowerCase().includes(needle) ||
        item.preview.toLowerCase().includes(needle)
      );
    }) ?? [];

  let deviceSurface: ReactNode = null;
  let showBottomNav = false;

  if (loadState === "booting") {
    deviceSurface = (
      <MessageSurface
        icon={<LoaderCircle className="spin" size={24} strokeWidth={1.9} />}
        title="Preparing your SAANJH space"
        message="Loading your profile, conversations, and curated matches with care."
      />
    );
  } else if (!bundle) {
    if (authMode === "welcome") {
      deviceSurface = (
        <WelcomeScreen
          onStart={() => {
            startTransition(() => {
              setAuthMode("sign-in");
            });
          }}
        />
      );
    } else if (authMode === "sign-in") {
      deviceSurface = (
        <SignInScreen
          busy={busyAction === "send-otp"}
          draft={otpDraft}
          errorMessage={errorMessage}
          providerBusyAction={
            busyAction?.startsWith("provider-") ? busyAction : null
          }
          onBack={() => {
            startTransition(() => {
              setAuthMode("welcome");
            });
          }}
          onDraftChange={setOtpDraft}
          onContinue={handleContinueAuth}
          onGoogleSignIn={handleGoogleSignIn}
        />
      );
    } else {
      deviceSurface = (
        <VerifyCodeScreen
          busy={busyAction === "verify-otp"}
          code={phoneOtpCode}
          errorMessage={errorMessage}
          pendingTarget={pendingAuthTarget}
          onBack={() => {
            startTransition(() => {
              setAuthMode("sign-in");
            });
          }}
          onChangeCode={setPhoneOtpCode}
          onVerify={handleVerifyPhoneOtp}
        />
      );
    }
  } else if (needsProfile || editingProfile) {
    deviceSurface = (
      <ProfileComposer
        busy={busyAction === "save-profile" || busyAction === "submit-verification"}
        mode={needsProfile ? "setup" : "edit"}
        onAskCoach={handleAskCoach}
        onBack={
          needsProfile
            ? async () => {
                await handleLogout();
              }
            : () => {
                setEditingProfile(false);
              }
        }
        onSave={handleProfileSave}
        profile={bundle.profile}
        user={bundle.session.user}
      />
    );
  } else if (needsVerification || manualVerification) {
    deviceSurface = (
      <VerificationScreen
        busy={busyAction === "submit-verification"}
        snapshot={bundle.verification}
        status={bundle.verification.status}
        onBack={
          needsVerification
            ? () => {
                setSkipVerification(true);
                setToastMessage("You can verify later from your profile.");
              }
            : () => {
                setManualVerification(false);
              }
        }
        onSubmit={handleVerificationSubmit}
      />
    );
  } else if (reportContext) {
    deviceSurface = (
      <ReportScreen
        busy={busyAction === "submit-report" || busyAction === "block-member"}
        context={reportContext}
        onBack={() => {
          setReportContext(null);
        }}
        onBlock={handleBlockFromSafety}
        onSubmit={handleSubmitReport}
      />
    );
  } else if (selectedConversation) {
    deviceSurface = conversationDetail ? (
      <ChatThreadScreen
        busy={busyAction === "send-message"}
        detail={conversationDetail}
        draft={messageDraft}
        preview={selectedConversation}
        onBack={() => {
          setSelectedConversation(null);
          setConversationDetail(null);
        }}
        onChangeDraft={setMessageDraft}
        onOpenSafety={() => {
          setReportContext({
            conversationId: selectedConversation.conversationId,
            fullName: conversationDetail.conversation.member.fullName,
            reportedUserId: conversationDetail.conversation.member.userId,
            visualKey: conversationDetail.conversation.member.visualKey,
          });
        }}
        onSend={handleSendMessage}
        onUseSuggestion={() => {
          setMessageDraft(conversationDetail.suggestion);
        }}
      />
    ) : (
      <MessageSurface
        icon={<LoaderCircle className="spin" size={24} strokeWidth={1.9} />}
        title={`Opening ${selectedConversation.fullName}'s conversation`}
        message="Pulling in your latest messages and safety context."
      />
    );
  } else if (selectedCandidate) {
    const relatedConversation =
      bundle.conversations.items.find(
        (item) => item.memberId === selectedCandidate.candidateUserId,
      ) ?? null;
    const canOpenConversation =
      selectedCandidate.state === "interested" && relatedConversation !== null;

    deviceSurface = candidateProfile ? (
      <CandidateDetailScreen
        busy={busyAction === `match-${selectedCandidate.recommendationId}`}
        canOpenConversation={canOpenConversation}
        profile={candidateProfile}
        onBack={() => {
          setSelectedCandidate(null);
          setCandidateProfile(null);
        }}
        onExpressInterest={() => handleMatchAction(selectedCandidate, "interested")}
        onOpenConversation={() => {
          if (canOpenConversation && relatedConversation) {
            void openConversation(relatedConversation);
          }
        }}
      />
    ) : (
      <MessageSurface
        icon={<LoaderCircle className="spin" size={24} strokeWidth={1.9} />}
        title={`Loading ${selectedCandidate.fullName}'s profile`}
        message="Gathering photos, prompts, and compatibility details."
      />
    );
  } else {
    showBottomNav = true;

    if (activeTab === "for-you") {
      deviceSurface = (
        <ForYouScreen
          busyAction={busyAction}
          matches={bundle.matches}
          onAction={handleMatchAction}
          onOpenCandidate={openCandidate}
        />
      );
    } else if (activeTab === "matches") {
      deviceSurface = (
        <MatchesScreen
          conversations={bundle.conversations.items}
          matches={bundle.matches}
          onOpenCandidate={openCandidate}
          onOpenConversation={openConversation}
        />
      );
    } else if (activeTab === "chats") {
      deviceSurface = (
        <ConversationsScreen
          conversations={filteredConversations}
          introCard={bundle.conversations.introCard}
          searchValue={chatSearch}
          onOpenConversation={openConversation}
          onSearchChange={setChatSearch}
        />
      );
    } else {
      deviceSurface = (
        <ProfileHomeScreen
          bundle={bundle}
          onEdit={() => {
            setEditingProfile(true);
          }}
          onLogout={handleLogout}
          onRefresh={async () => {
            await hydrateSession(bundle.token, { preserveTab: true });
            setToastMessage("Everything is now up to date.");
          }}
          onVerify={() => {
            setManualVerification(true);
          }}
          refreshing={refreshing}
        />
      );
    }
  }

  return (
    <div className="member-page">
      <div className="page-bloom bloom-left" />
      <div className="page-bloom bloom-right" />

      <div className="member-layout">
        <BrandRail isAuthenticated={Boolean(bundle)} />

        <main className="device-stage">
          <div className="device-shell">
            <div className="device-notch" />
            <div className="device-screen">
              {deviceSurface}
              {showBottomNav && bundle ? (
                <BottomNav
                  activeTab={activeTab}
                  notificationsUnread={bundle.me.notificationsUnread}
                  onChange={setActiveTab}
                />
              ) : null}
            </div>
          </div>

          {toastMessage ? <div className="toast-card">{toastMessage}</div> : null}
        </main>

        <ContextRail
          bundle={bundle}
          errorMessage={loadState === "error" ? errorMessage : ""}
          refreshing={refreshing}
        />
      </div>
    </div>
  );
}

function BrandRail({ isAuthenticated }: { isAuthenticated: boolean }) {
  const items = isAuthenticated
    ? [
        {
          copy: "Every serious interaction begins with a trust-first foundation.",
          title: "Verified community",
        },
        {
          copy: "You decide who gets your time, your profile, and your energy.",
          title: "Intentional boundaries",
        },
        {
          copy: "Thoughtful profiles and calm pacing lead to better matches.",
          title: "Meaningful pace",
        },
      ]
    : [
        {
          copy: "Real people, real intentions, and a respectful community.",
          title: "Verified members",
        },
        {
          copy: "Your data stays private, secure, and under your control.",
          title: "Privacy first",
        },
        {
          copy: "Curated matches built on compatibility, values, and intent.",
          title: "Meaningful matches",
        },
      ];

  return (
    <aside className="brand-rail">
      <div className="brand-lockup">
        <BrandMark className="brand-mark" />
        <div>
          <div className="brand-name">SAANJH</div>
          <p>Meaningful connections. Built on trust.</p>
        </div>
      </div>

      <div className="brand-landscape">
        <ScenicCard className="scenic-landscape" variant="hero" />
      </div>

      <div className="brand-feature-list">
        {items.map((item) => (
          <article key={item.title} className="brand-feature-card">
            <div className="brand-feature-icon">
              <ShieldCheck size={18} strokeWidth={1.9} />
            </div>
            <div>
              <h3>{item.title}</h3>
              <p>{item.copy}</p>
            </div>
          </article>
        ))}
      </div>
    </aside>
  );
}

function ContextRail({
  bundle,
  errorMessage,
  refreshing,
}: {
  bundle: MemberBundle | null;
  errorMessage: string;
  refreshing: boolean;
}) {
  if (!bundle) {
    return (
      <aside className="context-rail">
        <InfoCard
          eyebrow="Intentional beginnings"
          title="A gentler way to start"
          copy="Move at a human pace with secure sign-in, clear intent, and warm introductions."
        />
        <InfoCard
          eyebrow="Secure and private"
          title="Designed for trust"
          copy="Phone and email sign-in keep your account safe, while verification adds an extra layer of confidence."
        />
        <InfoCard
          eyebrow="Real you"
          title="Profiles with depth"
          copy="A thoughtful bio, shared interests, and one honest answer make all the difference."
        />
      </aside>
    );
  }

  return (
    <aside className="context-rail">
      <div className="context-card context-progress">
        <div className="context-head">
          <span className="eyebrow">Your pace</span>
          {refreshing ? <LoaderCircle className="spin" size={16} strokeWidth={1.8} /> : null}
        </div>
        <h3>{bundle.profile.qualityScore}% profile strength</h3>
        <p>
          {bundle.profile.qualityScore >= 84
            ? "You’re showing up with warmth and clarity."
            : "A little more detail can unlock even better matches."}
        </p>
      </div>

      <div className="context-card">
        <div className="context-head">
          <span className="eyebrow">Verification</span>
          <VerificationPill status={bundle.verification.status} />
        </div>
        <h3>
          {bundle.verification.status === "verified"
            ? "Identity confirmed"
            : bundle.verification.status === "pending"
              ? "Review in progress"
              : "Ready whenever you are"}
        </h3>
        <p>
          {bundle.verification.status === "pending"
            ? "Our team will review your selfie with care. You can keep exploring in the meantime."
            : "Verified members feel safer and often receive warmer replies."}
        </p>
      </div>

      <div className="context-card">
        <div className="context-head">
          <span className="eyebrow">Latest updates</span>
          <BellRing size={16} strokeWidth={1.8} />
        </div>
        <div className="notification-mini-list">
          {bundle.notifications.items.slice(0, 3).map((item) => (
            <article key={item.id} className="notification-mini-item">
              <strong>{item.title}</strong>
              <p>{item.body}</p>
            </article>
          ))}
          {bundle.notifications.items.length === 0 ? (
            <p className="muted-copy">
              Quiet for now. We’ll surface thoughtful updates here.
            </p>
          ) : null}
        </div>
      </div>

      {errorMessage ? (
        <div className="context-card context-warning">
          <div className="context-head">
            <span className="eyebrow">Heads up</span>
          </div>
          <h3>Something needs another try</h3>
          <p>{errorMessage}</p>
        </div>
      ) : null}
    </aside>
  );
}

function WelcomeScreen({ onStart }: { onStart: () => void }) {
  return (
    <div className="screen scrollable-screen welcome-screen">
      <div className="welcome-art">
        <ScenicCard className="welcome-art-frame" variant="hero" />
        <div className="welcome-art-copy">
          <BrandMark className="brand-mark hero-brand-mark" />
          <h1>Where meaningful connections begin.</h1>
          <p>
            A trust-first community for Indians seeking serious, long-term
            relationships.
          </p>
        </div>
      </div>

      <div className="dot-row" aria-hidden="true">
        <span className="dot dot-active" />
        <span className="dot" />
        <span className="dot" />
      </div>

      <button type="button" className="primary-button large-button" onClick={onStart}>
        Get started
      </button>

      <p className="footnote center-footnote">
        By continuing, you agree to our Terms of Service and Privacy Policy.
      </p>
    </div>
  );
}

function SignInScreen({
  busy,
  draft,
  errorMessage,
  onContinue,
  onBack,
  onDraftChange,
  onGoogleSignIn,
  providerBusyAction,
}: {
  busy: boolean;
  draft: {
    channel: "phone" | "email";
    email: string;
    fullName: string;
    phoneNumber: string;
  };
  errorMessage: string;
  onContinue: () => void;
  onBack: () => void;
  onDraftChange: (
    next:
      | {
          channel: "phone" | "email";
          email: string;
          fullName: string;
          phoneNumber: string;
        }
      | ((
          current: {
            channel: "phone" | "email";
            email: string;
            fullName: string;
            phoneNumber: string;
          },
        ) => {
          channel: "phone" | "email";
          email: string;
          fullName: string;
          phoneNumber: string;
        }),
  ) => void;
  onGoogleSignIn: () => Promise<void>;
  providerBusyAction: string | null;
}) {
  const canContinue =
    draft.channel === "phone"
      ? draft.phoneNumber.trim().length >= 10
      : draft.email.includes("@");
  const isProviderBusy = providerBusyAction !== null;
  const isGoogleBusy = providerBusyAction === "provider-google";

  return (
    <div className="screen scrollable-screen">
      <div className="top-bar">
        <button type="button" className="icon-chip" onClick={onBack} aria-label="Back">
          <ArrowLeft size={18} strokeWidth={2} />
        </button>
        <button type="button" className="text-chip">
          Help
        </button>
      </div>

      <div className="auth-hero">
        <div className="floating-icon">
          <ShieldCheck size={34} strokeWidth={1.8} />
        </div>
        <h1>Let's get you in</h1>
        <p>
          {draft.channel === "phone"
            ? "We'll send a secure one-time code to keep your account protected."
            : "We'll send a secure magic link so you can sign in without a password."}
        </p>
      </div>

      <label className="field-stack">
        <span>Your name</span>
        <input
          className="text-field"
          type="text"
          placeholder="How should people know you?"
          value={draft.fullName}
          onChange={(event) => {
            onDraftChange((current) => ({
              ...current,
              fullName: event.target.value,
            }));
          }}
        />
      </label>

      <div className="toggle-row">
        {(["phone", "email"] as const).map((option) => (
          <button
            key={option}
            type="button"
            className={`toggle-pill ${draft.channel === option ? "toggle-pill-active" : ""}`}
            onClick={() => {
              onDraftChange((current) => ({
                ...current,
                channel: option,
              }));
            }}
          >
            {option === "phone" ? "Phone" : "Email"}
          </button>
        ))}
      </div>

      {draft.channel === "phone" ? (
        <label className="field-stack">
          <span>Phone</span>
          <div className="field-row">
            <div className="prefix-chip">+91</div>
            <input
              className="text-field"
              type="tel"
              placeholder="Enter your mobile number"
              value={draft.phoneNumber}
              onChange={(event) => {
                onDraftChange((current) => ({
                  ...current,
                  phoneNumber: event.target.value,
                }));
              }}
            />
          </div>
        </label>
      ) : (
        <label className="field-stack">
          <span>Email</span>
          <input
            className="text-field"
            type="email"
            placeholder="Enter your email"
            value={draft.email}
            onChange={(event) => {
              onDraftChange((current) => ({
                ...current,
                email: event.target.value,
              }));
            }}
          />
        </label>
      )}

      <div className="security-note">
        <LockKeyhole size={18} strokeWidth={1.8} />
        <p>Your details are kept private and will never be shown without consent.</p>
      </div>

      {errorMessage ? <p className="error-copy">{errorMessage}</p> : null}

      <button
        type="button"
        className="primary-button"
        disabled={!canContinue || busy || isProviderBusy}
        onClick={onContinue}
      >
        {busy ? (
          <>
            <LoaderCircle className="spin" size={18} strokeWidth={1.9} />
            {draft.channel === "phone" ? "Sending code" : "Sending link"}
          </>
        ) : (
          draft.channel === "phone" ? "Send OTP" : "Send magic link"
        )}
      </button>

      <div className="continue-divider">
        <span />
        <p>or continue with</p>
        <span />
      </div>

      <button
        type="button"
        className="secondary-button"
        disabled={busy || isProviderBusy}
        onClick={() => {
          void onGoogleSignIn();
        }}
      >
        {isGoogleBusy ? (
          <LoaderCircle className="spin" size={18} strokeWidth={1.8} />
        ) : (
          <Chrome size={18} strokeWidth={1.8} />
        )}
        {isGoogleBusy ? "Connecting to Google" : "Continue with Google"}
      </button>
    </div>
  );
}

function VerifyCodeScreen({
  busy,
  code,
  errorMessage,
  pendingTarget,
  onBack,
  onChangeCode,
  onVerify,
}: {
  busy: boolean;
  code: string;
  errorMessage: string;
  pendingTarget: PendingAuthTarget | null;
  onBack: () => void;
  onChangeCode: (value: string) => void;
  onVerify: () => void;
}) {
  return (
    <div className="screen scrollable-screen">
      <div className="top-bar">
        <button type="button" className="icon-chip" onClick={onBack} aria-label="Back">
          <ArrowLeft size={18} strokeWidth={2} />
        </button>
        <div className="status-text">Secure verification</div>
      </div>

      <div className="auth-hero compact-hero">
        <div className="floating-icon">
          {pendingTarget?.channel === "phone" ? (
            <Phone size={28} strokeWidth={1.8} />
          ) : (
            <Mail size={28} strokeWidth={1.8} />
          )}
        </div>
        <h1>Enter your code</h1>
        <p>
          {pendingTarget
            ? `We sent a code to ${pendingTarget.target}.`
            : "Use the code we just received."}
        </p>
      </div>

      <label className="field-stack">
        <span>Verification code</span>
        <input
          className="text-field code-field"
          inputMode="numeric"
          maxLength={6}
          placeholder="000000"
          value={code}
          onChange={(event) => {
            onChangeCode(event.target.value.replace(/\D+/g, ""));
          }}
        />
      </label>

      {errorMessage ? <p className="error-copy">{errorMessage}</p> : null}

      <button
        type="button"
        className="primary-button"
        disabled={code.trim().length < 6 || busy}
        onClick={onVerify}
      >
        {busy ? (
          <>
            <LoaderCircle className="spin" size={18} strokeWidth={1.9} />
            Verifying
          </>
        ) : (
          "Continue"
        )}
      </button>
    </div>
  );
}

function ProfileComposer({
  busy,
  mode,
  onAskCoach,
  onBack,
  onSave,
  profile,
  user,
}: {
  busy: boolean;
  mode: "setup" | "edit";
  onAskCoach: (input: {
    bio: string;
    city?: string;
    fullName?: string;
    interests: string[];
    intent?: string;
    occupation?: string;
    promptAnswer?: string;
  }) => Promise<ProfileCoachResponse>;
  onBack: () => void | Promise<void>;
  onSave: (payload: ProfileUpdatePayload) => Promise<void>;
  profile: MyProfileResponse;
  user: SessionSnapshot["user"];
}) {
  const [draft, setDraft] = useState<ProfileDraft>(() => buildProfileDraft(profile, user));
  const [coachResult, setCoachResult] = useState<ProfileCoachResponse | null>(null);
  const [coachBusy, setCoachBusy] = useState(false);
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    setDraft(buildProfileDraft(profile, user));
    setCoachResult(null);
    setLocalError("");
  }, [profile, user]);

  const completionSteps = [
    { done: draft.bio.trim().length >= 40, label: "Share a warm, detailed bio" },
    { done: Boolean(draft.education), label: "Add your education" },
    { done: Boolean(draft.occupation), label: "Add your occupation" },
    { done: draft.interests.length >= 4, label: "Choose at least four interests" },
    { done: draft.promptAnswer.trim().length >= 20, label: "Answer one meaningful prompt" },
  ];
  const completionReady = completionSteps.every((step) => step.done);
  const ageValue = Number(draft.age);
  const canSave =
    draft.fullName.trim().length >= 2 &&
    draft.age.trim().length > 0 &&
    Number.isFinite(ageValue) &&
    ageValue >= 21;

  async function handleCoach() {
    setCoachBusy(true);
    setLocalError("");

    try {
      const result = await onAskCoach({
        bio: draft.bio,
        city: draft.city,
        fullName: draft.fullName,
        interests: draft.interests,
        intent: draft.intent,
        occupation: draft.occupation,
        promptAnswer: draft.promptAnswer,
      });
      setCoachResult(result);
    } catch (error) {
      setLocalError(
        error instanceof Error ? error.message : "We could not open the profile coach.",
      );
    } finally {
      setCoachBusy(false);
    }
  }

  async function handleSave() {
    setLocalError("");

    try {
      await onSave(buildProfilePayload(draft, profile));
    } catch (error) {
      setLocalError(
        error instanceof Error ? error.message : "We could not save your profile.",
      );
    }
  }

  return (
    <div className="screen scrollable-screen">
      <div className="top-bar">
        <button type="button" className="icon-chip" onClick={() => void onBack()} aria-label="Back">
          <ArrowLeft size={18} strokeWidth={2} />
        </button>
        {mode === "setup" ? (
          <div className="stepper">
            {[1, 2, 3, 4].map((step) => (
              <span
                key={step}
                className={`step-dot ${step === 1 ? "step-dot-active" : ""}`}
              >
                {step}
              </span>
            ))}
          </div>
        ) : (
          <div className="status-text">Edit profile</div>
        )}
      </div>

      <div className="composer-hero">
        <h1>{mode === "setup" ? "Create your profile" : "Refine your profile"}</h1>
        <p>
          {mode === "setup"
            ? "Help others know the real you."
            : "A few better details can lead to warmer, more compatible matches."}
        </p>
      </div>

      <div className="photo-placeholder">
        <PortraitPanel className="photo-placeholder-art" visualKey={profile.visualKey} />
        <button type="button" className="photo-plus">
          <Camera size={18} strokeWidth={1.9} />
        </button>
      </div>

      <div className="grid-two">
        <label className="field-stack">
          <span>Full name</span>
          <input
            className="text-field"
            type="text"
            value={draft.fullName}
            onChange={(event) => {
              setDraft((current) => ({
                ...current,
                fullName: event.target.value,
              }));
            }}
          />
        </label>

        <label className="field-stack">
          <span>Age</span>
          <input
            className="text-field"
            type="number"
            min={21}
            max={60}
            value={draft.age}
            onChange={(event) => {
              setDraft((current) => ({
                ...current,
                age: event.target.value,
              }));
            }}
          />
        </label>
      </div>

      <label className="field-stack">
        <span>About you</span>
        <textarea
          className="text-area"
          rows={5}
          placeholder="Write a short, warm bio about yourself"
          value={draft.bio}
          onChange={(event) => {
            setDraft((current) => ({
              ...current,
              bio: event.target.value,
            }));
          }}
        />
        <span className="field-hint">{draft.bio.trim().length}/250</span>
      </label>

      <div className="field-stack">
        <span>I’m looking for</span>
        <ChipSelector
          options={INTENT_OPTIONS}
          selected={draft.intent ? [draft.intent] : []}
          onToggle={(value) => {
            setDraft((current) => ({
              ...current,
              intent: value,
            }));
          }}
        />
      </div>

      <div className="grid-two">
        <SelectField
          label="Education"
          options={EDUCATION_OPTIONS}
          value={draft.education}
          onChange={(value) => {
            setDraft((current) => ({
              ...current,
              education: value,
            }));
          }}
        />
        <SelectField
          label="Occupation"
          options={OCCUPATION_OPTIONS}
          value={draft.occupation}
          onChange={(value) => {
            setDraft((current) => ({
              ...current,
              occupation: value,
            }));
          }}
        />
      </div>

      <div className="grid-two">
        <SelectField
          label="City"
          options={CITY_OPTIONS}
          value={draft.city}
          onChange={(value) => {
            setDraft((current) => ({
              ...current,
              city: value,
            }));
          }}
        />
        <label className="field-stack">
          <span>State</span>
          <input
            className="text-field"
            type="text"
            value={draft.state}
            onChange={(event) => {
              setDraft((current) => ({
                ...current,
                state: event.target.value,
              }));
            }}
          />
        </label>
      </div>

      <div className="field-stack">
        <span>Interests (choose up to 5)</span>
        <ChipSelector
          options={INTEREST_OPTIONS}
          selected={draft.interests}
          onToggle={(value) => {
            setDraft((current) => {
              const exists = current.interests.includes(value);
              const nextInterests = exists
                ? current.interests.filter((item) => item !== value)
                : current.interests.length >= 5
                  ? current.interests
                  : [...current.interests, value];

              return {
                ...current,
                interests: nextInterests,
              };
            });
          }}
        />
      </div>

      <label className="field-stack">
        <span>{PROMPT_QUESTION}</span>
        <textarea
          className="text-area"
          rows={4}
          placeholder="A calm weekend might begin with..."
          value={draft.promptAnswer}
          onChange={(event) => {
            setDraft((current) => ({
              ...current,
              promptAnswer: event.target.value,
            }));
          }}
        />
      </label>

      <div className="field-stack">
        <span>Languages</span>
        <ChipSelector
          options={LANGUAGE_OPTIONS}
          selected={draft.languages}
          onToggle={(value) => {
            setDraft((current) => ({
              ...current,
              languages: current.languages.includes(value)
                ? current.languages.filter((item) => item !== value)
                : [...current.languages, value],
            }));
          }}
        />
      </div>

      <div className="grid-two">
        <SelectField
          label="Height"
          options={HEIGHT_OPTIONS}
          value={draft.height}
          onChange={(value) => {
            setDraft((current) => ({
              ...current,
              height: value,
            }));
          }}
        />
        <SelectField
          label="Diet"
          options={DIET_OPTIONS}
          value={draft.diet}
          onChange={(value) => {
            setDraft((current) => ({
              ...current,
              diet: value,
            }));
          }}
        />
      </div>

      <div className="grid-two">
        <SelectField
          label="Religion"
          options={RELIGION_OPTIONS}
          value={draft.religion}
          onChange={(value) => {
            setDraft((current) => ({
              ...current,
              religion: value,
            }));
          }}
        />
        <div className="field-stack">
          <span>Preferred cities</span>
          <ChipSelector
            options={CITY_OPTIONS}
            selected={draft.preferredCities}
            onToggle={(value) => {
              setDraft((current) => ({
                ...current,
                preferredCities: current.preferredCities.includes(value)
                  ? current.preferredCities.filter((item) => item !== value)
                  : current.preferredCities.length >= 3
                    ? current.preferredCities
                    : [...current.preferredCities, value],
              }));
            }}
          />
        </div>
      </div>

      <div className="context-card soft-card">
        <div className="context-head">
          <span className="eyebrow">Profile checklist</span>
          <Sparkles size={16} strokeWidth={1.8} />
        </div>
        <div className="checklist">
          {completionSteps.map((step) => (
            <div key={step.label} className="checklist-item">
              {step.done ? (
                <Check className="success-icon" size={16} strokeWidth={2.2} />
              ) : (
                <Circle size={16} strokeWidth={1.8} />
              )}
              <span>{step.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="coach-card">
        <div>
          <h3>Profile coach</h3>
          <p>Need help sounding more natural, specific, and warm? Let SAANJH help.</p>
        </div>
        <button
          type="button"
          className="secondary-button"
          disabled={coachBusy}
          onClick={() => void handleCoach()}
        >
          {coachBusy ? (
            <>
              <LoaderCircle className="spin" size={16} strokeWidth={1.8} />
              Thinking
            </>
          ) : (
            <>
              <Sparkles size={16} strokeWidth={1.8} />
              Polish my bio
            </>
          )}
        </button>
      </div>

      {coachResult ? (
        <div className="coach-result">
          <h3>A softer, clearer version</h3>
          <p>{coachResult.polishedBio}</p>
          <ul className="plain-list">
            {coachResult.highlights.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <div className="coach-actions">
            <button
              type="button"
              className="ghost-button"
              onClick={() => {
                setDraft((current) => ({
                  ...current,
                  bio: coachResult.polishedBio,
                }));
              }}
            >
              Apply this version
            </button>
          </div>
          <ul className="plain-list">
            {coachResult.suggestions.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {localError ? <p className="error-copy">{localError}</p> : null}

      {mode === "setup" && !completionReady ? (
        <p className="footnote center-footnote">
          You can save your progress now and finish the rest of your profile later.
        </p>
      ) : null}

      <button
        type="button"
        className="primary-button"
        disabled={!canSave || busy}
        onClick={() => void handleSave()}
      >
        {busy ? (
          <>
            <LoaderCircle className="spin" size={18} strokeWidth={1.9} />
            Saving profile
          </>
        ) : mode === "setup" ? (
          completionReady ? "Continue" : "Save progress"
        ) : (
          "Save changes"
        )}
      </button>
    </div>
  );
}

function VerificationScreen({
  busy,
  snapshot,
  status,
  onBack,
  onSubmit,
}: {
  busy: boolean;
  snapshot: VerificationSnapshot;
  status: VerificationSnapshot["status"];
  onBack: () => void;
  onSubmit: (input: {
    consentAccepted?: boolean;
    selfieDataUrl?: string | null;
  }) => Promise<void>;
}) {
  const [selfiePreview, setSelfiePreview] = useState<string | null>(null);
  const [consentAccepted, setConsentAccepted] = useState(true);
  const [localError, setLocalError] = useState("");

  async function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      setSelfiePreview(dataUrl);
    } catch {
      setLocalError("We could not load that image. Please try another selfie.");
    }
  }

  async function handleSubmit() {
    setLocalError("");

    try {
      await onSubmit({
        consentAccepted,
        selfieDataUrl: selfiePreview,
      });
    } catch (error) {
      setLocalError(
        error instanceof Error
          ? error.message
          : "We could not submit your verification.",
      );
    }
  }

  return (
    <div className="screen scrollable-screen">
      <div className="top-bar">
        <button type="button" className="icon-chip" onClick={onBack} aria-label="Back">
          <ArrowLeft size={18} strokeWidth={2} />
        </button>
        <VerificationPill status={status} />
      </div>

      <div className="composer-hero">
        <h1>Let&apos;s verify it&apos;s you</h1>
        <p>A quick selfie helps us keep SAANJH safe and trustworthy.</p>
      </div>

      <div className="verification-camera-frame">
        {selfiePreview ? (
          <img alt="Verification preview" className="verification-preview" src={selfiePreview} />
        ) : (
          <PortraitPanel className="verification-art" visualKey="new-member" />
        )}
        <div className="verification-frame-copy">
          {selfiePreview ? "Ready to submit" : "Position your face inside the frame"}
        </div>
      </div>

      <div className="helper-card-list">
        {snapshot.helperPoints.map((item) => (
          <article key={item.title} className="helper-card">
            <div className="brand-feature-icon">
              <Shield size={18} strokeWidth={1.8} />
            </div>
            <div>
              <h3>{item.title}</h3>
              <p>{item.copy}</p>
            </div>
          </article>
        ))}
      </div>

      {snapshot.latestCase ? (
        <div className="context-card soft-card">
          <div className="context-head">
            <span className="eyebrow">Latest review</span>
            <Clock3 size={16} strokeWidth={1.8} />
          </div>
          <h3>{snapshot.latestCase.reviewState}</h3>
          <p>
            Submitted {formatRelativeDate(snapshot.latestCase.createdAt)}
            {snapshot.latestCase.reviewerNote ? ` - ${snapshot.latestCase.reviewerNote}` : ""}
          </p>
        </div>
      ) : null}

      <label className="consent-row">
        <input
          checked={consentAccepted}
          type="checkbox"
          onChange={(event) => {
            setConsentAccepted(event.target.checked);
          }}
        />
        <span>I consent to SAANJH reviewing this selfie for verification only.</span>
      </label>

      <label className="primary-button secondary-file-button">
        <Camera size={18} strokeWidth={1.9} />
        {selfiePreview ? "Choose another selfie" : "Take selfie"}
        <input
          accept="image/*"
          className="hidden-file-input"
          type="file"
          onChange={(event) => {
            void handleImageChange(event);
          }}
        />
      </label>

      {localError ? <p className="error-copy">{localError}</p> : null}

      <button
        type="button"
        className="primary-button"
        disabled={!consentAccepted || busy}
        onClick={() => void handleSubmit()}
      >
        {busy ? (
          <>
            <LoaderCircle className="spin" size={18} strokeWidth={1.9} />
            Submitting
          </>
        ) : (
          "Submit for review"
        )}
      </button>
    </div>
  );
}

function ForYouScreen({
  busyAction,
  matches,
  onAction,
  onOpenCandidate,
}: {
  busyAction: string | null;
  matches: DailyMatchesResponse;
  onAction: (match: MatchCard, action: MatchActionState) => Promise<void>;
  onOpenCandidate: (match: MatchCard) => Promise<void>;
}) {
  const spotlight = matches.spotlight;
  const spotlightMeta = spotlight
    ? joinPresent([spotlight.occupation, spotlight.city]) || "Profile details coming into focus"
    : "";

  return (
    <div className="screen screen-with-nav scrollable-screen">
      <div className="screen-header">
        <div>
          <div className="eyebrow-row">
            <SunMedium size={18} strokeWidth={1.8} />
            Today for you
          </div>
          <h2>Handpicked, compatible, and intentional.</h2>
        </div>
        <button type="button" className="icon-chip" aria-label="Refine matches">
          <Sparkles size={16} strokeWidth={1.8} />
        </button>
      </div>

      {spotlight ? (
        <>
          <button
            type="button"
            className="spotlight-card"
            onClick={() => {
              void onOpenCandidate(spotlight);
            }}
          >
            <PortraitPanel className="spotlight-art" visualKey={spotlight.visualKey} />
            <div className="spotlight-top">
              <StatusBadge icon={<BadgeCheck size={14} strokeWidth={1.8} />} label="Verified" />
              <CompatibilityBadge score={spotlight.compatibilityScore} />
            </div>
            <div className="spotlight-copy">
              <h3>
                {spotlight.fullName}, {spotlight.age}
              </h3>
              <p>{spotlightMeta}</p>
              <div className="chip-row">
                <StatusBadge label={spotlight.intent} />
                {spotlight.interests.slice(0, 3).map((interest) => (
                  <StatusBadge key={interest} label={interest} muted />
                ))}
              </div>
            </div>
          </button>

          <div className="match-action-row">
            <ActionCircle
              busy={busyAction === `match-${spotlight.recommendationId}`}
              label="Not a match"
              icon={<X size={18} strokeWidth={2.1} />}
              onClick={() => {
                void onAction(spotlight, "passed");
              }}
            />
            <ActionCircle
              busy={busyAction === `match-${spotlight.recommendationId}`}
              label="Maybe later"
              icon={<Star size={18} strokeWidth={2.1} />}
              onClick={() => {
                void onAction(spotlight, "maybe_later");
              }}
            />
            <ActionCircle
              accent
              busy={busyAction === `match-${spotlight.recommendationId}`}
              label="Express interest"
              icon={<Heart size={18} strokeWidth={2.1} />}
              onClick={() => {
                void onAction(spotlight, "interested");
              }}
            />
          </div>
        </>
      ) : (
        <EmptyCard
          title="Your next match is on the way"
          copy="We’re curating someone who feels genuinely aligned."
        />
      )}

      <section className="section-block">
        <div className="section-title-row">
          <h3>Up next</h3>
          <span className="muted-copy">A slower, more intentional queue.</span>
        </div>

        <div className="match-list">
          {matches.upNext.map((match) => {
            const matchMeta = joinPresent([match.city, match.occupation]) || "Profile details coming into focus";

            return (
              <button
                key={match.recommendationId}
                type="button"
                className="match-list-card"
                onClick={() => {
                  void onOpenCandidate(match);
                }}
              >
                <PhotoAvatar
                  alt={match.fullName}
                  className="match-avatar"
                  visualKey={match.visualKey}
                />
                <div className="match-list-copy">
                  <strong>
                    {match.fullName}, {match.age}
                  </strong>
                  <p>{matchMeta}</p>
                </div>
                <CompatibilityBadge compact score={match.compatibilityScore} />
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function MatchesScreen({
  conversations,
  matches,
  onOpenCandidate,
  onOpenConversation,
}: {
  conversations: ConversationPreview[];
  matches: DailyMatchesResponse;
  onOpenCandidate: (match: MatchCard) => Promise<void>;
  onOpenConversation: (preview: ConversationPreview) => Promise<void>;
}) {
  const savedMatches = [matches.spotlight, ...matches.upNext].filter(
    (item): item is MatchCard => Boolean(item && item.state === "interested"),
  );
  const revisitMatches = [matches.spotlight, ...matches.upNext].filter(
    (item): item is MatchCard => Boolean(item && item.state === "maybe_later"),
  );

  return (
    <div className="screen screen-with-nav scrollable-screen">
      <div className="screen-header">
        <div>
          <div className="eyebrow-row">
            <Heart size={18} strokeWidth={1.8} />
            Matches
          </div>
          <h2>Your intentional list</h2>
        </div>
      </div>

      <section className="section-block">
        <div className="section-title-row">
          <h3>Interest sent</h3>
          <span className="muted-copy">People you chose with intention.</span>
        </div>
        {savedMatches.length > 0 ? (
          <div className="match-list">
            {savedMatches.map((match) => {
              const conversation =
                conversations.find((item) => item.memberId === match.candidateUserId) ?? null;
              const matchMeta =
                joinPresent([match.occupation, match.city]) || "Profile details coming into focus";

              return (
                <article key={match.recommendationId} className="saved-match-card">
                  <button
                    type="button"
                    className="saved-match-main"
                    onClick={() => {
                      void onOpenCandidate(match);
                    }}
                  >
                    <PhotoAvatar
                      alt={match.fullName}
                      className="match-avatar"
                      visualKey={match.visualKey}
                    />
                    <div className="match-list-copy">
                      <strong>
                        {match.fullName}, {match.age}
                      </strong>
                      <p>{matchMeta}</p>
                    </div>
                  </button>
                  {conversation ? (
                    <button
                      type="button"
                      className="ghost-button"
                      onClick={() => {
                        void onOpenConversation(conversation);
                      }}
                    >
                      Open chat
                    </button>
                  ) : (
                    <span className="status-text">Awaiting a shared yes</span>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyCard
            title="No active matches yet"
            copy="When you express interest, we’ll hold them here with care."
          />
        )}
      </section>

      <section className="section-block">
        <div className="section-title-row">
          <h3>Maybe later</h3>
          <span className="muted-copy">Keep a few possibilities close without rushing.</span>
        </div>
        {revisitMatches.length > 0 ? (
          <div className="match-list">
            {revisitMatches.map((match) => {
              const matchReasons = joinPresent(match.reasons) || "Worth another look";

              return (
                <button
                  key={match.recommendationId}
                  type="button"
                  className="match-list-card"
                  onClick={() => {
                    void onOpenCandidate(match);
                  }}
                >
                  <PhotoAvatar
                    alt={match.fullName}
                    className="match-avatar"
                    visualKey={match.visualKey}
                  />
                  <div className="match-list-copy">
                    <strong>
                      {match.fullName}, {match.age}
                    </strong>
                    <p>{matchReasons}</p>
                  </div>
                  <ChevronRight size={16} strokeWidth={1.9} />
                </button>
              );
            })}
          </div>
        ) : (
          <EmptyCard
            title="You’re moving with clarity"
            copy="Profiles you save for later will appear here."
          />
        )}
      </section>
    </div>
  );
}

function ConversationsScreen({
  conversations,
  introCard,
  searchValue,
  onOpenConversation,
  onSearchChange,
}: {
  conversations: ConversationPreview[];
  introCard: ConversationsResponse["introCard"];
  searchValue: string;
  onOpenConversation: (preview: ConversationPreview) => Promise<void>;
  onSearchChange: (value: string) => void;
}) {
  return (
    <div className="screen screen-with-nav scrollable-screen">
      <div className="screen-header">
        <div>
          <h2>Conversations</h2>
        </div>
        <button type="button" className="icon-chip" aria-label="Search conversations">
          <Search size={16} strokeWidth={1.9} />
        </button>
      </div>

      <div className="info-banner">
        <ShieldCheck size={18} strokeWidth={1.8} />
        <div>
          <strong>{introCard.title}</strong>
          <p>{introCard.copy}</p>
        </div>
      </div>

      <label className="field-stack compact-field">
        <span>Search</span>
        <div className="search-shell">
          <Search size={16} strokeWidth={1.9} />
          <input
            type="search"
            placeholder="Search by name or what they said"
            value={searchValue}
            onChange={(event) => {
              onSearchChange(event.target.value);
            }}
          />
        </div>
      </label>

      <section className="section-block">
        <div className="section-title-row">
          <h3>Matched conversations</h3>
        </div>
        <div className="conversation-list">
          {conversations.map((item) => (
            <button
              key={item.conversationId}
              type="button"
              className="conversation-row"
              onClick={() => {
                void onOpenConversation(item);
              }}
            >
              <PhotoAvatar
                alt={item.fullName}
                className="conversation-avatar"
                visualKey={item.visualKey}
              />
              <div className="conversation-copy">
                <div className="conversation-topline">
                  <strong>{item.fullName}</strong>
                  <span>{item.timestampLabel}</span>
                </div>
                <p>{item.occupation}</p>
                <p className="conversation-preview">{item.preview}</p>
              </div>
              {item.unreadCount > 0 ? (
                <span className="unread-badge">{item.unreadCount}</span>
              ) : null}
            </button>
          ))}
        </div>
        {conversations.length === 0 ? (
          <EmptyCard
            title="No conversations found"
            copy="Try another name or phrase, or express interest in a new profile."
          />
        ) : null}
      </section>
    </div>
  );
}

function ChatThreadScreen({
  busy,
  detail,
  draft,
  preview,
  onBack,
  onChangeDraft,
  onOpenSafety,
  onSend,
  onUseSuggestion,
}: {
  busy: boolean;
  detail: ConversationDetailResponse;
  draft: string;
  preview: ConversationPreview;
  onBack: () => void;
  onChangeDraft: (value: string) => void;
  onOpenSafety: () => void;
  onSend: () => Promise<void>;
  onUseSuggestion: () => void;
}) {
  return (
    <div className="screen thread-screen">
      <div className="chat-top-bar">
        <button type="button" className="icon-chip" onClick={onBack} aria-label="Back">
          <ArrowLeft size={18} strokeWidth={2} />
        </button>
        <div className="chat-member-meta">
          <PhotoAvatar
            alt={detail.conversation.member.fullName}
            className="thread-avatar"
            visualKey={detail.conversation.member.visualKey}
          />
          <div>
            <strong>{detail.conversation.member.fullName}</strong>
            <p>Online</p>
          </div>
        </div>
        <button
          type="button"
          className="icon-chip"
          onClick={onOpenSafety}
          aria-label="Safety actions"
        >
          <MoreHorizontal size={18} strokeWidth={2} />
        </button>
      </div>

      <div className="thread-scroll">
        <div className="info-banner compact-banner">
          <ShieldCheck size={18} strokeWidth={1.8} />
          <div>
            <strong>This is a space for meaningful conversations.</strong>
            <p>Be kind, respectful, and genuine.</p>
          </div>
        </div>

        <div className="message-stack">
          {detail.messages.map((message) => (
            <div
              key={message.id}
              className={`message-bubble message-${message.author}`}
            >
              <p>{message.body}</p>
              <span>{message.timeLabel}</span>
            </div>
          ))}
        </div>

        <button type="button" className="suggestion-card" onClick={onUseSuggestion}>
          <Sparkles size={18} strokeWidth={1.8} />
          <div>
            <strong>Try an opener</strong>
            <p>{detail.suggestion}</p>
          </div>
          <ChevronRight size={16} strokeWidth={1.9} />
        </button>
      </div>

      <div className="chat-input-shell">
        <button type="button" className="plus-chip" aria-label="Add more">
          <Check size={16} strokeWidth={2} />
        </button>
        <input
          className="chat-input"
          placeholder={`Reply to ${preview.fullName}`}
          type="text"
          value={draft}
          onChange={(event) => {
            onChangeDraft(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && draft.trim()) {
              event.preventDefault();
              void onSend();
            }
          }}
        />
        <button type="button" className="icon-chip subtle-chip" aria-label="Voice note">
          <Mic size={16} strokeWidth={1.8} />
        </button>
        <button
          type="button"
          className="icon-chip"
          aria-label="Send message"
          disabled={!draft.trim() || busy}
          onClick={() => {
            void onSend();
          }}
        >
          {busy ? (
            <LoaderCircle className="spin" size={16} strokeWidth={1.8} />
          ) : (
            <SendHorizontal size={16} strokeWidth={1.8} />
          )}
        </button>
      </div>

      <p className="footnote">Your messages are end-to-end encrypted.</p>
    </div>
  );
}

function ReportScreen({
  busy,
  context,
  onBack,
  onBlock,
  onSubmit,
}: {
  busy: boolean;
  context: ReportContext;
  onBack: () => void;
  onBlock: (context: ReportContext) => Promise<void>;
  onSubmit: (input: {
    blockAfterReport: boolean;
    conversationId?: string | null;
    detail?: string;
    reason: string;
    reportedUserId: string;
  }) => Promise<void>;
}) {
  const [mode, setMode] = useState<"block" | "report">("report");
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [detail, setDetail] = useState("");
  const [blockAfterReport, setBlockAfterReport] = useState(false);
  const [localError, setLocalError] = useState("");

  async function handleSubmit() {
    setLocalError("");

    try {
      if (mode === "block") {
        await onBlock(context);
        return;
      }

      await onSubmit({
        blockAfterReport,
        conversationId: context.conversationId,
        detail: detail.trim() || undefined,
        reason,
        reportedUserId: context.reportedUserId,
      });
    } catch (error) {
      setLocalError(
        error instanceof Error ? error.message : "We could not complete that action.",
      );
    }
  }

  return (
    <div className="screen scrollable-screen">
      <div className="top-bar">
        <button type="button" className="icon-chip" onClick={onBack} aria-label="Back">
          <ArrowLeft size={18} strokeWidth={2} />
        </button>
        <div className="status-text">Safety & report</div>
      </div>

      <div className="auth-hero compact-hero">
        <div className="floating-icon">
          <ShieldCheck size={30} strokeWidth={1.8} />
        </div>
        <h1>Block or report</h1>
        <p>Help us keep SAANJH safe and respectful for everyone.</p>
      </div>

      <div className="report-member-card">
        <PhotoAvatar
          alt={context.fullName}
          className="conversation-avatar"
          visualKey={context.visualKey}
        />
        <div>
          <strong>{context.fullName}</strong>
          <p>We’ll handle this with care and confidentiality.</p>
        </div>
      </div>

      <div className="mode-card-row">
        <button
          type="button"
          className={`mode-card ${mode === "block" ? "mode-card-active" : ""}`}
          onClick={() => {
            setMode("block");
          }}
        >
          <div className="mode-card-icon">
            <X size={18} strokeWidth={2} />
          </div>
          <strong>Block</strong>
          <p>You won’t see each other or be able to message.</p>
        </button>

        <button
          type="button"
          className={`mode-card ${mode === "report" ? "mode-card-active" : ""}`}
          onClick={() => {
            setMode("report");
          }}
        >
          <div className="mode-card-icon">
            <Shield size={18} strokeWidth={2} />
          </div>
          <strong>Report</strong>
          <p>We’ll review this and take appropriate action.</p>
        </button>
      </div>

      {mode === "report" ? (
        <>
          <div className="field-stack">
            <span>Why are you reporting this profile?</span>
            <div className="reason-list">
              {REPORT_REASONS.map((item) => (
                <label key={item} className="reason-option">
                  <input
                    checked={reason === item}
                    name="reason"
                    type="radio"
                    onChange={() => {
                      setReason(item);
                    }}
                  />
                  <span>{item}</span>
                </label>
              ))}
            </div>
          </div>

          <label className="field-stack">
            <span>Tell us more (optional)</span>
            <textarea
              className="text-area"
              placeholder="A little context helps our team review fairly."
              rows={4}
              value={detail}
              onChange={(event) => {
                setDetail(event.target.value);
              }}
            />
          </label>

          <label className="consent-row">
            <input
              checked={blockAfterReport}
              type="checkbox"
              onChange={(event) => {
                setBlockAfterReport(event.target.checked);
              }}
            />
            <span>Also block this member after I submit this report.</span>
          </label>
        </>
      ) : null}

      {localError ? <p className="error-copy">{localError}</p> : null}

      <button type="button" className="primary-button" disabled={busy} onClick={() => void handleSubmit()}>
        {busy ? (
          <>
            <LoaderCircle className="spin" size={18} strokeWidth={1.9} />
            Completing action
          </>
        ) : mode === "block" ? (
          "Block member"
        ) : (
          "Submit report"
        )}
      </button>

      <p className="footnote center-footnote">
        Your report is confidential and reviewed by a human team.
      </p>
    </div>
  );
}

function CandidateDetailScreen({
  busy,
  canOpenConversation,
  profile,
  onBack,
  onExpressInterest,
  onOpenConversation,
}: {
  busy: boolean;
  canOpenConversation: boolean;
  profile: MemberProfileResponse;
  onBack: () => void;
  onExpressInterest: () => Promise<void>;
  onOpenConversation: () => void;
}) {
  const profileTitle = formatNameWithAge(profile.fullName, profile.age, "Member profile");
  const profileMeta = joinPresent([profile.occupation, profile.city]) || "Thoughtful profile";
  const locationValue = formatLocation(profile.city, profile.state) || "Open to the right place";
  const languagesValue = joinPresent(profile.languages, ", ") || "Not shared yet";
  const lifestyleValue =
    joinPresent([profile.height, profile.diet || "Balanced", profile.religion || "Open-minded"]) ||
    "Balanced";
  const aboutCopy = profile.about.trim() || "Still opening up with a little more detail.";

  return (
    <div className="screen scrollable-screen">
      <div className="top-bar">
        <button type="button" className="icon-chip" onClick={onBack} aria-label="Back">
          <ArrowLeft size={18} strokeWidth={2} />
        </button>
        <button type="button" className="icon-chip" aria-label="More options">
          <MoreHorizontal size={18} strokeWidth={2} />
        </button>
      </div>

      <div className="detail-header">
        <div>
          <h1>{profileTitle}</h1>
          <p>{profileMeta}</p>
          <div className="verified-inline">
            <BadgeCheck size={16} strokeWidth={1.9} />
            Verified
          </div>
        </div>
        <CompatibilityBadge tall score={profile.compatibilityScore} />
      </div>

      <DetailPhotoGrid visualKey={profile.visualKey} />

      <section className="section-block compact-section">
        <h3>About</h3>
        <p className="body-copy">{aboutCopy}</p>
      </section>

      <div className="detail-facts-grid">
        <FactItem
          icon={<Heart size={16} strokeWidth={1.8} />}
          label="Looking for"
          value={profile.intent || "Still figuring it out"}
        />
        <FactItem icon={<MapPin size={16} strokeWidth={1.8} />} label="Living in" value={locationValue} />
        <FactItem
          icon={<GraduationCap size={16} strokeWidth={1.8} />}
          label="Education"
          value={profile.education || "Not shared yet"}
        />
        <FactItem
          icon={<BriefcaseBusiness size={16} strokeWidth={1.8} />}
          label="Occupation"
          value={profile.occupation || "Not shared yet"}
        />
        <FactItem icon={<BookOpen size={16} strokeWidth={1.8} />} label="Languages" value={languagesValue} />
        <FactItem icon={<SunMedium size={16} strokeWidth={1.8} />} label="Lifestyle" value={lifestyleValue} />
      </div>

      <section className="section-block compact-section">
        <h3>Interests</h3>
        {profile.interests.length > 0 ? (
          <div className="chip-row wrap-row">
            {profile.interests.map((interest) => (
              <StatusBadge key={interest} label={interest} muted />
            ))}
          </div>
        ) : (
          <p className="muted-copy">Interests will show up here as this profile fills out.</p>
        )}
      </section>

      <section className="section-block compact-section">
        <h3>Trust signals</h3>
        <div className="trust-row">
          {profile.trustSignals.map((signal) => (
            <div key={signal} className="trust-item">
              <Check className="success-icon" size={16} strokeWidth={2.1} />
              <span>{signal}</span>
            </div>
          ))}
        </div>
      </section>

      <button
        type="button"
        className="primary-button"
        disabled={busy}
        onClick={() => {
          if (canOpenConversation) {
            onOpenConversation();
            return;
          }

          void onExpressInterest();
        }}
      >
        {busy ? (
          <>
            <LoaderCircle className="spin" size={18} strokeWidth={1.9} />
            Saving
          </>
        ) : canOpenConversation ? (
          "Open conversation"
        ) : (
          "Express interest"
        )}
      </button>
    </div>
  );
}

function ProfileHomeScreen({
  bundle,
  onEdit,
  onLogout,
  onRefresh,
  onVerify,
  refreshing,
}: {
  bundle: MemberBundle;
  onEdit: () => void;
  onLogout: () => Promise<void>;
  onRefresh: () => Promise<void>;
  onVerify: () => void;
  refreshing: boolean;
}) {
  const profileName = bundle.profile.fullName.trim() || "Your profile";
  const profileMeta =
    joinPresent([bundle.profile.occupation, bundle.profile.city]) ||
    "Complete your story to unlock better introductions.";
  const profileBio = bundle.profile.bio.trim() || "Your story belongs here.";

  return (
    <div className="screen screen-with-nav scrollable-screen">
      <div className="screen-header">
        <div className="profile-header-block">
          <PhotoAvatar
            alt={profileName}
            className="profile-avatar"
            visualKey={bundle.profile.visualKey}
          />
          <div>
            <h2>{profileName}</h2>
            <p>{profileMeta}</p>
          </div>
        </div>
        <CompatibilityBadge compact score={bundle.profile.qualityScore} label="Profile" />
      </div>

      <div className="profile-hero-card">
        <ScenicCard className="profile-hero-art" variant="couple" />
        <div className="profile-hero-copy">
          <strong>Trust-first profile</strong>
          <p>{profileBio}</p>
        </div>
      </div>

      <div className="profile-action-grid">
        <button type="button" className="secondary-button" onClick={onEdit}>
          <UserRound size={16} strokeWidth={1.8} />
          Edit profile
        </button>
        <button type="button" className="secondary-button" onClick={onVerify}>
          <ShieldCheck size={16} strokeWidth={1.8} />
          Verify identity
        </button>
        <button
          type="button"
          className="secondary-button"
          disabled={refreshing}
          onClick={() => {
            void onRefresh();
          }}
        >
          {refreshing ? (
            <LoaderCircle className="spin" size={16} strokeWidth={1.8} />
          ) : (
            <BellRing size={16} strokeWidth={1.8} />
          )}
          Refresh
        </button>
      </div>

      <div className="context-card soft-card">
        <div className="context-head">
          <span className="eyebrow">Verification status</span>
          <VerificationPill status={bundle.verification.status} />
        </div>
        <h3>
          {bundle.verification.status === "verified"
            ? "You’re fully verified"
            : bundle.verification.status === "pending"
              ? "Verification is under review"
              : "Verify to build more trust"}
        </h3>
        <p>
          {bundle.verification.status === "verified"
            ? "Members can see that your profile has been confirmed."
            : "Verification helps people feel safer replying and sharing their own story."}
        </p>
      </div>

      <div className="context-card soft-card">
        <div className="context-head">
          <span className="eyebrow">Trust signals</span>
        </div>
        <div className="trust-row">
          {bundle.profile.trustSignals.map((signal) => (
            <div key={signal} className="trust-item">
              <Check className="success-icon" size={16} strokeWidth={2.1} />
              <span>{signal}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="context-card soft-card">
        <div className="context-head">
          <span className="eyebrow">Recent notifications</span>
          <BellRing size={16} strokeWidth={1.8} />
        </div>
        <div className="notification-list">
          {bundle.notifications.items.slice(0, 4).map((item) => (
            <article key={item.id} className="notification-item">
              <strong>{item.title}</strong>
              <p>{item.body}</p>
            </article>
          ))}
          {bundle.notifications.items.length === 0 ? (
            <p className="muted-copy">
              You’re all caught up. New updates will appear here.
            </p>
          ) : null}
        </div>
      </div>

      <button
        type="button"
        className="ghost-button danger-ghost"
        onClick={() => {
          void onLogout();
        }}
      >
        <LogOut size={16} strokeWidth={1.8} />
        Sign out
      </button>
    </div>
  );
}

function BottomNav({
  activeTab,
  notificationsUnread,
  onChange,
}: {
  activeTab: RootTab;
  notificationsUnread: number;
  onChange: (tab: RootTab) => void;
}) {
  const items: Array<{
    icon: ReactNode;
    id: RootTab;
    label: string;
  }> = [
    {
      icon: <Heart size={18} strokeWidth={1.9} />,
      id: "for-you",
      label: "For You",
    },
    {
      icon: <Star size={18} strokeWidth={1.9} />,
      id: "matches",
      label: "Matches",
    },
    {
      icon: <MessageCircleMore size={18} strokeWidth={1.9} />,
      id: "chats",
      label: "Chats",
    },
    {
      icon: <UserRound size={18} strokeWidth={1.9} />,
      id: "profile",
      label: "Profile",
    },
  ];

  return (
    <nav className="bottom-nav" aria-label="Member navigation">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          className={`bottom-nav-item ${activeTab === item.id ? "bottom-nav-item-active" : ""}`}
          onClick={() => {
            startTransition(() => {
              onChange(item.id);
            });
          }}
        >
          <span className="bottom-nav-icon">
            {item.icon}
            {item.id === "profile" && notificationsUnread > 0 ? (
              <span className="nav-dot">{notificationsUnread}</span>
            ) : null}
          </span>
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}

function SelectField({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  options: string[];
  value: string;
}) {
  return (
    <label className="field-stack">
      <span>{label}</span>
      <select
        className="select-field"
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      >
        <option value="">Select</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function ChipSelector({
  onToggle,
  options,
  selected,
}: {
  onToggle: (value: string) => void;
  options: string[];
  selected: string[];
}) {
  return (
    <div className="chip-row wrap-row">
      {options.map((option) => {
        const active = selected.includes(option);

        return (
          <button
            key={option}
            type="button"
            className={`choice-chip ${active ? "choice-chip-active" : ""}`}
            onClick={() => {
              onToggle(option);
            }}
          >
            {option}
            {active ? <Check size={14} strokeWidth={2.1} /> : null}
          </button>
        );
      })}
    </div>
  );
}

function ActionCircle({
  accent = false,
  busy,
  icon,
  label,
  onClick,
}: {
  accent?: boolean;
  busy: boolean;
  icon: ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`action-circle-card ${accent ? "action-circle-accent" : ""}`}
      disabled={busy}
      onClick={onClick}
    >
      <span className="action-circle-icon">
        {busy ? <LoaderCircle className="spin" size={18} strokeWidth={1.8} /> : icon}
      </span>
      <span>{label}</span>
    </button>
  );
}

function CompatibilityBadge({
  compact = false,
  label = "Compatibility",
  score,
  tall = false,
}: {
  compact?: boolean;
  label?: string;
  score: number;
  tall?: boolean;
}) {
  return (
    <div className={`compatibility-badge ${compact ? "compatibility-compact" : ""} ${tall ? "compatibility-tall" : ""}`}>
      <div
        className="compatibility-ring"
        style={{
          background: `conic-gradient(var(--saanjh-saffron) ${score}%, rgba(201, 152, 62, 0.18) 0)`,
        }}
      >
        <div className="compatibility-center">{score}%</div>
      </div>
      {!compact ? <span>{label}</span> : null}
    </div>
  );
}

function StatusBadge({
  icon,
  label,
  muted = false,
}: {
  icon?: ReactNode;
  label: string;
  muted?: boolean;
}) {
  return (
    <span className={`status-badge ${muted ? "status-badge-muted" : ""}`}>
      {icon}
      {label}
    </span>
  );
}

function VerificationPill({ status }: { status: VerificationSnapshot["status"] }) {
  const label =
    status === "verified"
      ? "Verified"
      : status === "pending"
        ? "Under review"
        : status === "rejected"
          ? "Needs another try"
          : "Unverified";

  return <span className={`verification-pill verification-${status}`}>{label}</span>;
}

function EmptyCard({ copy, title }: { copy: string; title: string }) {
  return (
    <div className="empty-card">
      <ScenicCard className="empty-card-art" variant="couple" />
      <strong>{title}</strong>
      <p>{copy}</p>
    </div>
  );
}

function FactItem({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <article className="fact-item">
      <span className="fact-icon">{icon}</span>
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
      </div>
    </article>
  );
}

function InfoCard({
  copy,
  eyebrow,
  title,
}: {
  copy: string;
  eyebrow: string;
  title: string;
}) {
  return (
    <div className="context-card">
      <div className="context-head">
        <span className="eyebrow">{eyebrow}</span>
      </div>
      <h3>{title}</h3>
      <p>{copy}</p>
    </div>
  );
}

function MessageSurface({
  icon,
  message,
  title,
}: {
  icon: ReactNode;
  message: string;
  title: string;
}) {
  return (
    <div className="screen centered-screen">
      <div className="message-card">
        <div className="message-icon">{icon}</div>
        <h2>{title}</h2>
        <p>{message}</p>
      </div>
    </div>
  );
}

function buildProfileDraft(
  profile: MyProfileResponse,
  user: SessionSnapshot["user"],
): ProfileDraft {
  const promptAnswer = profile.prompts[0]?.answer ?? "";

  return {
    age:
      profile.age > 0
        ? `${profile.age}`
        : user.age > 0
          ? `${user.age}`
          : "",
    bio: profile.bio,
    city: profile.city || user.city || "",
    diet: profile.diet,
    education: normalizeSelectValue(profile.education),
    fullName:
      user.fullName.trim().length === 0 || isLegacyPlaceholderName(user.fullName)
        ? ""
        : profile.fullName || user.fullName,
    height: profile.height,
    intent: profile.intent,
    interests: profile.interests,
    languages: profile.languages,
    occupation: normalizeSelectValue(profile.occupation),
    preferredCities: profile.preferences.preferredCities,
    promptAnswer,
    religion: profile.religion,
    state: profile.state,
  };
}

function buildProfilePayload(
  draft: ProfileDraft,
  profile: MyProfileResponse,
): ProfileUpdatePayload {
  const interests = filterFilledValues(draft.interests);
  const languages = filterFilledValues(draft.languages);
  const preferredCities = filterFilledValues(draft.preferredCities);
  const intent = draft.intent.trim();

  return {
    age: draft.age.trim() ? Number(draft.age) : undefined,
    bio: draft.bio.trim(),
    city: draft.city.trim(),
    diet: draft.diet.trim(),
    education: draft.education.trim(),
    fullName: draft.fullName.trim(),
    height: draft.height.trim(),
    intent,
    interests,
    languages,
    occupation: draft.occupation.trim(),
    preferredCities,
    preferredIntents: intent ? [intent] : [],
    prompts: [
      {
        answer: draft.promptAnswer.trim(),
        question: profile.prompts[0]?.question || PROMPT_QUESTION,
      },
    ],
    religion: draft.religion.trim(),
    state: draft.state.trim(),
  };
}

function normalizeSelectValue(value: string) {
  if (value.startsWith("Select ") || value === "Tell us a little more") {
    return "";
  }

  return value;
}

function filterFilledValues(values: string[]) {
  return Array.from(
    new Set(values.map((value) => value.trim()).filter((value) => value.length > 0)),
  );
}

function isLegacyPlaceholderName(value: string) {
  return value.trim() === "SAANJH member";
}

function joinPresent(
  values: Array<string | null | undefined>,
  separator = " / ",
) {
  return values.map((value) => value?.trim() ?? "").filter((value) => value.length > 0).join(separator);
}

function formatLocation(city: string, state: string) {
  return joinPresent([city, state], ", ");
}

function formatNameWithAge(name: string, age: number, fallbackName: string) {
  const resolvedName = name.trim() || fallbackName;

  return age > 0 ? `${resolvedName}, ${age}` : resolvedName;
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read file."));
      }
    };
    reader.readAsDataURL(file);
  });
}

function formatRelativeDate(value: string) {
  const diffHours = Math.max(
    1,
    Math.round((Date.now() - new Date(value).getTime()) / 3_600_000),
  );

  return `${diffHours} hour${diffHours === 1 ? "" : "s"} ago`;
}

function normalizePhoneNumber(value: string) {
  const trimmed = value.trim();

  if (trimmed.startsWith("+")) {
    return trimmed;
  }

  const digitsOnly = trimmed.replace(/\D+/g, "");

  if (digitsOnly.length > 10) {
    return `+${digitsOnly}`;
  }

  return `+91${digitsOnly}`;
}

export default App;
