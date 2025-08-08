import React, { useState, useEffect } from 'react'
import { get, post } from 'aws-amplify/api'
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { CreditCard, TrendingUp, Calendar, MessageCircle, Send, DollarSign } from 'lucide-react'
import ChatAssistant from '../components/ChatAssistant'

function Dashboard({ user }) {
  const [financialData, setFinancialData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  
  // Generate or get user ID from session storage
  const getUserId = () => {
    let userId = sessionStorage.getItem('agricredito_user_id')
    if (!userId) {
      userId = `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
      sessionStorage.setItem('agricredito_user_id', userId)
    }
    return userId
  }

  useEffect(() => {
    loadFinancialData()
  }, [])

  const loadFinancialData = async () => {
    try {
      setLoading(true)
      setError(null)
      console.log('Loading financial data...')
      
      const response = await get({
        apiName: 'AgricreditoAPI',
        path: '/financial',
        options: {
          queryStringParameters: {
            userId: getUserId()
          }
        }
      }).response
      
      console.log('Response status:', response.status)
      const data = await response.body.json()
      console.log('Financial data loaded:', data)
      setFinancialData(data)
    } catch (err) {
      console.error('Error loading financial data:', err)
      setError('Error al cargar los datos financieros: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const createSampleData = async () => {
    try {
      console.log('Creating sample data...')
      console.log('User:', user)
      setLoading(true)
      setError(null)
      
      const response = await post({
        apiName: 'AgricreditoAPI',
        path: '/financial',
        options: {
          body: { 
            action: 'create_sample',
            userId: getUserId()
          }
        }
      }).response
      
      console.log('Response:', response)
      console.log('Sample data created, reloading...')
      await loadFinancialData()
    } catch (err) {
      console.error('Full error:', err)
      console.error('Error response:', err.response)
      setError('Error al crear datos de ejemplo: ' + (err.response?.body || err.message))
      setLoading(false)
    }
  }

  const testCreateData = async () => {
    alert('Button clicked!')
    try {
      setLoading(true)
      console.log('Making test API call...')
      const response = await fetch('https://e0p6xok6bg.execute-api.us-west-2.amazonaws.com/prod/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create_sample' })
      })
      console.log('Response received:', response.status)
      const result = await response.json()
      console.log('Test result:', result)
      alert('Test successful: ' + result.message)
      setLoading(false)
    } catch (err) {
      console.error('Test error:', err)
      alert('Test failed: ' + err.message)
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container" style={{ padding: '2rem' }}>
        <div className="card text-center">
          <h2>¡Bienvenido a AGRICRÉDITO!</h2>
          <p className="mb-4">Para comenzar, necesitamos crear algunos datos de ejemplo para tu cuenta.</p>
          <button onClick={createSampleData} className="btn btn-primary">
            Crear Datos de Ejemplo
          </button>
        </div>
      </div>
    )
  }

  const { summary, charts } = financialData

  return (
    <div className="container" style={{ padding: '2rem 1rem' }}>
      <div style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ marginBottom: '0.5rem' }}>Dashboard Financiero</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Resumen de tu situación financiera y herramientas de análisis
          </p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button onClick={createSampleData} className="btn btn-secondary" disabled={loading}>
            {loading ? 'Creando...' : 'Crear Datos de Ejemplo'}
          </button>
          <button onClick={testCreateData} className="btn btn-primary" disabled={loading}>
            Test Create Data
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-3 mb-6">
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <CreditCard style={{ color: 'var(--primary-green)' }} />
            <h3>Línea de Crédito</h3>
          </div>
          <p style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--primary-green)' }}>
            ${summary.totalCreditLine?.toLocaleString('es-MX')}
          </p>
          <p style={{ color: 'var(--text-secondary)' }}>
            Disponible: ${summary.availableCredit?.toLocaleString('es-MX')}
          </p>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <DollarSign style={{ color: 'var(--warning)' }} />
            <h3>Deuda Actual</h3>
          </div>
          <p style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--warning)' }}>
            ${summary.totalDebt?.toLocaleString('es-MX')}
          </p>
          <p style={{ color: 'var(--text-secondary)' }}>
            {((summary.totalDebt / summary.totalCreditLine) * 100).toFixed(1)}% utilizado
          </p>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <Calendar style={{ color: 'var(--secondary-blue)' }} />
            <h3>Próximo Pago</h3>
          </div>
          <p style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--secondary-blue)' }}>
            ${summary.nextPaymentAmount?.toLocaleString('es-MX')}
          </p>
          <p style={{ color: 'var(--text-secondary)' }}>
            Fecha: {summary.nextPaymentDate}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-2 mb-6">
        <div className="card">
          <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <TrendingUp />
            Evolución de la Deuda
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={charts.debtHistory}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis tickFormatter={(value) => `$${(value/1000).toFixed(0)}K`} />
              <Tooltip formatter={(value) => [`$${value.toLocaleString('es-MX')}`, 'Deuda']} />
              <Line 
                type="monotone" 
                dataKey="debt" 
                stroke="var(--warning)" 
                strokeWidth={3}
                dot={{ fill: 'var(--warning)', strokeWidth: 2, r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <BarChart />
            Ingresos vs Gastos
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={charts.revenueExpenses}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis tickFormatter={(value) => `$${(value/1000).toFixed(0)}K`} />
              <Tooltip formatter={(value) => `$${value.toLocaleString('es-MX')}`} />
              <Bar dataKey="revenue" fill="var(--success)" name="Ingresos" />
              <Bar dataKey="expenses" fill="var(--error)" name="Gastos" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chat Assistant */}
      <div className="card">
        <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <MessageCircle />
          Asistente Financiero IA
        </h3>
        <ChatAssistant />
      </div>
    </div>
  )
}

export default Dashboard