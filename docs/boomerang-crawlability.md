# Boomerang product page: deployment checks

The existing npm build now renders BoomerangHome through React's server renderer
into dist/apps/boomerang/index.html after Vite builds both website entry points.
The existing client router mounts the same component; this is a static snapshot
with client rendering, not a separate crawler version or an SSR runtime.
Native details/summary comparisons work before JavaScript executes.

The included public/_redirects sends /apps/boomerang to the canonical
/apps/boomerang/ path. Vite preview mirrors this redirect. No account-level routing or bot settings were
changed. Do not add a catch-all rewrite that masks the generated product HTML.

After deploying:

1. Request /apps/boomerang directly and verify its initial HTML contains the
   comparison paragraphs, product metadata, and only one canonical.
2. Check both trailing-slash variants and their final canonical behavior.
3. Verify robots.txt, sitemap.xml and both llms.txt files return text/XML with
   appropriate content types, not the portfolio shell.
4. Test a direct product-page refresh, a return to the portfolio, and both
   Investments versions. Check with JavaScript disabled as well.
5. Use search-engine URL inspection to check the deployed HTML and indexing.
   Submit the existing sitemap through the owner's webmaster account.
6. Retry AI retrieval. If it fails, inspect hosting request/security logs before
   attributing the failure to robots rules. Do not broadly disable protection.

Comparison sources are linked on the page, checked 2026-09-18. Revise the
prerelease and compatibility statements when verified release information changes.
llms.txt is supplementary; no indexing, rankings, or AI citations are guaranteed.

Current limitation: other portfolio routes still use the existing client-rendered
HTML shell. Investments entry points and visual styles were not redesigned.
