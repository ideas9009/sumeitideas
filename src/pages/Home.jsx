import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUpRight, Wallet, Sparkles, UserRound, Waypoints } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import useRouteMeta from '../hooks/useRouteMeta';

// Skip repeat entrances during client-side navigation.
let featuredWorkSeen = false;

export default function Home() {
  useRouteMeta('sumeitideas', 'sumeitideas');
  const reduceMotion = useReducedMotion();
  const investmentsDialog = useRef(null);
  const skipEntrance = reduceMotion || featuredWorkSeen;
  const itemVariants = {
    hidden: { opacity: 0, scale: 0.8, y: 20, filter: 'blur(10px)' },
    visible: {
      opacity: 1, scale: 1, y: 0, filter: 'blur(0px)',
      transition: reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 300, damping: 24, mass: 0.8 },
    },
  };
  const gridVariants = { hidden: {}, visible: { transition: { staggerChildren: skipEntrance ? 0 : 0.1 } } };
  return (
    <div className="portfolio-container">
      <aside className="portfolio-announcement" aria-label="Boomerang release announcement">
        <span className="portfolio-announcement-dot" aria-hidden="true" />
        <p>Boomerang Alpha v0.1.0 is released.</p>
        <Link to="/apps/boomerang" className="portfolio-announcement-link">
          Check it out <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </aside>
      <section className="portfolio-hero">
        <h1>Hi, I'm sumeitideas.<br />I build <span>impactful</span><br />applications.</h1>
        <p>Building software that doesn't care if your hardware is ancient or futuristic.</p>
        <a href="#work" className="portfolio-work-link" onClick={event => {
          const section = document.getElementById('work');
          if (!section) return;
          event.preventDefault();
          section.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
          section.focus({ preventScroll: true });
        }}>Explore my work <ArrowDown size={18} aria-hidden="true" /></a>
      </section>
      <section id="work" className="portfolio-work" aria-labelledby="featured-heading" tabIndex={-1}>
        <div className="portfolio-section-heading">
          <h2 id="featured-heading">Featured Work</h2>
          <p>What I'm building, and what drives it.</p>
        </div>
        <motion.div className="portfolio-bento-grid" variants={gridVariants}
          initial={skipEntrance ? false : 'hidden'} whileInView="visible"
          viewport={{ once: true, amount: 0.1 }} onViewportEnter={() => { featuredWorkSeen = true; }}>
          <motion.article className="bento-card bento-spotlight bento-glass-panel" variants={itemVariants}>
            <div className="bento-card-top">
              <img src="/Boomerang_Logo.png" alt="" className="bento-logo" />
              <span className="bento-eyebrow">Featured project</span>
            </div>
            <div><h3>Boomerang</h3><p>Making devices work together across ecosystem boundaries. Explore the app, its approach to interoperability, and the thinking behind it.</p></div>
            <Link to="/apps/boomerang" className="bento-card-action">Explore Boomerang <ArrowUpRight size={18} aria-hidden="true" /></Link>
          </motion.article>
          <motion.article className="bento-card bento-glass-panel" variants={itemVariants}>
            <div className="bento-card-top"><UserRound size={24} aria-hidden="true" /><span className="bento-eyebrow">The creator</span></div>
            <div><h3>Behind the ideas</h3><p>Get to know the person building them.</p></div>
            <Link to="/about" className="bento-card-action">About me <ArrowUpRight size={18} aria-hidden="true" /></Link>
          </motion.article>
          <motion.article className="bento-card bento-glass-panel investments-showcase-card" variants={itemVariants}>
            <div className="bento-card-top"><Wallet size={24} style={{ color: '#10b981' }} aria-hidden="true" /><span className="bento-eyebrow">Website</span></div>
            <div><h3>Investments</h3><p>A personal-finance dashboard for expenses, income, subscriptions, and budgets.</p></div>
            <button type="button" className="bento-card-action investments-showcase-trigger" aria-haspopup="dialog" onClick={() => investmentsDialog.current?.showModal()}>
              Explore Investments <ArrowUpRight size={18} aria-hidden="true" />
            </button>
          </motion.article>
          <motion.article className="bento-card bento-glass-panel" variants={itemVariants}>
            <div className="bento-card-top"><Waypoints size={24} aria-hidden="true" /><span className="bento-eyebrow">Interoperability</span></div>
            <div><h3>Across boundaries</h3><p>Different devices, with more ways to work together.</p></div>
          </motion.article>
          <motion.article className="bento-card bento-glass-panel" variants={itemVariants}>
            <div className="bento-card-top"><Sparkles size={24} aria-hidden="true" /><span className="bento-eyebrow">Coming soon</span></div>
            <div><h3>Room for the next idea</h3><p>More projects and experiments to come.</p></div>
          </motion.article>
        </motion.div>
      </section>
      <dialog ref={investmentsDialog} className="investments-showcase"
        aria-labelledby="investments-dialog-title" aria-describedby="investments-dialog-description"
        onClick={event => {
          if (event.target !== event.currentTarget) return;
          const rect = event.currentTarget.getBoundingClientRect();
          if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) event.currentTarget.close();
        }}>
        <form method="dialog" className="investments-showcase-close"><button aria-label="Close Investments showcase" autoFocus>×</button></form>
        <Wallet size={40} color="#10b981" aria-hidden="true" />
        <p className="bento-eyebrow">Your finances, in one place</p>
        <h2 id="investments-dialog-title">Investments</h2>
        <p id="investments-dialog-description">A personal-finance dashboard to help you understand where your money goes and plan what comes next.</p>
        <div className="investments-showcase-features">
          <div><h3>Track the everyday</h3><p>Organize expenses, income, and recurring subscriptions.</p></div>
          <div><h3>See the bigger picture</h3><p>Review budgets, charts, and financial reports.</p></div>
          <div><h3>Keep your records</h3><p>Save in this browser and export backups to take with you.</p></div>
        </div>
        <a className="investments-visit" href="/investments/2.1/index.html">Visit Investments 2.1 <ArrowUpRight size={18} aria-hidden="true" /></a>
        <a className="investments-legacy" href="/investments/index.html">Open the original Investments 2.0</a>
        <p className="investments-version-note">2.1 starts with the familiar 2.0 experience. Each version keeps separate records; use export/import to bring your data across.</p>
      </dialog>
    </div>
  );
}
