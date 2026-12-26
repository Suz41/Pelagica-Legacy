/* Classic bootstrap: intentionally ES5 syntax and independent of React. */
(function () {
    'use strict';
    var root = document.getElementById('root');
    var screen = document.getElementById('legacy-boot');
    var detail = document.getElementById('legacy-boot-detail');
    var ready = false;
    var failed = false;
    var timer;
    var observer;

    function fail(message) {
        if (ready) return;
        failed = true;
        clearTimeout(timer);
        detail.textContent = 'Startup failed: ' + String(message).slice(0, 240) +
            '. Send this message or the Apps2Samsung debug log.';
    }

    function checkReady() {
        // Wait for actual visible route text, not just a mounted empty wrapper.
        if (!root || !root.childElementCount || !root.textContent.trim()) return;
        ready = true;
        clearTimeout(timer);
        if (observer) observer.disconnect();
        screen.parentNode.removeChild(screen);
    }

    window.addEventListener('error', function (event) {
        if (event.target && event.target.id === 'pelagica-bundle') {
            fail('Local application bundle could not be loaded');
        } else if (event.message) {
            fail(event.message);
        }
    }, true);
    window.addEventListener('pelagica-startup-error', function (event) {
        fail(event.detail || 'Application initialization failed');
    });
    window.addEventListener('unhandledrejection', function (event) {
        if (!ready) fail(event.reason || 'Unhandled startup promise rejection');
    });
    observer = new MutationObserver(checkReady);
    observer.observe(root, { childList: true, subtree: true, characterData: true });
    timer = setTimeout(function () {
        if (!ready && !failed) {
            detail.textContent = 'Startup timed out. Please send the Apps2Samsung debug log.';
        }
    }, 25000);
    checkReady();
}());
