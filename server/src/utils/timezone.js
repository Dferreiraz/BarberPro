const TIMEZONE = 'America/Sao_Paulo'

const pad = (value) => String(value).padStart(2, '0')

// Converte Date/string para YYYY-MM-DD sem deslocamento indevido de UTC.
const toDateOnlyString = (value) => {
    if (!value) return null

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

    return null
}

// Normaliza TIME do PostgreSQL ('09:30:00') ou Date para 'HH:mm'.
const toTimeString = (value) => {
    if (!value) return null

    if (typeof value === 'string') {
        return value.slice(0, 5)
    }

    if (value instanceof Date && !Number.isNaN(value.getTime())) {
        return `${pad(value.getHours())}:${pad(value.getMinutes())}`
    }

    return null
}

const timeToMinutes = (value) => {
    const time = toTimeString(value)
    if (!time || !/^\d{2}:\d{2}$/.test(time)) return null

    const [hours, minutes] = time.split(':').map(Number)
    return hours * 60 + minutes
}

// Data/hora atuais no fuso de São Paulo, independentes do TZ do servidor.
const getSaoPauloNow = (now = new Date()) => {
    const formatter = new Intl.DateTimeFormat('en-CA', {
        timeZone: TIMEZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
    })

    const parts = {}
    for (const part of formatter.formatToParts(now)) {
        if (part.type !== 'literal') parts[part.type] = part.value
    }

    const date = `${parts.year}-${parts.month}-${parts.day}`
    const time = `${parts.hour}:${parts.minute}`

    return {
        date,
        time,
        dateTime: `${date}T${time}:${parts.second}`,
    }
}

const isPastDateTime = (dateValue, timeValue, now = new Date()) => {
    const date = toDateOnlyString(dateValue)
    const time = toTimeString(timeValue)
    if (!date || !time) return false

    const nowSP = getSaoPauloNow(now)
    return `${date}T${time}:00` < nowSP.dateTime
}

const formatDateBR = (value) => {
    const date = toDateOnlyString(value)
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return ''

    const [year, month, day] = date.split('-')
    return `${day}/${month}/${year}`
}

module.exports = {
    TIMEZONE,
    toDateOnlyString,
    toTimeString,
    timeToMinutes,
    getSaoPauloNow,
    isPastDateTime,
    formatDateBR,
}
