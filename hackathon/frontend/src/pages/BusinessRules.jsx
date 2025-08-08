import React, { useState, useEffect } from 'react'
import { get, post, put, del } from 'aws-amplify/api'
import { Plus, Edit, Trash2, Save, X } from 'lucide-react'

function BusinessRules() {
  const [rules, setRules] = useState([])
  const [loading, setLoading] = useState(true)
  const [editingRule, setEditingRule] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    content: '',
    category: 'general',
    priority: 'medium',
    type: 'general'
  })

  useEffect(() => {
    loadRules()
  }, [])

  const loadRules = async () => {
    try {
      setLoading(true)
      const response = await get({
        apiName: 'AgricreditoAPI',
        path: '/rules'
      }).response
      
      const data = await response.body.json()
      setRules(data.rules || [])
    } catch (error) {
      console.error('Error loading rules:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editingRule) {
        await put({
          apiName: 'AgricreditoAPI',
          path: `/rules/${editingRule.ruleId}`,
          options: { body: formData }
        }).response
      } else {
        await post({
          apiName: 'AgricreditoAPI',
          path: '/rules',
          options: { body: formData }
        }).response
      }
      
      setShowForm(false)
      setEditingRule(null)
      setFormData({
        title: '',
        description: '',
        content: '',
        category: 'general',
        priority: 'medium',
        type: 'general'
      })
      await loadRules()
    } catch (error) {
      console.error('Error saving rule:', error)
    }
  }

  const handleEdit = (rule) => {
    setEditingRule(rule)
    setFormData({
      title: rule.title,
      description: rule.description,
      content: rule.content,
      category: rule.category,
      priority: rule.priority,
      type: rule.type
    })
    setShowForm(true)
  }

  const handleDelete = async (ruleId) => {
    if (!confirm('¿Estás seguro de que quieres eliminar esta regla?')) return
    
    try {
      await del({
        apiName: 'AgricreditoAPI',
        path: `/rules/${ruleId}`
      }).response
      
      await loadRules()
    } catch (error) {
      console.error('Error deleting rule:', error)
    }
  }

  const categories = [
    { value: 'general', label: 'General' },
    { value: 'lending', label: 'Préstamos' },
    { value: 'risk_assessment', label: 'Evaluación de Riesgo' },
    { value: 'qa', label: 'Preguntas y Respuestas' },
    { value: 'compliance', label: 'Cumplimiento' }
  ]

  const priorities = [
    { value: 'low', label: 'Baja' },
    { value: 'medium', label: 'Media' },
    { value: 'high', label: 'Alta' },
    { value: 'critical', label: 'Crítica' }
  ]

  const types = [
    { value: 'general', label: 'General' },
    { value: 'lending', label: 'Préstamos' },
    { value: 'risk_assessment', label: 'Evaluación de Riesgo' },
    { value: 'qa', label: 'Q&A' }
  ]

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    )
  }

  return (
    <div className="container" style={{ padding: '2rem 1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ marginBottom: '0.5rem' }}>Reglas de Negocio</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Gestiona las reglas de negocio para el asistente IA y evaluación de riesgos
          </p>
        </div>
        <button 
          onClick={() => setShowForm(true)} 
          className="btn btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <Plus size={16} />
          Nueva Regla
        </button>
      </div>

      {/* Rules List */}
      <div className="grid grid-1" style={{ gap: '1rem' }}>
        {rules.map((rule) => (
          <div key={rule.ruleId} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem' }}>
              <div style={{ flex: 1 }}>
                <h3 style={{ marginBottom: '0.5rem' }}>{rule.title}</h3>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                  {rule.description}
                </p>
                <div style={{ display: 'flex', gap: '1rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                  <span>Categoría: {rule.category}</span>
                  <span>Prioridad: {rule.priority}</span>
                  <span>Tipo: {rule.type}</span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button 
                  onClick={() => handleEdit(rule)}
                  className="btn btn-secondary"
                  style={{ padding: '0.5rem' }}
                >
                  <Edit size={16} />
                </button>
                <button 
                  onClick={() => handleDelete(rule.ruleId)}
                  className="btn btn-danger"
                  style={{ padding: '0.5rem' }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
            {rule.content && (
              <div style={{ 
                backgroundColor: 'var(--background)', 
                padding: '1rem', 
                borderRadius: '8px',
                fontSize: '0.875rem',
                maxHeight: '200px',
                overflow: 'auto'
              }}>
                <pre style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{rule.content}</pre>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Form Modal */}
      {showForm && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: '2rem',
            borderRadius: '12px',
            width: '90%',
            maxWidth: '600px',
            maxHeight: '90vh',
            overflow: 'auto'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2>{editingRule ? 'Editar Regla' : 'Nueva Regla'}</h2>
              <button 
                onClick={() => {
                  setShowForm(false)
                  setEditingRule(null)
                }}
                style={{ background: 'none', border: 'none', cursor: 'pointer' }}
              >
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
                  Título
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                  style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--border)', borderRadius: '8px' }}
                />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
                  Descripción
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--border)', borderRadius: '8px' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
                    Categoría
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--border)', borderRadius: '8px' }}
                  >
                    {categories.map(cat => (
                      <option key={cat.value} value={cat.value}>{cat.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
                    Prioridad
                  </label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--border)', borderRadius: '8px' }}
                  >
                    {priorities.map(pri => (
                      <option key={pri.value} value={pri.value}>{pri.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
                    Tipo
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--border)', borderRadius: '8px' }}
                  >
                    {types.map(type => (
                      <option key={type.value} value={type.value}>{type.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
                  Contenido
                </label>
                <textarea
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  rows={8}
                  placeholder="Escribe el contenido de la regla de negocio..."
                  style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--border)', borderRadius: '8px' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                <button 
                  type="button"
                  onClick={() => {
                    setShowForm(false)
                    setEditingRule(null)
                  }}
                  className="btn btn-secondary"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="btn btn-primary"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                >
                  <Save size={16} />
                  {editingRule ? 'Actualizar' : 'Crear'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default BusinessRules