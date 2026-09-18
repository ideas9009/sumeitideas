import { useState } from 'react';
import { Outlet, Link, NavLink, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, ChevronDown } from 'lucide-react';

function PortfolioNav() {
  const reduceMotion = useReducedMotion();
  const [expanded, setExpanded] = useState(false);
  const transition = reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 300, damping: 28, mass: 0.8 };
  return (
    <div className="portfolio-nav-position">
      <motion.nav className="portfolio-pill bento-glass-panel" aria-label="Main navigation"
        initial={false} animate={{ width: expanded ? 340 : 204, borderRadius: expanded ? 24 : 28 }} transition={transition}
        onHoverStart={() => setExpanded(true)}
        onPointerLeave={event => {
          if (!event.currentTarget.contains(document.activeElement)) setExpanded(false);
        }}
        onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) setExpanded(false);
        }}
        onKeyDown={event => {
          if (event.key === 'Escape') {
            event.currentTarget.querySelector('button')?.focus();
            setExpanded(false);
          }
        }}>
        <div className="portfolio-nav-row">
          <Link to="/" className="portfolio-brand">sumeitideas</Link>
          <button type="button" className="portfolio-menu-toggle"
            aria-label={expanded ? 'Collapse featured project' : 'Show featured project'}
            aria-expanded={expanded} aria-controls="portfolio-nav-extra"
            onClick={() => setExpanded(value => !value)}>
            <motion.span animate={{ rotate: expanded ? 180 : 0 }} transition={transition}>
              <ChevronDown size={18} aria-hidden="true" />
            </motion.span>
          </button>
        </div>
        <motion.div id="portfolio-nav-extra" inert={!expanded} aria-hidden={!expanded}
          initial={false} animate={{ height: expanded ? 'auto' : 0, opacity: expanded ? 1 : 0 }}
          transition={transition} style={{ overflow: 'hidden' }}>
          <div className="portfolio-nav-extra">
            <div className="portfolio-expanded-links">
              <NavLink to="/" end className="portfolio-nav-link">Home</NavLink>
              <NavLink to="/about" className="portfolio-nav-link">About</NavLink>
            </div>
            <p className="portfolio-feature-label">Featured App</p>
            <Link to="/apps/boomerang" className="portfolio-feature-link">
              <img src="/Boomerang_Logo.png" alt="" />
              <span><strong>Boomerang</strong><small>Explore the project</small></span>
              <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </motion.div>
      </motion.nav>
    </div>
  );
}

export default function Layout() {
  const { pathname } = useLocation();
  return (
    <div className="portfolio-shell">
      <div className="portfolio-backdrop" aria-hidden="true" />
      <PortfolioNav key={pathname} />
      <main className="portfolio-main"><Outlet /></main>
      <footer className="portfolio-footer">sumeitideas · Built with curiosity.</footer>
    </div>
  );
}
