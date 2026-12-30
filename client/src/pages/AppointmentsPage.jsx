import { useState, useEffect } from 'react'
import appointmentService from '../services/appointmentService'
import api from '../services/api'
import useAuthStore from '../store/useAuthStore'
import Skeleton from '../components/Skeleton'
import ErrorState from '../components/ErrorState'
import { useToast } from '../context/ToastContext'
import { getApiErrorMessage } from '../utils/apiError'
import { formatDateBR, toDateOnlyString } from '../utils/date'

const PAYMENT_METHODS = [
    { value: 'pix', label: 'Pix' },
    { value: 'cash', label: 'Dinheiro' },
    { value: 'credit', label: 'Cartão de crédito' },
    { value: 'debit', label: 'Cartão de débito' },
]

const filterAndSortAppointments = (list, user) => {
    let filtered = list.filter(apt => apt.status !== 'cancelled')
    if (user?.role === 'client') {
        filtered = filtered.filter(apt => apt.client_id === user.id)
    }
    return [...filtered].sort((a, b) => {
        const dateCompare = toDateOnlyString(a.date).localeCompare(toDateOnlyString(b.date))
        if (dateCompare !== 0) return dateCompare
        return (a.time || '').localeCompare(b.time || '')
    })
}

const fieldClass = 'w-full p-3 rounded bg-[var(--color-background)] border border-[#2A2A2A] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)]'
const labelClass = 'block text-sm mb-1 text-[var(--color-text)]'

export default function AppointmentsPage() {
    const { user } = useAuthStore()
    const isBarberOrAdmin = user?.role === 'barber' || user?.role === 'admin'
    const { success: toastSuccess, error: toastError } = useToast()

    const [appointments, setAppointments] = useState([])
    const [loading, setLoading] = useState(true)
    const [loadError, setLoadError] = useState('')
    const [reloadKey, setReloadKey] = useState(0)
    const [showForm, setShowForm] = useState(false)
    const [editingAppointment, setEditingAppointment] = useState(null)
    const [whatsappUrl, setWhatsappUrl] = useState(null)
    const [submitting, setSubmitting] = useState(false)
    const [processingId, setProcessingId] = useState(null)
    const [paymentTarget, setPaymentTarget] = useState(null)
    const [paymentMethod, setPaymentMethod] = useState('pix')
    const [savingPayment, setSavingPayment] = useState(false)

    const [formData, setFormData] = useState({
        barberId: '', serviceId: '', date: '', time: '', totalPrice: '', notes: ''
    })
    const [services, setServices] = useState([])
    const [barbers, setBarbers] = useState([])

    useEffect(() => {
        let cancelled = false

        const loadData = async () => {
            setLoading(true)
            setLoadError('')
            try {
                const [appointmentsData, servicesData, barbersData] = await Promise.all([
                    appointmentService.getAll(), api.get('/services'), api.get('/barbers')
                ])
                if (cancelled) return
                setAppointments(filterAndSortAppointments(appointmentsData, user))
                setServices(servicesData.data)
                setBarbers(barbersData.data)
            } catch (error) {
                if (cancelled) return
                console.error('Erro ao carregar dados:', error)
                setLoadError(getApiErrorMessage(error, 'Erro ao carregar agendamentos.'))
            } finally {
                if (!cancelled) setLoading(false)
            }
        }

        loadData()
        return () => { cancelled = true }
    }, [user, reloadKey])

    useEffect(() => {
        if (!paymentTarget) return

        const handleKeyDown = (event) => {
            if (event.key === 'Escape' && !savingPayment) {
                setPaymentTarget(null)
            }
        }

        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [paymentTarget, savingPayment])

    const resetForm = () => {
        setFormData({ barberId: '', serviceId: '', date: '', time: '', totalPrice: '', notes: '' })
        setEditingAppointment(null)
        setShowForm(false)
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (submitting) return

        setSubmitting(true)
        try {
            const payload = {
                ...formData,
                barberId: parseInt(formData.barberId),
                serviceId: parseInt(formData.serviceId),
                totalPrice: parseFloat(formData.totalPrice)
            }
            if (editingAppointment) {
                await appointmentService.update(editingAppointment.id, {
                    date: formData.date,
                    time: formData.time,
                    notes: formData.notes
                })
                toastSuccess('Agendamento atualizado com sucesso.')
            } else {
                const result = await appointmentService.create(payload)
                if (result.data.whatsappUrl) setWhatsappUrl(result.data.whatsappUrl)
                toastSuccess('Agendamento criado com sucesso.')
            }

            const updatedList = await appointmentService.getAll()
            setAppointments(filterAndSortAppointments(updatedList, user))
            resetForm()
        } catch (error) {
            toastError(getApiErrorMessage(error, 'Erro ao salvar agendamento.'))
        } finally {
            setSubmitting(false)
        }
    }

    const handleEdit = (appointment) => {
        setEditingAppointment(appointment)
        const dateStr = toDateOnlyString(appointment.date)
        const timeStr = typeof appointment.time === 'string'
            ? appointment.time.substring(0, 5)
            : new Date(appointment.time).toTimeString().substring(0, 5)
        setFormData({
            barberId: String(appointment.barber_id),
            serviceId: String(appointment.service_id),
            date: dateStr,
            time: timeStr,
            totalPrice: String(appointment.total_price),
            notes: appointment.notes || ''
        })
        setShowForm(true)
        setWhatsappUrl(null)
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    const handleCancel = async (id) => {
        if (!window.confirm('Tem certeza que deseja cancelar este agendamento?')) return

        setProcessingId(id)
        try {
            await appointmentService.cancel(id)
            // Remove imediatamente dos agendamentos ativos antes de recarregar a lista.
            setAppointments(previous => previous.filter(apt => apt.id !== id))
            toastSuccess('Agendamento cancelado com sucesso.')
            try {
                const updatedList = await appointmentService.getAll()
                setAppointments(filterAndSortAppointments(updatedList, user))
            } catch (refreshError) {
                console.error('Erro ao recarregar agendamentos:', refreshError)
            }
        } catch (error) {
            toastError(getApiErrorMessage(error, 'Erro ao cancelar agendamento.'))
        } finally {
            setProcessingId(null)
        }
    }

    const openPaymentModal = (appointment) => {
        setPaymentMethod('pix')
        setPaymentTarget(appointment)
    }

    const closePaymentModal = () => {
        if (savingPayment) return
        setPaymentTarget(null)
    }

    const handleConfirmPayment = async (e) => {
        e.preventDefault()
        if (!paymentTarget || savingPayment) return

        setSavingPayment(true)
        try {
            await appointmentService.updateStatus(paymentTarget.id, 'confirmed', paymentMethod)
            const updatedList = await appointmentService.getAll()
            setAppointments(filterAndSortAppointments(updatedList, user))
            toastSuccess('Pagamento confirmado com sucesso.')
            setPaymentTarget(null)
        } catch (error) {
            toastError(getApiErrorMessage(error, 'Erro ao atualizar status.'))
        } finally {
            setSavingPayment(false)
        }
    }

    const handleCancelForm = () => {
        if (submitting) return
        resetForm()
        setWhatsappUrl(null)
    }

    const getStatusColor = (status) => {
        switch (status) {
            case 'pending_payment': return 'bg-yellow-600'
            case 'confirmed': return 'bg-green-600'
            case 'completed': return 'bg-blue-600'
            case 'cancelled': return 'bg-red-600'
            default: return 'bg-gray-600'
        }
    }

    const getStatusLabel = (status) => {
        switch (status) {
            case 'pending_payment': return 'Aguardando Pagamento'
            case 'confirmed': return 'Confirmado'
            case 'completed': return 'Concluído'
            case 'cancelled': return 'Cancelado'
            default: return status
        }
    }

    if (loading) {
        return (
            <div className="space-y-4 p-4">
                <div className="flex justify-between items-center mb-6">
                    <Skeleton className="h-8 w-48" />
                    <Skeleton className="h-10 w-40" />
                </div>
                {[...Array(3)].map((_, i) => (
                    <div key={i} className="bg-[var(--color-surface)] p-5 rounded-lg border border-[#2A2A2A]">
                        <Skeleton className="h-6 w-32 mb-2" />
                        <Skeleton className="h-4 w-full" />
                    </div>
                ))}
            </div>
        )
    }

    if (loadError) {
        return (
            <div className="p-4 md:p-8">
                <ErrorState message={loadError} onRetry={() => setReloadKey(key => key + 1)} />
            </div>
        )
    }

    return (
        <div className="p-4 md:p-8">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                <h2 className="text-2xl font-bold text-[var(--color-primary)]">Agendamentos</h2>
                <button
                    type="button"
                    onClick={() => { if (showForm) handleCancelForm(); else setShowForm(true) }}
                    className="w-full sm:w-auto px-4 py-2 bg-[var(--color-primary)] text-black font-bold rounded hover:opacity-90 transition"
                >
                    {showForm ? 'Cancelar' : '+ Novo Agendamento'}
                </button>
            </div>

            {whatsappUrl && (
                <div className="bg-green-900/30 border border-green-500 p-4 rounded-lg mb-6">
                    <p className="text-green-400 font-semibold mb-2">Agendamento criado com sucesso!</p>
                    <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-block w-full sm:w-auto text-center px-4 py-3 bg-green-600 text-white rounded hover:bg-green-700 transition font-bold">
                        Finalizar no WhatsApp
                    </a>
                </div>
            )}

            {showForm && (
                <div className="bg-[var(--color-surface)] p-4 sm:p-6 rounded-lg border border-[#2A2A2A] mb-6">
                    <h3 className="text-lg font-semibold mb-4 text-[var(--color-text)]">
                        {editingAppointment ? 'Editar Agendamento' : 'Novo Agendamento'}
                    </h3>
                    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4">
                        {!editingAppointment && (
                            <>
                                <div>
                                    <label htmlFor="appointment-barber" className={labelClass}>Barbeiro</label>
                                    <select
                                        id="appointment-barber"
                                        value={formData.barberId}
                                        onChange={(e) => setFormData({ ...formData, barberId: e.target.value })}
                                        required
                                        className={fieldClass}
                                    >
                                        <option value="">Selecione um barbeiro</option>
                                        {barbers.map(b => (<option key={b.id} value={b.id}>{b.name}</option>))}
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="appointment-service" className={labelClass}>Serviço</label>
                                    <select
                                        id="appointment-service"
                                        value={formData.serviceId}
                                        onChange={(e) => {
                                            const selected = services.find(s => s.id === parseInt(e.target.value))
                                            setFormData({
                                                ...formData,
                                                serviceId: e.target.value,
                                                totalPrice: selected ? selected.price : ''
                                            })
                                        }}
                                        required
                                        className={fieldClass}
                                    >
                                        <option value="">Selecione um serviço</option>
                                        {services.map(s => (<option key={s.id} value={s.id}>{s.name} - R$ {parseFloat(s.price).toFixed(2)}</option>))}
                                    </select>
                                </div>
                            </>
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="appointment-date" className={labelClass}>Data</label>
                                <input
                                    id="appointment-date"
                                    type="date"
                                    value={formData.date}
                                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                                    required
                                    className={fieldClass}
                                />
                            </div>
                            <div>
                                <label htmlFor="appointment-time" className={labelClass}>Horário</label>
                                <input
                                    id="appointment-time"
                                    type="time"
                                    value={formData.time}
                                    onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                                    required
                                    className={fieldClass}
                                />
                            </div>
                        </div>
                        {!editingAppointment && (
                            <div>
                                <label htmlFor="appointment-price" className={labelClass}>Valor (R$)</label>
                                <input
                                    id="appointment-price"
                                    type="number"
                                    step="0.01"
                                    value={formData.totalPrice}
                                    readOnly
                                    aria-readonly="true"
                                    className={`${fieldClass} cursor-not-allowed opacity-80`}
                                />
                                <p className="text-xs text-gray-500 mt-1">Calculado automaticamente pelo serviço selecionado.</p>
                            </div>
                        )}
                        <div>
                            <label htmlFor="appointment-notes" className={labelClass}>Observações</label>
                            <input
                                id="appointment-notes"
                                type="text"
                                placeholder="Opcional"
                                value={formData.notes}
                                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                className={fieldClass}
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="w-full px-4 py-3 bg-green-600 text-white rounded hover:bg-green-700 transition font-semibold mt-2 disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                            {submitting ? 'Salvando...' : (editingAppointment ? 'Atualizar' : 'Criar Agendamento')}
                        </button>
                    </form>
                </div>
            )}

            <div className="space-y-4">
                {appointments.map((apt) => (
                    <div key={apt.id} className="bg-[var(--color-surface)] p-4 sm:p-5 rounded-lg border border-[#2A2A2A]">
                        <div className="flex flex-col gap-4">
                            <div className="flex-1">
                                <div className="flex flex-wrap items-center gap-2 mb-2">
                                    <h3 className="text-base sm:text-lg font-bold text-[var(--color-text)]">{apt.service_name}</h3>
                                    <span className={`px-2 py-1 rounded text-xs text-white font-bold ${getStatusColor(apt.status)}`}>
                                        {getStatusLabel(apt.status)}
                                    </span>
                                </div>
                                <p className="text-gray-400 text-sm">
                                    Cliente: <span className="text-[var(--color-text)]">{apt.client_name}</span>
                                </p>
                                <p className="text-gray-400 text-sm">
                                    Barbeiro: <span className="text-[var(--color-text)]">{apt.barber_name}</span>
                                </p>
                                <p className="text-gray-400 text-sm mt-1">
                                    {formatDateBR(apt.date)} às {apt.time} |
                                    <span className="text-[var(--color-primary)] font-bold"> R$ {parseFloat(apt.total_price).toFixed(2)}</span>
                                </p>
                                {apt.notes && <p className="text-gray-500 text-xs mt-1 italic">"{apt.notes}"</p>}
                            </div>

                            <div className="flex flex-wrap gap-2 border-t border-[#2A2A2A] pt-4 sm:border-0 sm:pt-0">
                                {user?.role === 'client' && apt.status === 'pending_payment' && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => handleEdit(apt)}
                                            disabled={processingId !== null}
                                            className="flex-1 sm:flex-none px-4 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition font-semibold min-h-[44px] disabled:opacity-60 disabled:cursor-not-allowed"
                                        >
                                            Editar
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleCancel(apt.id)}
                                            disabled={processingId !== null}
                                            className="flex-1 sm:flex-none px-4 py-2 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition font-semibold min-h-[44px] disabled:opacity-60 disabled:cursor-not-allowed"
                                        >
                                            {processingId === apt.id ? 'Cancelando...' : 'Cancelar'}
                                        </button>
                                    </>
                                )}
                                {isBarberOrAdmin && (apt.status === 'pending_payment' || apt.status === 'confirmed') && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => handleEdit(apt)}
                                            disabled={processingId !== null || savingPayment}
                                            className="flex-1 sm:flex-none px-4 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition font-semibold min-h-[44px] disabled:opacity-60 disabled:cursor-not-allowed"
                                        >
                                            Editar
                                        </button>
                                        {apt.status === 'pending_payment' && (
                                            <button
                                                type="button"
                                                onClick={() => openPaymentModal(apt)}
                                                disabled={processingId !== null || savingPayment}
                                                className="flex-1 sm:flex-none px-4 py-2 bg-green-600 text-white text-sm rounded hover:bg-green-700 transition font-semibold min-h-[44px] disabled:opacity-60 disabled:cursor-not-allowed"
                                            >
                                                Confirmar
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => handleCancel(apt.id)}
                                            disabled={processingId !== null || savingPayment}
                                            className="flex-1 sm:flex-none px-4 py-2 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition font-semibold min-h-[44px] disabled:opacity-60 disabled:cursor-not-allowed"
                                        >
                                            {processingId === apt.id ? 'Cancelando...' : 'Cancelar'}
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
                {appointments.length === 0 && (
                    <div className="text-center text-gray-500 py-10 bg-[var(--color-surface)] rounded-lg border border-[#2A2A2A] border-dashed">
                        <p>Nenhum agendamento ainda.</p>
                        <button
                            type="button"
                            onClick={() => setShowForm(true)}
                            className="mt-4 min-h-[44px] px-4 py-2 bg-[var(--color-primary)] text-black font-bold rounded hover:opacity-90 transition"
                        >
                            + Criar o primeiro
                        </button>
                    </div>
                )}
            </div>

            {paymentTarget && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget && !savingPayment) closePaymentModal()
                    }}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="payment-modal-title"
                        className="w-full max-w-md rounded-lg border border-[#2A2A2A] bg-[var(--color-surface)] p-5 sm:p-6 shadow-2xl"
                    >
                        <h3 id="payment-modal-title" className="text-xl font-bold text-[var(--color-primary)] mb-2">
                            Confirmar Pagamento
                        </h3>
                        <p className="text-sm text-gray-400 mb-4">
                            {paymentTarget.service_name} — {paymentTarget.client_name}
                        </p>
                        <form onSubmit={handleConfirmPayment} className="space-y-4">
                            <div>
                                <label htmlFor="payment-method" className={labelClass}>Forma de pagamento</label>
                                <select
                                    id="payment-method"
                                    value={paymentMethod}
                                    onChange={(event) => setPaymentMethod(event.target.value)}
                                    autoFocus
                                    className={fieldClass}
                                >
                                    {PAYMENT_METHODS.map((method) => (
                                        <option key={method.value} value={method.value}>{method.label}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={closePaymentModal}
                                    disabled={savingPayment}
                                    className="min-h-[44px] px-4 py-2 border border-[#2A2A2A] text-[var(--color-text)] rounded hover:bg-white/5 transition disabled:opacity-50"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={savingPayment}
                                    className="min-h-[44px] px-4 py-2 bg-green-600 text-white font-bold rounded hover:bg-green-700 transition disabled:opacity-60 disabled:cursor-not-allowed"
                                >
                                    {savingPayment ? 'Confirmando...' : 'Confirmar pagamento'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
