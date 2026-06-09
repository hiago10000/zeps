import { useState, useEffect, useRef } from 'react'
import '../styles/ChatWindow.css'

const ChatIcons = {
  Phone: () => (
    <svg viewBox="0 0 24 24" className="svg-icon" aria-hidden="true">
      <path d="M6.62 10.79a15.053 15.053 0 006.59 6.59l2.2-2.2a1 1 0 011.11-.27 11.72 11.72 0 003.67.59 1 1 0 011 1v3.5a1 1 0 01-1 1A17.92 17.92 0 013 5a1 1 0 011-1h3.5a1 1 0 011 1 11.72 11.72 0 00.59 3.67 1 1 0 01-.27 1.11l-2.2 2.2z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  Video: () => (
    <svg viewBox="0 0 24 24" className="svg-icon" aria-hidden="true">
      <path d="M17 10.5V7a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h11a1 1 0 001-1v-3.5l4 4V6.5l-4 4z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  Search: () => (
    <svg viewBox="0 0 24 24" className="svg-icon" aria-hidden="true">
      <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <line x1="16.5" y1="16.5" x2="21" y2="21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  Menu: () => (
    <svg viewBox="0 0 24 24" className="svg-icon" aria-hidden="true">
      <circle cx="12" cy="5" r="1.5" fill="currentColor" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" />
      <circle cx="12" cy="19" r="1.5" fill="currentColor" />
    </svg>
  ),
  Paperclip: () => (
    <svg viewBox="0 0 24 24" className="svg-icon" aria-hidden="true">
      <path d="M7.5 12.5l7.5 7.5a3.5 3.5 0 004.95-4.95l-8.09-8.1a3 3 0 00-4.24 4.24l7.78 7.78a1.5 1.5 0 002.12-2.12l-7.07-7.07a.75.75 0 00-1.06 1.06l7.07 7.07" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  Camera: () => (
    <svg viewBox="0 0 24 24" className="svg-icon" aria-hidden="true">
      <path d="M5 7h3l2-2h4l2 2h3a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V9a2 2 0 012-2z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="13" r="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  ),
  Document: () => (
    <svg viewBox="0 0 24 24" className="svg-icon" aria-hidden="true">
      <path d="M6 2h9l5 5v15a2 2 0 01-2 2H6a2 2 0 01-2-2V4a2 2 0 012-2z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 2v6h6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8 13h8M8 17h4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  MessagePlaceholder: () => (
    <svg viewBox="0 0 24 24" className="svg-icon" aria-hidden="true">
      <path d="M4 4h16v12H8l-4 4V4z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M8 8h8M8 12h6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function ChatWindow({ messages = [], currentUser, selectedContact, onSendMessage, onTyping, onBack }) {
  const [inputValue, setInputValue] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [showAttachmentMenu, setShowAttachmentMenu] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [mediaRecorder, setMediaRecorder] = useState(null)
  const [recordingError, setRecordingError] = useState('')
  const [callMode, setCallMode] = useState(null)
  const [callActive, setCallActive] = useState(false)

  const messagesEndRef = useRef(null)
  const typingTimeoutRef = useRef(null)
  const emojiRef = useRef(null)
  const fileInputRef = useRef(null)
  const galleryInputRef = useRef(null)
  const documentInputRef = useRef(null)
  const audioFileInputRef = useRef(null)

  const emojis = ['😀', '😂', '❤️', '👍', '🎉', '🔥', '😍', '🤔', '😎', '✨', '🎊', '🌟', '👏', '💯']

  // 🔽 Scroll automático
  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, 100)
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // 🔐 limpar timeout ao desmontar
  useEffect(() => {
    return () => clearTimeout(typingTimeoutRef.current)
  }, [])

  // 🔒 fechar emoji ao clicar fora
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
      onTyping?.(true)
    }

    clearTimeout(typingTimeoutRef.current)

    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false)
      onTyping?.(false)
    }, 2000)
  }

  const handleSendMessage = (e) => {
    e.preventDefault()

    if (!inputValue.trim()) return

    onSendMessage?.(inputValue.trim())

    setInputValue('')
    setIsTyping(false)
    onTyping?.(false)
  }

  const addEmoji = (emoji) => {
    setInputValue((prev) => prev + emoji)
  }

  const handleCameraClick = () => {
    fileInputRef.current?.click()
  }

  const handleMediaInput = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      const mediaUrl = reader.result
      const mediaType = file.type.startsWith('video') ? 'video' : 'image'

      onSendMessage?.({
        content: inputValue.trim(),
        mediaUrl,
        mediaType,
        fileName: file.name
      })

      setInputValue('')
      setIsTyping(false)
      onTyping?.(false)
      e.target.value = null
    }
    reader.readAsDataURL(file)
  }

  const handleGalleryInput = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const mediaUrl = reader.result
      const mediaType = file.type.startsWith('video') ? 'video' : 'image'
      onSendMessage?.({
        content: inputValue.trim(),
        mediaUrl,
        mediaType,
        fileName: file.name
      })
      setInputValue('')
      setIsTyping(false)
      onTyping?.(false)
      e.target.value = null
    }
    reader.readAsDataURL(file)
  }

  const handleDocumentInput = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      onSendMessage?.({
        content: inputValue.trim(),
        mediaUrl: reader.result,
        mediaType: 'document',
        fileName: file.name,
        fileSize: file.size
      })
      setInputValue('')
      setIsTyping(false)
      onTyping?.(false)
      e.target.value = null
    }
    reader.readAsDataURL(file)
  }

  const handleAudioFileInput = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      onSendMessage?.({
        content: inputValue.trim(),
        mediaUrl: reader.result,
        mediaType: 'audio',
        fileName: file.name,
        fileSize: file.size
      })
      setInputValue('')
      setIsTyping(false)
      onTyping?.(false)
      e.target.value = null
    }
    reader.readAsDataURL(file)
  }

  const startAudioRecording = async () => {
    if (isRecording) {
      mediaRecorder?.stop()
      return
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setRecordingError('Microfone não suportado aqui.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      const chunks = []

      recorder.ondataavailable = (event) => {
        if (event.data.size) {
          chunks.push(event.data)
        }
      }

      recorder.onstop = () => {
        const audioBlob = new Blob(chunks, { type: 'audio/webm' })
        const audioUrl = URL.createObjectURL(audioBlob)
        onSendMessage?.({
          content: inputValue.trim(),
          mediaUrl: audioUrl,
          mediaType: 'audio',
          fileName: `gravacao-${Date.now()}.webm`,
          fileSize: audioBlob.size,
          isRecorded: true
        })
        setInputValue('')
        setIsTyping(false)
        onTyping?.(false)
        stream.getTracks().forEach((track) => track.stop())
        setIsRecording(false)
        setMediaRecorder(null)
      }

      recorder.start()
      setMediaRecorder(recorder)
      setIsRecording(true)
      setRecordingError('')
    } catch (error) {
      setRecordingError('Permissão de microfone negada.')
    }
  }

  const toggleAttachmentMenu = () => {
    setShowAttachmentMenu((prev) => !prev)
  }

  const selectAttachment = (type) => {
    setShowAttachmentMenu(false)
    if (type === 'gallery') {
      galleryInputRef.current?.click()
    }
    if (type === 'document') {
      documentInputRef.current?.click()
    }
    if (type === 'audioFile') {
      audioFileInputRef.current?.click()
    }
  }

  const startCall = (mode) => {
    setCallMode(mode)
    setCallActive(true)
    setShowAttachmentMenu(false)
  }

  const endCall = () => {
    setCallActive(false)
    setCallMode(null)
  }

  return (
    <div className="chat-window">

      {/* HEADER */}
      <div className="chat-header">
        <div className="chat-title">
          <button className="back-btn-chat" onClick={onBack}>←</button>

          {selectedContact ? (
            <>
              <span className="contact-avatar-header">
                {selectedContact.photoUrl ? (
                  <img src={selectedContact.photoUrl} alt={selectedContact.name || 'Contato'} />
                ) : (
                  selectedContact.avatar || '👤'
                )}
              </span>
              <div>
                <h1>{selectedContact.name}</h1>
                <p className="contact-subtitle">
                  {selectedContact.online ? 'online' : 'Visto por último'}
                </p>
              </div>
            </>
          ) : (
            <h1>Select a contact</h1>
          )}
        </div>

        <div className="header-icons">
          <button className="icon-btn" type="button" onClick={() => startCall('audio')} title="Ligar por áudio"><ChatIcons.Phone /></button>
          <button className="icon-btn" type="button" onClick={() => startCall('video')} title="Ligar por vídeo"><ChatIcons.Video /></button>
          <button className="icon-btn" type="button" title="Pesquisar"><ChatIcons.Search /></button>
          <button className="icon-btn" type="button" title="Mais opções"><ChatIcons.Menu /></button>
        </div>
      </div>

      {/* CALL OVERLAY */}
      {callActive && (
        <div className="call-overlay">
          <div className="call-card">
            <div className="call-status">Ligação {callMode === 'video' ? 'de vídeo' : 'áudio'} em andamento</div>
            <p>Chamando {selectedContact?.name || 'contato'}...</p>
            <button type="button" className="btn-end-call" onClick={endCall}>
              Encerrar chamada
            </button>
          </div>
        </div>
      )}

      {/* MESSAGES */}
      <div className="messages-container">
        {messages.length === 0 ? (
          <div className="empty-chat">
            <div className="empty-icon"><ChatIcons.MessagePlaceholder /></div>
            <h2>ZEPS</h2>
            <p>Send and receive messages instantly</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = msg.senderId === currentUser?.id

            return (
              <div key={msg.id} className={`message ${isMine ? 'sent' : 'received'}`}>

                {!isMine && (
                  msg.senderPhotoUrl ? (
                    <img src={msg.senderPhotoUrl} alt="" className="message-avatar-photo" />
                  ) : (
                    <span className="message-avatar">{msg.senderAvatar}</span>
                  )
                )}

                <div className="message-content">
                  <div className="message-bubble">
                    {msg.mediaUrl ? (
                      msg.mediaType === 'video' ? (
                        <video src={msg.mediaUrl} controls className="chat-media video" />
                      ) : msg.mediaType === 'image' ? (
                        <img src={msg.mediaUrl} alt="Enviado" className="chat-media" />
                      ) : msg.mediaType === 'audio' ? (
                        <audio controls src={msg.mediaUrl} className="chat-media audio" />
                      ) : msg.mediaType === 'document' ? (
                        <div className="document-card">
                          <span className="doc-label"><ChatIcons.Document />{msg.fileName || 'Documento'}</span>
                          <a href={msg.mediaUrl} download={msg.fileName || 'documento'}>
                            Baixar
                          </a>
                        </div>
                      ) : null
                    ) : null}

                    {msg.content ? <p>{msg.content}</p> : null}

                    <span className="message-time">
                      {msg.timestamp
                        ? new Date(msg.timestamp).toLocaleTimeString('pt-BR', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })
                        : ''}
                    </span>
                  </div>
                </div>

              </div>
            )
          })
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* INPUT */}
      <form onSubmit={handleSendMessage} className="input-area">

        <div ref={emojiRef}>
          <button
            type="button"
            className="emoji-btn"
            onClick={() => setShowEmojiPicker(prev => !prev)}
          >
            😊
          </button>

          {showEmojiPicker && (
            <div className="emoji-picker">
              {emojis.map((emoji, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="emoji-option"
                  onClick={() => addEmoji(emoji)}
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="attach-group">
          <button
            type="button"
            className="attachment-btn"
            onClick={toggleAttachmentMenu}
            title="Anexar"
          >
            <ChatIcons.Paperclip />
          </button>
          {showAttachmentMenu && (
            <div className="attachment-menu">
              <button type="button" onClick={() => selectAttachment('gallery')}>Galeria</button>
              <button type="button" onClick={() => selectAttachment('document')}>Documento</button>
              <button type="button" onClick={startAudioRecording}>
                {isRecording ? 'Parar gravação' : 'Gravar áudio'}
              </button>
              <button type="button" onClick={() => selectAttachment('audioFile')}>Arquivo de áudio</button>
            </div>
          )}
          {recordingError && <p className="recording-error">{recordingError}</p>}
          {isRecording && <p className="recording-status">Gravando áudio... toque novamente para enviar.</p>}
        </div>

        <button
          type="button"
          className="camera-btn"
          onClick={handleCameraClick}
          title="Enviar foto/vídeo"
        >
          <ChatIcons.Camera />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          capture="environment"
          style={{ display: 'none' }}
          onChange={handleMediaInput}
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*,video/*"
          style={{ display: 'none' }}
          onChange={handleGalleryInput}
        />
        <input
          ref={documentInputRef}
          type="file"
          accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.zip"
          style={{ display: 'none' }}
          onChange={handleDocumentInput}
        />
        <input
          ref={audioFileInputRef}
          type="file"
          accept="audio/*"
          style={{ display: 'none' }}
          onChange={handleAudioFileInput}
        />

        <input
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          placeholder="Mensagem"
          className="message-input"
        />

        <button
          type="submit"
          className="send-btn"
          disabled={!inputValue.trim()}
        >
          ➤
        </button>

      </form>
    </div>
  )
}

export default ChatWindow