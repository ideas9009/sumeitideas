import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock, Unlock, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase";

const WALLPAPERS = [
  '/trp-wallpapers/1.png',
  '/trp-wallpapers/2.png',
  '/trp-wallpapers/3.png',
  '/trp-wallpapers/4.png'
];

function FloatingInput({ type, label, value, onChange, disabled }) {
  const [isFocused, setIsFocused] = useState(false);
  const isActive = isFocused || value.length > 0;

  return (
    <div style={{ position: 'relative', width: '100%', marginBottom: '32px' }}>
      <motion.label
        initial={false}
        animate={{
          top: isActive ? '-12px' : '16px',
          left: isActive ? '0' : '12px',
          fontSize: isActive ? '0.85rem' : '1.1rem',
          color: isActive ? '#FFD700' : 'rgba(255,255,255,0.5)',
        }}
        style={{
          position: 'absolute',
          pointerEvents: 'none',
          fontWeight: 500,
          transition: 'color 0.2s'
        }}
      >
        {label}
      </motion.label>
      <input
        type={type}
        value={value}
        onChange={onChange}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        disabled={disabled}
        style={{
          width: '100%',
          padding: '16px 12px 8px 12px',
          background: 'transparent',
          border: 'none',
          borderBottom: '2px solid rgba(255,255,255,0.1)',
          color: '#fff',
          fontSize: '1.2rem',
          outline: 'none',
          boxSizing: 'border-box',
          transition: 'border-color 0.3s'
        }}
      />
      {/* Animated Focus Line */}
      <motion.div
        initial={false}
        animate={{ width: isFocused ? '100%' : '0%' }}
        style={{
          height: '2px',
          background: '#FFD700',
          position: 'absolute',
          bottom: 0,
          left: 0,
          boxShadow: '0 0 10px rgba(255, 215, 0, 0.5)'
        }}
      />
    </div>
  );
}

export default function TheRecordsProject() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const [bgIndex, setBgIndex] = useState(0);
  const [showLaunchOptions, setShowLaunchOptions] = useState(false);
  const navigate = useNavigate();

  // Background rotation effect
  useEffect(() => {
    const interval = setInterval(() => {
      setBgIndex((prev) => (prev + 1) % WALLPAPERS.length);
    }, 10000); // 10 seconds
    return () => clearInterval(interval);
  }, []);

  // 3-second delay for Access Granted
  useEffect(() => {
    if (isLoggedIn) {
      const t = setTimeout(() => setShowLaunchOptions(true), 3000);
      return () => clearTimeout(t);
    }
  }, [isLoggedIn]);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!username || !password) {
      setError("Please enter both username and password.");
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const cleanUsername = username.trim();
      const userRef = doc(db, "users", cleanUsername);
      const userSnap = await getDoc(userRef);

      if (userSnap.exists()) {
        const u = userSnap.data();
        if (u.password === password) {
          if (u.status === 'pending') {
            setError("Account pending approval");
          } else if (u.status === 'banned') {
            const reason = u.ban_reason || 'Violation of rules';
            setError(`You are banned. Reason: ${reason}`);
          } else {
            setIsLoggedIn(true);
          }
        } else {
          setError("Invalid credentials. Password incorrect.");
        }
      } else {
        setError("Invalid credentials. User not found.");
      }
    } catch (err) {
      console.error(err);
      setError("An error occurred connecting to the database.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ height: '100vh', width: '100vw', display: 'flex', position: 'relative', overflow: 'hidden', background: '#000' }}>
      
      {/* LEFT SIDE: Cinematic Background & Typography */}
      <div style={{ flexGrow: 1, position: 'relative', overflow: 'hidden' }}>
        
        {/* Animated Backgrounds */}
        <AnimatePresence mode="wait">
          <motion.div
            key={bgIndex}
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2.5, ease: "easeInOut" }}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              backgroundImage: `url(${WALLPAPERS[bgIndex]})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
        </AnimatePresence>

        {/* Gradient Overlay for Typography contrast */}
        <div style={{ 
          position: 'absolute', 
          bottom: 0, 
          left: 0, 
          width: '100%', 
          height: '50%', 
          background: 'linear-gradient(to top, rgba(0,0,0,0.8) 0%, transparent 100%)',
          zIndex: 1
        }} />

        {/* Top Left Back Button */}
        <div style={{ position: 'absolute', top: '32px', left: '48px', zIndex: 10 }}>
          <Link to="/" style={{ 
            display: 'inline-flex', 
            alignItems: 'center', 
            gap: '12px', 
            color: '#fff', 
            textDecoration: 'none', 
            fontWeight: 600, 
            fontSize: '1.1rem',
            background: 'rgba(0,0,0,0.3)',
            padding: '12px 24px',
            borderRadius: '100px',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255,255,255,0.1)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
            transition: 'background 0.3s, transform 0.2s'
          }}
            onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(0,0,0,0.6)'; e.currentTarget.style.transform = 'translateY(-2px)' }}
            onMouseOut={(e) => { e.currentTarget.style.background = 'rgba(0,0,0,0.3)'; e.currentTarget.style.transform = 'translateY(0)' }}
          >
            <ArrowLeft size={20} /> Back to sumeitideas
          </Link>
        </div>

        {/* Bottom Left Typography */}
        <div style={{ position: 'absolute', bottom: '64px', left: '64px', zIndex: 10 }}>
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.2 }}>
            <img src="/TheRecordsProject_Logo.ico" alt="Logo" style={{ height: '80px', filter: 'drop-shadow(0 4px 16px rgba(0,0,0,0.5))', marginBottom: '16px' }} />
            <h1 style={{ 
              fontFamily: "'Special Elite', cursive", 
              fontSize: '5rem', 
              color: '#fff', 
              lineHeight: '1.1',
              textShadow: '0 4px 24px rgba(0,0,0,0.8)',
              margin: 0
            }}>
              The<br/>Records<br/>Project
            </h1>
          </motion.div>
        </div>
      </div>

      {/* RIGHT SIDE: Authenticated / Login Sidebar */}
      <div style={{
        width: '450px',
        height: '100vh',
        background: 'rgba(10, 12, 16, 0.85)',
        backdropFilter: 'blur(50px)',
        borderLeft: '1px solid rgba(255,255,255,0.05)',
        boxShadow: '-20px 0 60px rgba(0,0,0,0.5)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        position: 'relative',
        zIndex: 20
      }}>
        
        {/* Subtle Edge Glow */}
        <div style={{ position: 'absolute', top: 0, left: '-1px', width: '1px', height: '100%', background: 'linear-gradient(to bottom, transparent, rgba(255,215,0,0.5), transparent)' }} />

        <div style={{ padding: '0 48px' }}>
          {!isLoggedIn ? (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            >
              <div style={{ marginBottom: '48px' }}>
                <Lock size={32} style={{ color: '#FFD700', marginBottom: '16px' }} />
                <h2 style={{ fontSize: '2.5rem', fontWeight: 600, color: '#fff', marginBottom: '8px', fontFamily: 'var(--font-heading)' }}>
                  Sign In
                </h2>
                <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '1rem', lineHeight: '1.5' }}>
                  Provide your clearance credentials to access the terminal.
                </p>
              </div>

              {error && (
                <motion.div 
                  initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
                  style={{ 
                    background: 'rgba(255, 71, 87, 0.1)', 
                    borderLeft: '3px solid #ff4757', 
                    color: '#ff4757', 
                    padding: '16px', 
                    marginBottom: '32px',
                    display: 'flex',
                    gap: '12px',
                    alignItems: 'center',
                    fontSize: '0.95rem',
                    fontWeight: 500
                  }}
                >
                  <AlertCircle size={20} style={{ flexShrink: 0 }} /> {error}
                </motion.div>
              )}

              <form onSubmit={handleLogin}>
                <FloatingInput 
                  type="text" 
                  label="Minecraft Username" 
                  value={username} 
                  onChange={(e) => setUsername(e.target.value)} 
                  disabled={isLoading}
                />
                <FloatingInput 
                  type="password" 
                  label="Password" 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)} 
                  disabled={isLoading}
                />

                <button 
                  type="submit" 
                  disabled={isLoading}
                  style={{
                    width: '100%',
                    marginTop: '24px',
                    padding: '18px',
                    background: 'linear-gradient(135deg, #FFD700 0%, #F39C12 100%)',
                    color: '#000',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '1.2rem',
                    fontWeight: 700,
                    cursor: isLoading ? 'not-allowed' : 'pointer',
                    boxShadow: '0 8px 24px rgba(255, 215, 0, 0.25)',
                    transition: 'transform 0.2s, box-shadow 0.2s',
                    opacity: isLoading ? 0.7 : 1
                  }}
                  onMouseOver={(e) => { if(!isLoading) { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 12px 32px rgba(255, 215, 0, 0.4)'; } }}
                  onMouseOut={(e) => { if(!isLoading) { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(255, 215, 0, 0.25)'; } }}
                >
                  {isLoading ? 'Authenticating...' : 'Access Terminal'}
                </button>
              </form>
            </motion.div>
          ) : !showLaunchOptions ? (
            <motion.div
              key="access-granted"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.5 }}
            >
              <div style={{ textAlign: 'center' }}>
                <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'rgba(76, 209, 55, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px', border: '2px solid rgba(76, 209, 55, 0.3)', boxShadow: '0 0 30px rgba(76, 209, 55, 0.2)' }}>
                  <Unlock size={36} style={{ color: '#4cd137' }} />
                </div>
                
                <h2 style={{ fontSize: '2.5rem', fontWeight: 600, color: '#fff', marginBottom: '16px', fontFamily: 'var(--font-heading)' }}>
                  Access Granted
                </h2>
                
                <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '1.1rem', lineHeight: '1.6', marginBottom: '40px' }}>
                  Welcome back, <strong style={{ color: '#fff' }}>{username}</strong>. <br/> Your secure session has been established.
                </p>
                
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', color: 'rgba(255,255,255,0.5)' }}>
                  <div style={{ width: '16px', height: '16px', borderRadius: '50%', border: '2px solid rgba(255,255,255,0.2)', borderTopColor: '#fff', animation: 'spin 1s linear infinite' }} />
                  <span>Loading dashboard...</span>
                </div>
                <style>{`@keyframes spin { 100% { transform: rotate(360deg); } }`}</style>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="launch-options"
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            >
              <div style={{ textAlign: 'center' }}>
                <img src="/TheRecordsProject_Logo.ico" alt="Logo" style={{ height: '72px', filter: 'drop-shadow(0 4px 16px rgba(0,0,0,0.5))', marginBottom: '24px' }} />
                
                <h2 style={{ fontSize: '2rem', fontWeight: 600, color: '#fff', marginBottom: '16px', fontFamily: 'var(--font-heading)' }}>
                  Launch Options
                </h2>
                
                <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '1.1rem', lineHeight: '1.6', marginBottom: '40px' }}>
                  The Records Project is best experienced through the native desktop app.
                </p>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <button 
                    style={{
                      width: '100%',
                      padding: '18px',
                      background: 'linear-gradient(135deg, #FFD700 0%, #F39C12 100%)',
                      color: '#000',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '1.1rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      boxShadow: '0 8px 24px rgba(255, 215, 0, 0.25)',
                      transition: 'transform 0.2s, box-shadow 0.2s'
                    }}
                    onMouseOver={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 12px 32px rgba(255, 215, 0, 0.4)'; }}
                    onMouseOut={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(255, 215, 0, 0.25)'; }}
                  >
                    Download Native App
                  </button>
                  
                  <button 
                    onClick={() => navigate('/apps/the-records-project/dashboard')}
                    style={{
                      width: '100%',
                      padding: '18px',
                      background: 'transparent',
                      color: '#fff',
                      border: '1px solid rgba(255,255,255,0.2)',
                      borderRadius: '8px',
                      fontSize: '1.1rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'background 0.3s, border-color 0.3s'
                    }}
                    onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.4)'; }}
                    onMouseOut={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)'; }}
                  >
                    Use the website version instead
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
