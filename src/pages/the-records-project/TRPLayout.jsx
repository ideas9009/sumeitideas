import React, { useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Home, 
  Building2, 
  Users, 
  Briefcase, 
  Store, 
  MessageSquare, 
  UserCircle, 
  ShieldAlert, 
  Settings, 
  Grid, 
  Map as MapIcon,
  LogOut,
  Info
} from 'lucide-react';

const WALLPAPER = '/trp-wallpapers/1.png';

const SIDEBAR_ITEMS = [
  { path: '/apps/the-records-project/dashboard', label: 'Home', icon: Home, color: '#3b82f6' }, // Blue
  { path: '/apps/the-records-project/towns', label: 'Town Registry', icon: Building2, color: '#10b981' }, // Green
  { path: '/apps/the-records-project/citizens', label: 'Citizen Directory', icon: Users, color: '#f59e0b' }, // Amber
  { path: '/apps/the-records-project/jobs', label: 'Job Board', icon: Briefcase, color: '#ef4444' }, // Red
  { path: '/apps/the-records-project/shops', label: 'Shop Showcase', icon: Store, color: '#8b5cf6' }, // Purple
  { path: '/apps/the-records-project/chat', label: 'Global Chat', icon: MessageSquare, color: '#06b6d4' }, // Cyan
  { path: '/apps/the-records-project/profile', label: 'My Profile', icon: UserCircle, color: '#ec4899' }, // Pink
  { path: '/apps/the-records-project/admin', label: 'Admin Panel', icon: ShieldAlert, color: '#dc2626' }, // Dark Red
  { path: '/apps/the-records-project/settings', label: 'Settings', icon: Settings, color: '#64748b' }, // Slate
  { path: '/apps/the-records-project/dlc', label: 'Expansion Packs', icon: Grid, color: '#f97316' }, // Orange
  { path: '/apps/the-records-project/map', label: 'Live EarthMC Map', icon: MapIcon, color: '#84cc16' } // Lime
];

function SidebarItem({ item, isActive }) {
  const Icon = item.icon;
  return (
    <Link to={item.path} style={{ textDecoration: 'none' }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
        padding: '14px 20px',
        borderRadius: '12px',
        marginBottom: '8px',
        background: isActive ? `${item.color}20` : 'transparent', // 20 hex is approx 12% opacity
        border: `1px solid ${isActive ? `${item.color}40` : 'transparent'}`,
        color: isActive ? '#fff' : 'rgba(255,255,255,0.6)',
        transition: 'all 0.2s ease',
        cursor: 'pointer'
      }}
      onMouseOver={(e) => {
        if (!isActive) {
          e.currentTarget.style.background = 'rgba(255,255,255,0.05)';
          e.currentTarget.style.color = '#fff';
        }
      }}
      onMouseOut={(e) => {
        if (!isActive) {
          e.currentTarget.style.background = 'transparent';
          e.currentTarget.style.color = 'rgba(255,255,255,0.6)';
        }
      }}
      >
        <Icon size={22} color={isActive ? item.color : 'currentColor'} />
        <span style={{ fontSize: '1rem', fontWeight: isActive ? 600 : 500 }}>{item.label}</span>
      </div>
    </Link>
  );
}

export default function TRPLayout() {
  const location = useLocation();

  return (
    <div style={{ 
      minHeight: '100vh', 
      background: '#000', 
      position: 'relative',
      overflow: 'hidden',
      fontFamily: "'Inter', sans-serif",
      display: 'flex'
    }}>
      {/* Persistent Cinematic Background */}
      <div style={{
        position: 'absolute',
        top: 0, left: 0, right: 0, bottom: 0,
        backgroundImage: `url(${WALLPAPER})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        opacity: 0.6,
        zIndex: 0
      }} />

      {/* Main Container with iOS 26 entry animation applied once on initial load */}
      <motion.div
        initial={{ scale: 1.15, opacity: 0, filter: 'blur(25px)', y: 20 }}
        animate={{ scale: 1, opacity: 1, filter: 'blur(0px)', y: 0 }}
        transition={{ type: "spring", stiffness: 120, damping: 15, mass: 1 }}
        style={{
          position: 'relative',
          zIndex: 10,
          width: '100%',
          height: '100vh',
          display: 'flex',
          padding: '24px',
          gap: '24px'
        }}
      >
        {/* The Glass Sidebar */}
        <div style={{
          width: '280px',
          height: '100%',
          background: 'rgba(10, 12, 16, 0.4)',
          backdropFilter: 'blur(25px)',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: '24px',
          boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}>
          {/* Sidebar Header / Logo */}
          <div style={{ padding: '32px 24px 24px' }}>
            <h1 style={{ 
              fontFamily: "'Special Elite', cursive", 
              fontSize: '1.8rem', 
              color: '#fff', 
              lineHeight: '1.1',
              margin: 0
            }}>
              The<br/>Records<br/>Project
            </h1>
          </div>

          {/* Scrollable Nav Items */}
          <div style={{ 
            flexGrow: 1, 
            overflowY: 'auto', 
            padding: '0 16px',
            // Custom scrollbar styling in inline CSS is tricky, we rely on standard for now or global CSS
          }}>
            {SIDEBAR_ITEMS.map(item => (
              <SidebarItem 
                key={item.path} 
                item={item} 
                isActive={location.pathname === item.path || location.pathname.startsWith(item.path + '/')} 
              />
            ))}
          </div>

          {/* Footer Actions */}
          <div style={{ padding: '16px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
             <SidebarItem item={{ path: '/apps/the-records-project/about', label: 'About', icon: Info, color: '#3b82f6' }} isActive={location.pathname === '/apps/the-records-project/about'} />
             <Link to="/apps/the-records-project" style={{ textDecoration: 'none' }}>
                <div style={{
                  display: 'flex', alignItems: 'center', gap: '16px', padding: '14px 20px',
                  borderRadius: '12px', color: '#ef4444', transition: 'background 0.2s'
                }}
                onMouseOver={(e) => e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'}
                onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  <LogOut size={22} />
                  <span style={{ fontSize: '1rem', fontWeight: 500 }}>Logout</span>
                </div>
             </Link>
          </div>
        </div>

        {/* The Main Content Area (Outlet) */}
        <div style={{
          flexGrow: 1,
          height: '100%',
          overflowY: 'auto',
          borderRadius: '24px',
          // We don't blur the background here, let the child components handle their own bento boxes
        }}>
          <Outlet />
        </div>
      </motion.div>
    </div>
  );
}
