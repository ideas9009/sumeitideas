import { useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

export default function Layout() {
  const location = useLocation();
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div className="page-wrapper">
      <div className="bg-glow"></div>
      
      <div className="navbar-wrapper" style={{ pointerEvents: 'none' }}>
        <motion.nav 
          style={{ 
            pointerEvents: 'auto', 
            overflow: 'hidden',
            background: 'rgba(0, 0, 0, 0.4)',
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
            display: 'flex',
            flexDirection: 'column'
          }}
          onHoverStart={() => setIsHovered(true)}
          onHoverEnd={() => setIsHovered(false)}
          initial={false}
          animate={{
            width: isHovered ? 340 : 160,
            height: isHovered ? 260 : 56,
            borderRadius: isHovered ? 24 : 28
          }}
          transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
        >
          {/* Always visible header */}
          <div style={{ display: 'flex', alignItems: 'center', height: '56px', minHeight: '56px', padding: '0 24px', width: '100%', justifyContent: 'center' }}>
            <Link to="/" className="logo" style={{ margin: 0 }}>
              <span style={{ fontFamily: "'Inter Tight', sans-serif", fontWeight: 700, fontSize: '1.2rem', letterSpacing: '-0.02em' }}>sumeitideas</span>
            </Link>
          </div>
          
          {/* Expanded Content */}
          <AnimatePresence>
            {isHovered && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.1 } }}
                transition={{ delay: 0.05 }}
                style={{ padding: '0 24px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}
              >
                <div style={{ display: 'flex', gap: '24px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px', justifyContent: 'center' }}>
                  <Link to="/" className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}>Home</Link>
                  <Link to="/about" className={`nav-link ${location.pathname === '/about' ? 'active' : ''}`}>About</Link>
                </div>
                <div>
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', marginLeft: '4px' }}>Featured App</span>
                  <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                    <Link to="/apps/boomerang" style={{ 
                      display: 'flex', alignItems: 'center', gap: '16px', marginTop: '12px', textDecoration: 'none', color: 'var(--text-primary)',
                      background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '16px', padding: '16px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                    }}>
                      <img src="/Boomerang_Logo.png" alt="Boomerang" style={{ height: '40px', width: '40px', objectFit: 'contain', filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.4))', flexShrink: 0 }} />
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontFamily: "'Unbounded', sans-serif", fontWeight: 600, fontSize: '1.05rem', marginBottom: '2px' }}>Boomerang</span>
                        <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', lineHeight: 1.3 }}>Lightning fast zero-config transfers.</span>
                      </div>
                    </Link>
                  </motion.div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.nav>
      </div>

      <main className="main-content">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.3 }}
        >
          <Outlet />
        </motion.div>
      </main>

      <footer className="footer">
        <div className="container flex-between">
          <div></div>
        </div>
      </footer>
    </div>
  );
}
