const detachedParam = 'window';
const readyMessage = 'skyspace-detached-editor-ready';
export const returnHomeEvent = 'skyspace-return-home';
let browserTab;
let pendingPopup;

function homeUrl() {
  return new URL('./', window.location.href);
}

function isWorkspace(candidate, homeOnly = false) {
  try {
    if (!candidate || candidate.closed || candidate === window) return false;
    const current = new URL(candidate.location.href);
    const home = homeUrl();
    return current.origin === home.origin && current.pathname === home.pathname
      && (!homeOnly || !current.searchParams.has('file'));
  } catch { return false; }
}

export function isDetachedEditor() {
  return new URLSearchParams(window.location.search).get(detachedParam) === '1';
}

export function acknowledgeDetachedEditor() {
  const opener = window.opener;
  if (!isDetachedEditor() || !isWorkspace(opener)) return;
  if (isWorkspace(opener.opener, true)) browserTab = opener.opener;
  else if (isWorkspace(opener)) browserTab = opener;
  if (browserTab) opener.postMessage(readyMessage, window.location.origin);
}

export function returnToWorkspace(event) {
  if (event && (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)) return;
  event?.preventDefault();

  const home = homeUrl();
  const previous = isDetachedEditor() ? browserTab : window.opener;

  if (isWorkspace(previous, !isDetachedEditor())) {
    if (previous.location.href === home.href) previous.dispatchEvent(new Event(returnHomeEvent));
    else previous.location.replace(home.href);
    previous.focus();
    window.close();
    return;
  }

  if (isDetachedEditor()) {
    const tab = window.open(home.href, '_blank');
    if (tab) {
      tab.focus();
      window.close();
      return;
    }
  }

  window.location.replace(home.href);
}

export function detachEditor(onError,save) {
  if (pendingPopup || isDetachedEditor()) return;

  const url = new URL(window.location.href);
  url.searchParams.set(detachedParam, '1');
  const width = Math.min(1200, window.screen.availWidth);
  const height = Math.min(850, window.screen.availHeight);
  const popup = window.open('about:blank', '_blank', 'popup,width=' + width + ',height=' + height);
  if (!popup) {
    onError('Allow pop-ups for Skyspace to open this file in its own window.');
    return;
  }

  pendingPopup = popup;
  const timeout = window.setTimeout(() => {
    cleanup();
    onError('The editor window did not finish opening. Your file is still open in this tab.');
  }, 10000);

  function cleanup() {
    window.clearTimeout(timeout);
    window.removeEventListener('message', ready);
    pendingPopup = null;
  }

  function ready(event) {
    if (event.origin !== url.origin || event.source !== popup || event.data !== readyMessage) return;
    cleanup();
    if (popup.closed) return;
    popup.focus();
    if (isWorkspace(window.opener, true)) window.close();
    else window.location.replace(homeUrl().href);
  }

  window.addEventListener('message', ready);
  void Promise.resolve(save()).then(saved=>{
    if(popup.closed)return;
    if(saved){popup.location.replace(url.href);return;}
    cleanup();popup.close();
    onError('The file could not be saved. Your edits are still open in this tab.');
  });
}
