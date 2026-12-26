import { useEffect, useState } from 'react';

// Match the grid's real columns rather than hard-coded desktop px dimensions.
// The TV font scale changes rem-based grid widths and gaps.
export function useGridColumns(minimumRem: number) {
    const [grid, setGrid] = useState<HTMLDivElement | null>(null);
    const [columns, setColumns] = useState(1);

    useEffect(() => {
        if (!grid) return;
        const update = () => {
            const style = getComputedStyle(grid);
            const width = grid.clientWidth;
            if (!width) return; // A hidden navigation layer retains its last column count.
            const tracks = style.gridTemplateColumns.trim().split(/\s+/);
            const rootSize = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
            const gap = parseFloat(style.columnGap) || rootSize;
            const count = tracks.every(track => /^\d+(?:\.\d+)?px$/.test(track))
                ? tracks.length
                : Math.floor((width + gap) / (minimumRem * rootSize + gap));
            setColumns(Math.max(1, count));
        };
        update();
        const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(update) : null;
        observer?.observe(grid);
        window.addEventListener('resize', update);
        return () => {
            observer?.disconnect();
            window.removeEventListener('resize', update);
        };
    }, [grid, minimumRem]);

    return { gridRef: setGrid, columns };
}
