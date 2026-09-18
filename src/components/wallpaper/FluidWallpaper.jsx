import { memo, useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring, useReducedMotion } from 'framer-motion';
import './fluid-wallpaper.css';

import { WALLPAPER_THEMES } from './palettes';

// Decorative and application-independent. No settings, storage, or global CSS.
function FluidWallpaper({ theme = 'aurora', appearance = 'dark', quality = 'subtle', speed = 'normal', interactive = true }) {
  const palette = WALLPAPER_THEMES[theme] || WALLPAPER_THEMES.aurora;
  const reducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(() => !document.hidden);
  const [finePointer, setFinePointer] = useState(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const smoothX = useSpring(x, { damping: 45, stiffness: 35, mass: 5 });
  const smoothY = useSpring(y, { damping: 45, stiffness: 35, mass: 5 });
  const minimal = theme === 'minimal';
  const animated = !minimal && quality !== 'static' && speed !== 'static' && !reducedMotion;
  const follow = animated && quality === 'full' && interactive && visible && finePointer;

  useEffect(() => {
    const query = window.matchMedia('(hover: hover) and (pointer: fine)');
    const pointer = () => setFinePointer(query.matches);
    const visibility = () => setVisible(!document.hidden);
    pointer();
    query.addEventListener('change', pointer);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      query.removeEventListener('change', pointer);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, []);
  useEffect(() => {
    if (!follow) { smoothX.jump(0); smoothY.jump(0); x.set(0); y.set(0); return; }
    const move = event => {
      // Explicit pixel range; bounded travel instead of percentage/px ambiguity.
      x.set((event.clientX / window.innerWidth - 0.5) * 120);
      y.set((event.clientY / window.innerHeight - 0.5) * 120);
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, [follow, x, y, smoothX, smoothY]);

  return <div aria-hidden="true" className="fluid-wallpaper" data-quality={minimal ? 'minimal' : quality}
    data-animated={animated} data-appearance={appearance}
    style={{ backgroundColor: palette[appearance] || palette.dark, '--fluid-speed': speed === 'slow' ? 1.6 : speed === 'fast' ? 0.7 : 1,
      '--fluid-play': visible ? 'running' : 'paused' }}>
    {!minimal && <div className="fluid-wallpaper-mesh">
      {palette.colors.slice(0, quality === 'subtle' ? 3 : 4).map((color, i) => <motion.div key={i}
        className={`fluid-wallpaper-orbit fluid-wallpaper-orbit-${i}`} style={i === 3 ? { x: smoothX, y: smoothY } : undefined}>
        <div className="fluid-wallpaper-blob" style={{ backgroundColor: color }} />
      </motion.div>)}
    </div>}
  </div>;
}
export default memo(FluidWallpaper);
