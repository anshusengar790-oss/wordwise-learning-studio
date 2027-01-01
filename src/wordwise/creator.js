export function socialLinks() {
  return `<div class="creator-social" role="group" aria-label="Creator social profiles">
    <a href="https://www.instagram.com/x.ansh.u/" target="_blank" rel="noopener noreferrer" aria-label="Anshu Sengar on Instagram (opens in a new tab)" title="Instagram">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>
    </a>
    <a href="https://github.com/anshusengar790-oss" target="_blank" rel="noopener noreferrer" aria-label="Anshu Sengar on GitHub (opens in a new tab)" title="GitHub">
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.86c-2.78.6-3.37-1.18-3.37-1.18-.45-1.15-1.1-1.45-1.1-1.45-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.52 2.34 1.08 2.91.83.09-.65.35-1.08.63-1.33-2.22-.25-4.56-1.11-4.56-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02A9.6 9.6 0 0 1 12 7.86c.85 0 1.7.11 2.5.34 1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v1.72c0 .27.18.58.69.48A10 10 0 0 0 12 2z"/></svg>
    </a>
    <a href="https://www.linkedin.com/in/anshu-sengar-2b09b0333/" target="_blank" rel="noopener noreferrer" aria-label="Anshu Sengar on LinkedIn (opens in a new tab)" title="LinkedIn">
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.5 8.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM4.8 10h3.4v9.5H4.8V10Zm5.6 0h3.3v1.3h.1a3.6 3.6 0 0 1 3.2-1.6c3.4 0 4 2.2 4 5.1v4.7h-3.4v-4.2c0-1 0-2.7-1.8-2.7s-2 1.2-2 2.6v4.3h-3.4V10Z"/></svg>
    </a>
  </div>`;
}

export function creatorFooter() {
  return `<div class="footer-credit"><span>© Wordwise Learning Studio</span><span>Created by Anshu Sengar</span></div>
    <div class="footer-links"><nav aria-label="Footer navigation"><a href="#/about">About</a><a href="#/contact">Contact</a><a href="#/privacy">Privacy</a></nav>${socialLinks()}</div>`;
}
