import { useEffect } from 'react';
import type { RefObject } from 'react';

export function useScrollIntoViewOnFocus(ref: RefObject<HTMLElement | null>, focused: boolean) {
    useEffect(() => {
        if (focused) {
            ref.current?.scrollIntoView({
                behavior: import.meta.env.MODE === 'tizen55' ? 'auto' : 'smooth',
                block: 'nearest',
                inline: 'nearest',
            });
        }
    }, [focused, ref]);
}
