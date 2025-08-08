import React from 'react'
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

const COLORS = ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4']

function DynamicChart({ config }) {
  if (!config || !config.data) return null

  const { type, title, data, xAxis, yAxis } = config

  const renderChart = () => {
    switch (type) {
      case 'line':
        return (
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey={xAxis || 'month'} />
            <YAxis tickFormatter={(value) => `$${(value/1000).toFixed(0)}K`} />
            <Tooltip formatter={(value) => [`$${value.toLocaleString('es-MX')}`, 'Valor']} />
            <Line 
              type="monotone" 
              dataKey={yAxis || 'value'} 
              stroke="#22c55e" 
              strokeWidth={3}
              dot={{ fill: '#22c55e', strokeWidth: 2, r: 4 }}
            />
          </LineChart>
        )

      case 'bar':
        if (data[0]?.revenue !== undefined) {
          // Revenue vs Expenses chart
          return (
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={xAxis || 'month'} />
              <YAxis tickFormatter={(value) => `$${(value/1000).toFixed(0)}K`} />
              <Tooltip formatter={(value) => `$${value.toLocaleString('es-MX')}`} />
              <Bar dataKey="revenue" fill="#22c55e" name="Ingresos" />
              <Bar dataKey="expenses" fill="#ef4444" name="Gastos" />
            </BarChart>
          )
        } else {
          // Single value bar chart
          return (
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={xAxis || 'month'} />
              <YAxis tickFormatter={(value) => `$${(value/1000).toFixed(0)}K`} />
              <Tooltip formatter={(value) => [`$${value.toLocaleString('es-MX')}`, 'Valor']} />
              <Bar dataKey={yAxis || 'value'} fill="#3b82f6" />
            </BarChart>
          )
        }

      case 'pie':
        return (
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              outerRadius={80}
              fill="#8884d8"
              dataKey={yAxis || 'value'}
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip formatter={(value) => `$${value.toLocaleString('es-MX')}`} />
          </PieChart>
        )

      default:
        return <div>Tipo de gráfica no soportado</div>
    }
  }

  return (
    <div style={{ width: '100%', height: '100%' }}>
      {title && (
        <h4 style={{ 
          textAlign: 'center', 
          marginBottom: '1rem', 
          color: 'var(--text-primary)',
          fontSize: '1rem'
        }}>
          {title}
        </h4>
      )}
      <ResponsiveContainer width="100%" height="90%">
        {renderChart()}
      </ResponsiveContainer>
    </div>
  )
}

export default DynamicChart