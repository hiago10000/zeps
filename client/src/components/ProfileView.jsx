import { useState, useEffect } from 'react'
import '../styles/Profile.css'
import { API_BASE } from '../api'

export default function ProfileView({ user, viewer, onBack, onLogout, onUpdateUser }) {
  const [isEditing, setIsEditing] = useState(false)
  const [showOptions, setShowOptions] = useState(false)
  const [draftUser, setDraftUser] = useState({ ...user })
  const [products, setProducts] = useState(user?.businessProducts || [])
  const [productForm, setProductForm] = useState({ title: '', price: '', description: '', imageUrl: '' })
  const [stats, setStats] = useState({
    messages: user?.stats?.messages ?? 0,
    followers: user?.stats?.followers ?? 0,
    sales: user?.stats?.sales ?? 0,
    products: user?.businessProducts?.length ?? user?.stats?.products ?? 0
  })
  const [saveMessage, setSaveMessage] = useState('')
  const [storeError, setStoreError] = useState('')
  const [photoUploading, setPhotoUploading] = useState(false)
  const [photoError, setPhotoError] = useState('')

  useEffect(() => {
    setDraftUser({ ...user })
    setProducts(user?.businessProducts || [])
    setStats(prev => ({
      ...prev,
      messages: user?.stats?.messages ?? prev.messages,
      followers: user?.stats?.followers ?? prev.followers,
      sales: user?.stats?.sales ?? prev.sales,
      products: user?.businessProducts?.length ?? prev.products
    }))
  }, [user])

  const getAccountTypeBadge = (type) => {
    if (type === 'empresarial') {
      return { icon: '🏢', label: 'Conta Empresarial', color: '#7C3AED' }
    }
    return { icon: '👤', label: 'Conta Cliente', color: '#0084ff' }
  }

  const badge = getAccountTypeBadge(user?.accountType || 'cliente')

  const isOwner = viewer?.id === user?.id

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setDraftUser(prev => ({ ...prev, [name]: value }))
  }

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0]
    if (!file) return

    // Validar tipo de arquivo
    if (!file.type.startsWith('image/')) {
      setPhotoError('❌ Selecione apenas imagens (JPG, PNG, GIF, etc.)')
      setTimeout(() => setPhotoError(''), 3000)
      return
    }

    // Validar tamanho (máximo 5MB)
    const MAX_SIZE = 5 * 1024 * 1024
    if (file.size > MAX_SIZE) {
      setPhotoError('❌ Arquivo muito grande. Máximo 5MB.')
      setTimeout(() => setPhotoError(''), 3000)
      return
    }

    setPhotoUploading(true)
    setPhotoError('')

    const reader = new FileReader()
    reader.onload = () => {
      const imageData = reader.result
      setDraftUser(prev => ({ ...prev, photoUrl: imageData, photo: imageData }))
      setPhotoUploading(false)
      setSaveMessage('✅ Foto selecionada! Clique em "Salvar alterações" para confirmar.')
      setTimeout(() => setSaveMessage(''), 3000)
      console.log('📷 Foto de perfil selecionada - tamanho:', (file.size / 1024).toFixed(2) + 'KB')
    }
    reader.onerror = () => {
      setPhotoError('❌ Erro ao ler o arquivo. Tente novamente.')
      setPhotoUploading(false)
      setTimeout(() => setPhotoError(''), 3000)
    }
    reader.readAsDataURL(file)
  }

  const saveProfile = async () => {
    if (!user?.id) {
      setSaveMessage('❌ Não foi possível identificar o usuário.')
      return
    }

    const updatedPayload = {
      ...draftUser,
      businessProducts: products,
      stats: { ...stats, products: products.length }
    }

    // Log de upload de foto
    if (draftUser.photoUrl && draftUser.photoUrl !== user.photoUrl && draftUser.photoUrl !== user.photo) {
      console.log('📤 Salvando foto de perfil...')
    }

    try {
      const response = await fetch(`${API_BASE}/api/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedPayload)
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Erro ao salvar perfil')
      }

      const updatedUser = data.user || data
      
      // Log de sucesso
      if (draftUser.photoUrl && draftUser.photoUrl !== user.photoUrl) {
        console.log('✅ Foto de perfil salva com sucesso!')
      }
      
      onUpdateUser?.(updatedUser)
      localStorage.setItem('currentUser', JSON.stringify(updatedUser))
      setSaveMessage('✅ Perfil salvo com sucesso')
      setTimeout(() => setSaveMessage(''), 2500)
      setIsEditing(false)
    } catch (err) {
      console.error('❌ Erro ao salvar perfil:', err.message)
      setSaveMessage('❌ ' + (err.message || 'Erro ao salvar perfil'))
      setTimeout(() => setSaveMessage(''), 3000)
    }
  }

  const saveBusinessProducts = async (updatedProducts, updatedStats) => {
    if (!user?.id) {
      throw new Error('Usuário não identificado')
    }

    const updatedPayload = {
      ...draftUser,
      businessProducts: updatedProducts,
      stats: updatedStats
    }

    const response = await fetch(`${API_BASE}/api/users/${user.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedPayload)
    })

    const data = await response.json()
    if (!response.ok) {
      throw new Error(data.message || 'Erro ao salvar produtose da loja')
    }

    const updatedUser = data.user || data
    onUpdateUser?.(updatedUser)
    localStorage.setItem('currentUser', JSON.stringify(updatedUser))
    setSaveMessage('✅ Produto publicado com sucesso')
    setTimeout(() => setSaveMessage(''), 2500)
  }

  const handleProductChange = (e) => {
    const { name, value } = e.target
    setProductForm(prev => ({ ...prev, [name]: value }))
  }

  const handleProductImage = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setProductForm(prev => ({ ...prev, imageUrl: reader.result }))
    reader.readAsDataURL(file)
  }

  const addProduct = async () => {
    if (!productForm.title || !productForm.price || !productForm.imageUrl) {
      setStoreError('Título, preço e imagem são obrigatórios')
      return
    }

    const newProduct = {
      id: Date.now(),
      ...productForm,
      price: Number(productForm.price).toFixed(2)
    }

    const updatedProducts = [newProduct, ...(products || [])]
    const updatedStats = { ...stats, products: updatedProducts.length, sales: stats.sales + 1 }

    setProducts(updatedProducts)
    setStats(updatedStats)
    setProductForm({ title: '', price: '', description: '', imageUrl: '' })
    setStoreError('')

    const updatedUser = {
      ...user,
      ...draftUser,
      businessProducts: updatedProducts,
      stats: updatedStats
    }

    onUpdateUser?.(updatedUser)
    localStorage.setItem('currentUser', JSON.stringify(updatedUser))

    try {
      await saveBusinessProducts(updatedProducts, updatedStats)
    } catch (err) {
      console.error('❌ Erro ao publicar produto:', err.message)
      setStoreError('Erro ao publicar produto. Tente novamente.')
    }
  }

  return (
    <div className="profile-view">
      <div className="profile-header">
        <button className="back-btn" onClick={onBack}>← Voltar</button>
        <h1>Perfil</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {isOwner && (
            <button className="btn-secondary" onClick={() => setIsEditing(prev => !prev)}>
              {isEditing ? 'Cancelar' : 'Editar perfil'}
            </button>
          )}
          <div style={{ position: 'relative' }}>
            <button className="more-btn" onClick={() => setShowOptions(prev => !prev)}>⋮</button>
            {showOptions && (
              <div className="options-dropdown">
                {!isOwner && (
                  <button className="option-item" onClick={async () => {
                    try {
                      const resp = await fetch(`${API_BASE}/api/users/${user.id}/report`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ reporterId: viewer?.id || null, reason: 'suspeita de fraude' })
                      })
                      if (!resp.ok) throw new Error('Erro ao enviar denúncia')
                      alert('Denúncia enviada. Obrigado por ajudar.')
                    } catch (err) {
                      alert(err.message || 'Erro ao enviar denúncia')
                    } finally {
                      setShowOptions(false)
                    }
                  }}>Denunciar fraude</button>
                )}
                {isOwner && (
                  <button className="option-item" onClick={() => { navigator.clipboard?.writeText(user?.id || '') ; setShowOptions(false) }}>Copiar ID</button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="profile-card profile-card--wide">
        <div className="profile-avatar-large profile-avatar-large--editable">
          {draftUser.photoUrl || draftUser.photo ? (
            <img src={draftUser.photoUrl || draftUser.photo} alt={draftUser.name || 'Avatar'} />
          ) : (
            <span>{user?.avatar || '👤'}</span>
          )}
        </div>

        <div className="profile-card-header">
          <div>
            <h2 className="profile-name">{draftUser.name || user?.name || 'Usuário'}</h2>
            <div className="account-type-badge" style={{ borderColor: badge.color }}>
              <span className="badge-icon">{badge.icon}</span>
              <span className="badge-text">{badge.label}</span>
            </div>
          </div>

          {isOwner && (
            <div className="avatar-upload">
              <label className="avatar-upload-btn" title="Clique para escolher uma foto">
                {photoUploading ? (
                  <>⏳ Processando...</>
                ) : draftUser.photoUrl && draftUser.photoUrl !== user?.photoUrl && draftUser.photoUrl !== user?.photo ? (
                  <>✅ Foto selecionada</>
                ) : (
                  <>📷 Alterar foto</>
                )}
                <input 
                  type="file" 
                  accept="image/*" 
                  capture="user" 
                  onChange={handlePhotoUpload}
                  disabled={photoUploading}
                />
              </label>
              {photoError && (
                <div className="photo-error-message">
                  {photoError}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="profile-stats-row">
          <div className="stat-card">
            <strong>{stats.messages}</strong>
            <span>Mensagens</span>
          </div>
          <div className="stat-card">
            <strong>{stats.followers}</strong>
            <span>Seguidores</span>
          </div>
          <div className="stat-card">
            <strong>{stats.sales}</strong>
            <span>Vendas</span>
          </div>
          <div className="stat-card">
            <strong>{stats.products}</strong>
            <span>Produtos</span>
          </div>
        </div>

        <div className="profile-info-grid">
          <div className="info-item">
            <label>📧 Email</label>
            {isEditing ? (
              <input type="text" name="email" value={draftUser.email || ''} onChange={handleInputChange} />
            ) : (
              <p>{draftUser.email || user?.email || 'Não informado'}</p>
            )}
          </div>

          <div className="info-item">
            <label>🆔 ID do Usuário</label>
            <p>{user?.id || '-'}</p>
          </div>

          <div className="info-item">
            <label>📝 Bio</label>
            {isEditing ? (
              <textarea
                name="bio"
                value={draftUser.bio || ''}
                onChange={handleInputChange}
                rows="2"
                placeholder="Escreva uma breve descrição sobre você"
              />
            ) : (
              <p>{draftUser.bio || user?.bio || 'Sem descrição'}</p>
            )}
          </div>

          <div className="info-item">
            <label>📱 Telefone</label>
            {isEditing ? (
              <input
                type="text"
                name="phone"
                value={draftUser.phone || ''}
                onChange={handleInputChange}
                placeholder="Digite seu telefone"
              />
            ) : (
              <p>{draftUser.phone || user?.phone || 'Não informado'}</p>
            )}
          </div>

          <div className="info-item">
            <label>📅 Membro desde</label>
            <p>{user?.createdAt ? new Date(user.createdAt).toLocaleDateString('pt-BR') : 'Desconhecido'}</p>
          </div>

          <div className="info-item">
            <label>✅ Status</label>
            <p>
              <span className={`status-badge ${user?.status === 'online' ? 'online' : 'offline'}`}>
                {user?.status === 'online' ? 'Online' : 'Visto por último'}
              </span>
            </p>
          </div>
        </div>

        <div className="account-details">
          <h3>Detalhes da Conta</h3>
          {user?.accountType === 'empresarial' ? (
            <div className="details-text">
              <p>Você está usando uma <strong>Conta Empresarial ZEPS</strong>.</p>
              <p>Você pode gerenciar sua loja, postar produtos e vender direto pelo perfil.</p>
            </div>
          ) : (
            <div className="details-text">
              <p>Você está usando uma <strong>Conta Cliente ZEPS</strong>.</p>
              <p>Envie mensagens, organize seus contatos e compartilhe conteúdo.</p>
            </div>
          )}
        </div>

        {isOwner && isEditing && (
          <div className="profile-actions-row">
            <button className="btn-primary" onClick={saveProfile}>
              Salvar alterações
            </button>
          </div>
        )}

        {saveMessage && <div className="success-banner">{saveMessage}</div>}
      </div>

      {user?.accountType === 'empresarial' && (
        <div className="store-section">
          <div className="store-header">
            <div>
              <h2>{isOwner ? 'Minha Loja' : 'Loja Empresarial'}</h2>
              <p>{isOwner ? 'Poste produtos novos diretamente no perfil.' : 'Veja os produtos disponíveis nesta loja.'}</p>
            </div>
          </div>

          {isOwner && (
            <div className="store-form">
              <div className="store-grid">
                <label>
                  Nome do Produto
                  <input type="text" name="title" value={productForm.title} onChange={handleProductChange} />
                </label>
                <label>
                  Preço
                  <input type="number" name="price" value={productForm.price} onChange={handleProductChange} />
                </label>
                <label className="full-width">
                  Descrição
                  <textarea name="description" value={productForm.description} onChange={handleProductChange} rows="3" />
                </label>
                <label className="full-width">
                  Foto do Produto
                  <input type="file" accept="image/*" onChange={handleProductImage} />
                </label>
              </div>

              {productForm.imageUrl && (
                <div className="product-preview">
                  <img src={productForm.imageUrl} alt="Prévia produto" />
                </div>
              )}

              {storeError && <div className="error-banner">{storeError}</div>}
              <button className="btn-primary btn-add-product" onClick={addProduct}>
                Publicar produto
              </button>
            </div>
          )}

          <div className="store-products">
            {products.length ? products.map(product => (
              <div className="product-card" key={product.id}>
                <img src={product.imageUrl} alt={product.title} className="product-image" />
                <div className="product-card-body">
                  <h3>{product.title}</h3>
                  <p>{product.description}</p>
                  <span className="product-price">R$ {product.price}</span>
                </div>
              </div>
            )) : (
              <p className="empty-state">Nenhum produto adicionado ainda.</p>
            )}
          </div>
        </div>
      )}

      <div className="profile-buttons">
        <button className="btn-logout" onClick={onLogout}>
          🚪 Sair da Conta
        </button>
      </div>
    </div>
  )
}
