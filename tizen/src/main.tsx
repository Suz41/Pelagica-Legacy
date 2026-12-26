import './legacy-polyfills';

// On the legacy build Rolldown inlines this import into the classic bundle;
// the asynchronous boundary still runs our polyfills before app evaluation.
void import('./app').catch(error => {
    console.error('Pelagica Legacy startup failed', error);
    window.dispatchEvent(new CustomEvent('pelagica-startup-error', { detail: String(error) }));
    const detail = document.getElementById('legacy-boot-detail');
    if (detail) detail.textContent = 'Startup failed: ' + String(error);
});
