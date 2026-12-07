import React from 'react';

export function LegalDraft({terms}){
  return <article className="account-legal">
    <p><strong>Draft for review</strong> · Operator [Company name] · Contact [Privacy and support contact] · Jurisdiction [Jurisdiction]</p>
    {terms?<><h3>Using the test workspace</h3><p>Use this preview for disposable test files. Keep your own copies of documents you need and use the service only for content you have permission to store.</p>
      <h3>Your files and account</h3><p>You keep ownership of your files. If you enable sync when it becomes available, you authorize [Company name] to store and transfer the files you select across your signed-in devices. You can remove the account and request deletion or an export in account settings.</p>
      <h3>Availability and legal terms</h3><p>Offline only, Synced and Live AI session are distinct modes. The test account service may be interrupted or reset. [Insert reviewed test terms, governing law and dispute process, subject to mandatory consumer rights.]</p></>
    :<><h3>What Skyspace stores</h3>
      <ul><li><strong>Offline only</strong> is the default. Files are stored in this browser.</li><li><strong>Synced</strong> will store files you select on the server until you delete them. File sync is unavailable in this sign-in preview.</li><li><strong>Live AI session</strong> is planned as a temporary mode and is currently unavailable.</li></ul>
      <h3>Sign-in and retention</h3><p>Google or Microsoft provides your account identifier and any available email and display name. [Company name] uses these to identify your account and run sign-in. The service retains linked identities until you unlink them or delete the account. Sessions expire after seven days or on revocation. Sign-in flow records expire after ten minutes. [Confirm service log and backup retention before launch.]</p>
      <h3>Hosting and service providers</h3><p>Render hosts the test API and database. Cloudflare provides DNS for the custom domain. Google and Microsoft handle their respective sign-in flows under their own privacy notices. [Confirm operator details, processing locations and transfer safeguards before launch.]</p>
      <h3>Access, export and deletion</h3><p>Use account settings to export cloud data or delete the cloud account. Contact [Privacy and support contact] for correction, erasure, grievances, or other rights applicable to you under India’s DPDP framework or the GDPR. Local files stay in this browser when you sign out or delete your cloud account.</p></>}
  </article>;
}
