import { useState } from 'react';
import { useGridColumns } from '@/lib/use-grid-columns';
import { useParams } from '@/router';
import { useTranslation } from 'react-i18next';
import { getUserId, useGenreItems, useItem } from '@pelagica/core';
import ItemPagination from '../components/ItemPagination';
import ItemCardGrid from '../components/ItemCardGrid';

const ROWS_PER_PAGE = 5;

const GenreDetail = () => {
    const { genreId } = useParams<{ genreId: string }>();
    const { t } = useTranslation(['library', 'item', 'common']);
    const { data: genre, isLoading: isGenreLoading } = useItem(
        genreId,
        false,
        getUserId() ?? undefined
    );
    const { gridRef, columns } = useGridColumns(10);
    const [page, setPage] = useState(0);

    const pageSize = columns * ROWS_PER_PAGE;

    const { data, isLoading } = useGenreItems(genreId ?? '', {
        limit: pageSize,
        startIndex: page * pageSize,
    });

    const totalPages = data?.totalCount ? Math.ceil(data.totalCount / pageSize) : 0;

    return (
        <div className="flex flex-col gap-6">
            <h1 className="text-2xl font-semibold">
                {genre?.Name ?? (isGenreLoading ? t('common:loading') : t('item:item_not_found'))}
            </h1>
            <ItemCardGrid ref={gridRef} items={data?.items} isLoading={isLoading} autoFocusFirst />
            {!isLoading && data?.items.length === 0 && (
                <p className="text-muted-foreground">{t('library:no_items_description')}</p>
            )}
            <ItemPagination
                totalPages={totalPages}
                currentPage={page}
                onPageChange={(newPage) => setPage(newPage)}
            />
        </div>
    );
};

export default GenreDetail;
