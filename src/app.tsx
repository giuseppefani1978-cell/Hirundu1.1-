// src/app.tsx
import { copy } from "./ui/copy.js";
import React, { lazy, Suspense, useEffect, useState } from "react";
import { HashRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { initializeDurableProgress, syncDurableProgress } from "./progressStorage.js";
import { applyComfort } from "./features/comfort/preferences.js";
import StartupIntro from "./routes/StartupIntro";

// ---- Lazy load pages (code-splitting)
const QrHub = lazy(() => import("./features/qr/routes/QrHub"));
const PoiMarket = lazy(() => import("./features/qr/routes/PoiMarket"));
const RealMap = lazy(() => import("./features/qr/routes/RealMap"));
const AppLayout = lazy(() => import("./ui/AppLayout"));
const StartPage = lazy(() => import("./routes/StartPage"));
const JourneyPage = lazy(() => import("./routes/JourneyPage"));
const DiscoveryPreview = lazy(() => import("./routes/DiscoveryPreview"));
const CardTradePage = lazy(() => import("./routes/CardTradePage"));
const LegacyLevelPage = lazy(() => import("./routes/LegacyLevelPage"));
const BonusHubPage = lazy(() => import("./routes/BonusHubPage"));
const RegionLevelPage = lazy(() => import("./levels/RegionLevelPage"));
const RegionDiscoveries = lazy(() => import("./levels/RegionDiscoveries"));
const SettingsPage = lazy(() => import("./routes/SettingsPage"));
const GameGuidePage = lazy(() => import("./routes/GameGuidePage"));

type AppErrorBoundaryProps = { children: React.ReactNode };
type AppErrorBoundaryState = { failed: boolean };

class AppErrorBoundary extends React.Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error("HIRUNDU application recovery", error);
    syncDurableProgress();
  }

  private retry = () => {
    syncDurableProgress();
    const url = new URL(window.location.href);
    url.searchParams.set("fresh", Date.now().toString());
    window.location.replace(url.toString());
  };

  render() {
    if (!this.state.failed) return this.props.children;
    const offline = typeof navigator !== "undefined" && navigator.onLine === false;
    return (
      <main style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: 24,
        fontFamily: "system-ui, sans-serif",
        textAlign: "center",
      }}>
        <section style={{ maxWidth: 520 }}>
          <h1>HIRUNDU</h1>
          <p>{copy.reloadRequired}</p>
          {offline ? <p>{copy.offlineNotGuaranteed}</p> : null}
          <p>{copy.localSaveSafe}</p>
          <button type="button" className="app-button app-button--dark" onClick={this.retry}>
            {copy.retry}
          </button>
        </section>
      </main>
    );
  }
}

// ---- Small helper: scroll to top on route change
function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!pathname.startsWith("/level/")) document.getElementById("__score_live")?.remove();
    // If there is an anchor, let the browser handle it
    if (hash) return;
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname, hash]);
  return null;
}

// ---- Fallback UI while lazy chunks load
function Loading() {
  return <div className="game-loading" role="status">{copy.loading}</div>;
}

// The standalone flights navigate back to the app to start their battle.
// This is the same run, so don't replay the launch cinematic in the middle.
function returningFromFlight(): boolean {
  if (typeof window === "undefined") return false;
  const [route, query] = window.location.hash.split("?");
  const params = new URLSearchParams(query);
  if (params.get("from") !== "flight" || params.get("test") !== "battle") return false;
  try {
    const handoff = JSON.parse(localStorage.getItem("hirundu_flight_handoff_v1") || "null");
    const age = Date.now() - Number(handoff?.createdAt);
    return [4,6,8].includes(handoff?.level) && route === "#/level/" + handoff.level &&
      age >= 0 && age < 600000;
  } catch { return false; }
}

export default function App() {
  const [, setLanguageRevision] = useState(0);
  // The opening cinematic is part of each fresh app launch.
  // Do not suppress it with sessionStorage: reopening the PWA should start with the intro.
  const [introComplete, setIntroComplete] = useState(false);

  // Direct links into the travel journal or a timed exchange open immediately.
  const [journalLink] = useState(() => typeof window!=='undefined' &&
    /^#\/(?:passport|poi|card-trade)(?:[/?]|$)/.test(window.location.hash));
  const [flightReturn] = useState(returningFromFlight);
  useEffect(() => {
    if (!flightReturn && window.location.hash.split("?")[0].length <= 2) {
      void import("./routes/StartPage").catch(() => undefined);
    }
  }, [flightReturn]);

  const completeIntro = () => {
    setIntroComplete(true);
  };

  useEffect(() => {
    initializeDurableProgress();
    applyComfort();
    const sync = () => { syncDurableProgress(); };
    const refreshLanguage = () => setLanguageRevision((value) => value + 1);
    window.addEventListener("pagehide", sync);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("hirundu:language", refreshLanguage);
    return () => {
      window.removeEventListener("pagehide", sync);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("hirundu:language", refreshLanguage);
    };
  }, []);

  return (
    <AppErrorBoundary>
      {!introComplete && !flightReturn && !journalLink ? (
        <StartupIntro onComplete={completeIntro} />
      ) : (
      <HashRouter /* hash routing = compatible GitHub Pages */>
        <ScrollToTop />
        <Suspense fallback={<Loading />}>
          <Routes>
          {/* Accueil */}
          <Route path="/" element={<StartPage />} />
          <Route path="/journey" element={<JourneyPage />} />
          <Route path="/discovery-preview" element={<DiscoveryPreview />} />
          <Route path="/trade-preview" element={<Navigate to="/card-trade" replace />} />
          <Route path="/card-trade" element={<CardTradePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/guide" element={<GameGuidePage />} />

          {/* Lancement d’un niveau “legacy” via paramètre */}
          <Route path="/level/:levelId" element={<LegacyLevelPage />} />
          <Route path="/region/:levelId" element={<RegionLevelPage />} />
          <Route path="/region/:levelId/discoveries" element={<RegionDiscoveries />} />

          {/* Hub bonus + variante avec :bonusId */}
          <Route path="/bonus" element={<BonusHubPage />} />
          <Route path="/bonus/:bonusId" element={<BonusHubPage />} />

          <Route path="/passport" element={<RealMap passportOnly />} />
          <Route path="/passport/:id" element={<RealMap passportOnly />} />

          {/* Zone QR/POI sous layout commun */}
          <Route element={<AppLayout />}>
            <Route path="/qr" element={<QrHub />} />
            <Route path="/poi/:id/market" element={<PoiMarket />} />
            <Route path="/poi/:id/realmap" element={<RealMap />} />
          </Route>

          {/* Catch-all → retour accueil */}
          <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </HashRouter>
      )}
    </AppErrorBoundary>
  );
}
