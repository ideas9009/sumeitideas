import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Download, ShieldCheck, Wifi, Link2, UploadCloud, Share2, Rocket, MonitorSmartphone, Mail, CheckCircle, Ban, Network, Terminal, X } from 'lucide-react';
import { motion, AnimatePresence, useScroll, useTransform, useMotionValueEvent } from 'framer-motion';
import useRouteMeta from '../../hooks/useRouteMeta';
import BoomerangComparison from './BoomerangComparison';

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

export default function BoomerangHome() {
  useRouteMeta('Boomerang — sumeitideas', 'boomerang');
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [showDevInfo, setShowDevInfo] = useState(false);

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

  const handleJoinWaitlist = async (e) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
      setError('Please enter a valid email.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const webhookUrl = import.meta.env.VITE_POWER_AUTOMATE_WEBHOOK;

      if (webhookUrl) {
        // Send email to Webhook (IFTTT expects value1 for email, value2 for HTML body)
        const emailHtml = `
          <div style="font-family: Helvetica, Arial, sans-serif; background-color: #1a1a1a; color: #ffffff; padding: 40px 20px; text-align: center; border-radius: 12px; max-width: 600px; margin: 0 auto;">
            <h1 style="color: #8C7BFF; margin-bottom: 16px; font-size: 28px;">You're on the list! 🚀</h1>
            <p style="font-size: 16px; color: #e0e0e0; line-height: 1.6; max-width: 450px; margin: 0 auto;">
              Thanks for signing up! We're putting the finishing touches on Boomerang, and you'll be among the very first to try our lightning-fast file sharing.
            </p>
            <div style="margin: 32px auto; padding: 24px; background-color: #292D32; border-radius: 12px; border: 1px solid #8C7BFF; max-width: 400px;">
              <h2 style="margin: 0; font-size: 22px; color: #ffffff;">Alpha Release: Sept 24</h2>
              <p style="margin: 8px 0 0; color: #9E9E9E; font-size: 14px;">Windows and Android testing is underway. Release compatibility is still being verified.</p>
            </div>
            <p style="font-size: 14px; color: #888888; margin-top: 32px;">We'll email you a direct download link as soon as it goes live. Stay tuned!</p>
          </div>
        `;

        await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            value1: email,
            value2: emailHtml
          })
        });
      } else {
        // Mock if webhook isn't configured yet
        await new Promise(r => setTimeout(r, 1500));
      }

      setIsSubmitting(false);
      setIsSubmitted(true);
    } catch (err) {
      console.error(err);
      setError('Failed to join waitlist. Please try again.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bmg-product-page" style={{
      fontFamily: "'Inter', sans-serif",
      minHeight: '100vh',
      backgroundColor: tokens.bg,
      color: tokens.textPrimary,
      position: 'relative',
    }}>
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

          <div style={{
            background: tokens.cardBg,
            boxShadow: tokens.shadowInset,
            padding: '10px 20px', borderRadius: '100px',
            color: tokens.accent, fontWeight: 600, fontSize: '0.85rem',
            display: 'flex', alignItems: 'center', gap: '8px'
          }}>
            <Rocket size={16} /> Alpha Release: Sept 24
          </div>
        </div>
      </motion.div>

      {/* Hero Section */}
      <div style={{
        position: 'relative', zIndex: 10,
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

            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              background: tokens.cardBg,
              borderRadius: '24px',
              boxShadow: tokens.shadowInset,
              padding: '60px 40px',
              margin: '40px 0',
              flex: 1,
              minHeight: '280px'
            }}>
              <span style={{
                fontFamily: "'Unbounded', sans-serif",
                fontSize: '1.25rem',
                color: tokens.textSecondary,
                fontWeight: 600,
                marginBottom: '12px',
                textAlign: 'center'
              }}>
                UI preview coming soon
              </span>
              <p style={{
                color: tokens.textSecondary,
                opacity: 0.6,
                fontSize: '0.9rem',
                margin: 0,
                textAlign: 'center',
                maxWidth: '420px',
                lineHeight: '1.6'
              }}>
                The interface is being redesigned. A preview will be available closer to the Alpha release.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '24px', alignItems: 'center' }}>
              <motion.button
                style={{
                  display: 'flex', alignItems: 'center', gap: '10px',
                  padding: '16px 32px', borderRadius: '16px',
                  background: tokens.cardBg,
                  color: tokens.textSecondary, border: 'none',
                  fontFamily: "'Unbounded', sans-serif", fontWeight: 600, fontSize: '1.1rem',
                  cursor: 'not-allowed', boxShadow: tokens.shadowInset,
                  opacity: 0.7
                }}
                disabled
              >
                <Download size={20} /> Coming Soon
              </motion.button>
              <span style={{ fontSize: '0.85rem', color: tokens.textSecondary, fontWeight: 500, maxWidth: '250px', lineHeight: '1.5' }}>
                Coming soon for Windows 10+, macOS 10.13+ and Android 8+
                <br/>
                <span style={{ fontSize: '0.75rem', opacity: 0.7 }}>
                  (Windows 7 and 8 versions are still in testing and improvement)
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

      {/* Roadmap Section */}
      <div style={{ position: 'relative', zIndex: 10, maxWidth: '1200px', margin: '0 auto', padding: '0px 24px 60px', textAlign: 'center' }}>
        <motion.div
          initial={false}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          style={{
            padding: '48px',
            borderRadius: '24px',
            background: tokens.cardBg,
            boxShadow: '8px 8px 16px #1c1e22, -8px -8px 16px #363c42'
          }}
        >
          <div style={{ padding: '0 20px' }}>
            <h3 style={{ color: tokens.accent, fontFamily: "'Unbounded', sans-serif", fontSize: '3rem', margin: '0 0 16px' }}>Alpha on September 24th</h3>
            <h4 style={{ color: tokens.textPrimary, fontSize: '1.75rem', margin: '0 0 16px', fontWeight: 600 }}>v0.1.0</h4>
            <p style={{ color: tokens.textSecondary, fontSize: '1.1rem', margin: '0 auto 40px', maxWidth: '800px', lineHeight: '1.6' }}>Main release on January 24th, 2027 (Unconfirmed)</p>

            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '24px' }}>
              <div style={{ width: '100%', maxWidth: '500px' }}>
                <AnimatePresence mode="wait">
                  {!isSubmitted ? (
                    <motion.form
                      key="form"
                      initial={false}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      onSubmit={handleJoinWaitlist}
                      style={{
                        position: 'relative',
                        display: 'flex',
                        alignItems: 'center',
                        background: tokens.cardBg,
                        borderRadius: '16px',
                        boxShadow: tokens.shadowInset,
                        padding: '6px'
                      }}
                    >
                      <div style={{ padding: '0 12px 0 16px', color: tokens.textSecondary, display: 'flex', alignItems: 'center' }}>
                        <Mail size={20} />
                      </div>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Get notified on launch day"
                        style={{
                          flex: 1,
                          background: 'transparent', color: tokens.textPrimary, border: 'none',
                          fontFamily: "'Inter', sans-serif", fontSize: '1rem',
                          outline: 'none', padding: '10px 0', minWidth: '0'
                        }}
                      />
                      <motion.button
                        type="submit"
                        disabled={isSubmitting}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        style={{
                          padding: '10px 24px', borderRadius: '12px',
                          background: tokens.cardBg,
                          color: tokens.accent, border: `1px solid ${tokens.accent}`,
                          fontFamily: "'Unbounded', sans-serif", fontWeight: 600, fontSize: '0.9rem',
                          cursor: isSubmitting ? 'not-allowed' : 'pointer', boxShadow: tokens.shadow,
                          opacity: isSubmitting ? 0.7 : 1, whiteSpace: 'nowrap'
                        }}
                      >
                        {isSubmitting ? 'Joining...' : 'Notify Me'}
                      </motion.button>
                    </motion.form>
                  ) : (
                    <motion.div
                      key="success"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px',
                        padding: '16px 32px', borderRadius: '16px',
                        background: 'rgba(140, 123, 255, 0.1)', border: `1px solid ${tokens.accent}`,
                        color: tokens.accent, fontWeight: 600
                      }}
                    >
                      <CheckCircle size={24} /> Confirmation email sent!
                    </motion.div>
                  )}
                </AnimatePresence>
                {error && <p style={{ color: '#ff6b6b', fontSize: '0.9rem', marginTop: '12px' }}>{error}</p>}
              </div>
            </div>
          </div>
        </motion.div>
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
            description="The current implementation uses TLS 1.3 and certificate-bound pairing to protect file data in transit. Alpha security and reliability testing continues."
          />
          <FeatureCard
            icon={Link2} color="#118AB2"
            title="Cross-Platform"
            description="Designed for interoperability. Windows and Android are the current testing focus; other platforms and minimum OS versions require verification."
          />
          <FeatureCard
            icon={UploadCloud} color="#FF9F1C"
            title="Files & Folders"
            description="File and folder transfers are implemented. Available storage, filesystem limits, and protocol safeguards still apply."
          />
          <FeatureCard
            icon={Share2} color="#8338EC"
            title="Trusted Devices"
            description="The current implementation remembers paired certificates and offers per-device receiving preferences. End-to-end alpha testing is ongoing."
          />
          <FeatureCard
            icon={MonitorSmartphone} color="#3A86FF"
            title="Legacy Device Support"
            description="Making capable older hardware useful is one of Boomerang’s purposes: Limitless, Lightweight, and Legacy. Compatibility still depends on the operating system, available APIs, and device testing; XP- and Vista-era support is not promised."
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
