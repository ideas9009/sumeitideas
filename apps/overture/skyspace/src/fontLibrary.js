import {useWorkspaceSetting} from './workspace.js';
import {updateSetting} from './workspaceStore.js';
import {fontsKey} from './storageMigration.js';
import {googleFontGroups, isFontName} from './scriptFonts.js';

export const starterFontNames = Object.values(googleFontGroups).flat();

export const fontFamilyStyle = family => ({fontFamily: JSON.stringify(family) + ', sans-serif'});

function cleanFonts(items) {
  return [...new Set(items.filter(isFontName))];
}
export function useSavedFonts() {
  return cleanFonts(useWorkspaceSetting(fontsKey));
}
export async function setFontSaved(family,saved) {
  if(!isFontName(family))return false;
  return updateSetting(fontsKey,items=>{
    const fonts=new Set(cleanFonts(items));
    if(saved)fonts.add(family);
    else fonts.delete(family);
    return [...fonts].sort((a,b)=>a.localeCompare(b));
  });
}

export async function fetchFontCatalog() {
  const timeout = () => ({signal: AbortSignal.timeout(6000)});
  const requests = [
    fetch('https://api.fontsource.org/v1/fonts', timeout()).then(async response => {
      if (!response.ok) throw new Error('Fontsource is unavailable');
      const data = await response.json();
      return data.map(item => item.family);
    }),
    fetch('https://fonts.google.com/metadata/fonts', timeout()).then(async response => {
      if (!response.ok) throw new Error('Google Fonts catalog is unavailable');
      const data = JSON.parse((await response.text()).replace(/^\)\]\}'\s*/, ''));
      return data.familyMetadataList.map(item => item.family);
    }),
  ];
  const results = await Promise.allSettled(requests);
  const names = results.flatMap(result => result.status === 'fulfilled' ? result.value.filter(isFontName) : []);
  return {names: [...new Set([...starterFontNames, ...names])].sort((a,b) => a.localeCompare(b)), available: names.length > 0};
}
