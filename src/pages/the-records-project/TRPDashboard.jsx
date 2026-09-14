import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Building, Map, Users, Crown, Landmark, Coins, Shield, Swords, Home } from 'lucide-react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../firebase'; // Fixed import path

function BentoTile({ title, icon: Icon, children, color, gridArea }) {
  return (
    <div style={{
      gridArea,
      background: 'rgba(10, 12, 16, 0.4)',
      backdropFilter: 'blur(20px)',
      border: '1px solid rgba(255,255,255,0.05)',
      borderRadius: '24px',
      padding: '24px',
      display: 'flex',
      flexDirection: 'column',
      boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
      transition: 'transform 0.2s',
    }}
    onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
    onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
        <Icon size={24} style={{ color }} />
        <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#fff', margin: 0 }}>{title}</h3>
      </div>
      <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        {children}
      </div>
    </div>
  );
}

function StatRow({ dbValue, emcValue, dbLabel = "DB", emcLabel = "EMC", primaryColor, secondaryColor }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
      <div>
        <div style={{ fontSize: '2.5rem', fontWeight: 700, color: primaryColor, lineHeight: '1' }}>{dbValue}</div>
        <div style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.4)', fontWeight: 600, marginTop: '4px' }}>{dbLabel}</div>
      </div>
      <div style={{ width: '1px', height: '40px', background: 'rgba(255,255,255,0.1)' }} />
      <div>
        <div style={{ fontSize: '2.5rem', fontWeight: 700, color: secondaryColor, lineHeight: '1' }}>{emcValue}</div>
        <div style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.4)', fontWeight: 600, marginTop: '4px' }}>{emcLabel}</div>
      </div>
    </div>
  );
}

export default function TRPDashboard() {
  const [stats, setStats] = useState({
    townsDB: 0, townsEMC: '...',
    chunksDB: 0, chunksEMC: '...',
    resDB: 0, resEMC: '...',
    king: 'Loading...',
    capital: 'Loading...',
    balance: '...',
    allies: [],
    enemies: []
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const emcResponse = await fetch('/api/earthmc/v4/nations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: ["Byzantium"] })
        });
        
        let emcData = null;
        if (emcResponse.ok) {
          const res = await emcResponse.json();
          if (res && res.length > 0) {
            emcData = res[0];
          }
        }

        let usersCount = 0;
        let townsCount = 0;
        let totalChunks = 0;

        try {
          const usersSnap = await getDocs(collection(db, 'users'));
          usersCount = usersSnap.size;
          
          const townsSnap = await getDocs(collection(db, 'towns'));
          townsCount = townsSnap.size;
          townsSnap.forEach(doc => {
            const data = doc.data();
            totalChunks += (data.chunks || 0);
          });
        } catch (e) {
          console.warn("Firebase fetch failed (collections may not exist yet):", e);
        }

        setStats({
          townsDB: townsCount,
          townsEMC: emcData?.stats?.numTowns ?? '?',
          chunksDB: totalChunks,
          chunksEMC: emcData?.stats?.numTownBlocks ?? '?',
          resDB: usersCount,
          resEMC: emcData?.stats?.numResidents ?? '?',
          king: emcData?.king ?? 'Unknown',
          capital: emcData?.capital ?? 'Unknown',
          balance: emcData?.stats?.balance ?? 0,
          allies: emcData?.allies ?? [],
          enemies: emcData?.enemies ?? []
        });
      } catch (err) {
        console.error("Dashboard error:", err);
      } finally {
        setIsLoading(false);
      }
    }
    fetchData();
  }, []);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      style={{ display: 'flex', flexDirection: 'column', minHeight: '100%' }}
    >
      {/* Top Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '32px' }}>
        <div>
          <div style={{ color: '#FFD700', fontSize: '0.85rem', fontWeight: 700, letterSpacing: '1px', marginBottom: '2px' }}>NATION STATUS</div>
          <h1 style={{ fontFamily: "'Special Elite', cursive", color: '#fff', fontSize: '2.5rem', margin: 0, lineHeight: 1 }}>Byzantium</h1>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(0,0,0,0.5)', padding: '12px 24px', borderRadius: '100px', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,215,0,0.2)' }}>
          <Coins size={18} color="#FFD700" />
          <span style={{ color: '#FFD700', fontWeight: 700, fontSize: '1.2rem' }}>
            {isLoading ? '...' : stats.balance} G
          </span>
        </div>
      </div>

      {/* Grid Content */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '24px',
        gridTemplateAreas: `
          "towns chunks res"
          "king capital capital"
          "allies enemies war"
        `
      }}>
        {/* ROW 1 */}
        <BentoTile title="Towns" icon={Building} color="#3b82f6" gridArea="towns">
          <StatRow dbValue={stats.townsDB} emcValue={stats.townsEMC} primaryColor="#3b82f6" secondaryColor="#60a5fa" />
        </BentoTile>
        
        <BentoTile title="Chunks" icon={Map} color="#10b981" gridArea="chunks">
          <StatRow dbValue={stats.chunksDB} emcValue={stats.chunksEMC} primaryColor="#10b981" secondaryColor="#34d399" />
        </BentoTile>
        
        <BentoTile title="Residents" icon={Users} color="#f59e0b" gridArea="res">
          <StatRow dbValue={stats.resDB} emcValue={stats.resEMC} primaryColor="#f59e0b" secondaryColor="#fbbf24" />
        </BentoTile>

        {/* ROW 2 */}
        <BentoTile title="King" icon={Crown} color="#8b5cf6" gridArea="king">
          <div style={{ fontSize: '2.5rem', fontWeight: 700, color: '#8b5cf6' }}>{stats.king}</div>
        </BentoTile>

        <BentoTile title="Capital City" icon={Landmark} color="#ec4899" gridArea="capital">
          <div style={{ fontSize: '3rem', fontWeight: 700, color: '#ec4899' }}>{stats.capital}</div>
        </BentoTile>

        {/* ROW 3 */}
        <BentoTile title="Allies" icon={Shield} color="#34d399" gridArea="allies">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {stats.allies.length > 0 ? stats.allies.map(ally => (
              <span key={ally} style={{ background: 'rgba(52, 211, 153, 0.1)', color: '#34d399', padding: '6px 12px', borderRadius: '100px', fontSize: '0.9rem', fontWeight: 600, border: '1px solid rgba(52, 211, 153, 0.2)' }}>{ally}</span>
            )) : <span style={{ color: 'rgba(255,255,255,0.5)', fontStyle: 'italic' }}>No allies</span>}
          </div>
        </BentoTile>

        <BentoTile title="Enemies" icon={Swords} color="#ef4444" gridArea="enemies">
           <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {stats.enemies.length > 0 ? stats.enemies.map(enemy => (
              <span key={enemy} style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '6px 12px', borderRadius: '100px', fontSize: '0.9rem', fontWeight: 600, border: '1px solid rgba(239, 68, 68, 0.2)' }}>{enemy}</span>
            )) : <span style={{ color: 'rgba(255,255,255,0.5)', fontStyle: 'italic' }}>No enemies</span>}
          </div>
        </BentoTile>

        <BentoTile title="War Logs" icon={Home} color="#6366f1" gridArea="war">
           <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: '1.1rem', fontStyle: 'italic' }}>
             No active conflicts recorded in the region.
           </div>
        </BentoTile>
      </div>
    </motion.div>
  );
}
