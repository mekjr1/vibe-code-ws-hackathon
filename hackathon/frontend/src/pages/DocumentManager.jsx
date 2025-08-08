import React, { useState, useEffect } from 'react'
import { get, post, del } from 'aws-amplify/api'
import { FileText, Upload, Download, Trash2, AlertCircle } from 'lucide-react'

function DocumentManager() {
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)

  useEffect(() => {
    loadDocuments()
  }, [])

  const loadDocuments = async () => {
    try {
      setLoading(true)
      const response = await get({
        apiName: 'AgricreditoAPI',
        path: '/business-rules/documents'
      }).response
      
      const data = await response.body.json()
      setDocuments(data.documents || [])
    } catch (error) {
      console.error('Error loading documents:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleFileUpload = async () => {
    if (!selectedFile) return
    
    try {
      setUploading(true)
      
      const fileContent = await new Promise((resolve) => {
        const reader = new FileReader()
        reader.onload = (e) => resolve(e.target.result.split(',')[1])
        reader.readAsDataURL(selectedFile)
      })
      
      await post({
        apiName: 'AgricreditoAPI',
        path: '/business-rules/upload',
        options: {
          body: {
            fileName: selectedFile.name,
            fileContent: fileContent,
            contentType: selectedFile.type
          }
        }
      }).response
      
      setSelectedFile(null)
      document.querySelector('input[type="file"]').value = ''
      loadDocuments()
    } catch (error) {
      console.error('Error uploading document:', error)
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (documentKey) => {
    if (!window.confirm('¿Estás seguro de que quieres eliminar este documento?')) return
    
    try {
      await del({
        apiName: 'AgricreditoAPI',
        path: `/business-rules/documents/${encodeURIComponent(documentKey)}`
      }).response
      
      loadDocuments()
    } catch (error) {
      console.error('Error deleting document:', error)
    }
  }

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const getFileIcon = (fileName) => {
    const ext = fileName.split('.').pop().toLowerCase()
    return <FileText size={20} color={ext === 'pdf' ? '#dc2626' : '#059669'} />
  }

  return (
    <div className="container" style={{ padding: '2rem 1rem' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ marginBottom: '0.5rem' }}>Gestión de Documentos</h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Sube y gestiona documentos regulatorios para el Knowledge Base de IA
        </p>
      </div>
      
      {/* Upload Section */}
      <div className="card" style={{ marginBottom: '2rem' }}>
        <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Upload size={20} />
          Subir Documento
        </h3>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '1rem' }}>
          <input
            type="file"
            accept=".pdf,.doc,.docx,.txt"
            onChange={(e) => setSelectedFile(e.target.files[0])}
            style={{ flex: 1 }}
          />
          <button
            onClick={handleFileUpload}
            disabled={!selectedFile || uploading}
            className="btn btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <Upload size={16} />
            {uploading ? 'Subiendo...' : 'Subir'}
          </button>
        </div>
        {selectedFile && (
          <div style={{ 
            padding: '0.75rem', 
            backgroundColor: 'var(--background)', 
            borderRadius: '8px',
            border: '1px solid var(--border)'
          }}>
            <p style={{ margin: 0, fontSize: '0.875rem' }}>
              <strong>Archivo seleccionado:</strong> {selectedFile.name} ({formatFileSize(selectedFile.size)})
            </p>
          </div>
        )}
        <div style={{ 
          marginTop: '1rem', 
          padding: '0.75rem', 
          backgroundColor: '#fef3c7', 
          borderRadius: '8px',
          border: '1px solid #f59e0b'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle size={16} color="#f59e0b" />
            <span style={{ fontSize: '0.875rem', color: '#92400e' }}>
              Los documentos se sincronizan automáticamente con el Knowledge Base de Bedrock
            </span>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
        </div>
      ) : (
        <div className="grid grid-1">
          {documents.length === 0 ? (
            <div className="card text-center">
              <FileText size={48} style={{ color: 'var(--text-secondary)', margin: '0 auto 1rem' }} />
              <h3>No hay documentos subidos</h3>
              <p style={{ color: 'var(--text-secondary)' }}>
                Sube tu primer documento regulatorio para alimentar el Knowledge Base
              </p>
            </div>
          ) : (
            documents.map((doc) => (
              <div key={doc.key} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ flex: 1 }}>
                    <h3 style={{ 
                      marginBottom: '0.5rem', 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '0.5rem' 
                    }}>
                      {getFileIcon(doc.fileName)}
                      {doc.fileName}
                    </h3>
                    <div style={{ 
                      display: 'flex', 
                      gap: '1rem', 
                      color: 'var(--text-secondary)', 
                      fontSize: '0.875rem',
                      marginBottom: '0.5rem'
                    }}>
                      <span>Tamaño: {formatFileSize(doc.size)}</span>
                      <span>Subido: {new Date(doc.lastModified).toLocaleDateString('es-MX')}</span>
                    </div>
                    <div style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '0.5rem',
                      color: 'var(--success)', 
                      fontSize: '0.875rem' 
                    }}>
                      <div style={{ 
                        width: '8px', 
                        height: '8px', 
                        borderRadius: '50%', 
                        backgroundColor: 'var(--success)' 
                      }}></div>
                      Sincronizado con Knowledge Base
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      onClick={() => window.open(doc.downloadUrl, '_blank')}
                      className="btn btn-secondary"
                      style={{ padding: '0.5rem' }}
                      title="Descargar"
                    >
                      <Download size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(doc.key)}
                      className="btn btn-danger"
                      style={{ padding: '0.5rem' }}
                      title="Eliminar"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}

export default DocumentManager