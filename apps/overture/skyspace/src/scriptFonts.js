export const googleFontGroups = {
  "Sans serif": [
    "ABeeZee",
    "Albert Sans",
    "Alegreya Sans",
    "Archivo",
    "Archivo Narrow",
    "Arimo",
    "Asap",
    "Assistant",
    "Barlow",
    "Barlow Condensed",
    "Cabin",
    "Cairo",
    "Catamaran",
    "Chivo",
    "DM Sans",
    "Dosis",
    "Figtree",
    "Fira Sans",
    "Geist",
    "Heebo",
    "Hind",
    "IBM Plex Sans",
    "Instrument Sans",
    "Inter",
    "Josefin Sans",
    "Kanit",
    "Karla",
    "Lato",
    "Lexend",
    "Libre Franklin",
    "Manrope",
    "Montserrat",
    "Mulish",
    "Noto Sans",
    "Nunito",
    "Nunito Sans",
    "Open Sans",
    "Oswald",
    "Outfit",
    "Overpass",
    "Plus Jakarta Sans",
    "Poppins",
    "Public Sans",
    "Quicksand",
    "Raleway",
    "Roboto",
    "Roboto Condensed",
    "Rubik",
    "Sora",
    "Source Sans 3",
    "Space Grotesk",
    "Titillium Web",
    "Ubuntu",
    "Work Sans"
  ],
  "Serif": [
    "Alegreya",
    "Bitter",
    "Bodoni Moda",
    "Cormorant Garamond",
    "Crimson Text",
    "DM Serif Display",
    "EB Garamond",
    "Fraunces",
    "Inria Serif",
    "Instrument Serif",
    "Libre Baskerville",
    "Lora",
    "Merriweather",
    "Noto Serif",
    "Old Standard TT",
    "Playfair Display",
    "PT Serif",
    "Roboto Slab",
    "Source Serif 4",
    "Spectral",
    "STIX Two Text",
    "Vollkorn"
  ],
  "Monospace": [
    "Fira Code",
    "IBM Plex Mono",
    "Inconsolata",
    "JetBrains Mono",
    "Roboto Mono",
    "Source Code Pro",
    "Space Mono"
  ],
  "Display and handwriting": [
    "Abril Fatface",
    "Anton",
    "Bebas Neue",
    "Caveat",
    "Cinzel",
    "Dancing Script",
    "Lobster",
    "Pacifico",
    "Permanent Marker",
    "Righteous"
  ],
  "Devanagari": [
    "Baloo 2",
    "Mukta",
    "Noto Sans Devanagari",
    "Noto Serif Devanagari",
    "Palanquin",
    "Tiro Devanagari Hindi",
    "Yantramanav"
  ]
};
export const isFontName = name => typeof name === 'string' && /^[\p{L}\p{M}\p{N} .&'()-]{1,100}$/u.test(name) && Boolean(name.trim());
export const systemFontNames = ['Arial', 'Aptos', 'Calibri', 'Georgia', 'Times New Roman', 'Verdana', 'Courier New', 'Segoe UI'];

const stylesheets = new Map();
const genericFamilies = new Set(['sans-serif','serif','monospace','cursive','fantasy','system-ui','ui-serif','ui-sans-serif','ui-monospace','ui-rounded']);

export function loadScriptFont(family) {
  if (!isFontName(family)) return Promise.resolve(false);
  if (systemFontNames.includes(family) || genericFamilies.has(family.toLowerCase())) return Promise.resolve(false);
  if (stylesheets.has(family)) return stylesheets.get(family);

  const link = document.createElement('link');
  const query = new URLSearchParams({family, display: 'swap'});
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?' + query;
  const pending = new Promise(resolve => {
    const timeout = setTimeout(fail, 8000);
    function fail() {
      clearTimeout(timeout);
      link.remove();
      stylesheets.delete(family);
      resolve(false);
    }
    link.addEventListener('error', fail, {once: true});
    link.addEventListener('load', () => {
      clearTimeout(timeout);
      resolve(true);
    }, {once: true});
  });
  stylesheets.set(family, pending);
  document.head.append(link);
  return pending;
}

export function loadDocumentFonts(sheet) {
  for (const node of sheet.querySelectorAll('font[face], [style*="font-family"]')) {
    const stack = node.getAttribute('face') || node.style.fontFamily;
    for (const family of stack.split(',')) {
      loadScriptFont(family.trim().replace(/^['"]|['"]$/g, ''));
    }
  }
}
