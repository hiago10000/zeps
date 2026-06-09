
import { useState, useEffect, useRef } from 'react'
import '../styles/ChatWindowWA.css'
import { API_BASE } from '../api'

function ChatWindowWA({ 
  messages = [], 
  currentUser, 
  selectedContact, 
  onSendMessage, 
  onBack 
}) {

  const [inputValue, setInputValue] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)

  const messagesEndRef = useRef(null)
  const typingTimeoutRef = useRef(null)
  const emojiRef = useRef(null)

  const API = `${API_BASE}/api`

  const emojis = ['😊', '😂', '❤️', '👍', '😢', '😡', '😴', '🎉', '🔥', '✨']

  // 🔽 scroll automático
  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, 100)
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // limpar timeout
  useEffect(() => {
    return () => clearTimeout(typingTimeoutRef.current)
  }, [])

  // fechar emoji ao clicar fora
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (emojiRef.current && !emojiRef.current.contains(e.target)) {
        setShowEmojiPicker(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleInputChange = (e) => {
    const value = e.target.value
    setInputValue(value)

    if (!isTyping && value.trim()) {
      setIsTyping(true)
    }

    clearTimeout(typingTimeoutRef.current)

    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false)
    }, 2000)
  }

  // 🚀 ENVIO REAL COM API
  const handleSendMessage = async (e) => {
    e.preventDefault()

    if (!inputValue.trim() || !selectedContact) return

    const newMessage = {
      senderId: currentUser?.id,
      receiverId: selectedContact.id,
      text: inputValue.trim(),
      timestamp: new Date().toISOString()
    }

    try {
      // 🔥 envia pra API
      await fetch(`${API}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(newMessage)
      })

      // 🔥 envia pro estado local / socket
      onSendMessage?.(newMessage)

      setInputValue('')
      setIsTyping(false)
      setShowEmojiPicker(false)

    } catch (err) {
      console.error("Erro ao enviar mensagem:", err)
    }
  }

  return (
    <div className="chat-window-wa">

      {/* HEADER */}
      <div className="chat-header-wa">
        <button className="back-btn" onClick={onBack}>←</button>

        <div className="contact-info">
          <div className="contact-avatar">
            {selectedContact?.avatar}
          </div>

          <div className="contact-details">
            <h2>{selectedContact?.name}</h2>
            <p>{selectedContact?.online ? 'online' : 'Visto por último'}</p>
          </div>
        </div>

        <div className="header-actions">
          <button>🔍</button>
          <button>☎️</button>
          <button>📹</button>
          <button>⋮</button>
        </div>
      </div>

      {/* MESSAGES */}
      <div className="messages-area-wa">

        {messages.length === 0 ? (
          <div className="empty-chat">
            <div className="empty-chat-icon">{selectedContact?.avatar}</div>
            <h3>Conversa com {selectedContact?.name}</h3>
            <p>Nenhuma mensagem ainda</p>
          </div>
        ) : (
          <div className="messages-list-wa">
            {messages.map((msg, index) => {
              const isMine = msg.senderId === currentUser?.id

              return (
                <div
                  key={msg.id || index}
                  className={`message-wa ${isMine ? 'sent' : 'received'}`}
                >
                  <div className="message-bubble">

                    <p>{msg.text}</p>

                    <span className="message-time">
                      {msg.timestamp
                        ? new Date(msg.timestamp).toLocaleTimeString('pt-BR', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })
                        : ''}
                    </span>

                    {isMine && (
                      <span className="message-status">
                        {msg.status === 'read' ? '✓✓' :
                         msg.status === 'delivered' ? '✓✓' :
                         '✓'}
                      </span>
                    )}

                  </div>
                </div>
              )
            })}

            <div ref={messagesEndRef} />
          </div>
        )}

      </div>

      {/* INPUT */}
      <div className="input-area-wa">
        <form onSubmit={handleSendMessage} className="message-form">

          <div className="input-wrapper" ref={emojiRef}>

            <button
              type="button"
              className="emoji-btn"
              onClick={() => setShowEmojiPicker(prev => !prev)}
            >
              😊
            </button>

            {showEmojiPicker && (
              <div className="emoji-picker">
                {emojis.map(emoji => (
                  <button
                    key={emoji}
                    type="button"
                    className="emoji-btn-small"
                    onClick={() => setInputValue(prev => prev + emoji)}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}

            <input
              type="text"
              value={inputValue}
              onChange={handleInputChange}
              placeholder="Mensagem"
              className="message-input"
            />

            <button type="button" className="attach-btn">
              📎
            </button>

          </div>

          <button
            type="submit"
            className="send-btn"
          >
            {inputValue.trim() ? '📤' : '🎤'}
          </button>

        </form>
      </div>

      {isTyping && (
        <div className="typing-indicator">
          digitando...
        </div>
      )}

    </div>
  )
}

export default ChatWindowWA