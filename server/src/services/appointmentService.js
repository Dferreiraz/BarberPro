const pool = require('../database/pool')
const appointmentRepository = require('../repositories/appointmentRepository')
const serviceRepository = require('../repositories/serviceRepository')
const AppError = require('../utils/AppError')
const {
    toDateOnlyString,
    toTimeString,
    isPastDateTime,
    formatDateBR,
} = require('../utils/timezone')

// Cliente só gerencia os próprios agendamentos; barbeiro, apenas os da própria
// agenda; admin pode gerenciar qualquer agendamento.
const assertCanManageAppointment = (appointment, userId, role) => {
    if (role === 'admin') return

    if (role === 'client' && Number(appointment.client_id) === Number(userId)) return

    if (role === 'barber' && Number(appointment.barber_user_id) === Number(userId)) return

    throw new AppError('Acesso negado', 403, 'FORBIDDEN')
}

const getDurationMinutes = (service) => {
    const raw = service?.duration_minutes ?? service?.service_duration
    const duration = Number(raw)
    return Number.isFinite(duration) && duration > 0 ? Math.round(duration) : 30
}

const normalizeSchedule = (dateValue, timeValue) => {
    const date = toDateOnlyString(dateValue)
    const time = toTimeString(timeValue)

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !time || !/^\d{2}:\d{2}$/.test(time)) {
        throw new AppError('Data ou horário inválidos.', 400, 'INVALID_DATE_TIME')
    }

    return { date, time }
}

const appointmentService = {
    createAppointment: async (appointmentData) => {
        const { date, time } = normalizeSchedule(appointmentData.date, appointmentData.time)

        if (isPastDateTime(date, time)) {
            throw new AppError('Não é possível agendar em data ou horário passado.', 400, 'APPOINTMENT_IN_PAST')
        }

        const client = await pool.connect()
        let result

        try {
            await client.query('BEGIN')

            // Lock no barbeiro: duas reservas simultâneas para a mesma agenda
            // são serializadas e não conseguem passar pela checagem ao mesmo tempo.
            const barber = await appointmentRepository.findBarberForUpdate(appointmentData.barberId, client)
            if (!barber) {
                throw new AppError('Barbeiro não encontrado', 404, 'NOT_FOUND')
            }
            if (barber.is_available === false) {
                throw new AppError('Barbeiro indisponível para agendamento.', 400, 'BARBER_UNAVAILABLE')
            }

            // Preço e duração vêm do banco; totalPrice enviado pelo cliente é ignorado.
            const service = await serviceRepository.findById(appointmentData.serviceId, client)
            if (!service) {
                throw new AppError('Serviço não encontrado', 404, 'NOT_FOUND')
            }
            if (service.is_active === false) {
                throw new AppError('Serviço indisponível para agendamento.', 400, 'SERVICE_UNAVAILABLE')
            }

            const durationMinutes = getDurationMinutes(service)
            const isBusy = await appointmentRepository.checkAvailability(
                appointmentData.barberId,
                date,
                time,
                durationMinutes,
                null,
                client
            )

            if (isBusy) {
                throw new AppError('Este horário já está reservado para este barbeiro.', 409, 'APPOINTMENT_CONFLICT')
            }

            const totalPrice = service.price
            const newAppointment = await appointmentRepository.create(
                { ...appointmentData, date, time, totalPrice },
                client
            )

            const details = await appointmentRepository.findByIdWithDetails(newAppointment.id, client)
            if (!details) {
                throw new AppError('Erro ao buscar detalhes do agendamento.', 500, 'INTERNAL_ERROR')
            }

            const dataFormatada = formatDateBR(details.date)
            const mensagem = `Olá ${details.barber_name}!%0A%0AGostaria de finalizar meu agendamento:%0A- Serviço: ${details.service_name}%0A- Data: ${dataFormatada} às ${toTimeString(details.time)}%0A- Valor: R$ ${parseFloat(details.total_price).toFixed(2)}%0A%0APodemos definir a forma de pagamento?`

            const telefoneLimpo = details.barber_phone ? details.barber_phone.replace(/\D/g, '') : ''
            const whatsappUrl = telefoneLimpo
                ? `https://wa.me/${telefoneLimpo}?text=${mensagem}`
                : null

            result = {
                appointment: newAppointment,
                whatsappUrl
            }

            await client.query('COMMIT')
        } catch (error) {
            await client.query('ROLLBACK').catch(() => {})
            if (error.code === '23505') {
                throw new AppError('Este horário já está reservado para este barbeiro.', 409, 'APPOINTMENT_CONFLICT')
            }
            throw error
        } finally {
            client.release()
        }

        return result
    },

    getAllAppointments: async (userId, role) => {
        // Cada perfil recebe apenas o escopo permitido:
        // cliente -> próprios agendamentos; barbeiro -> própria agenda; admin -> todos.
        if (role === 'client') {
            return await appointmentRepository.findByClientId(userId)
        }
        if (role === 'barber') {
            return await appointmentRepository.findByBarberUserId(userId)
        }
        if (role === 'admin') {
            return await appointmentRepository.findAll()
        }
        throw new AppError('Acesso negado', 403, 'FORBIDDEN')
    },

    updateAppointmentStatus: async (id, status, paymentMethod, userId, role) => {
        const validStatuses = ['pending_payment', 'confirmed', 'completed', 'cancelled']
        if (!validStatuses.includes(status)) {
            throw new AppError('Status inválido.', 400, 'INVALID_STATUS')
        }

        const current = await appointmentRepository.findByIdWithDetails(id)
        if (!current) {
            throw new AppError('Agendamento não encontrado.', 404, 'NOT_FOUND')
        }

        assertCanManageAppointment(current, userId, role)

        const updated = await appointmentRepository.updateStatus(id, status, paymentMethod)
        if (!updated) {
            throw new AppError('Agendamento não encontrado.', 404, 'NOT_FOUND')
        }

        return updated
    },

    cancelAppointment: async (id, userId, role) => {
        const current = await appointmentRepository.findByIdWithDetails(id)
        if (!current) {
            throw new AppError('Agendamento não encontrado.', 404, 'NOT_FOUND')
        }

        assertCanManageAppointment(current, userId, role)

        const cancelled = await appointmentRepository.cancel(id)
        if (!cancelled) {
            throw new AppError('Agendamento não encontrado ou não pode ser cancelado.', 409, 'APPOINTMENT_NOT_CANCELLABLE')
        }
        return cancelled
    },

    updateAppointment: async (id, appointmentData, userId, role) => {
        const client = await pool.connect()
        let updated

        try {
            await client.query('BEGIN')

            const current = await appointmentRepository.findByIdWithDetails(id, client)
            if (!current) {
                throw new AppError('Agendamento não encontrado.', 404, 'NOT_FOUND')
            }

            assertCanManageAppointment(current, userId, role)

            const currentDate = toDateOnlyString(current.date)
            const currentTime = toTimeString(current.time)
            const newDate =
                appointmentData.date === undefined || appointmentData.date === null
                    ? currentDate
                    : toDateOnlyString(appointmentData.date)
            const newTime =
                appointmentData.time === undefined || appointmentData.time === null
                    ? currentTime
                    : toTimeString(appointmentData.time)

            const scheduleChanged = newDate !== currentDate || newTime !== currentTime

            if (scheduleChanged) {
                const normalized = normalizeSchedule(newDate, newTime)

                if (isPastDateTime(normalized.date, normalized.time)) {
                    throw new AppError('Não é possível agendar em data ou horário passado.', 400, 'APPOINTMENT_IN_PAST')
                }

                // Serializa com novas reservas do mesmo barbeiro durante a edição.
                await appointmentRepository.findBarberForUpdate(current.barber_id, client)

                const durationMinutes = getDurationMinutes({
                    service_duration: current.service_duration,
                })
                const isBusy = await appointmentRepository.checkAvailability(
                    current.barber_id,
                    normalized.date,
                    normalized.time,
                    durationMinutes,
                    id,
                    client
                )
                if (isBusy) {
                    throw new AppError('Este horário já está reservado para este barbeiro.', 409, 'APPOINTMENT_CONFLICT')
                }

                updated = await appointmentRepository.update(
                    id,
                    { date: normalized.date, time: normalized.time, notes: appointmentData.notes },
                    client
                )
            } else {
                // Edição apenas de notas (ou reenvio da mesma data/hora): não checa
                // conflito contra o próprio agendamento.
                updated = await appointmentRepository.update(
                    id,
                    { date: currentDate, time: currentTime, notes: appointmentData.notes },
                    client
                )
            }

            if (!updated) {
                throw new AppError('Agendamento não pode ser atualizado.', 409, 'APPOINTMENT_NOT_EDITABLE')
            }

            await client.query('COMMIT')
        } catch (error) {
            await client.query('ROLLBACK').catch(() => {})
            if (error.code === '23505') {
                throw new AppError('Este horário já está reservado para este barbeiro.', 409, 'APPOINTMENT_CONFLICT')
            }
            throw error
        } finally {
            client.release()
        }

        return updated
    }
}

module.exports = appointmentService
