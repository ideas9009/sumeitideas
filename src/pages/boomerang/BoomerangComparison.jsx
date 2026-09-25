import React from 'react';
import './comparison.css';

const comparisons = [
  {
    name: 'AirDrop', id: 'airdrop',
    paragraphs: [
      'AirDrop is a polished, built-in Apple sharing experience. Its native recipient ecosystem is Apple hardware—iPhone, iPad, and Mac—so a Windows, Linux, or ordinary Android device is not a native AirDrop destination. Apple’s guidance also requires Wi-Fi and Bluetooth to be enabled and receiving visibility to allow the sender.',
      'Boomerang takes an app-based approach: BLE discovery where available, mDNS fallback, and file delivery over a reachable local network. Its current implementation includes certificate-bound pairing and per-device receiving preferences; this remains an alpha release.',
      'Choose AirDrop when your household is already Apple-only and you want the smoothest built-in flow. Boomerang offers a common, local-first workflow across different ecosystems and generations. It does not claim universal compatibility, and newer Android-to-Apple sharing through Quick Share is a separate, device-dependent path.'
    ],
    sources: [['Apple: using AirDrop', 'https://support.apple.com/en-au/119857'], ['Google: Quick Share compatibility', 'https://support.google.com/android/answer/9286773?hl=en']]
  },
  {
    name: 'Quick Share', id: 'quick-share',
    paragraphs: [
      'Quick Share is excellent when the devices fit Google’s supported ecosystem: Android, Chromebooks, and selected Windows PCs. Its normal nearby workflow does not provide a native Linux client. Google also documents an iPhone, iPad, and Mac QR-code path on supported Android devices; that path uploads an encrypted package to Google servers for a limited time, so it is not the same as direct local transfer.',
      'Boomerang’s current code separates discovery from transport: BLE helps locate devices, while file data travels over the local network using TLS 1.3. Pairing is certificate-bound, and linked devices have configurable receiving permissions. These are implemented capabilities, not a completed compatibility certification.',
      'Choose Quick Share if its supported-device workflow meets your needs today. Boomerang’s alpha is available if you want to try an independent, local-first option that does not require a Google account for its core transfer design. We have not established that Boomerang is faster or more secure than Quick Share.'
    ],
    sources: [['Google: Android and Windows requirements', 'https://support.google.com/android/answer/13801258?hl=en'], ['Google: Android sharing and AirDrop support', 'https://support.google.com/android/answer/9286773?hl=en']]
  },
  {
    name: 'LocalSend', id: 'localsend',
    paragraphs: [
      'LocalSend is a free, open-source local-network sharing application available for Windows, macOS, Linux, Android, and iOS. Its official documentation describes HTTPS-encrypted transfers without needing an internet connection.',
      'Boomerang shares the local-first philosophy, but its current implementation adds a certificate-bound trust store, explicit first-contact verification, TLS 1.3-only transport, SHA-256 streaming checks, and incomplete-file protection. HTTPS is a protocol family rather than a guarantee of one TLS version; LocalSend’s effective TLS version depends on its implementation and runtime, so we do not claim it can simply be downgraded or that it is unsafe.',
      'LocalSend is a mature option to try today. Boomerang is available as an alpha release, with compatibility and reliability still under review. Boomerang is written around a small Rust/Tauri core, but we have not published a controlled memory or speed benchmark, so this page makes no “30 MB versus Flutter” claim. DeviceSync, clipboard cooperation, backups, and remote control are future ideas—not current advantages.'
    ],
    sources: [['LocalSend: official overview', 'https://localsend.org/'], ['LocalSend: project documentation', 'https://github.com/localsend/localsend']]
  }
];

export default function BoomerangComparison() {
  return <section className="bmg-comparison" aria-labelledby="bmg-comparison-title">
    <span className="bmg-comparison-eyebrow">Find your fit</span>
    <h2 id="bmg-comparison-title">How does Boomerang compare?</h2>
    <p className="bmg-comparison-intro">Different devices, different needs. Here is where AirDrop, Quick Share, LocalSend, and Boomerang fit—without pretending one tool wins everywhere.</p>
    <aside className="bmg-comparison-status">
      <strong>Boomerang v0.1.0 is available now as an alpha release.</strong> The alpha is available for Windows 10+ and macOS 10.13+. Direct downloads are above. Android 8+ is coming shortly to Google Play; Windows 7/8, Linux, and iOS are planned for later, not current downloads. This is not a stable release or a certification of every device. Making capable older hardware useful is part of Boomerang’s purpose, but compatibility depends on the operating system and available APIs; XP- and Vista-era support is not promised.
    </aside>
    {comparisons.map(item => <details key={item.id} id={'compare-' + item.id}>
      <summary>Boomerang vs {item.name}</summary>
      <div className="bmg-comparison-body">
        {item.paragraphs.map(text => <p key={text}>{text}</p>)}
        <p className="bmg-comparison-sources">Official sources: {item.sources.map(([label, href], i) => <React.Fragment key={href}>{i > 0 && ' · '}<a href={href}>{label}</a></React.Fragment>)}</p>
      </div>
    </details>)}
    <p className="bmg-comparison-date">Comparison checked September 25, 2026. Requirements can change; consult the linked documentation. No comparative performance, memory, or security benchmarks have been performed.</p>
  </section>;
}
