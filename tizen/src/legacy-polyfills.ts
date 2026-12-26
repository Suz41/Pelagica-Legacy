// Must execute before importing shared packages (some use flatMap at module load).
import 'core-js/stable';
import 'core-js/web/queue-microtask';

// Chromium 69 has MediaQueryList.addListener, but not its EventTarget API.
const media = typeof window.matchMedia === 'function' ? window.matchMedia('(min-width: 0px)') : null;
if (media && !media.addEventListener) {
    const proto = Object.getPrototypeOf(media);
    proto.addEventListener = function (type: string, listener: (event: MediaQueryListEvent) => void) {
        if (type === 'change') this.addListener(listener);
    };
    proto.removeEventListener = function (type: string, listener: (event: MediaQueryListEvent) => void) {
        if (type === 'change') this.removeListener(listener);
    };
}
