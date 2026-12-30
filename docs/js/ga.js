// Google Analytics counts visits to this page and nothing else. The page address and title are fixed, so project ids, names, files and links never reach Google,
// and measuring stops right after the visit is counted. No ad storage anywhere; no analytics cookies for visitors from the EEA, the UK and Switzerland.
const ID = 'G-XNMVPNQNVC';
if (location.hostname === 'ai.harashyn.com') {
  window.dataLayer = window.dataLayer || [];
  const gtag = function () { dataLayer.push(arguments); };
  const ads = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
  gtag('consent', 'default', { ...ads, analytics_storage: 'granted' });
  gtag('consent', 'default', { ...ads, analytics_storage: 'denied', region: ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'GB', 'CH'] });
  gtag('js', new Date());
  const page = { page_location: 'https://ai.harashyn.com/', page_title: 'Harashyn AI Studio' };
  gtag('set', page);
  gtag('config', ID, { ...page, send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false });
  gtag('event', 'page_view', { ...page, send_to: ID, event_callback: () => { window['ga-disable-' + ID] = true; } });
  const s = document.createElement('script');
  s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
  document.head.append(s);
}
