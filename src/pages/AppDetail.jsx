import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Download, ShieldCheck, Wifi, Link2, UploadCloud, Share2 } from 'lucide-react';
import { motion } from 'framer-motion';
import useRouteMeta from '../hooks/useRouteMeta';

export default function AppDetail() {
  useRouteMeta('Apps — sumeitideas', 'sumeitideas');
  const { appId } = useParams();

  // Fallback for other apps
  const appName = appId.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-gradient)' }}>
      {/* Generic Titlebar for other apps */}
      <div style={{
        height: '64px',
        background: 'rgba(0,0,0,0.3)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        display: 'flex',
        alignItems: 'center',
        padding: '0 24px',
        position: 'sticky',
        top: 0,
        zIndex: 100
      }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#fff', textDecoration: 'none', fontWeight: 500 }}>
          <ArrowLeft size={18} /> Back to Hub
        </Link>
        <div style={{ flexGrow: 1, textAlign: 'center', fontWeight: 700, fontSize: '1.25rem' }}>
          {appName}
        </div>
        <div style={{ width: '100px' }}></div>
      </div>

      <div className="container" style={{ paddingTop: '60px' }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ textAlign: 'center', padding: '60px 0' }}
        >
          <h1 style={{ fontSize: '3rem', marginBottom: '20px' }}>{appName}</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.25rem', maxWidth: '600px', margin: '0 auto 40px' }}>
            This application is currently under development. Check back later for updates.
          </p>
          <Link to="/" className="btn btn-primary" style={{ textDecoration: 'none' }}>
            Return to Hub
          </Link>
        </motion.div>
      </div>
    </div>
  );
}
