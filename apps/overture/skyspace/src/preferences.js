export const preferencesKey='overture-skyspace-preferences-v1';

export const canvasAppearances=['light','warm','dark'];
export const defaultPreferences=Object.freeze({showButtonLabels:false,defaultCanvasAppearance:'light'});

export function normalizePreferences(value) {
  const appearance=value?.defaultCanvasAppearance??value?.canvasAppearance??value?.appearance;
  return {
    showButtonLabels:value?.showButtonLabels===true,
    defaultCanvasAppearance:canvasAppearances.includes(appearance)?appearance:defaultPreferences.defaultCanvasAppearance,
  };
}

export function readLegacyPreferences(storage) {
  function read(key) {
    try {
      const raw=storage.getItem(key);
      if(raw===null)return undefined;
      try{return JSON.parse(raw);}catch{return raw;}
    }catch{return undefined;}
  }
  const prefs=read(preferencesKey);
  const appearance=prefs?.defaultCanvasAppearance??prefs?.canvasAppearance??prefs?.appearance
    ??read('overture-skyspace-canvas-appearance-v1')??read('overture-skyspace-appearance-v1')
    ??read('overture-skyspace-canvas-appearance')??read('overture-skyspace-appearance');
  return normalizePreferences({showButtonLabels:prefs?.showButtonLabels,defaultCanvasAppearance:appearance});
}

