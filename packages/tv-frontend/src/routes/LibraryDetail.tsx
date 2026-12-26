import { useState } from 'react';
import { useGridColumns } from '@/lib/use-grid-columns';
import { useParams } from '@/router';
import { useTranslation } from 'react-i18next';
import { getLibraryItemTypes, getLibraryType, useLibraryItems, useUserViews } from '@pelagica/core';
import ItemPagination from '../components/ItemPagination';
import ItemCardGrid from '../components/ItemCardGrid';

const ROWS_PER_PAGE = 5;

const LibraryDetail = () => {
    const { libraryId } = useParams<{ libraryId: string }>();
    const { t } = useTranslation('library');
    const { data: views } = useUserViews();
    const library = views?.Items?.find((view) => view.Id === libraryId);
    const { gridRef, columns } = useGridColumns(10);
    const [page, setPage] = useState(0);

    const pageSize = columns * ROWS_PER_PAGE;

    const { data, isLoading } = useLibraryItems(libraryId, {
        limit: pageSize,
        startIndex: page * pageSize,
        includeItemTypes: getLibraryItemTypes(getLibraryType(library)),
        sortBy: ['DateCreated'],
        sortOrder: 'Descending',
    });

    const totalPages = data?.totalCount ? Math.ceil(data.totalCount / pageSize) : 0;

    return (
        <div className="flex flex-col gap-6">
            <h1 className="text-2xl font-semibold">{library?.Name ?? t('title')}</h1>
            <ItemCardGrid ref={gridRef} items={data?.items} isLoading={isLoading} autoFocusFirst />
            {!isLoading && data?.items.length === 0 && (
                <p className="text-muted-foreground">{t('no_items_description')}</p>
            )}
            <ItemPagination
                totalPages={totalPages}
                currentPage={page}
                onPageChange={(newPage) => setPage(newPage)}
            />
        </div>
    );
};

export default LibraryDetail;
