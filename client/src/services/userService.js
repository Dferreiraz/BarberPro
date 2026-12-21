import api from './api'

const userService = {
    createClient: async (payload) => {
        const { data } = await api.post('/clients', payload)
        return data
    },

    delete: async (id) => {
        const response = await api.delete(`/users/${id}`)
        return response.data
    }
}

export default userService
