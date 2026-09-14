import { useEffect } from 'react';

export function useRouteMeta(title, faviconPrefix) {
  useEffect(() => {
    if (title) {
      document.title = title;
    }

    if (faviconPrefix) {
      const links = document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]');
      links.forEach((link) => {
        const href = link.getAttribute('href');
        if (href) {
          const updatedHref = href.replace(
            /\/(?:sumeitideas-|boomerang-)?(favicon.*?|apple-touch-icon.*?)$/,
            `/${faviconPrefix}-$1`
          );
          if (updatedHref !== href) {
            link.setAttribute('href', updatedHref);
          }
        }
      });
    }
  }, [title, faviconPrefix]);
}

export default useRouteMeta;
