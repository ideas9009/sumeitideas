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
          I build software<br/>
          that keeps old hardware alive.
        </h1>
        
        <div className="glass-panel" style={{ padding: '32px', marginBottom: '32px' }}>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', lineHeight: 1.7, marginBottom: '16px' }}>
            I'm sumeitideas. I make apps that don't care how old your device is, what OS it runs, or who manufactured it. If two things can talk to each other, I'll make them talk to each other.
          </p>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', lineHeight: 1.7, marginBottom: '16px' }}>
            My current project is Boomerang — a cross-platform file transfer app that works between a 2009 iMac, a 2023 Windows laptop, and an Android phone. I built it because every existing tool treated the iMac like it was garbage. It isn't.
          </p>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', lineHeight: 1.7, marginBottom: '16px' }}>
            Two things taught me this. The iMac — still running, still doing useful work, long past when the industry said it should be replaced. And an 8 GB USB drive that spent years plugged into a car stereo, surviving heat, dust, and constant use, still holding its data. Neither is new. Neither is fast. Both still work. That's the point.
          </p>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', lineHeight: 1.7, fontStyle: 'italic' }}>
            Old is gold.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '24px' }}>
          <div className="glass-panel" style={{ padding: '24px' }}>
            <div style={{ color: 'var(--accent-primary)', marginBottom: '16px' }}>
              <Code2 size={32} />
            </div>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '8px' }}>The Tech Stack</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.6 }}>
              Rust for speed and memory safety. Tauri for a lightweight native shell. React and Vite for interfaces that feel considered. Modern tools, built to run on old machines.
            </p>
          </div>
          
          <div className="glass-panel" style={{ padding: '24px' }}>
            <div style={{ color: 'var(--accent-secondary)', marginBottom: '16px' }}>
              <MonitorSmartphone size={32} />
            </div>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '8px' }}>Design Philosophy</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.6 }}>
              Software should be obvious without being boring. I care about spacing, typography, and animation that serves a purpose — not decoration for its own sake. Polish is how you show you respect the person using the thing.
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
