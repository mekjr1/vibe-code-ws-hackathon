import React, { useState } from 'react'
import { post } from 'aws-amplify/api'
import { Send, Bot, User } from 'lucide-react'
import DynamicChart from './DynamicChart'

function ChatAssistant() {
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: 'assistant',
      content: '¡Hola! Soy tu asistente financiero de AGRICRÉDITO. Puedo ayudarte con preguntas sobre tus finanzas, préstamos, pagos y proyecciones. También puedo crear gráficas dinámicas. ¿En qué puedo ayudarte?'
    }
  ])
  const [inputMessage, setInputMessage] = useState('')
  const [loading, setLoading] = useState(false)
  
  // Generate or get user ID from session storage
  const getUserId = () => {
    let userId = sessionStorage.getItem('agricredito_user_id')
    if (!userId) {
      userId = `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
      sessionStorage.setItem('agricredito_user_id', userId)
    }
    return userId
  }

  const sendMessage = async (e) => {
    e.preventDefault()
    if (!inputMessage.trim() || loading) return

    const userMessage = {
      id: Date.now(),
      type: 'user',
      content: inputMessage
    }

    setMessages(prev => [...prev, userMessage])
    setInputMessage('')
    setLoading(true)

    try {
      const response = await post({
        apiName: 'AgricreditoAPI',
        path: '/assistant',
        options: {
          body: { 
            question: inputMessage,
            userId: getUserId()
          }
        }
      }).response

      const data = await response.body.json()
      
      const assistantMessage = {
        id: Date.now() + 1,
        type: 'assistant',
        content: data.response,
        chart: data.chart || null
      }

      setMessages(prev => [...prev, assistantMessage])
    } catch (error) {
      console.error('Error sending message:', error)
      const errorMessage = {
        id: Date.now() + 1,
        type: 'assistant',
        content: 'Lo siento, hubo un error al procesar tu pregunta. Por favor intenta de nuevo.'
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setLoading(false)
    }
  }

  const suggestedQuestions = [
    "¿Cuánto debo actualmente?",
    "¿Cuándo es mi próximo pago?",
    "Muéstrame mis ingresos del último mes",
    "Crea una gráfica de mi deuda",
    "Gráfica de ingresos vs gastos"
  ]

  return (
    <div style={{ maxHeight: '500px', display: 'flex', flexDirection: 'column' }}>
      {/* Messages */}
      <div style={{ 
        flex: 1, 
        overflowY: 'auto', 
        padding: '1rem', 
        border: '1px solid var(--border)', 
        borderRadius: '8px',
        marginBottom: '1rem',
        maxHeight: '300px'
      }}>
        {messages.map((message) => (
          <div
            key={message.id}
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.5rem',
              marginBottom: '1rem',
              flexDirection: message.type === 'user' ? 'row-reverse' : 'row'
            }}
          >
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: message.type === 'user' ? 'var(--secondary-blue)' : 'var(--primary-green)',
              color: 'white',
              flexShrink: 0
            }}>
              {message.type === 'user' ? <User size={16} /> : <Bot size={16} />}
            </div>
            <div style={{
              backgroundColor: message.type === 'user' ? 'var(--secondary-blue)' : 'var(--background)',
              color: message.type === 'user' ? 'white' : 'var(--text-primary)',
              padding: '0.75rem',
              borderRadius: '12px',
              maxWidth: '80%',
              border: message.type === 'assistant' ? '1px solid var(--border)' : 'none'
            }}>
              {message.content}
              {message.chart && (
                <div style={{ marginTop: '1rem', height: '250px' }}>
                  <DynamicChart config={message.chart} />
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'var(--primary-green)',
              color: 'white'
            }}>
              <Bot size={16} />
            </div>
            <div style={{
              backgroundColor: 'var(--background)',
              padding: '0.75rem',
              borderRadius: '12px',
              border: '1px solid var(--border)'
            }}>
              <div className="spinner" style={{ width: '1rem', height: '1rem' }}></div>
            </div>
          </div>
        )}
      </div>

      {/* Suggested Questions */}
      {messages.length === 1 && (
        <div style={{ marginBottom: '1rem' }}>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
            Preguntas sugeridas:
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {suggestedQuestions.map((question, index) => (
              <button
                key={index}
                onClick={() => setInputMessage(question)}
                style={{
                  padding: '0.25rem 0.5rem',
                  fontSize: '0.75rem',
                  backgroundColor: 'var(--background)',
                  border: '1px solid var(--border)',
                  borderRadius: '16px',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseOver={(e) => {
                  e.target.style.backgroundColor = 'var(--primary-green)'
                  e.target.style.color = 'white'
                }}
                onMouseOut={(e) => {
                  e.target.style.backgroundColor = 'var(--background)'
                  e.target.style.color = 'var(--text-primary)'
                }}
              >
                {question}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input Form */}
      <form onSubmit={sendMessage} style={{ display: 'flex', gap: '0.5rem' }}>
        <input
          type="text"
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          placeholder="Escribe tu pregunta aquí..."
          disabled={loading}
          style={{
            flex: 1,
            padding: '0.75rem',
            border: '1px solid var(--border)',
            borderRadius: '8px',
            fontSize: '1rem'
          }}
        />
        <button
          type="submit"
          disabled={!inputMessage.trim() || loading}
          className="btn btn-primary"
          style={{ padding: '0.75rem' }}
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  )
}

export default ChatAssistant