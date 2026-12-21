const bcrypt = require('bcryptjs')
const pool = require('../database/pool')
const userRepository = require('../repositories/userRepository')

const userService = {
    getAllUsers: async () => {
        return await userRepository.findAll()
    },

    getBarbers: async () => {
        const users = await userRepository.findAll()
        return users.filter(user => user.role === 'barber')
    },

    getClients: async () => {
        const users = await userRepository.findAll()
        return users.filter(user => user.role === 'client')
    },

    createClient: async (clientData) => {
        // role nunca vem do body: o cadastro pelo painel sempre cria "client".
        const existingUser = await userRepository.findByEmail(clientData.email)
        if (existingUser) {
            const error = new Error('Já existe um usuário com este e-mail')
            error.statusCode = 409
            throw error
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
                const conflict = new Error('Já existe um usuário com este e-mail')
                conflict.statusCode = 409
                throw conflict
            }
            throw error
        }
    },

    deleteUser: async (id, currentUserId) => {
        // Proteção: Não permitir que o usuário se exclua por aqui
        if (parseInt(id) === parseInt(currentUserId)) {
            throw new Error('Você não pode excluir sua própria conta pela lista de gerenciamento.')
        }

        // Proteção: Verificar se o cliente possui agendamentos no histórico
        const { rows } = await pool.query('SELECT id FROM appointments WHERE client_id = $1', [id])
        if (rows.length > 0) {
            throw new Error('Não é possível excluir um cliente que possui histórico de agendamentos.')
        }

        // Se estiver tudo certo, exclui o usuário
        const deleted = await userRepository.delete(id)
        if (!deleted) {
            throw new Error('Usuário não encontrado.')
        }
        return deleted
    }
}

module.exports = userService