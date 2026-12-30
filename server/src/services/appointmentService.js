const appointmentRepository = require('../repositories/appointmentRepository')
const serviceRepository = require('../repositories/serviceRepository')
const AppError = require('../utils/AppError')

// Cliente só gerencia os próprios agendamentos; barbeiro, apenas os da própria
// agenda; admin pode gerenciar qualquer agendamento.
const assertCanManageAppointment = (appointment, userId, role) => {
    if (role === 'admin') return

    if (role === 'client' && Number(appointment.client_id) === Number(userId)) return

    if (role === 'barber' && Number(appointment.barber_user_id) === Number(userId)) return

    throw new AppError('Acesso negado', 403, 'FORBIDDEN')
}

const appointmentService = {
    createAppointment: async (appointmentData) => {
        // 1. Preço vem do banco: totalPrice enviado pelo cliente é ignorado.
        const service = await serviceRepository.findById(appointmentData.serviceId)

        if (!service) {
            throw new AppError('Serviço não encontrado', 404, 'NOT_FOUND')
        }

        const totalPrice = service.price

        // 2. Regra de Negócio: Verificar disponibilidade
        const isBusy = await appointmentRepository.checkAvailability(
            appointmentData.barberId,
            appointmentData.date,
            appointmentData.time
        )

        if (isBusy) {
            throw new AppError('Este horário já está reservado para este barbeiro.', 409, 'APPOINTMENT_CONFLICT')
        }

        // 3. Criar o agendamento (status padrão no banco já é 'pending_payment')
        const newAppointment = await appointmentRepository.create({ ...appointmentData, totalPrice })

        // 3. Buscar detalhes completos para gerar o link do WhatsApp
        const details = await appointmentRepository.findByIdWithDetails(newAppointment.id)

        if (!details) {
            throw new Error('Erro ao buscar detalhes do agendamento.')
        }

        // 4. Gerar URL do WhatsApp (wa.me)
        // Usamos details.date para garantir que pegamos a data do banco
        const dataFormatada = new Date(details.date).toLocaleDateString('pt-BR')

        const mensagem = `Olá ${details.barber_name}!%0A%0AGostaria de finalizar meu agendamento:%0A- Serviço: ${details.service_name}%0A- Data: ${dataFormatada} às ${details.time}%0A- Valor: R$ ${parseFloat(details.total_price).toFixed(2)}%0A%0APodemos definir a forma de pagamento?`

        // Remove caracteres não numéricos do telefone do barbeiro
        const telefoneLimpo = details.barber_phone ? details.barber_phone.replace(/\D/g, '') : ''

        const whatsappUrl = telefoneLimpo
            ? `https://wa.me/${telefoneLimpo}?text=${mensagem}`
            : null

        return {
            appointment: newAppointment,
            whatsappUrl
        }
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
        // Buscar o agendamento atual
        const current = await appointmentRepository.findByIdWithDetails(id)
        if (!current) {
            throw new AppError('Agendamento não encontrado.', 404, 'NOT_FOUND')
        }

        assertCanManageAppointment(current, userId, role)

        // Se a data ou hora mudou, verificar disponibilidade
        if (appointmentData.date !== current.date || appointmentData.time !== current.time) {
            const isBusy = await appointmentRepository.checkAvailability(
                current.barber_id,
                appointmentData.date,
                appointmentData.time
            )
            if (isBusy) {
                throw new AppError('Este horário já está reservado para este barbeiro.', 409, 'APPOINTMENT_CONFLICT')
            }
        }

        const updated = await appointmentRepository.update(id, appointmentData)
        if (!updated) {
            throw new AppError('Agendamento não pode ser atualizado.', 409, 'APPOINTMENT_NOT_EDITABLE')
        }

        return updated
    }
}

module.exports = appointmentService