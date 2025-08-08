import React from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { Authenticator } from '@aws-amplify/ui-react'
import '@aws-amplify/ui-react/styles.css'
import Dashboard from './pages/Dashboard'
import DocumentManager from './pages/DocumentManager'
import Header from './components/Header'

const authComponents = {
  Header() {
    return (
      <div style={{ textAlign: 'center', padding: '2rem' }}>
        <h1 style={{ color: '#22c55e', marginBottom: '0.5rem' }}>AGRICRÉDITO</h1>
        <p style={{ color: '#64748b' }}>Plataforma Financiera para Productores Agrícolas</p>
      </div>
    )
  }
}

function App() {
  return (
    <Authenticator components={authComponents}>
      {({ signOut, user }) => {
        console.log('Authenticated user:', user)
        return (
          <Router>
            <div className="min-h-screen bg-gray-50">
              <Header user={user} signOut={signOut} />
              <main>
                <Routes>
                  <Route path="/" element={<Dashboard user={user} />} />
                  <Route path="/documents" element={<DocumentManager />} />
                </Routes>
              </main>
            </div>
          </Router>
        )
      }}
    </Authenticator>
  )
}

export default App