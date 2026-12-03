import "./pagination.css";

function Pagination({ currentPage, totalPages, totalItems, pageSize, onPageChange }){
    if (totalPages <= 1) return null;

    const firstItem = (currentPage - 1) * pageSize + 1;
    const lastItem = Math.min(currentPage * pageSize, totalItems);

    return (
        <nav className="list-pagination" aria-label="Paginação da lista">
            <span>Mostrando {firstItem}–{lastItem} de {totalItems}</span>
            <div className="list-pagination-controls">
                <button
                    type="button"
                    onClick={() => onPageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                >
                    Anterior
                </button>
                <span aria-live="polite">Página {currentPage} de {totalPages}</span>
                <button
                    type="button"
                    onClick={() => onPageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                >
                    Próxima
                </button>
            </div>
        </nav>
    );
}

export default Pagination;
