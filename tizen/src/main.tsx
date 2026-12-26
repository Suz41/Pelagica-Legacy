import './legacy-polyfills';

// Delay module evaluation until global compatibility shims are installed.
void import('./app').catch(error => {
    console.error('Pelagica Legacy startup failed', error);
    const root = document.getElementById('root');
    if (root) {
        root.textContent = 'Pelagica Legacy could not start. Please report the error: ' + String(error);
        root.style.cssText = 'padding:2rem;color:white;background:#111;font:24px sans-serif';
    }
});
