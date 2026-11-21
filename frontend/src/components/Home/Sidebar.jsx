import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  Bell,
  Bot,
  CalendarDays,
  ChevronRight,
  Compass,
  FileText,
  FolderGit2,
  GitPullRequest,
  LayoutDashboard,
  LayoutGrid,
  ListChecks,
  LogOut,
  Map,
  Menu,
  Pencil,
  MessageCircle,
  PlayCircle,
  Trophy,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { logoutUser } from "../../Features/Auth/AuthSlice";
import {
  disablePushNotifications,
  enablePushNotifications,
} from "../../firebase/notifications";
import { cn } from "@/lib/utils";

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { label: "Dashboard", path: "/", icon: LayoutDashboard, exact: true },
      { label: "Explore", path: "/explore", icon: Compass },
      { label: "Activities", path: "/activities", icon: LayoutGrid },
      { label: "Events", path: "/event-tracker", icon: CalendarDays },
      { label: "Leaderboard", path: "/leaderboard", icon: Trophy },
    ],
  },
  {
    label: "Career Prep",
    items: [
      { label: "Question Tracker", path: "/question-tracker", icon: ListChecks },
      { label: "Roadmap", path: "/roadmap", icon: Map },
      { label: "AI Interview", path: "/ainterview", icon: Bot },
      { label: "Resume", path: "/resume", icon: FileText },
      { label: "Guide", path: "/chat", icon: MessageCircle },
    ],
  },
  {
    label: "Grow & Connect",
    items: [
      { label: "Profile", path: "/profile", icon: UserRound },
      { label: "Community", path: "/community", icon: Users },
      { label: "Projects", path: "/projects", icon: FolderGit2 },
      { label: "Learn", path: "/ytcontent", icon: PlayCircle },
      { label: "Contribute", path: "/opensource", icon: GitPullRequest },
    ],
  },
];

function Brand({ compact = false }) {
  return (
    <Link to="/" className="flex items-center gap-3 group">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-leaf-600 text-white shadow-sm transition group-hover:bg-leaf-700">
        <Compass size={22} strokeWidth={2.2} />
      </span>
      {!compact && (
        <span className="text-lg font-bold tracking-tight text-stone-900">
          <span className="text-leaf-700">Peerly</span>
        </span>
      )}
    </Link>
  );
}

function NavItems({ onNavigate }) {
  const { pathname } = useLocation();

  return (
    <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-6">
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400">
            {group.label}
          </p>
          <div className="space-y-1">
            {group.items.map(({ label, path, icon: Icon, exact }) => {
              const active = exact
                ? pathname === path
                : pathname === path || pathname.startsWith(`${path}/`);

              return (
                <Link
                  key={path}
                  to={path}
                  onClick={onNavigate}
                  className={cn(
                    "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                    active
                      ? "bg-leaf-100 text-leaf-800 shadow-[inset_3px_0_0_#047857]"
                      : "text-stone-600 hover:bg-peach-50 hover:text-stone-900"
                  )}
                >
                  <Icon
                    size={18}
                    className={cn(
                      "shrink-0 transition",
                      active
                        ? "text-leaf-700"
                        : "text-stone-400 group-hover:text-stone-700"
                    )}
                  />
                  <span className="truncate">{label}</span>
                  {active && (
                    <ChevronRight size={14} className="ml-auto text-leaf-600" />
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

function SidebarContent({ onNavigate }) {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pushState, setPushState] = useState("idle");

  const notificationsOn = pushState === "on";

  const handleNavigate = () => {
    setMenuOpen(false);
    onNavigate?.();
  };

  const toggleNotifications = async () => {
    if (notificationsOn) {
      await disablePushNotifications().catch(() => {});
      setPushState("idle");
      return;
    }
    setPushState("loading");
    const result = await enablePushNotifications();
    setPushState(result.enabled ? "on" : "idle");
  };

  return (
    <div className="flex h-full flex-col bg-beige-50">
      <div className="flex h-16 shrink-0 items-center border-b border-beige-200 px-5">
        <Brand />
      </div>

      <NavItems onNavigate={onNavigate} />

      <div className="shrink-0 border-t border-beige-200 p-4">
        {user ? (
          <div className="relative">
            <button
              type="button"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
              className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-peach-50"
            >
              <img
                src={user.profilePic?.url || "/dev.png"}
                alt="Profile"
                className="h-9 w-9 rounded-full border border-beige-200 bg-peach-50 object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-stone-900">
                  {user.name || "Student"}
                </p>
                <p className="truncate text-xs text-stone-500">{user.email}</p>
              </div>
              <ChevronRight
                size={14}
                className={cn(
                  "shrink-0 text-stone-400 transition",
                  menuOpen && "rotate-90"
                )}
              />
            </button>

            {menuOpen && (
              <div className="absolute bottom-full left-0 right-0 z-10 mb-2 rounded-xl border border-beige-200 bg-beige-50 p-1 shadow-lg">
                <Link
                  to="/profile"
                  onClick={handleNavigate}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-stone-600 transition hover:bg-peach-50"
                >
                  <UserRound size={16} />
                  Profile
                </Link>
                <Link
                  to="/profile/edit"
                  onClick={handleNavigate}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-stone-600 transition hover:bg-peach-50"
                >
                  <Pencil size={16} />
                  Edit profile
                </Link>
                <button
                  type="button"
                  aria-pressed={notificationsOn}
                  disabled={pushState === "loading"}
                  onClick={toggleNotifications}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-stone-600 transition hover:bg-peach-50 disabled:opacity-60"
                >
                  <Bell size={16} />
                  {notificationsOn
                    ? "Notifications on"
                    : pushState === "loading"
                      ? "Enabling..."
                      : "Enable notifications"}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await disablePushNotifications().catch(() => {});
                    dispatch(logoutUser());
                    onNavigate?.();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                >
                  <LogOut size={16} />
                  Log out
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <Link
              to="/login"
              onClick={onNavigate}
              className="block rounded-xl bg-leaf-600 px-4 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-leaf-700"
            >
              Sign in
            </Link>
            <Link
              to="/signup"
              onClick={onNavigate}
              className="block rounded-xl border border-beige-200 px-4 py-2.5 text-center text-sm font-semibold text-stone-700 transition hover:bg-peach-50"
            >
              Create account
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

const Sidebar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-beige-200 bg-beige-50 shadow-sm lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile top bar */}
      <header className="fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between border-b border-beige-200 bg-beige-50/95 px-4 shadow-sm backdrop-blur lg:hidden">
        <Brand />
        <button
          type="button"
          aria-label="Open navigation"
          onClick={() => setMobileOpen(true)}
          className="grid h-10 w-10 place-items-center rounded-xl text-stone-600 transition hover:bg-peach-50 hover:text-stone-900"
        >
          <Menu size={22} />
        </button>
      </header>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-beige-900/30 backdrop-blur-sm"
          />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl">
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 z-10 grid h-9 w-9 place-items-center rounded-lg text-stone-500 transition hover:bg-peach-50 hover:text-stone-900"
            >
              <X size={20} />
            </button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}
    </>
  );
};

export default Sidebar;
