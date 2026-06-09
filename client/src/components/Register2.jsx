import { useState } from 'react'
import '../styles/Register.css'
import AuthLayout from './AuthLayout'
import ZepsLogo from './ZepsLogo'
import AvatarSelector from './AvatarSelector'
import { API_BASE, fetchWithTimeout, parseApiResponse } from '../api'

function Register({ onRegister, isConnected, onBackToLogin }) {
  const [isLoading, setIsLoading] = useState(false)
  const [apiError, setApiError] = useState('')
  const [selectedAvatar, setSelectedAvatar] = useState(null)
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState(null)

  const [formData, setFormData] = useState({
    email: '',
    firstName: '',
    lastName: '',
    password: '',
    confirmPassword: '',
    birthDate: '',
    accountType: 'cliente'
  })

  const [errors, setErrors] = useState({})

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }))
    }
  }

  const validateEmail = (email) => /\S+@\S+\.\S+/.test(email)

  const handleRegister = async (e) => {
    e.preventDefault()
    const newErrors = {}
    if (!formData.email || !validateEmail(formData.email)) {
      newErrors.email = 'Email válido é obrigatório'
    }
    if (!formData.firstName.trim()) {
      newErrors.firstName = 'Nome é obrigatório'
    }
    if (!formData.lastName.trim()) {
      newErrors.lastName = 'Sobrenome é obrigatório'
    }
    if (!formData.birthDate) {
      newErrors.birthDate = 'Data de nascimento é obrigatória'
    }
    if (!formData.password) {
      newErrors.password = 'Senha obrigatória'
    } else if (formData.password.length < 6) {
      newErrors.password = 'Mínimo 6 caracteres'
    }
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Confirme a senha'
    }
    if (formData.password !== formData.confirmPassword) {
      newErrors.match = 'Senhas não conferem'
    }
    if (!selectedAvatar) {
      newErrors.avatar = 'Escolha um avatar'
    }
    if (Object.keys(newErrors).length) {
      setErrors(newErrors)
      return
    }
    setIsLoading(true)
    setApiError('')
    setErrors({})
    try {
      const response = await fetchWithTimeout(`${API_BASE}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.email.toLowerCase(),
          name: formData.firstName.trim() + ' ' + formData.lastName.trim(),
          password: formData.password,
          avatar: selectedAvatar.icon || selectedAvatar.name,
          avatarId: selectedAvatar.id,
          avatarName: selectedAvatar.name,
          accountType: formData.accountType,
          birthDate: formData.birthDate,
          bio: 'Ativo agora',
          photoUrl: photoPreviewUrl || null
        })
      })
      const data = await parseApiResponse(response)
      if (!response.ok) {
        throw new Error(data.message || data.error || response.statusText || 'Erro ao registrar')
      }
      const savedUser = {
        ...data.user,
        photoUrl: photoPreviewUrl || data.user.photoUrl || null,
        stats: {
          messages: 0,
          followers: 0,
          sales: 0,
          products: 0,
          ...(data.user.stats || {})
        },
        businessProducts: data.user.businessProducts || []
      }
      localStorage.setItem('authToken', data.token)
      onRegister(savedUser, data.token)
    } catch (err) {
      setApiError(err.message || 'Erro de conexão')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <AuthLayout title="Criar Conta" subtitle="Abra sua conta ZEPS em poucos passos">
      <form onSubmit={handleRegister}>
        <div className="form-group">
          <label>Nome</label>
          <input
            type="text"
            name="firstName"
            value={formData.firstName}
            onChange={handleInputChange}
            disabled={isLoading}
          />
          {errors.firstName && <span className="error-msg">{errors.firstName}</span>}
        </div>

        <div className="form-group">
          <label>Sobrenome</label>
          <input
            type="text"
            name="lastName"
            value={formData.lastName}
            onChange={handleInputChange}
            disabled={isLoading}
          />
          {errors.lastName && <span className="error-msg">{errors.lastName}</span>}
        </div>

        <div className="form-group">
          <label>Email</label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleInputChange}
            disabled={isLoading}
          />
          {errors.email && <span className="error-msg">{errors.email}</span>}
        </div>

        <div className="form-group">
          <label>Data de Nascimento</label>
          <input
            type="date"
            name="birthDate"
            value={formData.birthDate}
            onChange={handleInputChange}
            disabled={isLoading}
          />
          {errors.birthDate && <span className="error-msg">{errors.birthDate}</span>}
        </div>

        <div className="form-group">
          <label>Senha</label>
          <input
            type="password"
            name="password"
            value={formData.password}
            onChange={handleInputChange}
            disabled={isLoading}
          />
          {errors.password && <span className="error-msg">{errors.password}</span>}
        </div>

        <div className="form-group">
          <label>Confirmar Senha</label>
          <input
            type="password"
            name="confirmPassword"
            value={formData.confirmPassword}
            onChange={handleInputChange}
            disabled={isLoading}
          />
          {errors.confirmPassword && <span className="error-msg">{errors.confirmPassword}</span>}
          {errors.match && <span className="error-msg">{errors.match}</span>}
        </div>

        <div className="form-group">
          <label>Tipo de Conta</label>
          <select
            name="accountType"
            value={formData.accountType}
            onChange={handleInputChange}
            disabled={isLoading}
          >
            <option value="cliente">Cliente</option>
            <option value="empresarial">Empresarial</option>
          </select>
        </div>

        <div className="form-group">
          <label>Avatar</label>
          <AvatarSelector
            onSelectAvatar={setSelectedAvatar}
            selectedAvatarId={selectedAvatar?.id}
            showPreview
          />
          {errors.avatar && <div className="error-msg">{errors.avatar}</div>}
        </div>

        <div className="form-group">
          <label>Foto de Perfil (opcional)</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files[0]
              if (!file) return
              const reader = new FileReader()
              reader.onload = () => setPhotoPreviewUrl(reader.result)
              reader.readAsDataURL(file)
            }}
            disabled={isLoading}
          />
          {photoPreviewUrl && (
            <div className="photo-preview-small">
              <img src={photoPreviewUrl} alt="Prévia" />
            </div>
          )}
        </div>

        {apiError && <div className="error-banner">{apiError}</div>}
        <button type="submit" className="btn-primary" disabled={isLoading}>
          {isLoading ? 'Registrando...' : 'Registrar'}
        </button>
        <button type="button" onClick={onBackToLogin} className="btn-secondary" disabled={isLoading}>
          Voltar
        </button>
      </form>
    </AuthLayout>
  )
}

export default Register