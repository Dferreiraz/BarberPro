const userService = require('../services/userService')

const clientController = {
    create: async (req, res, next) => {
        try {
            const client = await userService.createClient(req.body)

            res.status(201).json({
                message: 'Cliente cadastrado com sucesso',
                data: client
            })
        } catch (error) {
            next(error)
        }
    }
}

module.exports = clientController
