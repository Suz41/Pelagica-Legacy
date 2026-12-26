// Tizen 5.5 requests server-converted WebVTT for ASS/SSA. Never load JASSUB's
// unsupported module workers or WASM into the legacy widget.
export default class LegacyJassub {
    constructor() {
        throw new Error('Styled ASS/SSA rendering is unavailable on Tizen 5.5');
    }
}
