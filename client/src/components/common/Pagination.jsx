import { ChevronLeft, ChevronRight } from 'lucide-react';

const Pagination = ({ page, pages, currentPage, totalPages, onPageChange }) => {
  // Callers pass `currentPage` and `totalPages`; `page` and `pages` still work.
  const activePage = Math.max(1, Number(currentPage ?? page) || 1);
  const pageCount = Math.max(1, Number(totalPages ?? pages) || 1);

  if (pageCount <= 1) return null;

  return (
    <div className="flex items-center justify-center gap-2 mt-8">
      <button
        type="button"
        onClick={() => onPageChange(activePage - 1)}
        disabled={activePage === 1}
        className="p-2 rounded-xl border border-gray-200 hover:bg-gray-50 disabled:opacity-40 transition-colors"
        aria-label="Previous page"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      {Array.from({ length: pageCount }, (_, i) => i + 1).map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onPageChange(p)}
          className={`w-10 h-10 rounded-xl font-semibold text-sm transition-all ${
            p === activePage
              ? 'bg-secondary text-white shadow-md'
              : 'border border-gray-200 hover:bg-gray-50 text-gray-700'
          }`}
        >
          {p}
        </button>
      ))}

      <button
        type="button"
        onClick={() => onPageChange(activePage + 1)}
        disabled={activePage === pageCount}
        className="p-2 rounded-xl border border-gray-200 hover:bg-gray-50 disabled:opacity-40 transition-colors"
        aria-label="Next page"
      >
        <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  );
};

export default Pagination;
