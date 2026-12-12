import { forwardRef, useEffect, useMemo, useState } from "react";
import { Link, NavLink, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import toast, { Toaster } from "react-hot-toast";
import {
  ArrowLeft, ArrowRight, Bell, BookOpen, Check, CheckCheck, ChevronDown, ChevronLeft,
  ChevronRight, CircleHelp, ClipboardCheck, Clock3, Compass, FileText, Filter, HandHelping, Heart,
  KeyRound, LayoutDashboard, LogOut, Mail, Menu, Package, Plus, Search,
  ShieldCheck, SlidersHorizontal, Sparkles, UserRound, Users, X, Upload, MapPin, CalendarDays,
  Eye, Pencil, Trash2, CheckCircle2, Circle, LockKeyhole, Moon, Sun,
  Smartphone, ArrowUpRight, BadgeCheck, Inbox, ImagePlus,
} from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  connectNotifications,
  createClaim,
  createItem,
  deleteItem,
  fetchClaims,
  fetchCurrentUser,
  fetchDashboard,
  fetchItemById,
  fetchItems,
  fetchMatches,
  fetchNotifications,
  hasApiConfig,
  loginUser,
  markAllNotificationsRead,
  markNotificationRead,
  registerUser,
  requestPasswordReset,
  submitPasswordReset,
  updateClaimStatus,
  updateItem,
  updateUserProfile,
  uploadImageFile,
} from "./api";
import { monthlyReports, seedClaims, seedFoundItems, seedLostItems, seedNotifications } from "./data";

const categories = ["Electronics", "Accessories", "Books & Notes", "Clothing", "Keys & Cards", "Other"];
const initialUser = { name: "Jordan Lee", email: "jordan.lee@campus.edu", phone: "+1 (555) 018-2940", role: "student" };
const demoAccounts = [
  { email: "student@campusfind.demo", password: "Campus123!", name: "Jordan Lee", phone: "+1 (555) 018-2940", role: "student" },
  { email: "staff@campusfind.demo", password: "Campus123!", name: "Morgan Rivera", phone: "+1 (555) 018-2941", role: "staff" },
];

function readStorage(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

function getErrorMessage(error, fallback) {
  return error?.response?.data?.message || error?.message || fallback;
}

function App() {
  const [user, setUser] = useState(() => readStorage("campusfind-user", null));
  const [lostItems, setLostItems] = useState(() => (hasApiConfig ? [] : readStorage("campusfind-lost", seedLostItems)));
  const [foundItems, setFoundItems] = useState(() => (hasApiConfig ? [] : readStorage("campusfind-found", seedFoundItems)));
  const [matches, setMatches] = useState(() => (hasApiConfig ? [] : seedFoundItems.filter((item) => item.match > 0)));
  const [claims, setClaims] = useState(() => (hasApiConfig ? [] : readStorage("campusfind-claims", seedClaims)));
  const [notifications, setNotifications] = useState(() => (hasApiConfig ? [] : readStorage("campusfind-notifications", seedNotifications)));
  const [dashboardData, setDashboardData] = useState({ stats: null, monthlyReports });
  const [theme, setTheme] = useState(() => readStorage("campusfind-theme", "light") === "dark" ? "dark" : "light");

  const loadWorkspaceData = async () => {
    if (!hasApiConfig) return;
    const [lostRes, foundRes, matchesRes, claimsRes, notificationsRes, dashboardRes] = await Promise.all([
      fetchItems({ kind: "lost", page: 1, limit: 50 }),
      fetchItems({ kind: "found", page: 1, limit: 50 }),
      fetchMatches(),
      fetchClaims(),
      fetchNotifications(),
      fetchDashboard(),
    ]);
    setLostItems(lostRes.items || []);
    setFoundItems(foundRes.items || []);
    setMatches(matchesRes || []);
    setClaims(claimsRes || []);
    setNotifications(notificationsRes || []);
    setDashboardData({
      stats: dashboardRes?.stats || null,
      monthlyReports: dashboardRes?.monthlyReports?.length ? dashboardRes.monthlyReports : monthlyReports,
    });
  };

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    localStorage.setItem("campusfind-theme", JSON.stringify(theme));
  }, [theme]);
  useEffect(() => localStorage.setItem("campusfind-user", JSON.stringify(user)), [user]);
  useEffect(() => {
    if (!hasApiConfig) localStorage.setItem("campusfind-lost", JSON.stringify(lostItems));
  }, [lostItems]);
  useEffect(() => {
    if (!hasApiConfig) localStorage.setItem("campusfind-found", JSON.stringify(foundItems));
  }, [foundItems]);
  useEffect(() => {
    if (!hasApiConfig) localStorage.setItem("campusfind-claims", JSON.stringify(claims));
  }, [claims]);
  useEffect(() => {
    if (!hasApiConfig) localStorage.setItem("campusfind-notifications", JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    if (!hasApiConfig) return;
    const token = localStorage.getItem("campusfind-token");
    if (!token) {
      setUser(null);
      return;
    }
    let active = true;
    fetchCurrentUser()
      .then((currentUser) => {
        if (!active) return;
        setUser(currentUser);
        return loadWorkspaceData();
      })
      .catch(() => {
        if (!active) return;
        localStorage.removeItem("campusfind-token");
        setUser(null);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (hasApiConfig && !user) return undefined;
    return connectNotifications((item) => {
      const nextNotification = {
        id: item.id || Date.now(),
        title: item.title || "New CampusFind update",
        body: item.body || item.message || "",
        time: item.time || "Just now",
        unread: true,
        icon: item.icon || "match",
      };
      setNotifications((current) =>
        current.some((entry) => entry.id === nextNotification.id)
          ? current
          : [nextNotification, ...current]
      );
      toast.success(nextNotification.title);
    });
  }, [user?.id]);

  const signIn = async (values, role = "student", account, mode = "login") => {
    if (hasApiConfig) {
      const result = mode === "register"
        ? await registerUser({
            name: values.name,
            email: values.email,
            phone: values.phone,
            role,
            password: values.password,
          })
        : await loginUser({
            email: values.email,
            password: values.password,
          });
      localStorage.setItem("campusfind-token", result.token);
      setUser(result.user);
      await loadWorkspaceData();
      toast.success(`Welcome to CampusFind, ${result.user.name.split(" ")[0]}!`);
      return result.user;
    }

    const nextUser = {
      ...initialUser,
      name: values.name || account?.name || initialUser.name,
      email: values.email,
      phone: account?.phone || initialUser.phone,
      role: account?.role || role,
    };
    setUser(nextUser);
    localStorage.setItem("campusfind-token", "demo-token");
    toast.success(`Welcome to CampusFind, ${nextUser.name.split(" ")[0]}!`);
    return nextUser;
  };

  const signOut = () => {
    setUser(null);
    localStorage.removeItem("campusfind-token");
    if (hasApiConfig) {
      setLostItems([]);
      setFoundItems([]);
      setMatches([]);
      setClaims([]);
      setNotifications([]);
      setDashboardData({ stats: null, monthlyReports });
    }
    toast.success("You’ve been signed out");
  };

  const toggleTheme = () => setTheme((current) => current === "light" ? "dark" : "light");

  const addLostItem = async (item) => {
    if (hasApiConfig) {
      const created = await createItem({ ...item, kind: "lost" });
      await loadWorkspaceData();
      toast.success("Your lost item report is live");
      return created;
    }
    const next = { ...item, id: `L-${Math.floor(2000 + Math.random() * 8000)}`, status: "Searching", image: item.image || seedLostItems[0].image };
    setLostItems((items) => [next, ...items]);
    toast.success("Your lost item report is live");
    return next;
  };

  const addFoundItem = async (item) => {
    if (hasApiConfig) {
      const created = await createItem({ ...item, kind: "found" });
      await loadWorkspaceData();
      toast.success("Found item added to the campus inventory");
      return created;
    }
    const next = { ...item, id: `F-${Math.floor(3000 + Math.random() * 8000)}`, status: "Available", match: 0, image: item.image || seedFoundItems[0].image };
    setFoundItems((items) => [next, ...items]);
    toast.success("Found item added to the campus inventory");
    return next;
  };

  const updateLostItem = async (id, changes) => {
    if (hasApiConfig) {
      const updated = await updateItem(id, changes);
      await loadWorkspaceData();
      toast.success("Lost item report updated");
      return updated;
    }
    setLostItems((items) => items.map((item) => item.id === id ? { ...item, ...changes } : item));
    toast.success("Lost item report updated");
  };

  const updateFoundItem = async (id, changes) => {
    if (hasApiConfig) {
      const updated = await updateItem(id, changes);
      await loadWorkspaceData();
      toast.success("Found item details updated");
      return updated;
    }
    setFoundItems((items) => items.map((item) => item.id === id ? { ...item, ...changes } : item));
    toast.success("Found item details updated");
  };

  const removeItem = async (kind, id) => {
    if (hasApiConfig) {
      await deleteItem(id);
      await loadWorkspaceData();
      toast.success("Item report deleted");
      return;
    }
    const setter = kind === "found" ? setFoundItems : setLostItems;
    setter((current) => current.filter((item) => item.id !== id));
    toast.success("Item report deleted");
  };

  const submitClaim = async (item) => {
    if (claims.some((claim) => claim.itemId === item.id && claim.status === "Pending")) {
      return toast("You already have an open claim for this item");
    }
    if (hasApiConfig) {
      try {
        await createClaim({ itemId: item.id });
        await loadWorkspaceData();
        toast.success("Claim submitted. Staff will review it soon.");
      } catch (error) {
        toast.error(getErrorMessage(error, "Could not submit claim"));
      }
      return;
    }
    setClaims((items) => [{ id: `C-${Math.floor(1000 + Math.random() * 8000)}`, item: item.name, itemId: item.id, submitted: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }), status: "Pending", verification: "Awaiting review", image: item.image }, ...items]);
    setFoundItems((items) => items.map((found) => found.id === item.id ? { ...found, status: "Claim pending" } : found));
    toast.success("Claim submitted. Staff will review it soon.");
  };

  const reviewClaim = async (claim, status) => {
    if (hasApiConfig) {
      try {
        await updateClaimStatus(claim.id, status);
        await loadWorkspaceData();
        toast.success(`Claim ${status.toLowerCase()}`);
      } catch (error) {
        toast.error(getErrorMessage(error, "Could not update claim"));
      }
      return;
    }
    setClaims((items) => items.map((item) => item.id === claim.id ? { ...item, status, verification: status === "Rejected" ? "Review complete" : "Verified" } : item));
    const itemStatus = status === "Approved" ? "Claim approved" : status === "Completed" ? "Returned" : "Available";
    setFoundItems((items) => items.map((item) => item.id === claim.itemId ? { ...item, status: itemStatus } : item));
    toast.success(`Claim ${status.toLowerCase()}`);
  };

  const markRead = async (id) => {
    if (hasApiConfig) {
      try {
        await markNotificationRead(id);
      } catch (error) {
        toast.error(getErrorMessage(error, "Could not update notification"));
        return;
      }
    }
    setNotifications((current) => current.map((n) => n.id === id ? { ...n, unread: false } : n));
  };

  const markAllRead = async () => {
    if (hasApiConfig) {
      try {
        await markAllNotificationsRead();
      } catch (error) {
        toast.error(getErrorMessage(error, "Could not update notifications"));
        return;
      }
    }
    setNotifications((current) => current.map((item) => ({ ...item, unread: false })));
    toast.success("All notifications marked as read");
  };

  const saveProfile = async (changes) => {
    if (hasApiConfig) {
      const updated = await updateUserProfile(changes);
      setUser(updated);
      return updated;
    }
    const next = { ...user, ...changes };
    setUser(next);
    localStorage.setItem("campusfind-user", JSON.stringify(next));
    return next;
  };

  const visibleMatches = hasApiConfig ? matches : foundItems.filter((item) => item.match > 0);
  const pendingClaimsCount = claims.filter((claim) => claim.status === "Pending").length;

  return (
    <>
      <Toaster position="top-right" toastOptions={{ duration: 3500, style: { borderRadius: 14, fontWeight: 600, color: "#20314b" } }} />
      <ThemeToggle theme={theme} onToggle={toggleTheme} className="theme-floating" />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<AuthPage mode="login" onSubmit={(values, role, account) => signIn(values, role, account, "login")} />} />
        <Route path="/register" element={<AuthPage mode="register" onSubmit={(values, role) => signIn(values, role, null, "register")} />} />
        <Route path="/register/staff" element={<AuthPage mode="register" forcedRole="staff" onSubmit={(values) => signIn(values, "staff", null, "register")} />} />
        <Route path="/forgot-password" element={<AuthPage mode="forgot" />} />
        <Route path="/reset-password" element={<AuthPage mode="reset" />} />
        <Route path="/app/*" element={
          user ? <AppShell user={user} onSignOut={signOut} notificationCount={notifications.filter((n) => n.unread).length} matchCount={visibleMatches.length} pendingClaimsCount={pendingClaimsCount}>
            <Routes>
              <Route index element={<Dashboard user={user} lostItems={lostItems} foundItems={foundItems} matches={visibleMatches} claims={claims} notifications={notifications} dashboardData={dashboardData} />} />
              <Route path="lost-items" element={<ItemList kind="lost" items={lostItems} onDelete={(id) => removeItem("lost", id)} />} />
              <Route path="lost-items/:id/edit" element={<ItemForm kind="lost" items={lostItems} onSubmit={addLostItem} onUpdate={updateLostItem} />} />
              <Route path="matches" element={<Matches foundItems={visibleMatches} onClaim={submitClaim} />} />
              <Route path="found-items" element={<ItemList kind="found" items={foundItems} onDelete={(id) => removeItem("found", id)} onStatusChange={(id, status) => updateFoundItem(id, { status })} />} />
              <Route path="found-items/:id/edit" element={<ItemForm kind="found" items={foundItems} onSubmit={addFoundItem} onUpdate={updateFoundItem} />} />
              <Route path="claims" element={<Claims claims={claims} />} />
              <Route path="manage-claims" element={<ManageClaims claims={claims} onUpdateClaim={reviewClaim} />} />
              <Route path="report-lost" element={<ItemForm kind="lost" onSubmit={addLostItem} />} />
              <Route path="add-found" element={<ItemForm kind="found" onSubmit={addFoundItem} />} />
              <Route path="item/:id" element={<ItemDetails items={[...lostItems, ...foundItems]} onClaim={submitClaim} />} />
              <Route path="notifications" element={<Notifications items={notifications} onMarkRead={markRead} onMarkAll={markAllRead} />} />
              <Route path="profile" element={<Profile user={user} onSaveProfile={saveProfile} />} />
              <Route path="*" element={<Dashboard user={user} lostItems={lostItems} foundItems={foundItems} matches={visibleMatches} claims={claims} notifications={notifications} dashboardData={dashboardData} />} />
            </Routes>
          </AppShell> : <NavigateToLogin />
        } />
      </Routes>
    </>
  );
}

function NavigateToLogin() {
  const navigate = useNavigate();
  useEffect(() => navigate("/login", { replace: true }), [navigate]);
  return null;
}

function Brand({ inverse = false }) {
  return <Link to="/" className={`brand ${inverse ? "brand-inverse" : ""}`}><span className="brand-mark"><Compass size={21} strokeWidth={2.6} /></span><span>Campus<span className="brand-light">Find</span></span></Link>;
}

function ThemeToggle({ theme, onToggle, className = "" }) {
  const nextTheme = theme === "light" ? "dark" : "light";
  const Icon = theme === "light" ? Moon : Sun;
  return <button className={`theme-toggle ${className}`} type="button" onClick={onToggle} aria-label={`Switch to ${nextTheme} mode`} title={`Switch to ${nextTheme} mode`}>
    <span className="theme-toggle-icon"><Icon size={17} /></span>
    <span>{theme === "light" ? "Dark mode" : "Light mode"}</span>
  </button>;
}

function Avatar({ user, className }) {
  return <span className={className}>{user.avatar ? <img src={user.avatar} alt="" /> : user.name.split(" ").map((name) => name[0]).join("").slice(0, 2)}</span>;
}

function Landing() {
  const [query, setQuery] = useState("");
  return <main className="landing">
    <header className="public-nav wrap">
      <Brand />
      <nav className="public-links"><a href="#how">How it works</a><a href="#features">Features</a><a href="#impact">Our impact</a></nav>
      <div className="nav-actions"><Link className="btn btn-ghost" to="/login">Log in</Link><Link className="btn btn-primary" to="/register">Get started <ArrowRight size={16} /></Link></div>
    </header>
    <section className="hero wrap">
      <div className="hero-copy">
        <div className="eyebrow"><span className="eyebrow-dot" /> YOUR CAMPUS, CONNECTED</div>
        <h1>Lost something?<br /><span>Let’s find it.</span></h1>
        <p className="hero-sub">A little less lost, a lot more found. CampusFind brings your campus community together to reunite people with the things they love.</p>
        <div className="hero-actions"><Link to="/register" className="btn btn-primary btn-lg">Report an item <ArrowRight size={17} /></Link><Link to="/login" className="btn btn-white btn-lg"><Search size={17} /> Browse found items</Link></div>
        <div className="hero-trust"><div className="avatar-stack"><span>JL</span><span>AK</span><span>MS</span><span>+2k</span></div><div><div className="trust-stars">★★★★★</div><small>Loved by students across campus</small></div></div>
      </div>
      <div className="hero-visual">
        <div className="hero-orbit orbit-one"></div><div className="hero-orbit orbit-two"></div>
        <div className="hero-image"><img src="https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1000&q=85" alt="Students walking through a university campus" /></div>
        <div className="floating-card match-float"><span className="float-icon"><Sparkles size={17} /></span><div><b>It’s a match!</b><small>Blue water bottle · 96% match</small></div><span className="match-check"><Check size={14} /></span></div>
        <div className="floating-card return-float"><span className="return-icon"><Heart size={17} /></span><div><b>Back where it belongs</b><small>1,284 items reunited</small></div></div>
        <div className="hero-pin"><MapPin size={16} /><span>North Library</span></div>
      </div>
      <div className="hero-search">
        <div className="search-icon"><Search size={19} /></div><div className="search-label"><small>Looking for something?</small><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by item, category, or location" /></div><Link className="btn btn-primary search-submit" to={`/login${query ? `?q=${encodeURIComponent(query)}` : ""}`}>Search items <ArrowRight size={16} /></Link>
      </div>
    </section>
    <section className="impact-strip wrap" id="impact"><div><b>2,400+</b><span>items reunited</span></div><i></i><div><b>8,500+</b><span>community members</span></div><i></i><div><b>94%</b><span>items returned home</span></div><i></i><div className="strip-note"><span className="online-dot"></span> A community that looks out for you</div></section>
    <section className="section wrap" id="how">
      <div className="section-heading"><span className="eyebrow">SIMPLE BY DESIGN</span><h2>Found in three easy steps.</h2><p>From “where did I leave it?” to “there it is!” — we make the whole journey simple.</p></div>
      <div className="steps-grid">{[
        { n: "01", icon: <FileText size={22} />, title: "Report it", text: "Tell us what went missing or what you found. Add a few details to help it stand out." },
        { n: "02", icon: <Sparkles size={22} />, title: "Get matched", text: "Our smart matching connects lost reports with found items across campus." },
        { n: "03", icon: <HandHelping size={22} />, title: "Make the reunion", text: "Verify your claim, meet up safely, and get back to what matters." },
      ].map((step) => <article className="step-card" key={step.n}><span className="step-number">{step.n}</span><div className="step-icon">{step.icon}</div><h3>{step.title}</h3><p>{step.text}</p></article>)}</div>
    </section>
    <section className="feature-section" id="features"><div className="wrap feature-layout"><div><span className="eyebrow">A BETTER WAY TO FIND</span><h2>Good things find<br />their way back.</h2><p>CampusFind was made for campus life. Less time retracing your steps, more time making new ones.</p><div className="feature-list"><div><span><BadgeCheck size={18} /></span><div><b>Smart matching</b><small>Helpful suggestions based on item details and location.</small></div></div><div><span><ShieldCheck size={18} /></span><div><b>Safe by design</b><small>Private contact details and verified claims keep you in control.</small></div></div><div><span><Bell size={18} /></span><div><b>Updates when it matters</b><small>Get a heads-up the moment a likely match appears.</small></div></div></div><Link to="/register" className="btn btn-primary">Join your campus <ArrowRight size={16} /></Link></div><div className="feature-preview"><div className="preview-top"><div><small>YOUR MATCHES</small><h3>Looking good, Jordan.</h3></div><span className="preview-chip"><Sparkles size={13} /> 3 new</span></div><div className="preview-match"><img src={seedFoundItems[0].image} alt="Blue water bottle" /><div><span className="match-percent">96% match</span><h4>Blue insulated bottle</h4><small><MapPin size={12} /> North Library · Oct 25</small></div><ArrowRight size={17} /></div><div className="preview-match"><img src={seedFoundItems[1].image} alt="Wireless earbuds" /><div><span className="match-percent match-muted">89% match</span><h4>White wireless earbuds</h4><small><MapPin size={12} /> Engineering Block · Oct 23</small></div><ArrowRight size={17} /></div><div className="preview-footer"><span><span className="online-dot"></span> Your reports are being checked</span><ArrowUpRight size={16} /></div></div></div></section>
    <section className="cta-section wrap"><div className="cta-card"><div className="cta-orb"></div><span className="eyebrow">A CAMPUS THAT CARES</span><h2>Somebody’s looking out<br />for what matters to you.</h2><p>Join your campus community and help lost things find their way home.</p><Link className="btn btn-white btn-lg" to="/register">Get started — it’s free <ArrowRight size={16} /></Link><div className="cta-avatars"><div className="avatar-stack"><span>JL</span><span>AK</span><span>MS</span><span>DT</span></div><small>2,400+ campus reunions and counting</small></div></div></section>
    <footer className="footer wrap"><div><Brand /><p>Making campus life a little less lost.</p></div><div className="footer-links"><a href="#how">How it works</a><a href="#features">Features</a><Link to="/login">Sign in</Link><a href="mailto:hello@campusfind.edu">Contact us</a></div><div className="footer-bottom"><span>© 2026 CampusFind. Made for campus communities.</span><span>Privacy · Terms</span></div></footer>
  </main>;
}

const authSchemas = {
  login: z.object({ email: z.string().email("Enter a valid campus email address"), password: z.string().min(8, "Password must be at least 8 characters") }),
  register: z.object({ name: z.string().min(2, "Please enter your full name"), email: z.string().email("Enter a valid email address"), phone: z.string().min(7, "Enter a valid phone number"), role: z.enum(["student", "staff"]), password: z.string().min(8, "Use at least 8 characters"), confirmPassword: z.string() }).refine((data) => data.password === data.confirmPassword, { message: "Passwords do not match", path: ["confirmPassword"] }),
  forgot: z.object({ email: z.string().email("Enter a valid email address") }),
  reset: z.object({ password: z.string().min(8, "Use at least 8 characters"), confirmPassword: z.string() }).refine((data) => data.password === data.confirmPassword, { message: "Passwords do not match", path: ["confirmPassword"] }),
};

function AuthPage({ mode, forcedRole, onSubmit }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const title = mode === "login" ? "Welcome back" : mode === "register" ? "Create your account" : mode === "forgot" ? "Reset your password" : "Choose a new password";
  const subtitle = mode === "login" ? "Pick up where you left off." : mode === "register" ? "Join your campus community and find what’s yours." : mode === "forgot" ? "We’ll send a reset link to your campus email." : "Make it strong, memorable, and yours.";
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(authSchemas[mode]), defaultValues: { role: forcedRole || "student" } });
  const submit = async (values) => {
    try {
      if (mode === "forgot") {
        if (hasApiConfig) {
          const result = await requestPasswordReset({ email: values.email });
          toast.success(result.message || "If an account exists, we’ve sent a reset link.");
          if (result.resetToken) {
            navigate(`/reset-password?token=${encodeURIComponent(result.resetToken)}`);
            return;
          }
        } else {
          toast.success("If an account exists, we’ve sent a reset link.");
        }
        navigate("/login");
        return;
      }
      if (mode === "reset") {
        if (hasApiConfig) {
          const token = searchParams.get("token") || "";
          if (!token) {
            toast.error("Missing reset token. Request a new password reset link.");
            return;
          }
          const result = await submitPasswordReset({ token, password: values.password });
          toast.success(result.message || "Your password has been updated.");
        } else {
          toast.success("Your password has been updated.");
        }
        navigate("/login");
        return;
      }
      if (mode === "login") {
        if (hasApiConfig) {
          await onSubmit(values);
        } else {
          const account = demoAccounts.find((demo) => demo.email.toLowerCase() === values.email.toLowerCase() && demo.password === values.password);
          if (!account) {
            toast.error("Use a demo account below. Password: Campus123!");
            return;
          }
          await onSubmit(values, account.role, account);
        }
      } else {
        await onSubmit(values, forcedRole || values.role);
      }
      navigate("/app");
    } catch (error) {
      toast.error(getErrorMessage(error, "Authentication failed"));
    }
  };
  const isRegister = mode === "register";
  return <div className="auth-page"><div className="auth-visual"><div className="auth-brand"><Brand inverse /></div><div className="auth-visual-content"><span className="eyebrow light-eyebrow"><span className="eyebrow-dot"></span> CAMPUS LIFE, RECONNECTED</span><h2>Lost things have<br />a way of <em>coming home.</em></h2><p>One campus community. A thousand little reunions. Find what’s yours with CampusFind.</p><div className="auth-social-proof"><div className="avatar-stack"><span>JL</span><span>AK</span><span>MS</span></div><div><div className="trust-stars">★★★★★</div><small>Trusted by students and staff</small></div></div></div><div className="auth-bottom"><span>© 2026 CampusFind</span><span>Privacy · Terms</span></div><div className="auth-deco deco-a"></div><div className="auth-deco deco-b"></div></div><div className="auth-main"><div className="auth-mobile-brand"><Brand /></div><div className="auth-form-wrap"><Link to="/" className="back-link"><ArrowLeft size={15} /> Back to home</Link><span className="auth-heading-icon">{mode === "login" ? <KeyRound /> : mode === "register" ? <UserRound /> : <LockKeyhole />}</span><h1>{title}</h1><p className="auth-subtitle">{subtitle}</p>
    {isRegister && !forcedRole && <div className="role-switch"><button type="button" className={watch("role") === "student" ? "active" : ""} onClick={() => setValue("role", "student")}><UserRound size={16} /> Student</button><button type="button" className={watch("role") === "staff" ? "active" : ""} onClick={() => setValue("role", "staff")}><Users size={16} /> Staff</button></div>}
    <form className="auth-form" onSubmit={handleSubmit(submit)}>
      {isRegister && <Field label="Full name" placeholder="Jordan Lee" icon={<UserRound size={16} />} error={errors.name?.message} {...register("name")} />}
      <Field label="Campus email" placeholder="you@campus.edu" type="email" icon={<Mail size={16} />} error={errors.email?.message} {...register("email")} />
      {isRegister && <Field label="Phone number" placeholder="+1 (555) 000-0000" type="tel" icon={<Smartphone size={16} />} error={errors.phone?.message} {...register("phone")} />}
      {isRegister && <input type="hidden" {...register("role")} />}
      {mode === "login" && <div className="form-label-row"><label htmlFor="password">Password</label><Link to="/forgot-password">Forgot password?</Link></div>}
      {(mode === "login" || mode === "register" || mode === "reset") && <Field label={mode === "login" ? "" : "Password"} placeholder="At least 8 characters" type="password" icon={<KeyRound size={16} />} error={errors.password?.message} {...register("password")} />}
      {(mode === "register" || mode === "reset") && <Field label="Confirm password" placeholder="Re-enter your password" type="password" icon={<KeyRound size={16} />} error={errors.confirmPassword?.message} {...register("confirmPassword")} />}
      <button className="btn btn-primary auth-submit" disabled={isSubmitting}>{isSubmitting ? <span className="spinner"></span> : mode === "login" ? <>Log in <ArrowRight size={16} /></> : mode === "register" ? <>Create account <ArrowRight size={16} /></> : <>Continue <ArrowRight size={16} /></>}</button>
    </form>
    {mode === "login" && <div className="demo-accounts"><div><b>Explore with a demo account</b><small>{hasApiConfig ? "Seeded MongoDB accounts" : "Demo only — no backend required"}. Password: <code>Campus123!</code></small></div><div className="demo-account-actions">{demoAccounts.map((account) => <button className="btn btn-outline" type="button" key={account.role} onClick={() => { setValue("email", account.email); setValue("password", account.password); }}>{account.role === "student" ? <UserRound size={14} /> : <Users size={14} />} Fill {account.role} login</button>)}</div></div>}
    <div className="auth-switch">{isRegister ? <>Already have an account? <Link to="/login">Log in</Link></> : mode === "login" ? <>New to CampusFind? <Link to="/register">Create an account</Link></> : <>Remembered it? <Link to="/login">Back to log in</Link></>}</div>
    <div className="security-note"><ShieldCheck size={14} /> Your information stays private and secure.</div>
    </div></div></div>;
}

const Field = forwardRef(function Field({ label, icon, error, className = "", ...props }, ref) {
  return <div className={`field ${className}`}>{label && <label htmlFor={props.name}>{label}</label>}<div className={`input-wrap ${error ? "input-error" : ""}`}>{icon && <span>{icon}</span>}<input id={props.name} {...props} ref={ref} />{props.type === "password" && <span className="password-lock"><LockKeyhole size={15} /></span>}</div>{error && <small className="field-error">{error}</small>}</div>;
});

function AppShell({ user, onSignOut, notificationCount, matchCount = 0, pendingClaimsCount = 0, children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const staff = user.role === "staff";
  const pageTitles = { "/app": "Overview", "/app/lost-items": "My lost items", "/app/matches": "Possible matches", "/app/found-items": "Found items", "/app/claims": "My claims", "/app/manage-claims": "Manage claims", "/app/report-lost": "Report a lost item", "/app/add-found": "Add a found item", "/app/notifications": "Notifications", "/app/profile": "My profile" };
  const title = pageTitles[location.pathname] || (location.pathname.startsWith("/app/item/") ? "Item details" : "Overview");
  const nav = staff ? [
    { label: "WORKSPACE", links: [{ to: "/app", text: "Overview", icon: LayoutDashboard }, { to: "/app/found-items", text: "Found items", icon: Package, count: null }, { to: "/app/manage-claims", text: "Manage claims", icon: ClipboardCheck, count: pendingClaimsCount || null }] },
    { label: "ACCOUNT", links: [{ to: "/app/notifications", text: "Notifications", icon: Bell, count: notificationCount || null }, { to: "/app/profile", text: "My profile", icon: UserRound }] },
  ] : [
    { label: "WORKSPACE", links: [{ to: "/app", text: "Overview", icon: LayoutDashboard }, { to: "/app/lost-items", text: "My lost items", icon: Package }, { to: "/app/matches", text: "Possible matches", icon: Sparkles, count: matchCount || null }, { to: "/app/claims", text: "My claims", icon: ClipboardCheck }] },
    { label: "ACCOUNT", links: [{ to: "/app/notifications", text: "Notifications", icon: Bell, count: notificationCount || null }, { to: "/app/profile", text: "My profile", icon: UserRound }] },
  ];
  return <div className="app-shell"><aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}><div className="sidebar-brand"><Brand /><button className="mobile-close" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={20} /></button></div><div className="workspace-switch"><span className="workspace-icon">N</span><div><b>Northwood University</b><small>{staff ? "Staff workspace" : "Student workspace"}</small></div><ChevronDown size={15} /></div><nav className="sidebar-nav">{nav.map((section) => <div className="nav-section" key={section.label}><span className="nav-section-label">{section.label}</span>{section.links.map(({ to, text, icon: Icon, count }) => <NavLink key={to} to={to} end={to === "/app"} onClick={() => setMobileOpen(false)} className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}><Icon size={18} strokeWidth={1.9} /><span>{text}</span>{count > 0 && <span className="nav-count">{count}</span>}</NavLink>)}</div>)}</nav><div className="sidebar-help"><div className="help-icon"><CircleHelp size={17} /></div><div><b>Need a hand?</b><small>We’re here to help.</small><a href="mailto:help@campusfind.edu">Visit help center <ArrowRight size={12} /></a></div></div><div className="sidebar-profile"><Avatar user={user} className="profile-avatar" /><div className="profile-meta"><b>{user.name}</b><small>{user.email}</small></div><button className="icon-btn" onClick={onSignOut} title="Sign out"><LogOut size={17} /></button></div></aside><div className="mobile-scrim" onClick={() => setMobileOpen(false)}></div><main className="main-panel"><header className="app-header"><div className="header-left"><button className="menu-toggle" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu size={21} /></button><div className="breadcrumbs"><span>CampusFind</span><ChevronRight size={14} /><b>{title}</b></div></div><div className="header-actions"><div className="header-campus"><span className="campus-dot"></span> Northwood University <ChevronDown size={14} /></div><Link to="/app/notifications" className="header-bell" aria-label="Notifications"><Bell size={19} />{notificationCount > 0 && <i></i>}</Link><Link to="/app/profile" className="header-avatar"><Avatar user={user} className="header-avatar-inner" /></Link></div></header><div className="page-content">{children}</div><footer className="app-footer"><span>© 2026 CampusFind</span><span>Made for campus communities <Heart size={12} fill="currentColor" /></span></footer></main></div>;
}

function PageTitle({ eyebrow, title, description, action }) {
  return <div className="page-title-row"><div><span className="eyebrow">{eyebrow || "YOUR CAMPUS, CONNECTED"}</span><h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div>;
}

function StatCard({ title, value, note, icon: Icon, tone = "blue", trend }) {
  return <article className="stat-card"><div className="stat-top"><span className={`stat-icon ${tone}`}><Icon size={19} /></span>{trend && <span className="stat-trend"><ArrowUpRight size={13} /> {trend}</span>}</div><div className="stat-value">{value}</div><div className="stat-title">{title}</div><div className="stat-note">{note}</div></article>;
}

function Dashboard({ user, lostItems, foundItems, matches, claims, notifications, dashboardData }) {
  const staff = user.role === "staff";
  return staff ? <StaffDashboard user={user} foundItems={foundItems} claims={claims} dashboardData={dashboardData} /> : <StudentDashboard user={user} lostItems={lostItems} matches={matches} claims={claims} notifications={notifications} dashboardData={dashboardData} />;
}

function StudentDashboard({ user, lostItems, matches, claims, notifications, dashboardData }) {
  const activeClaims = claims.filter((claim) => claim.status === "Pending").length;
  const matched = matches || [];
  const reunited = hasApiConfig ? (dashboardData?.stats?.userReturnedCount ?? 0) : 4;
  return <><PageTitle eyebrow="MONDAY, NOVEMBER 2, 2026" title={`Good morning, ${user.name.split(" ")[0]}`} description="Here’s what’s happening with your items today." action={<Link className="btn btn-primary" to="/app/report-lost"><Plus size={17} /> Report an item</Link>} />
    <div className="stat-grid"><StatCard title="Lost reports" value={lostItems.length.toString().padStart(2, "0")} note="Across your campus" icon={Package} tone="blue" trend="Active" /><StatCard title="Possible matches" value={matched.length.toString().padStart(2, "0")} note="A few things look familiar" icon={Sparkles} tone="violet" /><StatCard title="Pending claims" value={activeClaims.toString().padStart(2, "0")} note={activeClaims ? "Waiting for review" : "All caught up"} icon={Clock3} tone="amber" /><StatCard title="Reunited" value={reunited.toString().padStart(2, "0")} note="Items back where they belong" icon={Heart} tone="green" trend="Great work!" /></div>
    <div className="dashboard-grid"><section className="panel recent-panel"><div className="panel-heading"><div><h2>Your recent reports</h2><p>Keep track of everything you’ve reported.</p></div><Link className="text-link" to="/app/lost-items">View all <ArrowRight size={14} /></Link></div><div className="compact-list">{lostItems.slice(0, 3).map((item) => <Link className="compact-item" to={`/app/item/${item.id}`} key={item.id}><img src={item.image} alt="" /><div className="compact-main"><b>{item.name}</b><small><MapPin size={12} /> {item.location}</small></div><span className={`status-pill ${item.status.toLowerCase()}`}>{item.status}</span><ChevronRight size={16} className="row-chevron" /></Link>)}</div><Link className="panel-bottom-link" to="/app/report-lost"><Plus size={15} /> Add another lost item</Link></section>
      <section className="panel quick-panel"><div className="panel-heading"><div><h2>Quick actions</h2><p>Little steps, big reunions.</p></div><span className="quick-spark"><Sparkles size={17} /></span></div><Link to="/app/report-lost" className="quick-action"><span className="quick-action-icon blue"><Package size={18} /></span><span><b>Report a lost item</b><small>Tell us what you’re missing</small></span><ArrowRight size={16} /></Link><Link to="/app/matches" className="quick-action"><span className="quick-action-icon purple"><Search size={18} /></span><span><b>Check possible matches</b><small>We found a few things for you</small></span><ArrowRight size={16} /></Link><Link to="/app/claims" className="quick-action"><span className="quick-action-icon gold"><ClipboardCheck size={18} /></span><span><b>Track your claims</b><small>See where things stand</small></span><ArrowRight size={16} /></Link></section></div>
    <div className="dashboard-grid lower-grid"><section className="panel"><div className="panel-heading"><div><h2>Possible matches</h2><p>These found items might be yours.</p></div><Link className="text-link" to="/app/matches">See all <ArrowRight size={14} /></Link></div><div className="match-list">{matched.slice(0, 2).map((item) => <Link className="match-row" to={`/app/item/${item.id}`} key={item.id}><img src={item.image} alt="" /><div><span className="match-percent">{item.match}% match</span><b>{item.name}</b><small><MapPin size={12} /> {item.location}</small></div><span className="match-arrow"><ArrowRight size={15} /></span></Link>)}</div></section><section className="panel notifications-panel"><div className="panel-heading"><div><h2>Recent updates</h2><p>Your latest CampusFind activity.</p></div><Link className="text-link" to="/app/notifications">All updates <ArrowRight size={14} /></Link></div>{notifications.slice(0, 3).map((n) => <div className="notification-row" key={n.id}><div className={`notification-icon ${n.icon}`}><Bell size={16} /></div><div><b>{n.title}</b><small>{n.body}</small><span>{n.time}</span></div>{n.unread && <i className="unread-dot"></i>}</div>)}</section></div></>;
}

function StaffDashboard({ user, foundItems, claims, dashboardData }) {
  const pending = claims.filter((claim) => claim.status === "Pending").length;
  const totalFound = hasApiConfig ? (dashboardData?.stats?.totalFound ?? foundItems.length) : foundItems.length + 127;
  const availableFound = hasApiConfig ? (dashboardData?.stats?.availableFound ?? foundItems.filter((i) => i.status === "Available").length) : foundItems.filter((i) => i.status === "Available").length + 18;
  const returnedCount = hasApiConfig ? (dashboardData?.stats?.returnedFound ?? 0) : 27;
  const chartData = dashboardData?.monthlyReports?.length ? dashboardData.monthlyReports : monthlyReports;
  return <><PageTitle eyebrow="STAFF WORKSPACE" title={`Welcome back, ${user.name.split(" ")[0]}`} description="Here’s how your campus lost & found is doing." action={<Link className="btn btn-primary" to="/app/add-found"><Plus size={17} /> Add found item</Link>} />
    <div className="stat-grid"><StatCard title="Total found items" value={totalFound} note="Items logged in campus inventory" icon={Package} tone="blue" trend="Live" /><StatCard title="Available items" value={availableFound} note="Waiting to be reunited" icon={Inbox} tone="violet" /><StatCard title="Claim requests" value={pending.toString().padStart(2, "0")} note="Needs your attention" icon={ClipboardCheck} tone="amber" /><StatCard title="Returned items" value={returnedCount} note="Items back with their owners" icon={CheckCircle2} tone="green" trend="Updated" /></div>
    <div className="dashboard-grid staff-grid"><section className="panel chart-panel"><div className="panel-heading"><div><h2>Campus impact</h2><p>Found items and successful returns.</p></div><button className="select-mini">Last 6 months <ChevronDown size={14} /></button></div><div className="chart-legend"><span><i className="legend-found"></i> Found items</span><span><i className="legend-returned"></i> Returned</span></div><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ top: 10, right: 12, bottom: 0, left: -18 }}><defs><linearGradient id="foundFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3373ee" stopOpacity={0.17} /><stop offset="95%" stopColor="#3373ee" stopOpacity={0} /></linearGradient><linearGradient id="returnedFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#30b68a" stopOpacity={0.14} /><stop offset="95%" stopColor="#30b68a" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="#edf1f7" vertical={false} /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "#8290a4", fontSize: 12 }} dy={10} /><YAxis axisLine={false} tickLine={false} tick={{ fill: "#8290a4", fontSize: 12 }} /><Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e8edf4", boxShadow: "0 8px 25px #1a2c4d15" }} /><Area type="monotone" dataKey="found" stroke="#3373ee" strokeWidth={2.5} fill="url(#foundFill)" /><Area type="monotone" dataKey="returned" stroke="#30b68a" strokeWidth={2.5} fill="url(#returnedFill)" /></AreaChart></ResponsiveContainer></div></section><section className="panel claim-queue"><div className="panel-heading"><div><h2>Claim requests</h2><p>A quick look at what needs review.</p></div><span className="queue-count">{pending} pending</span></div>{claims.slice(0, 3).map((claim) => <div className="queue-row" key={claim.id}><img src={claim.image} alt="" /><div><b>{claim.item}</b><small>Claim {claim.id} · {claim.submitted}</small></div><span className={`status-pill ${claim.status.toLowerCase()}`}>{claim.status}</span></div>)}<Link to="/app/manage-claims" className="panel-bottom-link">Review all claims <ArrowRight size={14} /></Link></section></div>
    <section className="panel staff-recent"><div className="panel-heading"><div><h2>Recently added</h2><p>Latest items logged by your team.</p></div><Link className="text-link" to="/app/found-items">View inventory <ArrowRight size={14} /></Link></div><div className="compact-list">{foundItems.slice(0, 3).map((item) => <Link className="compact-item" to={`/app/item/${item.id}`} key={item.id}><img src={item.image} alt="" /><div className="compact-main"><b>{item.name}</b><small><MapPin size={12} /> {item.location} · {item.date}</small></div><span className={`status-pill ${item.status.toLowerCase().replace(" ", "-")}`}>{item.status}</span><ChevronRight size={16} className="row-chevron" /></Link>)}</div></section></>;
}

function ItemList({ kind, items, onDelete, onStatusChange }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All categories");
  const [status, setStatus] = useState("All statuses");
  const [sort, setSort] = useState("Newest first");
  const [page, setPage] = useState(1);
  const [refreshTick, setRefreshTick] = useState(0);
  const [remotePage, setRemotePage] = useState(null);
  const [loading, setLoading] = useState(false);
  const staff = kind === "found";
  const statusOptions = useMemo(() => {
    const base = staff
      ? ["Available", "Claim pending", "Claim approved", "Returned"]
      : ["Searching", "Matched", "Returned"];
    return [...new Set([...base, ...items.map((i) => i.status)])];
  }, [staff, items]);
  useEffect(() => {
    if (!hasApiConfig) return undefined;
    let active = true;
    setLoading(true);
    fetchItems({
      kind,
      page,
      limit: 5,
      search: search || undefined,
      category: category === "All categories" ? undefined : category,
      status: status === "All statuses" ? undefined : status,
      sort: sort === "Newest first" ? "date_desc" : "date_asc",
    }).then((result) => {
      if (!Array.isArray(result.items) || typeof result.total !== "number") {
        throw new Error("The items API must return { items: [], total: number }.");
      }
      if (active) setRemotePage({ items: result.items, total: result.total });
    }).catch((error) => {
      if (active) {
        setRemotePage({ items: [], total: 0 });
        toast.error(error.response?.data?.message || error.message || "Could not load items from the server");
      }
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [kind, page, search, category, status, sort, refreshTick]);
  const filtered = useMemo(() => items.filter((item) => item.name.toLowerCase().includes(search.toLowerCase()) && (category === "All categories" || item.category === category) && (status === "All statuses" || item.status === status)).sort((a, b) => sort === "Newest first" ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)), [items, search, category, status, sort]);
  const visible = hasApiConfig ? remotePage?.items || [] : filtered.slice((page - 1) * 5, page * 5);
  const total = hasApiConfig ? remotePage?.total || 0 : filtered.length;
  const pageCount = Math.max(1, Math.ceil(total / 5));
  const removeItem = async (id) => {
    try {
      await onDelete(id);
      setRefreshTick((t) => t + 1);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not delete item"));
    }
  };
  const handleStatusChange = async (id, nextStatus) => {
    try {
      await onStatusChange?.(id, nextStatus);
      setRefreshTick((t) => t + 1);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not update status"));
    }
  };
  return <><PageTitle eyebrow={staff ? "CAMPUS INVENTORY" : "YOUR REPORTS"} title={staff ? "Found items" : "My lost items"} description={staff ? "Manage items your team has found and logged." : "Keep an eye on your reports and their latest status."} action={<Link to={staff ? "/app/add-found" : "/app/report-lost"} className="btn btn-primary"><Plus size={17} /> {staff ? "Add found item" : "Report an item"}</Link>} />
    <section className="panel table-panel"><div className="filter-toolbar"><div className="table-search"><Search size={17} /><input placeholder="Search items..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div><div className="filter-controls"><label><Filter size={15} /><select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}><option>All categories</option>{categories.map((c) => <option key={c}>{c}</option>)}</select><ChevronDown size={13} /></label><label><SlidersHorizontal size={15} /><select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option>All statuses</option>{statusOptions.map((s) => <option key={s}>{s}</option>)}</select><ChevronDown size={13} /></label><label className="sort-filter"><select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}><option>Newest first</option><option>Oldest first</option></select><ChevronDown size={13} /></label></div></div>
      <div className="table-scroll"><table className="items-table"><thead><tr><th>ITEM</th><th>CATEGORY</th><th>{staff ? "FOUND AT" : "LOST AT"}</th><th>DATE</th><th>STATUS</th><th></th></tr></thead><tbody>{loading ? Array.from({ length: 5 }, (_, index) => <tr key={`skeleton-${index}`}><td colSpan="6"><div className="table-skeleton-row"><i></i><i></i><i></i></div></td></tr>) : visible.map((item) => <tr key={item.id}><td><Link to={`/app/item/${item.id}`} className="table-item"><img src={item.image} alt="" /><span><b>{item.name}</b><small>{item.id}</small></span></Link></td><td>{item.category}</td><td><span className="location-cell"><MapPin size={13} />{item.location}</span></td><td>{new Date(`${item.date}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</td><td>{staff ? <select className="status-select" aria-label={`Update status for ${item.name}`} value={item.status} onChange={(event) => handleStatusChange(item.id, event.target.value)}>{["Available", "Claim pending", "Claim approved", "Returned"].map((value) => <option key={value}>{value}</option>)}</select> : <span className={`status-pill ${item.status.toLowerCase().replace(" ", "-")}`}>{item.status}</span>}</td><td><div className="row-actions"><Link to={`/app/item/${item.id}`} title="View item"><Eye size={16} /></Link><Link to={`/app/${staff ? "found-items" : "lost-items"}/${item.id}/edit`} title="Edit item"><Pencil size={15} /></Link><button title="Delete item" onClick={() => removeItem(item.id)}><Trash2 size={15} /></button></div></td></tr>)}</tbody></table></div>
      {!loading && visible.length === 0 && <EmptyState icon={Search} title="No items found" text="Try adjusting your search or filters to find what you’re looking for." />}
      <div className="table-footer"><span>Showing <b>{total ? (page - 1) * 5 + 1 : 0}–{Math.min(page * 5, total)}</b> of <b>{total}</b> items</span><div className="pagination"><button disabled={page === 1} onClick={() => setPage((p) => Math.max(1, p - 1))}><ChevronLeft size={16} /></button><span>Page {page} of {pageCount}</span><button disabled={page >= pageCount} onClick={() => setPage((p) => p + 1)}><ChevronRight size={16} /></button></div></div>
    </section><div className="info-note"><ShieldCheck size={17} /><span><b>Your information is private.</b> Only you and campus staff can see your report details.</span><button onClick={() => toast("Learn more about privacy at CampusFind")}>Learn about privacy <ArrowRight size={13} /></button></div>
  </>;
}

function ItemForm({ kind, onSubmit, onUpdate, items = [] }) {
  const lost = kind === "lost";
  const { id } = useParams();
  const navigate = useNavigate();
  const existingItem = items.find((entry) => entry.id === id);
  const [loadedItem, setLoadedItem] = useState(existingItem || null);
  const [loadingItem, setLoadingItem] = useState(Boolean(id && !existingItem && hasApiConfig));
  const item = existingItem || loadedItem;
  const [preview, setPreview] = useState(item?.image || "");
  const [secretAnswer, setSecretAnswer] = useState(item?.secretAnswer || "");
  const [uploadingImage, setUploadingImage] = useState(false);
  const schema = z.object({ name: z.string().min(2, "Enter an item name"), category: z.string().min(1, "Choose a category"), description: z.string().min(12, "Add at least a little more detail"), brand: z.string().optional(), colour: z.string().min(2, "Enter a colour"), location: z.string().min(2, "Enter a location"), date: z.string().min(1, "Choose a date"), time: z.string().optional(), contact: lost ? z.string().min(6, "Add contact information") : z.string().optional(), storage: !lost ? z.string().min(2, "Add a storage location") : z.string().optional(), secretQuestion: !lost ? z.string().min(4, "Add a verification question") : z.string().optional() });
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: item ? { ...item, contact: item.contact || "", storage: item.storage || "", time: item.time || "" } : {} });
  useEffect(() => {
    if (!id || existingItem || !hasApiConfig) return undefined;
    let active = true;
    setLoadingItem(true);
    fetchItemById(id)
      .then((fetched) => {
        if (!active) return;
        setLoadedItem(fetched);
        setPreview(fetched.image || "");
        reset({ ...fetched, contact: fetched.contact || "", storage: fetched.storage || "", time: fetched.time || "" });
      })
      .catch(() => {
        if (active) setLoadedItem(null);
      })
      .finally(() => { if (active) setLoadingItem(false); });
    return () => { active = false; };
  }, [id, existingItem, reset]);
  const handleImage = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Choose an image file");
    if (file.size > 5 * 1024 * 1024) return toast.error("Image must be smaller than 5MB");
    if (hasApiConfig) {
      setUploadingImage(true);
      try {
        const url = await uploadImageFile(file);
        setPreview(url);
        toast.success("Photo uploaded");
      } catch (error) {
        toast.error(getErrorMessage(error, "Could not upload photo"));
      } finally {
        setUploadingImage(false);
      }
      return;
    }
    setPreview(URL.createObjectURL(file));
  };
  const submit = async (values) => {
    if (!lost && !id && !secretAnswer.trim()) return toast.error("Add the secret answer used for verification");
    const changes = { ...values, image: preview || undefined };
    if (secretAnswer.trim()) changes.secretAnswer = secretAnswer.trim();
    try {
      if (item && onUpdate) {
        await onUpdate(item.id, changes);
      } else {
        await onSubmit(changes);
      }
      navigate(`/app/${lost ? "lost-items" : "found-items"}`);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not save item"));
    }
  };
  if (loadingItem) return <EmptyState icon={Clock3} title="Loading item..." text="Fetching item details from the server." />;
  if (id && !item) return <EmptyState icon={Search} title="Item not found" text="This listing may have been removed or is no longer available." />;
  return <><PageTitle eyebrow={lost ? "HELP US BRING IT HOME" : "CAMPUS INVENTORY"} title={item ? "Edit item details" : lost ? "Report a lost item" : "Add a found item"} description={lost ? "The more details you share, the better chance we have of finding a match." : "Log the details so the right person can find their way back to it."} /><form className="item-form-layout" onSubmit={handleSubmit(submit)}><div className="form-column"><section className="panel form-panel"><div className="form-section-heading"><span className="form-step">01</span><div><h2>Tell us about the item</h2><p>A few details make a big difference.</p></div></div><div className="form-grid"><FormField label="Item name" required error={errors.name?.message} placeholder="e.g. Blue Hydro Flask" {...register("name")} /><FormField label="Category" required error={errors.category?.message} select options={categories} placeholder="Select a category" {...register("category")} /><FormField label="Brand" placeholder="e.g. Hydro Flask" {...register("brand")} /><FormField label="Colour" required error={errors.colour?.message} placeholder="e.g. Ocean blue" {...register("colour")} /><FormField label={lost ? "Location lost" : "Location found"} required error={errors.location?.message} placeholder="Where was it last seen?" icon={<MapPin size={15} />} {...register("location")} /><FormField label={lost ? "Date lost" : "Date found"} required error={errors.date?.message} type="date" {...register("date")} /><FormField label="Approximate time" type="time" {...register("time")} /><FormField label={lost ? "Contact information" : "Storage location"} required error={lost ? errors.contact?.message : errors.storage?.message} placeholder={lost ? "Email or phone number" : "e.g. Student Services, shelf A3"} {...register(lost ? "contact" : "storage")} /><div className="form-field full-span"><label>Description <span className="required">*</span></label><textarea rows="4" placeholder="Add any details that could help identify this item..." {...register("description")}></textarea>{errors.description && <small className="field-error">{errors.description.message}</small>}</div></div></section>
      {!lost && <section className="panel form-panel"><div className="form-section-heading"><span className="form-step">02</span><div><h2>Set up verification</h2><p>Only the real owner should know the answer.</p></div><span className="private-badge"><ShieldCheck size={14} /> Private</span></div><FormField label="Secret question" required error={errors.secretQuestion?.message} placeholder="e.g. What sticker is on the back?" {...register("secretQuestion")} /><div className="form-field"><label>Secret answer {!id && <span className="required">*</span>}</label><input value={secretAnswer} onChange={(e) => setSecretAnswer(e.target.value)} placeholder={id ? "Leave blank to keep existing answer" : "Enter the answer only the owner would know"} /><small>Never share this answer with claimants.</small></div></section>}
      {lost && <section className="panel form-panel"><div className="form-section-heading"><span className="form-step">02</span><div><h2>Where can we reach you?</h2><p>We’ll only share this if there’s a likely match.</p></div><span className="private-badge"><ShieldCheck size={14} /> Private</span></div><div className="contact-hint"><LockKeyhole size={17} /><span><b>Your contact info stays private</b><small>CampusFind never displays your email or phone publicly.</small></span></div></section>}</div>
      <aside className="form-aside"><section className="panel upload-panel"><div className="form-section-heading"><span className={`form-step ${lost ? "" : "step-two"}`}>03</span><div><h2>Add a photo</h2><p>Photos help items stand out.</p></div></div><label className={`upload-box ${preview ? "has-preview" : ""}`}>{preview ? <img src={preview} alt="Item preview" /> : <><span className="upload-icon"><ImagePlus size={21} /></span><b>{uploadingImage ? "Uploading photo..." : "Drop a photo here"}</b><span>or <u>browse files</u></span><small>PNG, JPG up to 5MB</small></>}<input type="file" accept="image/*" onChange={handleImage} disabled={uploadingImage} /></label>{preview && <button className="remove-photo" type="button" onClick={() => setPreview("")}><Trash2 size={14} /> Remove photo</button>}</section><div className="form-tip"><Sparkles size={17} /><div><b>Pro tip</b><p>Include a unique feature or small mark — it can make all the difference in a match.</p></div></div><div className="form-actions"><button type="button" className="btn btn-outline full-width" onClick={() => navigate(-1)}>Cancel</button><button type="submit" className="btn btn-primary full-width" disabled={isSubmitting || uploadingImage}>{item ? "Save changes" : lost ? "Submit lost report" : "Add found item"} <ArrowRight size={16} /></button><small><ShieldCheck size={13} /> Your information is safe with us</small></div></aside></form></>;
}

const FormField = forwardRef(function FormField({ label, required, error, select, options = [], placeholder, icon, ...props }, ref) {
  return <div className="form-field"><label>{label} {required && <span className="required">*</span>}</label><div className={`form-input-wrap ${error ? "input-error" : ""}`}>{icon}{select ? <><select defaultValue="" {...props} ref={ref}><option value="" disabled>{placeholder}</option>{options.map((option) => <option key={option}>{option}</option>)}</select><ChevronDown size={15} /></> : <input placeholder={placeholder} {...props} ref={ref} />}</div>{error && <small className="field-error">{error}</small>}</div>;
});

function Matches({ foundItems, onClaim }) {
  const candidates = foundItems.filter((item) => item.match > 0);
  return <><PageTitle eyebrow="WE DID A LITTLE DIGGING" title="Possible matches" description="These found items share details with the reports you’ve made." action={<div className="match-summary"><Sparkles size={17} /><span><b>{candidates.length} promising matches</b><small>Updated a few minutes ago</small></span></div>} /><div className="match-intro"><div className="match-intro-icon"><Sparkles size={18} /></div><span><b>Good news — there are a few possibilities.</b><small>We compare item descriptions, colours, categories, and locations to find the best fit.</small></span></div><div className="match-cards">{candidates.map((item) => <article className="match-card" key={item.id}><div className="match-card-image"><img src={item.image} alt={item.name} /><span className="match-score"><Sparkles size={13} /> {item.match}% match</span><button className="heart-action" onClick={() => toast.success("Saved to your favorites")} aria-label="Save item"><Heart size={17} /></button></div><div className="match-card-body"><div className="match-card-head"><span className="category-tag">{item.category}</span><span className="status-pill available">Likely match</span></div><h3>{item.name}</h3><p>{item.description}</p><div className="match-meta"><span><MapPin size={14} />{item.location}</span><span><CalendarDays size={14} />{new Date(`${item.date}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span></div><div className="match-progress"><span>Match confidence</span><div><i style={{ width: `${item.match}%` }}></i></div><b>{item.match}%</b></div><div className="match-card-actions"><Link to={`/app/item/${item.id}`} className="btn btn-outline">View details</Link><button className="btn btn-primary" onClick={() => onClaim(item)}>This might be mine <ArrowRight size={15} /></button></div></div></article>)}</div>{candidates.length === 0 && <EmptyState icon={Sparkles} title="No new matches just yet" text="We’ll keep looking and let you know when something turns up." />}<div className="match-help"><CircleHelp size={17} /><span><b>Not seeing what you’re looking for?</b> Add more details to your lost item report to improve your matches.</span><Link to="/app/lost-items">Update reports <ArrowRight size={14} /></Link></div></>;
}

function Claims({ claims }) {
  return <><PageTitle eyebrow="YOUR CLAIMS" title="My claims" description="Track the items you’ve asked to claim and see what happens next." /><div className="claim-stats"><div><span className="claim-stat-icon amber"><Clock3 size={17} /></span><b>{claims.filter((c) => c.status === "Pending").length}</b><small>Pending</small></div><div><span className="claim-stat-icon green"><CheckCircle2 size={17} /></span><b>{claims.filter((c) => c.status === "Approved").length}</b><small>Approved</small></div><div><span className="claim-stat-icon blue"><Package size={17} /></span><b>{claims.filter((c) => c.status === "Completed").length}</b><small>Completed</small></div></div><section className="panel claims-panel"><div className="panel-heading"><div><h2>All claims</h2><p>Your claim history and verification status.</p></div><span className="subtle-count">{claims.length} total</span></div>{claims.map((claim) => <div className="claim-card-row" key={claim.id}><img src={claim.image} alt="" /><div className="claim-card-info"><b>{claim.item}</b><small>Claim {claim.id} · Submitted {claim.submitted}</small></div><div className="verification-col"><span className={`status-pill ${claim.status.toLowerCase()}`}>{claim.status}</span><small><ShieldCheck size={12} /> {claim.verification}</small></div><Link className="icon-outline" to={`/app/item/${claim.itemId}`}><ArrowRight size={15} /></Link></div>)}{claims.length === 0 && <EmptyState icon={ClipboardCheck} title="No claims yet" text="When you request an item, you can follow its status here." />}</section><div className="info-note"><ShieldCheck size={17} /><span><b>Every claim is verified.</b> Campus staff may ask questions only the item’s owner can answer.</span></div></>;
}

function ManageClaims({ claims, onUpdateClaim }) {
  const [selected, setSelected] = useState(null);
  const update = async (claim, status) => {
    await onUpdateClaim(claim, status);
    setSelected(null);
  };
  return <><PageTitle eyebrow="STAFF WORKSPACE" title="Manage claims" description="Review claimant details, verify ownership, and update claim status." /><div className="manage-banner"><span><ClipboardCheck size={18} /></span><div><b>{claims.filter((c) => c.status === "Pending").length} claims need your attention</b><small>Take a moment to check each claim carefully before making a decision.</small></div></div><section className="panel claims-panel"><div className="panel-heading"><div><h2>Incoming claims</h2><p>Review and update claim requests from students.</p></div><span className="subtle-count">{claims.length} claims</span></div>{claims.map((claim) => <div className="manage-claim-row" key={claim.id}><img src={claim.image} alt="" /><div className="claim-card-info"><b>{claim.item}</b><small>{claim.id} · Submitted {claim.submitted}</small></div><span className={`status-pill ${claim.status.toLowerCase()}`}>{claim.status}</span><div className="manage-claim-actions"><button className="btn btn-outline btn-sm" onClick={() => setSelected(claim)}><Eye size={14} /> Review</button>{claim.status === "Pending" && <><button className="icon-approve" onClick={() => update(claim, "Approved")} aria-label="Approve claim"><Check size={15} /></button><button className="icon-reject" onClick={() => update(claim, "Rejected")} aria-label="Reject claim"><X size={15} /></button></>}{claim.status === "Approved" && <button className="btn btn-outline btn-sm" onClick={() => update(claim, "Completed")}><CheckCheck size={14} /> Mark returned</button>}</div></div>)}{claims.length === 0 && <EmptyState icon={Inbox} title="No incoming claims" text="New requests from students will appear here." />}</section>
    {selected && <div className="modal-backdrop" onClick={() => setSelected(null)}><div className="review-modal" onClick={(e) => e.stopPropagation()}><button className="modal-close" onClick={() => setSelected(null)}><X size={18} /></button><span className="eyebrow">CLAIM REVIEW · {selected.id}</span><h2>{selected.item}</h2><p>Review the claim and verify item ownership with the student.</p><div className="verification-box"><ShieldCheck size={18} /><div><b>Secret question</b><small>{selected.secretQuestion || "Ask the claimant to describe a unique feature not visible in the listing."}</small></div></div><div className="claim-review-meta"><div><small>STUDENT</small><b>{selected.claimantName || "Jordan Lee"}{selected.claimantEmail ? ` · ${selected.claimantEmail}` : ""}</b></div><div><small>CLAIM SUBMITTED</small><b>{selected.submitted}</b></div><div><small>ITEM</small><b>{selected.item} · {selected.itemId}</b></div></div><div className="review-actions"><button className="btn btn-outline" onClick={() => update(selected, "Rejected")}><X size={15} /> Reject claim</button><button className="btn btn-primary" onClick={() => update(selected, "Approved")}><Check size={15} /> Approve claim</button></div></div></div>}
  </>;
}

function ItemDetails({ items, onClaim }) {
  const { id } = useParams();
  const cachedItem = items.find((entry) => entry.id === id);
  const [fetchedItem, setFetchedItem] = useState(null);
  const [loading, setLoading] = useState(Boolean(!cachedItem && hasApiConfig));
  useEffect(() => {
    if (cachedItem || !hasApiConfig) return undefined;
    let active = true;
    setLoading(true);
    fetchItemById(id)
      .then((entry) => { if (active) setFetchedItem(entry); })
      .catch(() => { if (active) setFetchedItem(null); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, cachedItem]);
  const item = cachedItem || fetchedItem;
  if (loading) return <EmptyState icon={Clock3} title="Loading item..." text="Fetching item details from the server." />;
  if (!item) return <EmptyState icon={Search} title="Item not found" text="This listing may have been removed or is no longer available." />;
  const found = item.kind ? item.kind === "found" : item.id.startsWith("F-");
  return <><Link className="back-link details-back" to={found ? "/app/matches" : "/app/lost-items"}><ArrowLeft size={15} /> Back to {found ? "matches" : "items"}</Link><div className="details-layout"><div className="details-image"><img src={item.image} alt={item.name} /><span className={`status-pill ${item.status.toLowerCase().replace(" ", "-")}`}>{item.status}</span></div><div className="details-content"><span className="eyebrow">{found ? "FOUND ITEM" : "LOST ITEM"} · {item.id}</span><h1>{item.name}</h1><p className="details-description">{item.description}</p><div className="details-facts"><div><MapPin size={17} /><span><small>{found ? "FOUND AT" : "LAST SEEN AT"}</small><b>{item.location}</b></span></div><div><CalendarDays size={17} /><span><small>{found ? "DATE FOUND" : "DATE LOST"}</small><b>{new Date(`${item.date}T12:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</b></span></div><div><Package size={17} /><span><small>CATEGORY</small><b>{item.category}</b></span></div><div><Circle size={17} /><span><small>COLOUR / BRAND</small><b>{item.colour} · {item.brand || "Not specified"}</b></span></div></div>{found && item.match > 0 && <div className="details-match"><span className="match-score"><Sparkles size={13} /> {item.match}% match</span><div><b>Looks like a strong match</b><small>Based on your item description, colour, and location.</small></div></div>}{found ? <button className="btn btn-primary" onClick={() => onClaim(item)}><HandHelping size={16} /> Submit a claim <ArrowRight size={15} /></button> : <Link to={`/app/lost-items/${item.id}/edit`} className="btn btn-outline"><Pencil size={15} /> Edit report</Link>}<div className="details-safety"><ShieldCheck size={17} /><span><b>Stay safe</b><small>Campus staff help coordinate every return. Never share sensitive information publicly.</small></span></div></div></div></>;
}

function Notifications({ items, onMarkRead, onMarkAll }) {
  return <><PageTitle eyebrow="YOUR ACTIVITY" title="Notifications" description="A little update whenever something changes." action={<button className="btn btn-outline" onClick={onMarkAll}><CheckCheck size={16} /> Mark all as read</button>} /><div className="notifications-layout"><section className="panel notifications-list"><div className="panel-heading"><div><h2>All updates</h2><p>Here’s what’s new in your CampusFind workspace.</p></div><span className="subtle-count">{items.filter((n) => n.unread).length} unread</span></div>{items.map((item) => <article className={`notification-full-row ${item.unread ? "is-unread" : ""}`} key={item.id}><div className={`notification-icon ${item.icon}`}><Bell size={17} /></div><div className="notification-full-content"><b>{item.title}</b><p>{item.body}</p><small><Clock3 size={12} /> {item.time}</small></div>{item.unread && <button className="mark-read" onClick={() => onMarkRead(item.id)} title="Mark as read"><Check size={15} /></button>}</article>)}{items.length === 0 && <EmptyState icon={Bell} title="You’re all caught up" text="We’ll let you know when there’s something new." />}</section><aside className="panel notification-tip"><span className="tip-icon"><Bell size={18} /></span><h3>Stay in the loop</h3><p>Match alerts and claim updates help you reunite with your belongings faster.</p><div className="notification-pref"><span><Mail size={15} /> Email notifications</span><span className="toggle-on"><i></i></span></div><div className="notification-pref"><span><Bell size={15} /> In-app notifications</span><span className="toggle-on"><i></i></span></div><Link to="/app/profile" className="text-link">Manage preferences <ArrowRight size={14} /></Link></aside></div></>;
}

function Profile({ user, onSaveProfile }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone || "");
  const [avatar, setAvatar] = useState(user.avatar || "");
  const save = async (event) => {
    event.preventDefault();
    if (!name.trim()) return toast.error("Name cannot be empty");
    try {
      await onSaveProfile({ name: name.trim(), phone });
      setEditing(false);
      toast.success("Profile updated");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not update profile"));
    }
  };
  const uploadAvatar = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Choose an image file");
    if (file.size > 2 * 1024 * 1024) return toast.error("Profile photo must be smaller than 2MB");
    if (hasApiConfig) {
      try {
        const url = await uploadImageFile(file);
        setAvatar(url);
        await onSaveProfile({ avatar: url });
        toast.success("Profile photo updated");
      } catch (error) {
        toast.error(getErrorMessage(error, "Could not update profile photo"));
      }
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== "string") return toast.error("Could not read this image");
      setAvatar(reader.result);
      await onSaveProfile({ avatar: reader.result });
      toast.success("Profile photo updated");
    };
    reader.onerror = () => toast.error("Could not read this image");
    reader.readAsDataURL(file);
  };
  return <><PageTitle eyebrow="ACCOUNT SETTINGS" title="My profile" description="Manage your personal information and account preferences." /><div className="profile-layout"><div className="profile-main"><section className="panel profile-card"><div className="profile-cover"></div><div className="profile-avatar-large"><Avatar user={{ ...user, avatar }} className="avatar-image-fill" /><label className="avatar-upload-btn" title="Upload profile photo"><Upload size={12} /><input type="file" accept="image/*" onChange={uploadAvatar} /></label></div><div className="profile-card-body"><div className="profile-heading"><div><h2>{user.name}</h2><span className="profile-role"><BadgeCheck size={13} /> {user.role === "staff" ? "Campus staff" : "Student account"}</span></div><button className="btn btn-outline btn-sm" onClick={() => setEditing(!editing)}><Pencil size={14} /> {editing ? "Cancel" : "Edit profile"}</button></div>{editing ? <form onSubmit={save} className="profile-edit-form"><FormField label="Full name" value={name} onChange={(e) => setName(e.target.value)} /><FormField label="Phone number" value={phone} onChange={(e) => setPhone(e.target.value)} /><button className="btn btn-primary" type="submit"><Check size={15} /> Save changes</button></form> : <div className="profile-details"><div><Mail size={16} /><span><small>EMAIL ADDRESS</small><b>{user.email}</b></span></div><div><Smartphone size={16} /><span><small>PHONE NUMBER</small><b>{user.phone || "Not added yet"}</b></span></div><div><BookOpen size={16} /><span><small>CAMPUS</small><b>Northwood University</b></span></div><div><CalendarDays size={16} /><span><small>MEMBER SINCE</small><b>September 2025</b></span></div></div>}</div></section><section className="panel profile-security"><div className="panel-heading"><div><h2>Security</h2><p>Keep your account protected.</p></div></div><div className="security-row"><div className="security-icon"><KeyRound size={17} /></div><div><b>Password</b><small>Last updated more than 90 days ago</small></div><Link className="btn btn-outline btn-sm" to="/forgot-password">Change password <ArrowRight size={14} /></Link></div><div className="security-row"><div className="security-icon green"><ShieldCheck size={17} /></div><div><b>Account verification</b><small>Your campus email is verified</small></div><span className="verified-label"><CheckCircle2 size={14} /> Verified</span></div></section></div><aside className="profile-aside"><div className="panel profile-progress"><span className="progress-icon"><Sparkles size={17} /></span><h3>Your profile is looking good</h3><p>A complete profile helps campus staff get in touch when they find a match.</p><div className="progress-line"><i></i></div><small>Profile complete <b>80%</b></small><Link to="/app/lost-items" className="text-link">View your reports <ArrowRight size={14} /></Link></div><div className="panel privacy-card"><ShieldCheck size={19} /><h3>Your privacy matters</h3><p>Your contact information is never shown publicly. You’re always in control of what you share.</p><a href="mailto:privacy@campusfind.edu">Privacy at CampusFind <ArrowRight size={13} /></a></div></aside></div></>;
}

function EmptyState({ icon: Icon = Inbox, title, text, action }) {
  return <div className="empty-state"><span><Icon size={23} /></span><h3>{title}</h3><p>{text}</p>{action}</div>;
}

export default App;
