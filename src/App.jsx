import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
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
