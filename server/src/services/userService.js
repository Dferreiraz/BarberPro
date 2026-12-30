const bcrypt = require('bcryptjs')
const pool = require('../database/pool')
const userRepository = require('../repositories/userRepository')
const AppError = require('../utils/AppError')

const userService = {
    getAllUsers: async () => {
        return await userRepository.findAll()
    },

    getBarbers: async (role) => {
        const includeContact = role === 'barber' || role === 'admin'
        return await userRepository.findBarbers({ includeContact })
    },

    getClients: async () => {
        const users = await userRepository.findAll()
        return users.filter(user => user.role === 'client')
    },

    createClient: async (clientData) => {
        // role nunca vem do body: o cadastro pelo painel sempre cria "client".
        const existingUser = await userRepository.findByEmail(clientData.email)
        if (existingUser) {
            throw new AppError('Já existe um usuário com este e-mail', 409, 'EMAIL_ALREADY_EXISTS')
        }

        const passwordHash = await bcrypt.hash(clientData.password, 10)

        try {
            return await userRepository.create({
                name: clientData.name,
                email: clientData.email,
                passwordHash,
                role: 'client',
                phone: clientData.phone || null
            })
        } catch (error) {
            // Corrida entre a checagem acima e o INSERT: a UNIQUE de email vira 409.
            if (error.code === '23505') {
                throw new AppError('Já existe um usuário com este e-mail', 409, 'EMAIL_ALREADY_EXISTS')
            }
            throw error
        }
    },

    deleteUser: async (id, currentUserId) => {
        // Proteção: Não permitir que o usuário se exclua por aqui
        if (parseInt(id) === parseInt(currentUserId)) {
            throw new AppError('Você não pode excluir sua própria conta pela lista de gerenciamento.', 400, 'CANNOT_DELETE_SELF')
        }

        // Proteção: bloquear exclusão de qualquer usuário com histórico de
        // agendamentos, seja como cliente ou como barbeiro.
        const { rows } = await pool.query(
            `SELECT 1
             FROM appointments a
             LEFT JOIN barbers b ON b.id = a.barber_id
             WHERE a.client_id = $1 OR b.user_id = $1
             LIMIT 1`,
            [id]
        )
        if (rows.length > 0) {
            throw new AppError('Não é possível excluir um usuário que possui histórico de agendamentos.', 409, 'USER_HAS_APPOINTMENTS')
        }

        // Se estiver tudo certo, exclui o usuário
        const deleted = await userRepository.delete(id)
        if (!deleted) {
            throw new AppError('Usuário não encontrado.', 404, 'NOT_FOUND')
        }
        return deleted
    }
}

module.exports = userService