const appointmentRepository = require('../repositories/appointmentRepository')
const serviceRepository = require('../repositories/serviceRepository')

// Cliente só pode editar/cancelar os próprios agendamentos; barbeiro/admin, todos.
const assertCanManageAppointment = (appointment, userId, role) => {
    if (role !== 'client') return

    if (Number(appointment.client_id) !== Number(userId)) {
        const error = new Error('Acesso negado')
        error.statusCode = 403
        throw error
    }
}

const appointmentService = {
    createAppointment: async (appointmentData) => {
        // 1. Preço vem do banco: totalPrice enviado pelo cliente é ignorado.
        const service = await serviceRepository.findById(appointmentData.serviceId)

        if (!service) {
            const error = new Error('Serviço não encontrado')
            error.statusCode = 404
            throw error
        }

        const totalPrice = service.price

        // 2. Regra de Negócio: Verificar disponibilidade
        const isBusy = await appointmentRepository.checkAvailability(
            appointmentData.barberId,
            appointmentData.date,
            appointmentData.time
        )

        if (isBusy) {
            throw new Error('Este horário já está reservado para este barbeiro.')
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
        // Cliente recebe apenas os próprios agendamentos; barbeiro/admin, todos.
        if (role === 'client') {
            return await appointmentRepository.findByClientId(userId)
        }
        return await appointmentRepository.findAll()
    },

    updateAppointmentStatus: async (id, status, paymentMethod) => {
        const validStatuses = ['pending_payment', 'confirmed', 'completed', 'cancelled']
        if (!validStatuses.includes(status)) {
            throw new Error('Status inválido.')
        }

        const updated = await appointmentRepository.updateStatus(id, status, paymentMethod)
        if (!updated) {
            throw new Error('Agendamento não encontrado.')
        }

        return updated
    },

    cancelAppointment: async (id, userId, role) => {
        const current = await appointmentRepository.findByIdWithDetails(id)
        if (!current) {
            throw new Error('Agendamento não encontrado.')
        }

        assertCanManageAppointment(current, userId, role)

        const cancelled = await appointmentRepository.cancel(id)
        if (!cancelled) {
            throw new Error('Agendamento não encontrado ou não pode ser cancelado.')
        }
        return cancelled
    },

    updateAppointment: async (id, appointmentData, userId, role) => {
        // Buscar o agendamento atual
        const current = await appointmentRepository.findByIdWithDetails(id)
        if (!current) {
            throw new Error('Agendamento não encontrado.')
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
                throw new Error('Este horário já está reservado para este barbeiro.')
            }
        }

        const updated = await appointmentRepository.update(id, appointmentData)
        if (!updated) {
            throw new Error('Agendamento não pode ser atualizado.')
        }

        return updated
    }
}

module.exports = appointmentService