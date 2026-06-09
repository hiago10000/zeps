import { useState, useEffect } from 'react'
import './App.css'
import Login from './components/Login'
import Register from './components/Register2'
import WhatsAppMain from './components/WhatsAppMain'
import { API_BASE, fetchWithTimeout } from './api'

function App() {
  const [currentUser, setCurrentUser] = useState(null)
  const [authMode, setAuthMode] = useState('login')
  const [isConnected, setIsConnected] = useState(false)

  const normalizeUser = (user) => {
    if (!user) return null
    return {
      avatar: user.avatar || user.avatarId || '👤',
      accountType: user.accountType || 'cliente',
      status: user.status || 'online',
      bio: user.bio || 'Ativo agora',
      photoUrl: user.photoUrl || user.photo || null,
      businessProducts: user.businessProducts || [],
      stats: {
        messages: user.stats?.messages ?? 0,
        followers: user.stats?.followers ?? 0,
        sales: user.stats?.sales ?? 0,
        products: user.businessProducts?.length ?? user.stats?.products ?? 0
      },
      ...user
    }
  }

  useEffect(() => {
    const checkConnection = async () => {
      try {
        const response = await fetchWithTimeout(`${API_BASE}/api/health`, {}, 5000)
        setIsConnected(response.ok)
      } catch (err) {
        setIsConnected(false)
      }
    }

    checkConnection()
    const interval = setInterval(checkConnection, 10000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    const savedUser = localStorage.getItem('currentUser')
    if (savedUser) {
      try {
        setCurrentUser(normalizeUser(JSON.parse(savedUser)))
      } catch (err) {
        localStorage.removeItem('currentUser')
        localStorage.removeItem('authToken')
      }
    }
  }, [])

  const handleLogin = (user, token) => {
    const normalized = normalizeUser(user)
    setCurrentUser(normalized)
    localStorage.setItem('currentUser', JSON.stringify(normalized))
    if (token) {
      localStorage.setItem('authToken', token)
    }
  }

  const handleRegister = (user, token) => {
    const normalized = normalizeUser(user)
    setCurrentUser(normalized)
    localStorage.setItem('currentUser', JSON.stringify(normalized))
    if (token) {
      localStorage.setItem('authToken', token)
    }
  }

  const handleUpdateUser = (updatedUser) => {
    const normalized = normalizeUser(updatedUser)
    setCurrentUser(normalized)
    localStorage.setItem('currentUser', JSON.stringify(normalized))
  }

  const handleLogout = () => {
    setCurrentUser(null)
    localStorage.removeItem('currentUser')
    localStorage.removeItem('authToken')
    setAuthMode('login')
  }

  if (!currentUser) {
    return authMode === 'login' ? (
      <Login 
        onLogin={handleLogin} 
        isConnected={isConnected}
        onGoToRegister={() => setAuthMode('register')}
      />
    ) : (
      <Register 
        onRegister={handleRegister} 
        isConnected={isConnected}
        onBackToLogin={() => setAuthMode('login')}
      />
    )
  }

  return <WhatsAppMain user={currentUser} onLogout={handleLogout} onUpdateUser={handleUpdateUser} />
}

export default App
