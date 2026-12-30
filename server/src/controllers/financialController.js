const financialService = require('../services/financialService')

const financialController = {
    getDashboard: async (req, res, next) => {
        try {
            const data = await financialService.getDashboardData(req.userId, req.userRole)
            res.status(200).json(data)
        } catch (error) {
            next(error)
        }
    }
}

module.exports = financialController