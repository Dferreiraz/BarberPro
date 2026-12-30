const barberRepository = require('../repositories/barberRepository')
const AppError = require('../utils/AppError')

const barberService = {
    getAllBarbers: async (role) => {
        // Cliente recebe apenas dados públicos; barbeiro/admin podem ver contato.
        const includeContact = role === 'barber' || role === 'admin'
        return await barberRepository.findAll({ includeContact })
    },

    getProfile: async (userId) => {
        const profile = await barberRepository.findByUserId(userId)
        if (!profile) {
            throw new AppError('Perfil de barbeiro não encontrado.', 404, 'NOT_FOUND')
        }
        return profile
    },

    updateProfile: async (userId, data, role) => {
        const current = await barberRepository.findByUserId(userId)
        if (!current) {
            throw new AppError('Perfil de barbeiro não encontrado.', 404, 'NOT_FOUND')
        }

        const requestedCommission = data.commission_rate !== undefined && data.commission_rate !== null
            ? Number(data.commission_rate)
            : undefined

        // Apenas admin altera a taxa de comissão. Se o barbeiro reenviar o valor
        // atual (ex.: formulário completo da UI), a atualização é permitida.
        if (
            role !== 'admin' &&
            requestedCommission !== undefined &&
            requestedCommission !== Number(current.commission_rate)
        ) {
            throw new AppError('Apenas administradores podem alterar a taxa de comissão.', 403, 'FORBIDDEN')
        }

        const barberData = {
            bio: data.bio !== undefined ? data.bio : current.bio,
            commission_rate: role === 'admin' && requestedCommission !== undefined
                ? requestedCommission
                : current.commission_rate
        }
        const userData = {
            phone: data.phone !== undefined ? data.phone : current.phone
        }

        const updatedUser = await barberRepository.updateProfile(userId, barberData, userData)
        return updatedUser
    }
}

module.exports = barberService
