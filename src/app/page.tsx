'use client'

import { useState, useEffect } from 'react'
import { Search, Mic, History, Sun, Moon, Send, Trash2, X, Plus, Copy, Check, Code, Image, Sparkles } from 'lucide-react'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism'

interface Message {
  role: 'user' | 'assistant'
  content: string
  timestamp: number
  type?: 'text' | 'code' | 'image' | 'image-generation'
  code?: {
    language: string
    code: string
  }
  images?: string[]
  selectedImage?: string
}

interface Chat {
  id: string
  title: string
  preview: string
  timestamp: number
  messages: Message[]
}

export default function Home() {
  const [isChatActive, setIsChatActive] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [chatInput, setChatInput] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [isDarkTheme, setIsDarkTheme] = useState(true)
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)
  const [chatHistory, setChatHistory] = useState<Chat[]>([])
  const [currentChatId, setCurrentChatId] = useState<string>('')
  const [isLoading, setIsLoading] = useState(false)
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null)
  const [showFeatureMenu, setShowFeatureMenu] = useState(false)
  const [pendingMode, setPendingMode] = useState<'text' | 'code' | 'image' | null>(null)

  useEffect(() => {
    const savedHistory = localStorage.getItem('arvalChatHistory')
    if (savedHistory) {
      setChatHistory(JSON.parse(savedHistory))
    }
    const savedTheme = localStorage.getItem('arvalTheme')
    if (savedTheme) {
      setIsDarkTheme(savedTheme === 'dark')
    }
    createNewChat()
  }, [])

  useEffect(() => {
    localStorage.setItem('arvalChatHistory', JSON.stringify(chatHistory))
  }, [chatHistory])

  useEffect(() => {
    localStorage.setItem('arvalTheme', isDarkTheme ? 'dark' : 'light')
  }, [isDarkTheme])

  const createNewChat = () => {
    const newChatId = Date.now().toString()
    setCurrentChatId(newChatId)
    setMessages([])
    setChatInput('')
    setSearchQuery('')
    setIsChatActive(false)
    setShowFeatureMenu(false)
    setPendingMode(null)
    const newChat: Chat = {
      id: newChatId,
      title: 'New Chat',
      preview: 'Start a new conversation...',
      timestamp: Date.now(),
      messages: []
    }
    setChatHistory(prev => [...prev, newChat])
  }

  const loadChat = (chatId: string) => {
    const chat = chatHistory.find(c => c.id === chatId)
    if (chat) {
      setCurrentChatId(chatId)
      setMessages(chat.messages)
      setIsHistoryOpen(false)
      setIsChatActive(true)
    }
  }

  const updateChatMetadata = (chatId: string, userMessage: string) => {
    setChatHistory(prev => prev.map(chat => {
      if (chat.id === chatId) {
        return {
          ...chat,
          title: userMessage.length > 30 ? userMessage.substring(0, 30) + '...' : userMessage,
          preview: userMessage.length > 50 ? userMessage.substring(0, 50) + '...' : userMessage,
          timestamp: Date.now()
        }
      }
      return chat
    }))
  }

  const addMessageToChat = (chatId: string, message: Message) => {
    setChatHistory(prev => prev.map(chat => {
      if (chat.id === chatId) {
        return {
          ...chat,
          messages: [...chat.messages, message]
        }
      }
      return chat
    }))
  }

  const detectMessageType = (message: string): 'text' | 'code' | 'image' => {
    const lowerMessage = message.toLowerCase()
    
    // Image keywords - more comprehensive
    const imageKeywords = [
      'generate image', 'create image', 'make image', 'draw', 'picture', 'photo', 'art',
      'visual', 'illustration', 'design', 'graphic', 'image of', 'picture of', 'show me',
      'create a', 'generate a', 'make a', 'design a', 'make me', 'create me', 'generate me',
      'image', 'picture', 'photo', 'art', 'draw', 'painting', 'visual', 'illustration'
    ]
    
    // Code keywords
    const codeKeywords = [
      'code', 'function', 'class', 'script', 'program', 'algorithm', 'implement',
      'write code', 'create function', 'develop', 'programming', 'javascript',
      'python', 'html', 'css', 'react', 'api', 'database'
    ]
    
    // Check for image requests first - more lenient detection
    for (const keyword of imageKeywords) {
      if (lowerMessage.includes(keyword)) {
        console.log('Detected image type from keyword:', keyword) // Debug log
        return 'image'
      }
    }
    
    // Also check if message contains visual description words
    const visualWords = ['cat', 'dog', 'car', 'house', 'tree', 'mountain', 'beach', 'sunset', 'person', 'face', 'landscape']
    for (const word of visualWords) {
      if (lowerMessage.includes(word) && (lowerMessage.includes('make') || lowerMessage.includes('create') || lowerMessage.includes('generate') || lowerMessage.includes('show'))) {
        console.log('Detected image type from visual word:', word) // Debug log
        return 'image'
      }
    }
    
    // Check for code requests
    for (const keyword of codeKeywords) {
      if (lowerMessage.includes(keyword)) {
        console.log('Detected code type from keyword:', keyword) // Debug log
        return 'code'
      }
    }
    
    console.log('Detected text type (default)') // Debug log
    return 'text'
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      const detectedType = pendingMode || detectMessageType(searchQuery)
      setChatInput(searchQuery)
      setIsChatActive(true)
      sendMessage(searchQuery, detectedType)
      setSearchQuery('')
      setPendingMode(null)
    }
  }

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (chatInput.trim() && !isLoading) {
      const detectedType = pendingMode || detectMessageType(chatInput)
      sendMessage(chatInput, detectedType)
      setPendingMode(null)
    }
  }

  const sendMessage = async (message: string, type: 'text' | 'code' | 'image' = 'text') => {
    console.log('Sending message:', message, 'with type:', type) // Debug log
    
    const userMessage: Message = {
      role: 'user',
      content: message,
      timestamp: Date.now(),
      type
    }

    setMessages(prev => [...prev, userMessage])
    addMessageToChat(currentChatId, userMessage)
    updateChatMetadata(currentChatId, message)
    setChatInput('')
    setIsLoading(true)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ message, type })
      })

      if (!response.ok) {
        throw new Error('Failed to get response')
      }

      const data = await response.json()
      console.log('API response:', data) // Debug log
      
      const assistantMessage: Message = {
        role: 'assistant',
        content: data.response,
        timestamp: Date.now(),
        type: data.type || 'text',
        code: data.code,
        images: data.images,
        selectedImage: data.selectedImage
      }

      setMessages(prev => [...prev, assistantMessage])
      addMessageToChat(currentChatId, assistantMessage)
    } catch (error) {
      console.error('Send message error:', error) // Debug log
      const errorMessage: Message = {
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: Date.now()
      }
      setMessages(prev => [...prev, errorMessage])
      addMessageToChat(currentChatId, errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  const handleImageSelect = (image: string, messageIndex: number) => {
    setMessages(prev => prev.map((msg, index) => {
      if (index === messageIndex) {
        return { ...msg, selectedImage: image }
      }
      return msg
    }))
  }

  const copyToClipboard = async (text: string, messageId: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedMessageId(messageId)
      setTimeout(() => setCopiedMessageId(null), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diffTime = Math.abs(now.getTime() - date.getTime())
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))

    if (diffDays === 0) return 'Today'
    if (diffDays === 1) return 'Yesterday'
    if (diffDays < 7) return `${diffDays} days ago`
    return date.toLocaleDateString()
  }

  const renderMessage = (message: Message, index: number) => {
    const isUser = message.role === 'user'
    
    return (
      <div key={index} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
        <div className={`max-w-4xl ${isUser ? 'order-2' : 'order-1'}`}>
          <div className={`px-4 py-3 rounded-2xl ${
            isUser ? 'bg-purple-600 text-white' : 'bg-gray-800 text-gray-100'
          }`}>
            {/* Message header with type indicator */}
            <div className="flex items-center gap-2 mb-2">
              {message.type === 'code' && <Code className="w-4 h-4" />}
              {message.type === 'image' && <Image className="w-4 h-4" />}
              {message.type === 'image-generation' && <Sparkles className="w-4 h-4" />}
              <span className="text-xs opacity-70">
                {message.type === 'code' ? 'Code Generation' : 
                 message.type === 'image' ? 'Image Generation' : 
                 message.type === 'image-generation' ? 'AI Generated Images' : 'Response'}
              </span>
            </div>

            {/* Text content */}
            {message.content && (
              <div className="flex items-start gap-3">
                <div className="flex-1">
                  <p className="whitespace-pre-wrap">{message.content}</p>
                </div>
                <button
                  onClick={() => copyToClipboard(message.content, `${index}`)}
                  className="p-1 rounded hover:bg-gray-700 transition-colors"
                >
                  {copiedMessageId === `${index}` ? (
                    <Check className="w-4 h-4 text-green-400" />
                  ) : (
                    <Copy className="w-4 h-4 text-gray-400" />
                  )}
                </button>
              </div>
            )}

            {/* Code block */}
            {message.code && (
              <div className="mt-3 rounded-lg overflow-hidden">
                <div className="flex items-center justify-between bg-gray-900 px-4 py-2">
                  <span className="text-xs text-gray-400">{message.code.language}</span>
                  <button
                    onClick={() => copyToClipboard(message.code!.code, `code-${index}`)}
                    className="p-1 rounded hover:bg-gray-700 transition-colors"
                  >
                    {copiedMessageId === `code-${index}` ? (
                      <Check className="w-4 h-4 text-green-400" />
                    ) : (
                      <Copy className="w-4 h-4 text-gray-400" />
                    )}
                  </button>
                </div>
                <SyntaxHighlighter
                  language={message.code.language}
                  style={vscDarkPlus}
                  customStyle={{
                    margin: 0,
                    padding: '1rem',
                    fontSize: '0.875rem',
                    background: '#1a1a1a'
                  }}
                >
                  {message.code.code}
                </SyntaxHighlighter>
              </div>
            )}

            {/* Image generation grid */}
            {message.images && message.images.length > 0 && (
              <div className="mt-4">
                <p className="text-sm mb-3 opacity-80">Select an image:</p>
                <div className="grid grid-cols-2 gap-3">
                  {message.images.map((image, imgIndex) => (
                    <div
                      key={imgIndex}
                      className={`relative cursor-pointer rounded-lg overflow-hidden border-2 transition-all duration-300 ${
                        message.selectedImage === image 
                          ? 'border-purple-500 shadow-lg shadow-purple-500/50' 
                          : 'border-gray-600 hover:border-gray-500'
                      }`}
                      onClick={() => handleImageSelect(image, index)}
                    >
                      <img
                        src={image}
                        alt={`Generated image ${imgIndex + 1}`}
                        className="w-full h-48 object-cover"
                      />
                      {message.selectedImage === image && (
                        <div className="absolute top-2 right-2 bg-purple-600 rounded-full p-1">
                          <Check className="w-4 h-4 text-white" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 hover:opacity-100 transition-opacity duration-300">
                        <div className="absolute bottom-2 left-2 text-white text-xs">
                          Option {imgIndex + 1}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                {message.selectedImage && (
                  <div className="mt-4">
                    <p className="text-sm mb-2 opacity-80">Selected image:</p>
                    <div className="rounded-lg overflow-hidden border-2 border-purple-500 shadow-lg shadow-purple-500/50">
                      <img
                        src={message.selectedImage}
                        alt="Selected image"
                        className="w-full h-64 object-cover animate-fade-in"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={`min-h-screen transition-colors duration-300 ${isDarkTheme ? 'bg-black text-white' : 'bg-gray-50 text-gray-900'}`}>
      {/* Main Landing Page */}
      {!isChatActive && (
        <div className="flex flex-col items-center justify-center min-h-screen p-4 relative overflow-hidden">
          {/* Background Video Container */}
          <div className="absolute inset-0 z-0">
            <div className="w-full h-full bg-gradient-to-br from-purple-900/20 via-blue-900/20 to-black/50"></div>
            <div className="absolute inset-0 backdrop-blur-sm"></div>
          </div>

          {/* Animated Background Elements */}
          <div className="absolute top-20 left-20 w-72 h-72 bg-purple-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse"></div>
          <div className="absolute bottom-20 right-20 w-72 h-72 bg-blue-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse animation-delay-2000"></div>

          {/* Main Content */}
          <div className="relative z-10 flex flex-col items-center justify-center w-full max-w-4xl">
            {/* Video Placeholder */}
            <div className="w-full max-w-2xl h-64 mb-12 rounded-2xl overflow-hidden bg-gradient-to-br from-purple-600/20 to-blue-600/20 backdrop-blur-md border border-white/10">
              <div className="w-full h-full flex items-center justify-center">
                <div className="text-center">
                  <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full animate-pulse"></div>
                  <p className="text-white/60 text-sm">AI Motion Visual</p>
                </div>
              </div>
            </div>

            {/* Title and Subtitle */}
            <div className="text-center mb-12">
              <h1 className="text-5xl md:text-7xl font-bold mb-4 bg-gradient-to-r from-purple-400 via-blue-400 to-purple-600 bg-clip-text text-transparent animate-gradient">
                Hi Jay. I'm Arval
              </h1>
              <p className="text-xl md:text-2xl text-white/70 mb-2">Your personal assistant.</p>
              <p className="text-xl md:text-2xl text-white/70">How can I help you today?</p>
            </div>

            {/* Search Bar */}
            <form onSubmit={handleSearchSubmit} className="w-full max-w-2xl">
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={pendingMode === 'code' ? "Describe the code you want..." : pendingMode === 'image' ? "Describe the image you want..." : "Type your question here..."}
                  className="w-full px-6 py-4 pr-32 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300"
                />
                <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowFeatureMenu(!showFeatureMenu)
                      setPendingMode(null)
                    }}
                    className="p-2 rounded-full hover:bg-white/10 transition-colors duration-200"
                  >
                    <Sparkles className="w-5 h-5 text-white/70" />
                  </button>
                  <button
                    type="button"
                    className="p-2 rounded-full hover:bg-white/10 transition-colors duration-200"
                  >
                    <Search className="w-5 h-5 text-white/70" />
                  </button>
                  <button
                    type="button"
                    className="p-2 rounded-full hover:bg-white/10 transition-colors duration-200"
                  >
                    <Mic className="w-5 h-5 text-white/70" />
                  </button>
                </div>
              </div>
              
              {/* Feature Menu */}
              {showFeatureMenu && (
                <div className="absolute mt-2 w-full max-w-2xl bg-gray-800/95 backdrop-blur-lg rounded-lg border border-gray-700 p-3 z-50">
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPendingMode('code')
                        setShowFeatureMenu(false)
                      }}
                      className="flex items-center gap-2 px-3 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
                    >
                      <Code className="w-4 h-4" />
                      <span className="text-sm">Code</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPendingMode('image')
                        setShowFeatureMenu(false)
                      }}
                      className="flex items-center gap-2 px-3 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
                    >
                      <Image className="w-4 h-4" />
                      <span className="text-sm">Image</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPendingMode('text')
                        setShowFeatureMenu(false)
                      }}
                      className="flex items-center gap-2 px-3 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg transition-colors"
                    >
                      <Send className="w-4 h-4" />
                      <span className="text-sm">Chat</span>
                    </button>
                  </div>
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      {/* Chat Interface */}
      {isChatActive && (
        <div className="flex h-screen">
          {/* History Sidebar */}
          <div className={`fixed left-0 top-0 h-full w-80 bg-gray-900/95 backdrop-blur-lg border-r border-gray-700 transform transition-transform duration-300 z-50 ${isHistoryOpen ? 'translate-x-0' : '-translate-x-full'}`}>
            <div className="flex items-center justify-between p-4 border-b border-gray-700">
              <h3 className="text-lg font-semibold">Chat History</h3>
              <button
                onClick={() => setIsHistoryOpen(false)}
                className="p-2 rounded-lg hover:bg-gray-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4">
              <button
                onClick={createNewChat}
                className="w-full flex items-center gap-3 px-4 py-3 bg-purple-600 hover:bg-purple-700 rounded-lg transition-colors"
              >
                <Plus className="w-5 h-5" />
                New Chat
              </button>
              <div className="mt-4 space-y-2">
                {chatHistory.sort((a, b) => b.timestamp - a.timestamp).map((chat) => (
                  <button
                    key={chat.id}
                    onClick={() => loadChat(chat.id)}
                    className={`w-full text-left p-3 rounded-lg transition-colors ${
                      currentChatId === chat.id ? 'bg-gray-800' : 'hover:bg-gray-800'
                    }`}
                  >
                    <div className="font-medium text-sm truncate">{chat.title}</div>
                    <div className="text-xs text-gray-400 truncate">{chat.preview}</div>
                    <div className="text-xs text-gray-500 mt-1">{formatDate(chat.timestamp)}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Overlay for mobile */}
          {isHistoryOpen && (
            <div
              className="fixed inset-0 bg-black/50 z-40 lg:hidden"
              onClick={() => setIsHistoryOpen(false)}
            />
          )}

          {/* Main Chat Area */}
          <div className="flex-1 flex flex-col bg-gray-950">
            {/* Navbar */}
            <div className="flex items-center justify-between p-4 border-b border-gray-800">
              <button
                onClick={() => setIsHistoryOpen(true)}
                className="p-2 rounded-lg hover:bg-gray-800 transition-colors"
              >
                <History className="w-5 h-5" />
              </button>
              <h3 className="text-lg font-semibold">AsmrProg Gemini</h3>
              <button
                onClick={() => setIsDarkTheme(!isDarkTheme)}
                className="p-2 rounded-lg hover:bg-gray-800 transition-colors"
              >
                {isDarkTheme ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((message, index) => renderMessage(message, index))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-gray-800 px-4 py-3 rounded-2xl">
                    <div className="flex space-x-2">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce animation-delay-200"></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce animation-delay-400"></div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Input Area */}
            <div className="border-t border-gray-800 p-4">
              <form onSubmit={handleChatSubmit} className="max-w-4xl mx-auto">
                <div className="relative">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={pendingMode === 'code' ? "Describe the code you want..." : pendingMode === 'image' ? "Describe the image you want..." : "Enter a prompt here"}
                    className="w-full px-6 py-4 pr-32 rounded-full bg-gray-800 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all duration-300"
                    disabled={isLoading}
                  />
                  <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowFeatureMenu(!showFeatureMenu)
                        setPendingMode(null)
                      }}
                      className="p-2 rounded-full hover:bg-gray-700 transition-colors"
                    >
                      <Sparkles className="w-5 h-5 text-gray-400" />
                    </button>
                    {chatInput && (
                      <button
                        type="button"
                        onClick={() => setChatInput('')}
                        className="p-2 rounded-full hover:bg-gray-700 transition-colors"
                      >
                        <Trash2 className="w-5 h-5 text-gray-400" />
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={!chatInput.trim() || isLoading}
                      className="p-2 rounded-full bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <Send className="w-5 h-5" />
                    </button>
                  </div>
                </div>
                
                {/* Feature Menu */}
                {showFeatureMenu && (
                  <div className="absolute bottom-20 left-1/2 transform -translate-x-1/2 bg-gray-800/95 backdrop-blur-lg rounded-lg border border-gray-700 p-3 z-50">
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPendingMode('code')
                          setShowFeatureMenu(false)
                        }}
                        className="flex items-center gap-2 px-3 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
                      >
                        <Code className="w-4 h-4" />
                        <span className="text-sm">Code</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPendingMode('image')
                          setShowFeatureMenu(false)
                        }}
                        className="flex items-center gap-2 px-3 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
                      >
                        <Image className="w-4 h-4" />
                        <span className="text-sm">Image</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPendingMode('text')
                          setShowFeatureMenu(false)
                        }}
                        className="flex items-center gap-2 px-3 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg transition-colors"
                      >
                        <Send className="w-4 h-4" />
                        <span className="text-sm">Chat</span>
                      </button>
                    </div>
                  </div>
                )}
                
                <p className="text-center text-xs text-gray-500 mt-2">
                  {pendingMode === 'code' ? 'Describe the code you want to generate...' : 
                   pendingMode === 'image' ? 'Describe the image you want to generate...' : 
                   'Arval can generate code, images, and answer questions. Try the sparkles menu!'}
                </p>
              </form>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes gradient {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        @keyframes fade-in {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-gradient {
          background-size: 200% 200%;
          animation: gradient 3s ease infinite;
        }
        .animate-fade-in {
          animation: fade-in 0.5s ease-out;
        }
        .animation-delay-200 {
          animation-delay: 200ms;
        }
        .animation-delay-400 {
          animation-delay: 400ms;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
      `}</style>
    </div>
  )
}