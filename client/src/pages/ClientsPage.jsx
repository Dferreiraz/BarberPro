import { useEffect, useRef, useState } from 'react'
import api from '../services/api'
import userService from '../services/userService'
import Skeleton from '../components/Skeleton'
import ErrorState from '../components/ErrorState'
import { useToast } from '../context/ToastContext'
import { getApiErrorMessage } from '../utils/apiError'

const EMPTY_FORM = { name: '', email: '', phone: '', password: '' }

const inputClass = 'w-full min-h-[44px] px-3 py-2 rounded bg-[var(--color-background)] border border-[#2A2A2A] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)]'

export default function ClientsPage() {
    const [clients, setClients] = useState([])
    const [loading, setLoading] = useState(true)
    const [loadError, setLoadError] = useState('')
    const [deletingId, setDeletingId] = useState(null)
    const { success: toastSuccess, error: toastError } = useToast()

    const [isModalOpen, setIsModalOpen] = useState(false)
    const [formData, setFormData] = useState(EMPTY_FORM)
    const [formError, setFormError] = useState('')
    const [saving, setSaving] = useState(false)
    const [feedback, setFeedback] = useState(null)
    const [refreshKey, setRefreshKey] = useState(0)

    const nameInputRef = useRef(null)
    const openButtonRef = useRef(null)

    useEffect(() => {
        let cancelled = false

        const loadClients = async () => {
            setLoading(true)
            setLoadError('')
            try {
                const response = await api.get('/users/clients')
                if (!cancelled) setClients(response.data)
            } catch (error) {
                console.error('Erro ao carregar clientes:', error)
                if (!cancelled) {
                    setLoadError(getApiErrorMessage(error, 'Erro ao carregar clientes.'))
                }
            } finally {
                if (!cancelled) setLoading(false)
            }
        }

        loadClients()
        return () => { cancelled = true }
    }, [refreshKey])

    // Foco inicial no primeiro campo ao abrir o modal.
    useEffect(() => {
        if (isModalOpen) nameInputRef.current?.focus()
    }, [isModalOpen])

    // Escape fecha o modal; bloqueia o scroll da página enquanto aberto.
    useEffect(() => {
        if (!isModalOpen) return

        const handleKeyDown = (event) => {
            if (event.key === 'Escape' && !saving) {
                setIsModalOpen(false)
                openButtonRef.current?.focus()
            }
        }

        const previousOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        document.addEventListener('keydown', handleKeyDown)

        return () => {
            document.removeEventListener('keydown', handleKeyDown)
            document.body.style.overflow = previousOverflow
        }
    }, [isModalOpen, saving])

    const openModal = () => {
        setFormData(EMPTY_FORM)
        setFormError('')
        setIsModalOpen(true)
    }

    const closeModal = () => {
        if (saving) return
        setIsModalOpen(false)
        setFormError('')
        openButtonRef.current?.focus()
    }

    const handleChange = (event) => {
        const { name, value } = event.target
        setFormData((previous) => ({ ...previous, [name]: value }))
        if (formError) setFormError('')
    }

    const handleCreate = async (event) => {
        event.preventDefault()
        setSaving(true)
        setFormError('')

        try {
            const result = await userService.createClient({
                name: formData.name.trim(),
                email: formData.email.trim(),
                phone: formData.phone.trim() || undefined,
                password: formData.password
            })

            setIsModalOpen(false)
            setFormData(EMPTY_FORM)
            setFeedback({
                type: 'success',
                message: result.message || 'Cliente cadastrado com sucesso!'
            })
            setRefreshKey((key) => key + 1)
            openButtonRef.current?.focus()
        } catch (error) {
            setFormError(error.response?.data?.message || 'Erro ao cadastrar cliente.')
        } finally {
            setSaving(false)
        }
    }

    const handleDelete = async (id, clientName) => {
        if (!window.confirm(`Tem certeza que deseja excluir o cliente "${clientName}"?\n\nEsta ação não poderá ser desfeita.`)) {
            return
        }

        setDeletingId(id)
        try {
            await userService.delete(id)
            setClients(clients.filter(client => client.id !== id))
            toastSuccess('Cliente excluído com sucesso!')
        } catch (error) {
            toastError(getApiErrorMessage(error, 'Erro ao excluir cliente.'))
        } finally {
            setDeletingId(null)
        }
    }

    if (loading) {
        return (
            <div className="space-y-6 p-4 md:p-8">
                <div className="flex justify-between items-center">
                    <Skeleton className="h-8 w-64" />
                    <Skeleton className="h-6 w-32" />
                </div>
                <div className="space-y-4">
                    {[...Array(3)].map((_, i) => (
                        <div key={i} className="bg-[var(--color-surface)] p-4 rounded-lg border border-[#2A2A2A]">
                            <Skeleton className="h-5 w-3/4 mb-2" />
                            <Skeleton className="h-4 w-full mb-1" />
                            <Skeleton className="h-4 w-1/2" />
                        </div>
                    ))}
                </div>
            </div>
        )
    }

    if (loadError) {
        return (
            <div className="p-4 md:p-8">
                <ErrorState message={loadError} onRetry={() => setRefreshKey(key => key + 1)} />
            </div>
        )
    }

    return (
        <div className="p-4 md:p-8">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                <h2 className="text-2xl font-bold text-[var(--color-primary)]">Clientes Cadastrados</h2>
                <div className="flex w-full sm:w-auto items-center justify-between sm:justify-end gap-3">
                    <span className="text-sm text-gray-400">
                        Total: <span className="text-[var(--color-primary)] font-bold">{clients.length}</span>
                    </span>
                    <button
                        ref={openButtonRef}
                        type="button"
                        onClick={openModal}
                        className="min-h-[44px] px-4 py-2 bg-[var(--color-primary)] text-black font-bold rounded hover:opacity-90 transition"
                    >
                        + Novo Cliente
                    </button>
                </div>
            </div>

            {feedback && (
                <div
                    role={feedback.type === 'error' ? 'alert' : 'status'}
                    className={`mb-4 flex items-start justify-between gap-3 p-3 rounded border text-sm ${
                        feedback.type === 'error'
                            ? 'bg-red-500/10 border-red-500 text-red-400'
                            : 'bg-green-500/10 border-green-500 text-green-400'
                    }`}
                >
                    <span>{feedback.message}</span>
                    <button
                        type="button"
                        onClick={() => setFeedback(null)}
                        aria-label="Fechar aviso"
                        className="min-h-[44px] min-w-[44px] -my-2 -mr-2 flex items-center justify-center rounded hover:bg-white/10 transition"
                    >
                        ×
                    </button>
                </div>
            )}

            {/* 📱 VERSÃO MOBILE - Cards Verticais */}
            <div className="sm:hidden space-y-4">
                {clients.map((client) => (
                    <div key={client.id} className="bg-[var(--color-surface)] p-4 rounded-lg border border-[#2A2A2A] space-y-3">
                        <div>
                            <label className="text-xs text-gray-500 uppercase font-semibold">Nome</label>
                            <p className="text-[var(--color-text)] font-medium mt-1">{client.name}</p>
                        </div>

                        <div>
                            <label className="text-xs text-gray-500 uppercase font-semibold">E-mail</label>
                            <p className="text-gray-400 text-sm mt-1">{client.email}</p>
                        </div>

                        <div>
                            <label className="text-xs text-gray-500 uppercase font-semibold">Telefone</label>
                            <p className="text-gray-400 text-sm mt-1">
                                {client.phone || <span className="text-gray-600 italic">Não informado</span>}
                            </p>
                        </div>

                        <div>
                            <label className="text-xs text-gray-500 uppercase font-semibold">Cadastro</label>
                            <p className="text-gray-400 text-sm mt-1">
                                {new Date(client.created_at).toLocaleDateString('pt-BR')}
                            </p>
                        </div>

                        <div className="pt-3 border-t border-[#2A2A2A]">
                            <button
                                onClick={() => handleDelete(client.id, client.name)}
                                disabled={deletingId === client.id}
                                className="w-full min-h-[44px] px-4 py-3 bg-red-600/20 text-red-400 border border-red-600/50 rounded hover:bg-red-600 hover:text-white transition disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
                            >
                                {deletingId === client.id ? 'Excluindo...' : 'Excluir'}
                            </button>
                        </div>
                    </div>
                ))}
                {clients.length === 0 && (
                    <div className="text-center text-gray-500 py-10 bg-[var(--color-surface)] rounded-lg border border-[#2A2A2A] border-dashed">
                        <p>Nenhum cliente cadastrado ainda.</p>
                        <button
                            type="button"
                            onClick={openModal}
                            className="mt-4 min-h-[44px] px-4 py-2 bg-[var(--color-primary)] text-black font-bold rounded hover:opacity-90 transition"
                        >
                            + Cadastrar o primeiro cliente
                        </button>
                    </div>
                )}
            </div>

            {/* 💻 VERSÃO DESKTOP - Tabela Horizontal */}
            <div className="hidden sm:block bg-[var(--color-surface)] rounded-lg border border-[#2A2A2A] overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left min-w-[650px]">
                        <thead className="bg-[#111111] text-gray-400 text-sm uppercase">
                            <tr>
                                <th className="px-4 py-3 whitespace-nowrap">Nome</th>
                                <th className="px-4 py-3 whitespace-nowrap">E-mail</th>
                                <th className="px-4 py-3 whitespace-nowrap">Telefone</th>
                                <th className="px-4 py-3 whitespace-nowrap">Cadastro</th>
                                <th className="px-4 py-3 text-center whitespace-nowrap">Ações</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#2A2A2A]">
                            {clients.map((client) => (
                                <tr key={client.id} className="hover:bg-[#1A1A1A] transition">
                                    <td className="px-4 py-3 font-medium text-[var(--color-text)] whitespace-nowrap">{client.name}</td>
                                    <td className="px-4 py-3 text-gray-400 text-sm whitespace-nowrap">{client.email}</td>
                                    <td className="px-4 py-3 text-gray-400 text-sm whitespace-nowrap">
                                        {client.phone || <span className="text-gray-600 italic">Não informado</span>}
                                    </td>
                                    <td className="px-4 py-3 text-gray-400 text-sm whitespace-nowrap">
                                        {new Date(client.created_at).toLocaleDateString('pt-BR')}
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                        <button
                                            onClick={() => handleDelete(client.id, client.name)}
                                            disabled={deletingId === client.id}
                                            className="min-h-[44px] px-4 py-2 bg-red-600/20 text-red-400 border border-red-600/50 text-sm rounded hover:bg-red-600 hover:text-white transition disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {deletingId === client.id ? 'Excluindo...' : 'Excluir'}
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {clients.length === 0 && (
                                <tr>
                                    <td colSpan="5" className="p-8 text-center text-gray-500">
                                        <p>Nenhum cliente cadastrado ainda.</p>
                                        <button
                                            type="button"
                                            onClick={openModal}
                                            className="mt-4 min-h-[44px] px-4 py-2 bg-[var(--color-primary)] text-black font-bold rounded hover:opacity-90 transition"
                                        >
                                            + Cadastrar o primeiro cliente
                                        </button>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal de novo cliente */}
            {isModalOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget && !saving) closeModal()
                    }}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="client-modal-title"
                        className="w-full max-w-lg bg-[var(--color-surface)] border border-[#2A2A2A] rounded-lg p-5 sm:p-6 shadow-2xl"
                    >
                        <div className="flex items-start justify-between gap-4 mb-4">
                            <h3 id="client-modal-title" className="text-xl font-bold text-[var(--color-primary)]">
                                Novo Cliente
                            </h3>
                            <button
                                type="button"
                                onClick={closeModal}
                                disabled={saving}
                                aria-label="Fechar modal"
                                className="min-h-[44px] min-w-[44px] -mt-2 -mr-2 flex items-center justify-center text-2xl text-gray-400 hover:text-[var(--color-text)] rounded hover:bg-white/10 transition disabled:opacity-50"
                            >
                                ×
                            </button>
                        </div>

                        {formError && (
                            <div role="alert" className="mb-4 p-3 bg-red-500/10 border border-red-500 text-red-400 rounded text-sm">
                                {formError}
                            </div>
                        )}

                        <form onSubmit={handleCreate} className="space-y-4">
                            <div>
                                <label htmlFor="client-name" className="block text-sm mb-1 text-[var(--color-text)]">
                                    Nome
                                </label>
                                <input
                                    id="client-name"
                                    ref={nameInputRef}
                                    name="name"
                                    type="text"
                                    required
                                    minLength={3}
                                    autoComplete="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label htmlFor="client-email" className="block text-sm mb-1 text-[var(--color-text)]">
                                    E-mail
                                </label>
                                <input
                                    id="client-email"
                                    name="email"
                                    type="email"
                                    required
                                    autoComplete="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label htmlFor="client-phone" className="block text-sm mb-1 text-[var(--color-text)]">
                                    Telefone (opcional)
                                </label>
                                <input
                                    id="client-phone"
                                    name="phone"
                                    type="tel"
                                    autoComplete="tel"
                                    placeholder="5511999998888"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label htmlFor="client-password" className="block text-sm mb-1 text-[var(--color-text)]">
                                    Senha inicial
                                </label>
                                <input
                                    id="client-password"
                                    name="password"
                                    type="password"
                                    required
                                    minLength={6}
                                    autoComplete="new-password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    className={inputClass}
                                />
                                <p className="text-xs text-gray-500 mt-1">Mínimo de 6 caracteres.</p>
                            </div>

                            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    disabled={saving}
                                    className="min-h-[44px] px-4 py-2 border border-[#2A2A2A] text-[var(--color-text)] rounded hover:bg-white/5 transition disabled:opacity-50"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="min-h-[44px] px-4 py-2 bg-[var(--color-primary)] text-black font-bold rounded hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {saving ? 'Salvando...' : 'Salvar'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
