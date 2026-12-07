export const designs = {
  ink: {name:'Midnight', background:'#13264c', foreground:'#ffffff', accent:'#9db8ff'},
  light: {name:'Daylight', background:'#eef5ff', foreground:'#13264c', accent:'#345ca5'},
  violet: {name:'Orchid', background:'#49338b', foreground:'#ffffff', accent:'#d4b6ff'},
  ember: {name:'Ember', background:'#401521', foreground:'#fff1e9', accent:'#ff9a76', motif:'edge'},
  forest: {name:'Forest', background:'#133733', foreground:'#eaf9ec', accent:'#8bdfba', motif:'rule'},
  linen: {name:'Linen', background:'#f6efe3', foreground:'#39251e', accent:'#a34d38', motif:'rule'},
  blueprint: {name:'Blueprint', background:'#0e314b', foreground:'#edfaff', accent:'#6bdbf5', motif:'grid'},
  graphite: {name:'Graphite', background:'#242432', foreground:'#faf6ff', accent:'#beb5f6', motif:'edge'},
  sunrise: {name:'Sunrise', background:'#ffe1c8', foreground:'#532737', accent:'#a13955', motif:'edge'},
};

export const slideSizes = {
  wide: {name:'Widescreen (16:9)', ratio:16/9},
  classic: {name:'Standard (4:3)', ratio:4/3},
  square: {name:'Square (1:1)', ratio:1},
  portrait: {name:'Portrait (9:16)', ratio:9/16},
};
export const designVariants = {original:'Original',soft:'Soft',contrast:'High contrast',cool:'Cool accent'};

export const transitionGroups = {
  Subtle: {'none':'None','fade':'Fade','dissolve':'Dissolve','dip':'Fade through black'},
  Movement: {'slide':'Slide in','push':'Push','cover':'Cover','uncover':'Uncover','split':'Split','wipe':'Wipe','reveal':'Reveal','blinds':'Blinds'},
  Dynamic: {'morph':'Morph','zoom':'Zoom','rotate':'Rotate','flip':'Flip','iris':'Iris','stretch':'Stretch','flash':'Flash'},
};
export const transitionLabels = Object.assign({},...Object.values(transitionGroups));
export const directions = {left:'From left',right:'From right',up:'From top',down:'From bottom'};
export const directionalTransitions = ['slide','push','cover','uncover','split','wipe','reveal','blinds','flip'];

export const effectGroups = {
  Entrance: {appear:'Appear', fadeIn:'Fade in', flyIn:'Fly in', floatIn:'Float in', zoomIn:'Zoom in', bounceIn:'Bounce in', spinIn:'Spin in', wipeIn:'Wipe in'},
  Emphasis: {pulse:'Pulse', spin:'Spin', grow:'Grow and shrink', sway:'Sway', teeter:'Teeter', flash:'Flash', brighten:'Brighten', dim:'Dim'},
  Exit: {disappear:'Disappear', fadeOut:'Fade out', flyOut:'Fly out', floatOut:'Float out', zoomOut:'Zoom out', spinOut:'Spin out', wipeOut:'Wipe out'},
  'Motion paths': {line:'Line', arc:'Arc', zigzag:'Zigzag', loop:'Loop', bouncePath:'Bounce path'},
};
export const effectLabels = Object.assign({},...Object.values(effectGroups));
export const directionalEffects = ['flyIn','floatIn','wipeIn','flyOut','floatOut','wipeOut','line','arc','zigzag','loop','bouncePath'];
export const triggers = {click:'On click',with:'With previous',after:'After previous'};
export const slideCues = {none:'None',chime:'Chime',tick:'Tick'};

export const defaultTransition = {effect:'none',direction:'right',duration:500,onClick:true,after:null,sound:'none'};
export const defaultAnimation = {effect:'fadeIn',direction:'right',duration:600,delay:0,repeat:1,trigger:'click',distance:30};
export const maxAnimations = 80;

const ownKey = (map,value,fallback) => Object.hasOwn(map,value) ? value : fallback;
const boundedNumber = (value,min,max,fallback) => typeof value === 'number' && Number.isFinite(value) ? Math.min(max,Math.max(min,Math.round(value))) : fallback;
const validColor = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
export const sizeFor = slide => slideSizes[ownKey(slideSizes,slide.size,'wide')];
export function designFor(slide) {
  const base = designs[ownKey(designs,slide.theme,'ink')];
  switch (slide.designVariant) {
    case 'soft': return {...base,background:'#f5eeeb',foreground:'#32232a',accent:base.background};
    case 'contrast': return {...base,background:'#110d17',foreground:'#ffffff',accent:'#ffcb5c'};
    case 'cool': return {...base,accent:'#28a9bf'};
    default: return base;
  }
}

export function normalizeBackground(slide) {
  return {
    backgroundEnd:validColor(slide.backgroundEnd) ? slide.backgroundEnd : undefined,
    backgroundAngle:boundedNumber(slide.backgroundAngle,0,360,135),
    hideMotif:slide.hideMotif === true,
    designVariant:ownKey(designVariants,slide.designVariant,'original'),
  };
}

export function normalizeTransition(value, legacy) {
  const data = value && typeof value === 'object' ? value : {};
  const after = boundedNumber(data.after,500,120000,null);
  return {
    effect:ownKey(transitionLabels,data.effect ?? legacy,'none'),
    direction:ownKey(directions,data.direction,'right'),
    duration:boundedNumber(data.duration,100,10000,500),
    onClick:data.onClick !== false || after === null,
    after,
    sound:ownKey(slideCues,data.sound,'none'),
  };
}

export function normalizeAnimations(value, objectIds) {
  if (!Array.isArray(value)) return [];
  return value.slice(0,maxAnimations).flatMap(entry => {
    if (!entry || !objectIds.has(entry.objectId) || !Object.hasOwn(effectLabels,entry.effect)) return [];
    return [{
      objectId:objectIds.get(entry.objectId),
      effect:entry.effect,
      direction:ownKey(directions,entry.direction,'right'),
      duration:boundedNumber(entry.duration,100,10000,600),
      delay:boundedNumber(entry.delay,0,15000,0),
      repeat:boundedNumber(entry.repeat,1,10,1),
      trigger:ownKey(triggers,entry.trigger,'click'),
      distance:boundedNumber(entry.distance,5,90,30),
    }];
  });
}

export function animationBatches(entries) {
  const batches = [];
  let batch;
  let previousStart = 0;
  let previousEnd = 0;
  for (const entry of entries ?? []) {
    if (!batch || entry.trigger === 'click') {
      batch = {onClick:entry.trigger === 'click',steps:[],length:0};
      batches.push(batch);
      previousStart = 0;
      previousEnd = 0;
    }
    const start = (entry.trigger === 'with' ? previousStart : previousEnd) + entry.delay;
    const end = start + entry.duration * entry.repeat;
    previousStart = start;
    previousEnd = end;
    batch.steps.push({entry,start,end});
    batch.length = Math.max(batch.length,end);
  }
  return batches;
}

export function animationKind(effect) {
  return Object.keys(effectGroups).find(group => Object.hasOwn(effectGroups[group],effect));
}
