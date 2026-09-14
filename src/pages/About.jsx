import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Code2, MonitorSmartphone } from 'lucide-react';
import useRouteMeta from '../hooks/useRouteMeta';

export default function About() {
  useRouteMeta('About — sumeitideas', 'sumeitideas');
  return (
    <div className="container" style={{ padding: '60px 24px', maxWidth: '800px', margin: '0 auto' }}>
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 16px', background: 'rgba(255,255,255,0.05)', borderRadius: '20px', marginBottom: '24px', border: '1px solid var(--border-color)' }}>
          <Sparkles size={16} className="text-gradient" />
          <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>About Me</span>
        </div>
        
        <h1 style={{ fontFamily: "'Geist Pixel Variable', sans-serif", fontSize: '3.5rem', marginBottom: '24px', letterSpacing: '-0.01em', lineHeight: 1.1, fontWeight: 'normal' }}>
          I build powerful, beautiful applications.
        </h1>
        
        <div className="glass-panel" style={{ padding: '32px', marginBottom: '32px' }}>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', lineHeight: 1.7, marginBottom: '16px' }}>
            Hi, I'm sumeitideas. I specialize in crafting digital experiences that seamlessly blend high-performance engineering with premium, cutting-edge aesthetics like Neumorphism and Glassmorphism.
          </p>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', lineHeight: 1.7 }}>
            My goal is to create applications that don't just work well, but feel incredible to use. I believe that fluid animations, carefully curated color palettes, and frictionless user flows are just as important as the underlying code.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '24px' }}>
          <div className="glass-panel" style={{ padding: '24px' }}>
            <div style={{ color: 'var(--accent-primary)', marginBottom: '16px' }}>
              <Code2 size={32} />
            </div>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '8px' }}>The Tech Stack</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.6 }}>
              I leverage modern web technologies like React, Vite, and Framer Motion for fluid UIs, backed by robust systems languages like C++ and Rust for maximum performance.
            </p>
          </div>
          
          <div className="glass-panel" style={{ padding: '24px' }}>
            <div style={{ color: 'var(--accent-secondary)', marginBottom: '16px' }}>
              <MonitorSmartphone size={32} />
            </div>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '8px' }}>Design Philosophy</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.6 }}>
              Every pixel matters. I focus on micro-interactions, responsive physics, and state-of-the-art UI paradigms to ensure my apps stand out in a crowded market.
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
