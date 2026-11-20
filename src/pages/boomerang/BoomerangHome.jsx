import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronDown, Download, Laptop, Monitor, ShieldCheck, Wifi, Link2, UploadCloud, Share2, MonitorSmartphone, Ban, Network, Terminal, X } from 'lucide-react';
import { motion, AnimatePresence, useScroll, useTransform, useMotionValueEvent } from 'framer-motion';
import useRouteMeta from '../../hooks/useRouteMeta';
import BoomerangComparison from './BoomerangComparison';
import './boomerang-download.css';

const BOOMERANG_DOWNLOADS = [
  {
    label: 'Windows',
    format: '.msi installer',
    href: 'https://github.com/ideas9009/Boomerang/releases/download/v0.1.0/Boomerang_english.msi',
    icon: Monitor,
  },
  {
    label: 'macOS',
    format: '.dmg disk image',
    href: 'https://github.com/ideas9009/Boomerang/releases/download/v0.1.0/Boomerang_english.dmg',
    icon: Laptop,
  },
];

// Premium Dark Neumorphism Tokens
const tokens = {
  bg: '#292D32',
  cardBg: '#292D32', // Same as bg for true neumorphism
  shadow: '8px 8px 16px #1c1e22, -8px -8px 16px #363c42',
  shadowInset: 'inset 8px 8px 16px #1c1e22, inset -8px -8px 16px #363c42',
  accent: '#8C7BFF', // Boomerang's signature purple
  accentGradient: 'linear-gradient(135deg, #8C7BFF, #6b5ce7)',
  textPrimary: '#E0E0E0',
  textSecondary: '#9E9E9E',
};

const NeumorphicCard = ({ children, padding = '32px', style = {} }) => (
  <motion.div
    whileHover={{ scale: 1.02 }}
    transition={{ type: "spring", stiffness: 300, damping: 20 }}
    style={{
      background: tokens.cardBg,
      borderRadius: '24px',
      padding,
      boxShadow: tokens.shadow,
      ...style
    }}
  >
    {children}
  </motion.div>
);

const FeatureCard = ({ icon: Icon, title, description, color = tokens.accent }) => {
  const cardVariants = {
    hidden: {
      opacity: 1,
      boxShadow: '0px 0px 0px #1c1e22, 0px 0px 0px #363c42'
    },
    show: {
      opacity: 1,
      boxShadow: '8px 8px 16px #1c1e22, -8px -8px 16px #363c42',
      transition: { duration: 0.6, ease: "easeOut" }
    }
  };

  return (
    <motion.div
      variants={cardVariants}
      whileHover={{ scale: 1.02, boxShadow: '12px 12px 24px #1c1e22, -12px -12px 24px #363c42' }}
      style={{
        background: tokens.cardBg,
        borderRadius: '24px',
        padding: '32px',
        display: 'flex', flexDirection: 'column', gap: '16px', height: '100%', boxSizing: 'border-box'
      }}
    >
      <div style={{
        width: '56px', height: '56px',
        borderRadius: '16px',
        background: color,
        boxShadow: `0 8px 16px ${color}40`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: '#ffffff'
      }}>
        <Icon size={28} />
      </div>
      <h3 style={{ fontFamily: "'Unbounded', sans-serif", fontSize: '1.25rem', color: tokens.textPrimary, margin: '8px 0 0' }}>{title}</h3>
      <p style={{ color: tokens.textSecondary, lineHeight: '1.6', margin: 0 }}>{description}</p>
    </motion.div>
  );
};

function ArchiveNotice() {
  const dialogRef = useRef(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    const previousOverflow = document.body.style.overflow;
    const restoreScroll = () => { document.body.style.overflow = previousOverflow; };
    dialog.addEventListener('close', restoreScroll);
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.removeEventListener('close', restoreScroll);
      dialog.close();
      restoreScroll();
    };
  }, []);

  return <dialog ref={dialogRef} className="bmg-archive-notice" aria-labelledby="bmg-archive-title" aria-describedby="bmg-archive-description">
    <p className="bmg-archive-label">Project update</p>
    <h2 id="bmg-archive-title">Boomerang is archived</h2>
    <div id="bmg-archive-description">
      <p>I’ve decided to archive Boomerang because of Google Play’s requirement for 12 testers and Quick Share’s introduction of AirDrop support.</p>
      <p>This page remains available as an archive of the project. Thank you for your interest and support.</p>
    </div>
    <form method="dialog"><button autoFocus>Continue to archived page</button></form>
    <Link to="/">Back to sumeitideas</Link>
  </dialog>;
}

export default function BoomerangHome() {
  useRouteMeta('Boomerang — sumeitideas', 'boomerang');
  const [showDevInfo, setShowDevInfo] = useState(false);
  const [showDownloads, setShowDownloads] = useState(false);
  const downloadMenuRef = useRef(null);
  const downloadButtonRef = useRef(null);

  const [wordIndex, setWordIndex] = useState(0);
  const words = ['files', 'photos', 'code', 'folders', 'videos', 'documents'];

  const scrollRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: scrollRef,
    offset: ["start start", "end end"]
  });

  const [activeFeatureIndex, setActiveFeatureIndex] = useState(0);

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    setActiveFeatureIndex(Math.round(latest * 5));
  });

  const SPACING_DEG = 45;
  const TOTAL_ROTATION = 5 * SPACING_DEG; // 5 intervals for 6 items
  const rotateX = useTransform(scrollYProgress, [0, 1], [0, TOTAL_ROTATION]);

  const rollFeatures = [
    "Local-First.",
    "Encrypted.",
    "Wi-Fi + Bluetooth.",
    "Folder Transfers.",
    "Cross-Platform.",
    "Built for Sharing."
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setWordIndex((prev) => (prev + 1) % words.length);
    }, 2500);
    return () => clearInterval(interval);
  }, [words.length]);

  useEffect(() => {
    if (!showDownloads) return undefined;

    const closeOnOutsideClick = (event) => {
      if (!downloadMenuRef.current?.contains(event.target)) setShowDownloads(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setShowDownloads(false);
        downloadButtonRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [showDownloads]);

  return (
    <div className="bmg-product-page" style={{
      fontFamily: "'Inter', sans-serif",
      minHeight: '100vh',
      backgroundColor: tokens.bg,
      color: tokens.textPrimary,
      position: 'relative',
    }}>
      <ArchiveNotice />
      {/* Neumorphic Navbar */}
      <motion.div
        className="bmg-product-nav"
        initial={false}
        animate={{ y: 0 }}
        transition={{ type: 'spring', stiffness: 100, damping: 20 }}
        style={{
          position: 'fixed', top: 0, left: 0, right: 0,
          height: '80px',
          background: tokens.bg,
          boxShadow: '8px 8px 16px #1c1e22, -8px -8px 16px #363c42',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 40px', zIndex: 100
        }}
      >
        <Link to="/" style={{
          display: 'flex', alignItems: 'center', gap: '8px',
          color: tokens.textSecondary, textDecoration: 'none', fontWeight: 500, transition: 'color 0.2s'
        }} onMouseOver={(e) => e.currentTarget.style.color = tokens.textPrimary} onMouseOut={(e) => e.currentTarget.style.color = tokens.textSecondary}>
          <ArrowLeft size={18} /> Back to sumeitideas
        </Link>

        <div style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <img src="/Boomerang_Logo.png" alt="Boomerang Logo" style={{ height: '32px', filter: 'drop-shadow(2px 4px 6px rgba(0,0,0,0.4))' }} />
          <span style={{ fontFamily: "'Unbounded', sans-serif", fontWeight: 700, fontSize: '1.5rem', color: tokens.textPrimary }}>Boomerang</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowDevInfo(true)}
            style={{
              background: 'transparent',
              border: `1px solid ${tokens.accent}`,
              padding: '8px 16px', borderRadius: '100px',
              color: tokens.accent, fontWeight: 600, fontSize: '0.85rem',
              display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer'
            }}
          >
            <Terminal size={16} /> Dev-Info
          </motion.button>

        </div>
      </motion.div>

      {/* Hero Section */}
      <div style={{
        position: 'relative', zIndex: showDownloads ? 20 : 10,
        maxWidth: '1200px', margin: '0 auto',
        padding: '120px 24px 60px',
        display: 'flex', alignItems: 'center', gap: '60px', flexWrap: 'wrap'
      }}>
        <motion.div
          initial={false}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          style={{ flex: '1 1 100%' }}
        >
          <NeumorphicCard
            padding="56px"
            style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: 'calc(100vh - 200px)' }}
          >
            <h1 style={{
              fontFamily: "'Unbounded', sans-serif",
              fontSize: '4rem',
              marginBottom: '24px',
              letterSpacing: '-0.03em',
              lineHeight: '1.1',
              color: tokens.textPrimary
            }}>
              Share{' '}
              <span style={{
                position: 'relative',
                display: 'inline-block',
                color: '#ffffff',
                perspective: '1000px',
                lineHeight: '1.1',
                verticalAlign: 'baseline',
                whiteSpace: 'nowrap'
              }}>
                <AnimatePresence mode="wait">
                  <motion.span
                    key={words[wordIndex]}
                    initial={{ opacity: 0, rotateX: 90 }}
                    animate={{ opacity: 1, rotateX: 0 }}
                    exit={{ opacity: 0, rotateX: -90 }}
                    transition={{ duration: 0.5, ease: "easeInOut" }}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'inline-block',
                      lineHeight: 'inherit',
                      transformOrigin: 'center center',
                      transformStyle: 'preserve-3d',
                      backfaceVisibility: 'hidden'
                    }}
                  >
                    {words[wordIndex]}
                  </motion.span>
                </AnimatePresence>
                <span style={{ visibility: 'hidden' }}>documents</span>
              </span>
              <br />
              <span style={{ color: tokens.accent }}>instantly.</span>
            </h1>

            <figure style={{
              margin: '24px 0 32px',
              overflow: 'hidden',
              borderRadius: '24px',
              boxShadow: tokens.shadowInset,
              border: '1px solid rgba(255, 255, 255, 0.08)',
              background: '#edf4ff'
            }}>
              <img
                src="/apps/boomerang/desktop-preview.png?v=2"
                alt="Boomerang desktop app showing the Nearby Devices screen"
                width="900"
                height="662"
                style={{ display: 'block', width: '100%', height: 'auto' }}
              />
            </figure>

            <div style={{ display: 'flex', gap: '24px', alignItems: 'center', flexWrap: 'wrap' }}>
              <div className="bmg-download-wrap" ref={downloadMenuRef}>
                <motion.button
                  ref={downloadButtonRef}
                  type="button"
                  className="bmg-download-button"
                  aria-expanded={showDownloads}
                  aria-controls="bmg-download-options"
                  onClick={() => setShowDownloads((open) => !open)}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Download size={20} aria-hidden="true" /> Download Now
                  <ChevronDown size={18} aria-hidden="true" className={showDownloads ? 'bmg-chevron-open' : ''} />
                </motion.button>
                <div className="bmg-download-menu" id="bmg-download-options" role="group" aria-label="Choose a Boomerang download" hidden={!showDownloads}>
                  <span className="bmg-download-menu-title">Choose your platform</span>
                  {BOOMERANG_DOWNLOADS.map(({ label, format, href, icon: Icon }) => (
                    <a
                      className="bmg-download-option"
                      key={label}
                      href={href}
                      onClick={() => setShowDownloads(false)}
                    >
                      <span className="bmg-download-option-icon"><Icon size={20} aria-hidden="true" /></span>
                      <span className="bmg-download-option-copy"><strong>{label}</strong><small>{format}</small></span>
                      <Download size={17} aria-hidden="true" />
                    </a>
                  ))}
                </div>
              </div>
              <span style={{ fontSize: '0.85rem', color: tokens.textSecondary, fontWeight: 500, maxWidth: '250px', lineHeight: '1.5' }}>
                Available on Windows 10+, macOS 10.13+
                <br/>
                <span style={{ fontSize: '0.75rem', opacity: 0.7 }}>
                  Android 8+ is coming shortly on Google Play Store, while Windows 7/8, Linux and iOS are planned for later.
                </span>
              </span>
            </div>
          </NeumorphicCard>
        </motion.div>
      </div>

      {/* 3D Scroll Roll Section */}
      <div ref={scrollRef} style={{ position: 'relative', height: '280vh', zIndex: 10, background: tokens.bg }}>
        <div style={{ position: 'sticky', top: 0, height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', perspective: '1500px' }}>

          {/* Depth Fades */}
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '20vh', background: `linear-gradient(to bottom, ${tokens.bg} 60%, transparent)`, zIndex: 5, pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '20vh', background: `linear-gradient(to top, ${tokens.bg} 60%, transparent)`, zIndex: 5, pointerEvents: 'none' }} />

          <motion.div style={{
            position: 'relative',
            width: '100%',
            height: '100px',
            transformStyle: 'preserve-3d',
            rotateX: rotateX
          }}>
            {rollFeatures.map((feature, i) => {
              const angle = i * -SPACING_DEG;
              const isActive = i === activeFeatureIndex;
              return (
                <div key={i} style={{
                  position: 'absolute',
                  top: 0, left: 0, right: 0, bottom: 0,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transform: `rotateX(${angle}deg) translateZ(500px)`,
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden'
                }}>
                  <h2 style={{
                    fontFamily: "'Unbounded', sans-serif",
                    fontSize: isActive ? 'clamp(3.5rem, 7vw, 7rem)' : 'clamp(3rem, 6vw, 6rem)',
                    color: isActive ? tokens.accent : '#ffffff',
                    margin: 0,
                    textAlign: 'center',
                    textShadow: `0 10px 40px rgba(140, 123, 255, 0.4)`,
                    transition: 'font-size 0.3s ease, color 0.3s ease'
                  }}>
                    {feature}
                  </h2>
                </div>
              )
            })}
          </motion.div>
        </div>
      </div>

      {/* Features Grid */}
      <div style={{ position: 'relative', zIndex: 10, maxWidth: '1200px', margin: '0 auto', padding: '60px 24px 120px' }}>
        <motion.h2
          initial={false}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          style={{ fontFamily: "'Unbounded', sans-serif", fontSize: '2.5rem', marginBottom: '48px', color: tokens.textPrimary, textAlign: 'center' }}
        >
          Why choose Boomerang?
        </motion.h2>

        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
          variants={{
            show: { transition: { staggerChildren: 0.15 } }
          }}
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '32px' }}
        >
          <FeatureCard
            icon={Wifi} color="#FF3366"
            title="Local Network Speed"
            description="Sends file data over your local network rather than through cloud storage. Actual speeds depend on your devices and connection."
          />
          <FeatureCard
            icon={ShieldCheck} color="#00C9A7"
            title="End-to-End Encrypted"
            description="The current implementation uses TLS 1.3 and certificate-bound pairing to protect file data in transit. Security and reliability work continues throughout the alpha."
          />
          <FeatureCard
            icon={Link2} color="#118AB2"
            title="Cross-Platform"
            description="Designed for interoperability. The alpha is available for Windows 10+ and macOS 10.13+. Android 8+ is coming shortly to Google Play; Windows 7/8, Linux, and iOS are planned for later."
          />
          <FeatureCard
            icon={UploadCloud} color="#FF9F1C"
            title="Files & Folders"
            description="File and folder transfers are implemented. Available storage, filesystem limits, and protocol safeguards still apply."
          />
          <FeatureCard
            icon={Share2} color="#8338EC"
            title="Trusted Devices"
            description="The current implementation remembers paired certificates and offers per-device receiving preferences. Compatibility checks continue throughout the alpha."
          />
          <FeatureCard
            icon={MonitorSmartphone} color="#3A86FF"
            title="Legacy Device Support"
            description="Making capable older hardware useful is one of Boomerang’s purposes: Limitless, Lightweight, and Legacy. Compatibility still depends on the operating system, available APIs, and device verification; XP- and Vista-era support is not promised."
          />
          <FeatureCard
            icon={Ban} color="#F72585"
            title="No Ads or Sponsors"
            description="Enjoy a clean, distraction-free experience. We don't serve ads, and we don't sell your data."
          />
          <FeatureCard
            icon={Network} color="#06D6A0"
            title="Wired & Wireless Support"
            description="File transfers use a reachable local-network connection, such as Wi-Fi or Ethernet. Adapter support and network restrictions can affect discovery."
          />
        </motion.div>
      </div>

      {/* Dev-Info Modal */}
      <AnimatePresence>
        {showDevInfo && (
          <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.6)',
            backdropFilter: 'blur(8px)',
            zIndex: 1000,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '24px'
          }}>
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              style={{
                background: tokens.cardBg,
                borderRadius: '24px',
                padding: '40px',
                maxWidth: '600px',
                width: '100%',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
                border: '1px solid rgba(255,255,255,0.05)',
                color: tokens.textPrimary,
                position: 'relative'
              }}
            >
              <button
                onClick={() => setShowDevInfo(false)}
                style={{
                  position: 'absolute', top: '24px', right: '24px',
                  background: 'transparent', border: 'none', color: tokens.textSecondary,
                  cursor: 'pointer', padding: '8px'
                }}
              >
                <X size={24} />
              </button>

              <h2 style={{ fontFamily: "'Unbounded', sans-serif", fontSize: '2rem', marginBottom: '24px', color: tokens.accent, display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Terminal size={32} /> Under the Hood
              </h2>

              <div style={{ marginBottom: '24px' }}>
                <h3 style={{ fontSize: '1.25rem', marginBottom: '16px', color: '#ffffff' }}>The Tech Stack</h3>
                <div style={{
                  background: 'rgba(0,0,0,0.2)',
                  borderRadius: '12px',
                  border: '1px solid rgba(255,255,255,0.05)',
                  overflow: 'hidden'
                }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.95rem' }}>
                    <thead>
                      <tr style={{ background: 'rgba(140, 123, 255, 0.1)' }}>
                        <th style={{ padding: '12px 16px', color: tokens.accent, fontWeight: 600, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Programming language used</th>
                        <th style={{ padding: '12px 16px', color: tokens.accent, fontWeight: 600, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>Reason</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td style={{ padding: '12px 16px', color: '#E0E0E0', borderBottom: '1px solid rgba(255,255,255,0.05)', whiteSpace: 'nowrap' }}><strong>Tauri V2</strong></td>
                        <td style={{ padding: '12px 16px', color: tokens.textSecondary, borderBottom: '1px solid rgba(255,255,255,0.05)', lineHeight: '1.5' }}>Tauri handles the application window, cross-platform shell, and native system integration.</td>
                      </tr>
                      <tr>
                        <td style={{ padding: '12px 16px', color: '#E0E0E0', borderBottom: '1px solid rgba(255,255,255,0.05)', whiteSpace: 'nowrap' }}><strong>Rust</strong></td>
                        <td style={{ padding: '12px 16px', color: tokens.textSecondary, borderBottom: '1px solid rgba(255,255,255,0.05)', lineHeight: '1.5' }}>Rust handles TLS 1.3 encryption, networking, and the file transfer engine.</td>
                      </tr>
                      <tr>
                        <td style={{ padding: '12px 16px', color: '#E0E0E0', whiteSpace: 'nowrap' }}><strong>React + Vite</strong></td>
                        <td style={{ padding: '12px 16px', color: tokens.textSecondary, lineHeight: '1.5' }}>React renders the user interface, and Vite provides the build tooling.</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <h3 style={{ fontSize: '1.25rem', marginBottom: '8px', color: '#ffffff' }}>How it Works</h3>
                <p style={{ color: tokens.textSecondary, lineHeight: '1.6' }}>
                  Boomerang uses <strong>Bluetooth Low Energy (BLE)</strong> for discovery where available, with <strong>mDNS</strong> as a local-network fallback. Permissions, firewalls, and network isolation can affect discovery.
                  <br /><br />
                  File data travels over a reachable local-network connection using TLS 1.3 and authenticated pairing. BLE advertisements locate devices; they do not carry the file payload or establish trust by themselves.
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      <BoomerangComparison />
      {/* Footer */}
      <footer style={{
        padding: '60px 24px 40px',
        textAlign: 'center',
        borderTop: '1px solid rgba(255,255,255,0.05)',
        marginTop: '20px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '20px' }}>
          <img src="/Boomerang_Logo.png" alt="Boomerang Logo" style={{ height: '24px', filter: 'drop-shadow(1px 2px 3px rgba(0,0,0,0.4))' }} />
          <span style={{ fontFamily: "'Unbounded', sans-serif", fontWeight: 700, fontSize: '1.2rem', color: tokens.textPrimary }}>Boomerang</span>
        </div>
        <p style={{ color: tokens.textSecondary, fontSize: '1rem', margin: '0' }}>
          Designed and engineered by <Link to="/" style={{ color: tokens.textPrimary, textDecoration: 'none', fontWeight: 600 }}>sumeitideas</Link>
        </p>
      </footer>
    </div>
  );
}
