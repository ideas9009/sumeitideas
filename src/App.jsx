import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Overture from './pages/Overture';
import About from './pages/About';
import AppDetail from './pages/AppDetail';
import TheRecordsProject from './pages/TheRecordsProject';
import TRPLayout from './pages/the-records-project/TRPLayout';
import TRPDashboard from './pages/the-records-project/TRPDashboard';
import BoomerangHome from './pages/boomerang/BoomerangHome';
import './App.css'; // Optional: if you have extra styles

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);

    const llmsPath = pathname === '/apps/boomerang' || pathname.startsWith('/apps/boomerang/')
      ? '/apps/boomerang/llms.txt'
      : '/llms.txt';
    let llmsLink = document.querySelector('link[data-route-meta="llms"]');
    if (!llmsLink) {
      llmsLink = document.createElement('link');
      llmsLink.rel = 'describedby';
      llmsLink.dataset.routeMeta = 'llms';
      document.head.appendChild(llmsLink);
    }
    llmsLink.href = llmsPath;
    // Keep prerendered product metadata from leaking into other client routes.
    const isBoomerang = llmsPath === '/apps/boomerang/llms.txt';
    const title = isBoomerang ? 'Boomerang — Local-first file sharing' : 'sumeitideas';
    const description = isBoomerang
      ? 'Boomerang v0.1.0 Alpha is available for Windows 10+ and macOS 10.13+. Android 8+ is coming to Google Play. Explore local-first sharing and trusted-device pairing.'
      : 'Portfolio of sumeitideas. Cross-platform tools that keep old hardware useful.';
    for (const [attribute, key, value] of [
      ['name', 'description', description],
      ['property', 'og:title', title],
      ['property', 'og:description', description],
      ['property', 'og:url', isBoomerang ? 'https://sumeitideas.com/apps/boomerang/' : 'https://sumeitideas.com' + pathname],
      ['property', 'og:image', 'https://sumeitideas.com/' + (isBoomerang ? 'Boomerang_Logo.png' : 'sumeitideas-logo.png')],
    ]) {
      let meta = document.head.querySelector('meta[' + attribute + '="' + key + '"]');
      if (!meta) { meta = document.createElement('meta'); meta.setAttribute(attribute, key); document.head.appendChild(meta); }
      meta.content = value;
    }
    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.appendChild(canonical); }
    canonical.href = isBoomerang ? 'https://sumeitideas.com/apps/boomerang/' : 'https://sumeitideas.com' + pathname;
  }, [pathname]);

  return null;
}

function App() {
  return (
    <Router>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/apps/:appId" element={<AppDetail />} />
          <Route path="*" element={
            <div className="container" style={{ textAlign: 'center', padding: '100px 0' }}>
              <h2>Page Not Found</h2>
            </div>
          } />
        </Route>
        
        {/* Standalone Full-Screen Routes */}
        <Route path="/apps/overture" element={<Overture />} />
        <Route path="/apps/boomerang" element={<BoomerangHome />} />
        <Route path="/apps/the-records-project" element={<TheRecordsProject />} />
        <Route element={<TRPLayout />}>
          <Route path="/apps/the-records-project/dashboard" element={<TRPDashboard />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
