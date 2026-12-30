const serviceRepository = require('../repositories/serviceRepository')
const AppError = require('../utils/AppError')

const serviceService = {
    createService: async (serviceData) => {
        const existingService = await serviceRepository.findByName(serviceData.name)
        if (existingService) {
            throw new AppError('Já existe um serviço com este nome', 409, 'SERVICE_NAME_CONFLICT')
        }
        const newService = await serviceRepository.create(serviceData)
        return newService
    },

    getAllServices: async () => {
        const services = await serviceRepository.findAll()
        return services
    },

    updateService: async (id, serviceData) => {
        // 1. Verificar se o serviço existe
        const existingService = await serviceRepository.findById(id)
        if (!existingService) {
            throw new AppError('Serviço não encontrado', 404, 'NOT_FOUND')
        }

        // 2. Regra de negócio: Se o nome mudou, verificar se o novo nome já existe
        if (serviceData.name && serviceData.name !== existingService.name) {
            const nameExists = await serviceRepository.findByName(serviceData.name)
            if (nameExists) {
                throw new AppError('Já existe um serviço com este nome', 409, 'SERVICE_NAME_CONFLICT')
            }
        }

        // 3. Atualizar no banco
        const updatedService = await serviceRepository.update(id, serviceData)
        return updatedService
    },

    deleteService: async (id) => {
        const existingService = await serviceRepository.findById(id)
        if (!existingService) {
            throw new AppError('Serviço não encontrado', 404, 'NOT_FOUND')
        }

        // Proteção de histórico: um serviço com agendamentos não pode ser excluído
        // (as FKs de appointments também usam ON DELETE RESTRICT).
        if (await serviceRepository.hasAppointments(id)) {
            throw new AppError('Não é possível excluir um serviço que possui histórico de agendamentos.', 409, 'SERVICE_HAS_APPOINTMENTS')
        }

        try {
            await serviceRepository.delete(id)
        } catch (error) {
            if (error.code === '23503') {
                throw new AppError('Não é possível excluir um serviço que possui histórico de agendamentos.', 409, 'SERVICE_HAS_APPOINTMENTS')
            }
            throw error
        }
        return { message: 'Serviço removido com sucesso' }
    }
}

module.exports = serviceService