import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import LexExamApp from './LexExamApp.jsx'
import './index.css'

const isLexExam = window.location.pathname === '/lexexam' || window.location.pathname.startsWith('/lexexam/')
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {isLexExam ? <LexExamApp /> : <App />}
  </React.StrictMode>,
)
