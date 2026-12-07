const offsets = {left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
const vector = (direction,amount) => offsets[direction].map(value => value * amount);
const move = (x,y) => 'translate(' + x + '%, ' + y + '%)';
const origin = move(0,0);
const wipe = (direction,value) => {
  const sides = {left:[0,value,0,0],right:[0,0,0,value],up:[0,0,value,0],down:[value,0,0,0]};
  return 'inset(' + sides[direction].map(side => side + '%').join(' ') + ')';
};
const inFrom = (transform, opacity = 0) => [{transform,opacity},{transform:'none',opacity:1}];
const outTo = (transform, opacity = 0) => inFrom(transform,opacity).reverse();
function blinds(direction,amount) {
  const stripes = Array.from({length:8},(_,index) => {
    const a = index * 12.5;
    const b = a + amount * 12.5;
    return [[0,a],[100,a],[100,b],[0,b]];
  }).flat();
  const orient = ([x,y]) => ({up:[x,y],down:[x,100-y],left:[y,x],right:[100-y,x]}[direction]);
  return 'polygon(' + stripes.map(point => orient(point).map(value => value + '%').join(' ')).join(',') + ')';
}

export function transitionFrames(effect,direction,outgoing = false) {
  const [x,y] = vector(direction,100);
  const reveal = [{clipPath:wipe(direction,100)},{clipPath:wipe(direction,0)}];
  if (outgoing) {
    if (effect === 'push' || effect === 'uncover') return outTo(move(-x,-y),1);
    if (effect === 'dip') return [{opacity:1},{opacity:0,offset:.5},{opacity:0}];
    return null;
  }
  switch (effect) {
    case 'none':
    case 'uncover': return null;
    case 'fade': return [{opacity:0},{opacity:1}];
    case 'morph': return [{opacity:0},{opacity:1}];
    case 'dissolve': return [{opacity:0,filter:'blur(12px)'},{opacity:.6,filter:'blur(5px)'},{opacity:1,filter:'blur(0)'}];
    case 'dip': return [{opacity:0},{opacity:0,offset:.3},{opacity:1}];
    case 'slide':
    case 'cover':
    case 'push': return inFrom(move(x,y),1);
    case 'split': return [{clipPath: x ? 'inset(0 50%)' : 'inset(50% 0)'},{clipPath:'inset(0)'}];
    case 'wipe': return reveal;
    case 'reveal': return [{clipPath:wipe(direction,85),opacity:.2,transform:move(x/8,y/8)},{clipPath:wipe(direction,0),opacity:1,transform:origin}];
    case 'blinds': return [{clipPath:blinds(direction,0)},{clipPath:blinds(direction,1)}];
    case 'zoom': return inFrom('scale(.72)');
    case 'rotate': return inFrom('scale(.85) rotate(-12deg)');
    case 'flip': return inFrom('perspective(900px) ' + (x ? 'rotateY(' + x * .9 + 'deg)' : 'rotateX(' + y * .9 + 'deg)'));
    case 'iris': return [{clipPath:'circle(0%)'},{clipPath:'circle(75%)'}];
    case 'stretch': return inFrom('scaleX(.12)');
    case 'flash': return [{filter:'brightness(3)',opacity:.3},{filter:'brightness(1)',opacity:1}];
    default: return null;
  }
}

export function animationFrames({effect,direction}, {x,y}) {
  const [dx,dy] = vector(direction,100);
  const [fx,fy] = vector(direction,28);
  const reveal = [{clipPath:wipe(direction,100)},{clipPath:wipe(direction,0)}];
  const path = (dx,dy) => ({translate:dx + 'px ' + dy + 'px'});
  switch (effect) {
    case 'appear': return [{opacity:1},{opacity:1}];
    case 'fadeIn': return inFrom('none');
    case 'flyIn': return inFrom(move(dx,dy));
    case 'floatIn': return inFrom(move(fx,fy));
    case 'zoomIn': return inFrom('scale(.25)');
    case 'bounceIn': return [{opacity:0,transform:'translateY(-35%) scale(.65)'},{opacity:1,transform:'translateY(7%) scale(1.1)'},{transform:'translateY(-4%)'},{transform:'none'}];
    case 'spinIn': return inFrom('scale(.3) rotate(-180deg)');
    case 'wipeIn': return reveal;
    case 'pulse': return [{transform:'scale(1)'},{transform:'scale(1.1)'},{transform:'scale(1)'}];
    case 'spin': return [{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}];
    case 'grow': return [{transform:'scale(1)'},{transform:'scale(1.3)'},{transform:'scale(1)'}];
    case 'sway': return [{transform:origin},{transform:'translateX(-12%)'},{transform:'translateX(12%)'},{transform:origin}];
    case 'teeter': return [{transform:'rotate(0deg)'},{transform:'rotate(-9deg)'},{transform:'rotate(9deg)'},{transform:'rotate(0deg)'}];
    case 'flash': return [{opacity:1},{opacity:.2},{opacity:1}];
    case 'brighten': return [{filter:'brightness(1)'},{filter:'brightness(1.6)'},{filter:'brightness(1)'}];
    case 'dim': return [{opacity:1},{opacity:.35},{opacity:1}];
    case 'disappear': return [{opacity:0},{opacity:0}];
    case 'fadeOut': return outTo('none');
    case 'flyOut': return outTo(move(dx,dy));
    case 'floatOut': return outTo(move(fx,fy));
    case 'zoomOut': return outTo('scale(.25)');
    case 'spinOut': return outTo('scale(.3) rotate(180deg)');
    case 'wipeOut': return reveal.reverse();
    case 'line': return [path(0,0),path(x,y)];
    case 'arc': return [path(0,0),path(x*.25-y*.65,y*.25+x*.65),path(x,y)];
    case 'zigzag': return [path(0,0),path(x*.3-y*.35,y*.3+x*.35),path(x*.65+y*.35,y*.65-x*.35),path(x,y)];
    case 'loop': return [path(0,0),path(x*.4-y*.45,y*.4+x*.45),path(x,y),path(x*.4+y*.45,y*.4-x*.45),path(0,0)];
    case 'bouncePath': return [path(0,0),path(x*.33-y*.5,y*.33+x*.5),path(x*.55,y*.55),path(x*.76-y*.25,y*.76+x*.25),path(x,y)];
    default: return [];
  }
}

export function motionVector(direction,distance,rect) {
  const [x,y] = vector(direction,distance / 100);
  return {x:x * rect.width,y:y * rect.height};
}

export function playCue(audio,sound) {
  if (!audio || sound === 'none') return;
  const start = audio.currentTime;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  const length = sound === 'tick' ? .075 : .32;
  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(sound === 'tick' ? 440 : 660,start);
  if (sound === 'chime') oscillator.frequency.setValueAtTime(880,start + .10);
  gain.gain.setValueAtTime(.07,start);
  gain.gain.exponentialRampToValueAtTime(.001,start + length);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.onended = () => {oscillator.disconnect();gain.disconnect();};
  oscillator.start(start);
  oscillator.stop(start + length);
}
