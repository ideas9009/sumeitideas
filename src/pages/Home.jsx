import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, Sparkles, Zap, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import useRouteMeta from '../hooks/useRouteMeta';

export default function Home() {
  useRouteMeta('sumeitideas', 'sumeitideas');
  const [showScroll, setShowScroll] = useState(true);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 100) {
        setShowScroll(false);
      } else {
        setShowScroll(true);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToWork = () => {
    const workSection = document.getElementById('work');
    if (workSection) {
      workSection.scrollIntoView({ behavior: 'smooth' });
    }
  };
  return (
    <div className="container">
      {/* Hero Section */}
      <section className="hero" style={{ paddingTop: '180px', minHeight: '100vh', textAlign: 'left', display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        >
          <h1 style={{ 
            fontFamily: "'Geist Pixel Variable', sans-serif", 
            fontSize: 'clamp(3rem, 5vw + 1rem, 5rem)', 
            letterSpacing: '-0.01em', 
            lineHeight: 1.1, 
            marginBottom: '24px',
            color: 'var(--text-primary)'
          }}>
            Hi, I'm sumeitideas.<br/>
            I build <span className="text-gradient">powerful</span><br/>
            applications.
          </h1>
          
          <p style={{ 
            fontSize: '1.25rem', 
            color: 'var(--text-secondary)', 
            maxWidth: '600px', 
            marginBottom: '48px',
            lineHeight: 1.6
          }}>
            Specializing in high-performance engineering paired with cutting-edge, premium aesthetics. Explore my latest work below.
          </p>
        </motion.div>
      </section>

      {/* Featured Work Section */}
      <section id="work" style={{ paddingTop: '60px', paddingBottom: '120px' }}>
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          style={{ marginBottom: '40px' }}
        >
          <h2 style={{ fontFamily: "'Geist Pixel Variable', sans-serif", fontSize: '3rem', marginBottom: '8px', letterSpacing: '-0.01em', fontWeight: 'normal' }}>Featured Work</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem' }}>The projects I'm most proud of.</p>
        </motion.div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}>
          
          {/* Boomerang Spotlight Card */}
          <Link to="/apps/boomerang" style={{ textDecoration: 'none' }}>
            <motion.div 
              whileHover={{ scale: 1.01, boxShadow: '20px 20px 40px #181a1d, -20px -20px 40px #2a2e33' }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              style={{ 
                padding: 'clamp(32px, 5vw, 64px)', 
                position: 'relative', 
                overflow: 'hidden',
                background: '#212428',
                borderRadius: '32px',
                boxShadow: '12px 12px 24px #1a1d20, -12px -12px 24px #282b30',
                display: 'flex',
                flexWrap: 'wrap-reverse',
                gap: '48px',
                alignItems: 'center'
              }}
            >
              {/* Background Glow */}
              <div style={{ position: 'absolute', top: '-20%', right: '-10%', width: '60%', height: '140%', background: 'radial-gradient(circle, rgba(140, 123, 255, 0.1) 0%, transparent 70%)', zIndex: 0 }} />

              <div style={{ position: 'relative', zIndex: 1, flex: '1 1 400px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
                  <img src="/Boomerang_Logo.png" alt="Boomerang Logo" style={{ height: '48px', filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.5))' }} />
                  <h3 style={{ fontFamily: "'Unbounded', sans-serif", fontSize: '2.5rem', color: '#ffffff', fontWeight: 700, margin: 0 }}>Boomerang</h3>
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '1.2rem', lineHeight: '1.6', marginBottom: '32px' }}>
                  A lightning-fast, zero-config file sharing application that seamlessly bridges devices using Bluetooth Low Energy and Wi-Fi. No arbitrary limits, no ads, just speed.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#8C7BFF', fontSize: '0.9rem', fontWeight: 600, background: 'rgba(140, 123, 255, 0.1)', padding: '8px 16px', borderRadius: '100px' }}>
                    <Zap size={16} /> Gigabit Speeds
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#00C9A7', fontSize: '0.9rem', fontWeight: 600, background: 'rgba(0, 201, 167, 0.1)', padding: '8px 16px', borderRadius: '100px' }}>
                    <ShieldCheck size={16} /> E2E Encrypted
                  </span>
                </div>
              </div>

              <div style={{ position: 'relative', zIndex: 1, flex: '1 1 300px', display: 'flex', justifyContent: 'center' }}>
                <img src="/splash_screen_boomerang.png" alt="Boomerang Splash" style={{ width: '100%', maxWidth: '350px', filter: 'drop-shadow(0 20px 40px rgba(0,0,0,0.6))' }} />
              </div>
              
              <div style={{ position: 'absolute', top: '32px', right: '32px', background: 'rgba(140, 123, 255, 0.15)', color: '#8C7BFF', padding: '6px 16px', borderRadius: '100px', fontSize: '0.85rem', fontWeight: 600 }}>
                Status: Alpha
              </div>
            </motion.div>
          </Link>

          {/* Coming Soon Card */}
          <motion.div 
            className="glass-panel"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            style={{ 
              padding: '60px', 
              display: 'flex', 
              flexDirection: 'column', 
              alignItems: 'center', 
              justifyContent: 'center',
              border: '2px dashed rgba(255,255,255,0.05)',
              background: 'transparent',
              boxShadow: 'none'
            }}
          >
            <Sparkles size={48} style={{ color: 'var(--text-secondary)', marginBottom: '24px', opacity: 0.3 }} />
            <h3 style={{ fontFamily: "'Geist Pixel Variable', sans-serif", fontSize: '2rem', color: 'var(--text-secondary)', margin: 0, opacity: 0.5, letterSpacing: '-0.01em', fontWeight: 'normal' }}>More projects coming soon</h3>
          </motion.div>

        </div>
      </section>

      {/* Floating Scroll Button */}
      <AnimatePresence>
        {showScroll && (
          <motion.div
            initial={{ opacity: 0, y: 20, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 20, x: "-50%" }}
            transition={{ duration: 0.3 }}
            style={{
              position: 'fixed',
              bottom: '40px',
              left: '50%',
              zIndex: 50
            }}
          >
            <motion.button 
              onClick={scrollToWork}
              whileHover={{ scale: 1.1, y: 5 }}
              whileTap={{ scale: 0.95 }}
              style={{
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.1)',
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                width: '56px',
                height: '56px',
                borderRadius: '28px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--text-primary)',
                cursor: 'pointer',
                boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
                padding: 0
              }}
            >
              <ArrowDown size={24} />
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
