const express = require('express')
const router = express.Router()
const clientController = require('../controllers/clientController')
const authMiddleware = require('../middlewares/authMiddleware')
const authorizeRole = require('../middlewares/authorizeRole')
const validate = require('../middlewares/validate')
const { createClientSchema } = require('../validators/clientValidator')

/**
 * @swagger
 * /clients:
 *   post:
 *     summary: Cadastra um novo cliente (barbeiro/admin)
 *     tags: [Clientes]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password]
 *             properties:
 *               name: { type: string, example: "Maria Souza" }
 *               email: { type: string, example: "maria@example.com" }
 *               phone: { type: string, example: "5511999998888" }
 *               password: { type: string, example: "senha123" }
 *     responses:
 *       201:
 *         description: Cliente cadastrado com sucesso
 *       400:
 *         description: Dados inválidos
 *       401:
 *         description: Não autorizado
 *       403:
 *         description: Acesso negado (requer barbeiro ou admin)
 *       409:
 *         description: E-mail já cadastrado
 */
router.post(
    '/',
    authMiddleware,
    authorizeRole('barber', 'admin'),
    validate(createClientSchema),
    clientController.create
)

module.exports = router
