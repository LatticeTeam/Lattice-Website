import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Footer } from "./components/Footer.jsx";
import { JavadocPage } from "./pages/JavadocPage.jsx";
import { Header } from "./components/Header.jsx";
import { SearchDialog } from "./components/SearchDialog.jsx";
import { useColorScheme } from "./hooks/useColorScheme.js";
import { DownloadsPage } from "./pages/DownloadsPage.jsx";
import { NotFoundPage } from "./pages/NotFoundPage.jsx";
import { DocsPage } from "./pages/DocsPage.jsx";
import { HomePage } from "./pages/HomePage.jsx";
import { ModulesPage } from "./pages/ModulesPage.jsx";
import { ShowcasePage } from "./pages/ShowcasePage.jsx";

export function App() {
  const location = useLocation();
  const isEn = location.pathname === "/en" || location.pathname.startsWith("/en/");
  const lang = isEn ? "en" : "zh";
  const colorScheme = useColorScheme();
  const [searchOpen, setSearchOpen] = useState(false);

  // Sync document lang attribute cleanly
  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  }, [lang]);

  // Scroll to top on clean page transitions (preserving #hash scrolls)
  useEffect(() => {
    if (!location.hash) {
      window.scrollTo(0, 0);
    } else {
      const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      target?.scrollIntoView();
    }
  }, [location.pathname, location.hash]);

  // Back-to-top sentinel fallback when container-type: scroll-state is unsupported
  useEffect(() => {
    if (CSS.supports("container-type", "scroll-state") || !("IntersectionObserver" in window)) return;
    const sentinel = document.createElement("div");
    sentinel.setAttribute("aria-hidden", "true");
    sentinel.style.cssText = "position:absolute;top:0;left:0;width:1px;height:280px;pointer-events:none;visibility:hidden;";
    document.body.prepend(sentinel);
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        document.documentElement.classList.toggle("scrolled", !entry.isIntersecting);
      }
    });
    observer.observe(sentinel);
    return () => {
      observer.disconnect();
      sentinel.remove();
    };
  }, []);

  // Global search keyboard shortcut (Cmd/Ctrl + K or '/')
  useEffect(() => {
    const onKeyDown = (event) => {
      const tag = event.target?.tagName;
      const inField = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || event.target?.isContentEditable;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      } else if (!inField && event.key === "/" && !searchOpen) {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [searchOpen]);

  return (
    <div className="site-layout">
      <a href="#main-content" className="skip-link visually-hidden">
        {lang === "zh" ? "跳到主要内容" : "Skip to main content"}
      </a>

      <Header lang={lang} colorScheme={colorScheme} onOpenSearch={() => setSearchOpen(true)} />

      <main id="main-content" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<HomePage lang="zh" />} />
          <Route path="/index.html" element={<Navigate to="/" replace />} />
          <Route path="/downloads" element={<DownloadsPage lang="zh" />} />
          <Route path="/modules" element={<ModulesPage lang="zh" />} />
          <Route path="/showcase" element={<ShowcasePage lang="zh" />} />
          <Route path="/docs" element={<Navigate to="/docs/README" replace />} />
          <Route path="/docs/reference/README" element={<JavadocPage lang="zh" />} />
          <Route path="/docs/*" element={<DocsPage lang="zh" resolvedDark={colorScheme.resolvedDark} />} />

          <Route path="/en" element={<HomePage lang="en" />} />
          <Route path="/en/index.html" element={<Navigate to="/en" replace />} />
          <Route path="/en/downloads" element={<DownloadsPage lang="en" />} />
          <Route path="/en/modules" element={<ModulesPage lang="en" />} />
          <Route path="/en/showcase" element={<ShowcasePage lang="en" />} />
          <Route path="/en/docs" element={<Navigate to="/en/docs/README" replace />} />
          <Route path="/en/docs/reference/README" element={<JavadocPage lang="en" />} />
          <Route path="/en/docs/*" element={<DocsPage lang="en" resolvedDark={colorScheme.resolvedDark} />} />

          <Route path="*" element={<NotFoundPage lang={lang} />} />
        </Routes>
      </main>

      <SearchDialog lang={lang} isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
      <Footer lang={lang} />
    </div>
  );
}
