export default function ErrorState({ message, onRetry }) {
    return (
        <div
            role="alert"
            className="flex flex-col items-center justify-center gap-4 rounded-lg border border-red-500/40 bg-red-500/10 p-6 text-center text-red-300"
        >
            <p className="text-sm sm:text-base">{message || 'Não foi possível carregar os dados.'}</p>
            {onRetry && (
                <button
                    type="button"
                    onClick={onRetry}
                    className="min-h-[44px] rounded bg-[var(--color-primary)] px-4 py-2 font-bold text-black hover:opacity-90 transition"
                >
                    Tentar novamente
                </button>
            )}
        </div>
    )
}
