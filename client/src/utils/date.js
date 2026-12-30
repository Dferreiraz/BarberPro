export const TIMEZONE = 'America/Sao_Paulo'

const pad = (value) => String(value).padStart(2, '0')

// Converte string ISO/data-only ou Date para 'YYYY-MM-DD' sem shift de UTC.
export const toDateOnlyString = (value) => {
    if (!value) return ''

    if (typeof value === 'string') {
        return value.slice(0, 10)
    }

    if (value instanceof Date && !Number.isNaN(value.getTime())) {
        const isUtcMidnight =
            value.getUTCHours() === 0 &&
            value.getUTCMinutes() === 0 &&
            value.getUTCSeconds() === 0 &&
            value.getUTCMilliseconds() === 0

        if (isUtcMidnight) {
            return value.toISOString().slice(0, 10)
        }

        return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`
    }

    return ''
}

// Converte 'YYYY-MM-DD' em Date local ao meio-dia, evitando deslocamento de fuso.
export const parseDateOnly = (value) => {
    const dateOnly = toDateOnlyString(value)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOnly)) return null

    const [year, month, day] = dateOnly.split('-').map(Number)
    return new Date(year, month - 1, day, 12, 0, 0)
}

export const formatDateBR = (value, options) => {
    const date = parseDateOnly(value)
    if (!date) return ''
    return date.toLocaleDateString('pt-BR', options)
}

// Data de "hoje" (YYYY-MM-DD) no fuso de São Paulo.
export const getTodaySaoPaulo = (now = new Date()) => {
    const formatter = new Intl.DateTimeFormat('en-CA', {
        timeZone: TIMEZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    })

    const parts = {}
    for (const part of formatter.formatToParts(now)) {
        if (part.type !== 'literal') parts[part.type] = part.value
    }

    return `${parts.year}-${parts.month}-${parts.day}`
}
