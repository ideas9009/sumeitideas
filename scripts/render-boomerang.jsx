import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import BoomerangHome from '../src/pages/boomerang/BoomerangHome.jsx';

// The client renders the same component through the existing router.
// No separate crawler content, browser execution, or waitlist requests.
export function render() {
  return renderToString(<StaticRouter location="/apps/boomerang"><BoomerangHome /></StaticRouter>);
}
