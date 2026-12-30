const financialRepository = require('../repositories/financialRepository')
const AppError = require('../utils/AppError')

const financialService = {
    getDashboardData: async (userId, role) => {
        if (role !== 'barber' && role !== 'admin') {
            throw new AppError('Acesso negado', 403, 'FORBIDDEN')
        }

        // Barbeiro vê somente os próprios números; admin vê o consolidado da loja.
        const barberUserId = role === 'barber' ? userId : null

        const [dailyData, paymentMethods, barberCommissions] = await Promise.all([
            financialRepository.getDailyRevenueAndCommissions(barberUserId),
            financialRepository.getRevenueByPaymentMethod(barberUserId),
            financialRepository.getBarberCommissionsCurrentMonth(barberUserId)
        ])

        // Cálculo de totais gerais para os cards do dashboard
        const totalRevenueMonth = dailyData.reduce((sum, item) => sum + parseFloat(item.total_revenue), 0)
        const totalCommissionMonth = dailyData.reduce((sum, item) => sum + parseFloat(item.total_commission), 0)
        const totalAppointmentsMonth = dailyData.reduce((sum, item) => sum + parseInt(item.total_appointments), 0)

        return {
            summary: {
                totalRevenueMonth: parseFloat(totalRevenueMonth.toFixed(2)),
                totalCommissionMonth: parseFloat(totalCommissionMonth.toFixed(2)),
                totalAppointmentsMonth
            },
            dailyTrend: dailyData,
            paymentMethods,
            barberCommissions
        }
    }
}

module.exports = financialService
