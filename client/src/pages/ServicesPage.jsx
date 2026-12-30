import { useState, useEffect } from 'react'
import serviceService from '../services/serviceService'
import ErrorState from '../components/ErrorState'
import { useToast } from '../context/ToastContext'
import { getApiErrorMessage } from '../utils/apiError'

const fieldClass = 'w-full p-2 rounded bg-[var(--color-background)] border border-[#2A2A2A] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)]'
const labelClass = 'block text-sm mb-1 text-[var(--color-text)]'

export default function ServicesPage() {
  const [services, setServices] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [showForm, setShowForm] = useState(false)
  const [editingService, setEditingService] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const { success: toastSuccess, error: toastError } = useToast()

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    duration_minutes: ''
  })

  // Busca inicial
  useEffect(() => {
    let isMounted = true
    const loadData = async () => {
      setLoading(true)
      setLoadError('')
      try {
        const data = await serviceService.getAll()
        if (isMounted) setServices(data)
      } catch (error) {
        console.error('Erro ao buscar serviços:', error)
        if (isMounted) {
          setLoadError(getApiErrorMessage(error, 'Erro ao carregar serviços.'))
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }
    loadData()
    return () => { isMounted = false }
  }, [reloadKey])

  // Função unificada para Salvar (Cria ou Atualiza)
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting) return

    setSubmitting(true)
    try {
      const payload = {
        ...formData,
        price: parseFloat(formData.price),
        duration_minutes: parseInt(formData.duration_minutes)
      }

      if (editingService) {
        await serviceService.update(editingService.id, payload)
      } else {
        await serviceService.create(payload)
      }

      setFormData({ name: '', description: '', price: '', duration_minutes: '' })
      setEditingService(null)
      setShowForm(false)
      toastSuccess(editingService ? 'Serviço atualizado com sucesso.' : 'Serviço criado com sucesso.')

      const data = await serviceService.getAll()
      setServices(data)
    } catch (error) {
      toastError(getApiErrorMessage(error, 'Erro ao salvar serviço.'))
    } finally {
      setSubmitting(false)
    }
  }

  // Preparar formulário para edição
  const handleEdit = (service) => {
    setEditingService(service)
    setFormData({
      name: service.name,
      description: service.description || '',
      price: service.price.toString(),
      duration_minutes: service.duration_minutes.toString()
    })
    setShowForm(true)
  }

  // Excluir serviço
  const handleDelete = async (id) => {
    if (!window.confirm('Tem certeza que deseja excluir este serviço?')) return

    setDeletingId(id)
    try {
      await serviceService.delete(id)
      setServices(previous => previous.filter(s => s.id !== id))
      toastSuccess('Serviço excluído com sucesso.')
    } catch (error) {
      toastError(getApiErrorMessage(error, 'Erro ao excluir serviço.'))
    } finally {
      setDeletingId(null)
    }
  }

  // Cancelar edição/criação
  const handleCancel = () => {
    if (submitting) return
    setFormData({ name: '', description: '', price: '', duration_minutes: '' })
    setEditingService(null)
    setShowForm(false)
  }

  if (loading) return <div className="text-center mt-10 text-[var(--color-text)]">Carregando serviços...</div>

  if (loadError) {
    return <ErrorState message={loadError} onRetry={() => setReloadKey(key => key + 1)} />
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-[var(--color-primary)]">Serviços</h2>
        <button
          type="button"
          onClick={() => { handleCancel(); setShowForm(true) }}
          className="px-4 py-2 bg-[var(--color-primary)] text-black font-bold rounded hover:opacity-90 transition"
        >
          + Novo Serviço
        </button>
      </div>

      {showForm && (
        <div className="bg-[var(--color-surface)] p-6 rounded-lg border border-[#2A2A2A] mb-6">
          <h3 className="text-lg font-semibold mb-4 text-[var(--color-text)]">
            {editingService ? 'Editar Serviço' : 'Novo Serviço'}
          </h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="service-name" className={labelClass}>Nome do serviço</label>
              <input
                id="service-name"
                type="text"
                placeholder="Nome do serviço"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                required
                className={fieldClass}
              />
            </div>
            <div>
              <label htmlFor="service-price" className={labelClass}>Preço (R$)</label>
              <input
                id="service-price"
                type="number"
                placeholder="Preço (R$)"
                value={formData.price}
                onChange={(e) => setFormData({...formData, price: e.target.value})}
                required
                step="0.01"
                className={fieldClass}
              />
            </div>
            <div>
              <label htmlFor="service-duration" className={labelClass}>Duração (minutos)</label>
              <input
                id="service-duration"
                type="number"
                placeholder="Duração (minutos)"
                value={formData.duration_minutes}
                onChange={(e) => setFormData({...formData, duration_minutes: e.target.value})}
                required
                className={fieldClass}
              />
            </div>
            <div>
              <label htmlFor="service-description" className={labelClass}>Descrição (opcional)</label>
              <input
                id="service-description"
                type="text"
                placeholder="Descrição (opcional)"
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                className={fieldClass}
              />
            </div>
            <div className="md:col-span-2 flex gap-4">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition font-semibold disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submitting ? 'Salvando...' : (editingService ? 'Atualizar' : 'Salvar')}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                disabled={submitting}
                className="flex-1 px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 transition font-semibold disabled:opacity-60 disabled:cursor-not-allowed"
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lista de Serviços */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {services.map((service) => (
          <div key={service.id} className="bg-[var(--color-surface)] p-6 rounded-lg border border-[#2A2A2A] hover:border-[var(--color-primary)] transition relative group">
            <h3 className="text-xl font-bold text-[var(--color-primary)] mb-2">{service.name}</h3>
            <p className="text-gray-400 text-sm mb-4">{service.description || 'Sem descrição'}</p>
            <div className="flex justify-between items-center text-sm mb-4">
              <span className="text-lg font-bold text-[var(--color-text)]">R$ {parseFloat(service.price).toFixed(2)}</span>
              <span className="bg-[#2A2A2A] text-[var(--color-text)] px-2 py-1 rounded text-xs">{service.duration_minutes} min</span>
            </div>

            {/* Botões de Ação (visíveis no hover ou sempre em mobile) */}
            <div className="flex gap-2 pt-4 border-t border-[#2A2A2A]">
              <button
                type="button"
                onClick={() => handleEdit(service)}
                disabled={deletingId !== null}
                className="flex-1 px-3 py-1.5 bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/50 text-sm rounded hover:bg-[var(--color-primary)] hover:text-black transition disabled:opacity-60 disabled:cursor-not-allowed"
              >
                Editar
              </button>
              <button
                type="button"
                onClick={() => handleDelete(service.id)}
                disabled={deletingId !== null}
                className="flex-1 px-3 py-1.5 bg-red-600/20 text-red-400 border border-red-600/50 text-sm rounded hover:bg-red-600 hover:text-white transition disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {deletingId === service.id ? 'Excluindo...' : 'Excluir'}
              </button>
            </div>
          </div>
        ))}

        {services.length === 0 && (
          <div className="col-span-full text-center text-gray-500 py-10 bg-[var(--color-surface)] rounded-lg border border-[#2A2A2A] border-dashed">
            Nenhum serviço cadastrado ainda.
          </div>
        )}
      </div>
    </div>
  )
}
