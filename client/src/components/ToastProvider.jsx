import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToastContext } from '../context/ToastContext'

const TOAST_DURATION = {
    success: 4000,
    info: 4000,
    error: 6000,
}

const TOAST_STYLES = {
    success: 'border-green-500 bg-green-950/95 text-green-200',
    error: 'border-red-500 bg-red-950/95 text-red-200',
    info: 'border-[var(--color-primary)] bg-[#1A1A1A] text-[var(--color-text)]',
}

export default function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([])
    const timersRef = useRef(new Map())
    const nextIdRef = useRef(0)

    const dismiss = useCallback((id) => {
        setToasts((previous) => previous.filter((toast) => toast.id !== id))
        const timer = timersRef.current.get(id)
        if (timer) {
            clearTimeout(timer)
            timersRef.current.delete(id)
        }
    }, [])

    const show = useCallback((message, type = 'info') => {
        if (!message) return
        const id = ++nextIdRef.current
        setToasts((previous) => [...previous, { id, message, type }])
        const timer = setTimeout(() => dismiss(id), TOAST_DURATION[type] || 4000)
        timersRef.current.set(id, timer)
    }, [dismiss])

    useEffect(() => {
        const timers = timersRef.current
        return () => {
            timers.forEach(clearTimeout)
            timers.clear()
        }
    }, [])

    const value = useMemo(() => ({
        success: (message) => show(message, 'success'),
        error: (message) => show(message, 'error'),
        info: (message) => show(message, 'info'),
        dismiss,
    }), [show, dismiss])

    return (
        <ToastContext.Provider value={value}>
            {children}
            <div
                className="fixed top-4 right-4 z-[70] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2 pointer-events-none"
                aria-live="polite"
            >
                {toasts.map((toast) => (
                    <div
                        key={toast.id}
                        role={toast.type === 'error' ? 'alert' : 'status'}
                        className={`pointer-events-auto flex items-start justify-between gap-3 rounded-lg border p-3 text-sm shadow-xl ${TOAST_STYLES[toast.type] || TOAST_STYLES.info}`}
                    >
                        <span className="break-words">{toast.message}</span>
                        <button
                            type="button"
                            onClick={() => dismiss(toast.id)}
                            aria-label="Fechar notificação"
                            className="-m-1 flex min-h-[32px] min-w-[32px] items-center justify-center rounded text-lg leading-none hover:bg-white/10 transition"
                        >
                            ×
                        </button>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    )
}
