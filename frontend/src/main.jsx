import { StrictMode } from 'react'
import React from "react";
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'


const root = document.getElementById('root');
if (!root) throw new Error('#root not found');

console.log('App typeof =', typeof App);
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
