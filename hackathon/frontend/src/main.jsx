import React from 'react'
import ReactDOM from 'react-dom/client'
import { Amplify } from 'aws-amplify'
import App from './App.jsx'
import './index.css'

// Configure Amplify (will be updated with actual values after deployment)
const amplifyConfig = {
  Auth: {
    Cognito: {
      userPoolId: 'us-west-2_TmnnDnMIt', // Will be replaced
      userPoolClientId: '3gcls570j63bf079n7rajmr2h4', // Will be replaced
      region: 'us-west-2'
    }
  },
  API: {
    REST: {
      AgricreditoAPI: {
        endpoint: 'https://e0p6xok6bg.execute-api.us-west-2.amazonaws.com/prod', // Will be replaced
        region: 'us-west-2'
      }
    }
  }
}

Amplify.configure(amplifyConfig)

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)