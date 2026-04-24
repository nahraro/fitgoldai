import React, { useState, useEffect, useRef } from 'react';
import { API } from '@/App';
import axios from 'axios';
import { LoadingState } from '@/components/LoadingState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { toast } from 'sonner';
import { Send, Apple, Dumbbell, Zap, Loader2 } from 'lucide-react';

const ChatPage = () => {
  const [modo, setModo] = useState('MODO_NUTRICIONISTA');
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [error, setError] = useState(null);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // FRESH START: NÃO carregar histórico automaticamente
  // Chat sempre inicia vazio
  useEffect(() => {
    // Reset messages when changing mode
    setMessages([]);
    setLoadingHistory(false);
  }, [modo]);

  // FRESH START: Função de carregar histórico desabilitada
  // Chat sempre inicia vazio - sem memória de conversas antigas
  /*
  const loadChatHistory = async () => {
    setLoadingHistory(true);
    setError(null);
    try {
      const response = await axios.get(`${API}/chat/history`, {
        params: { modo }
      });
      // Validate response data
      const validMessages = (response.data || []).filter(msg => 
        msg && msg.id && msg.content && msg.role
      );
      setMessages(validMessages);
    } catch (error) {
      console.error('Error loading chat history:', error);
      setError('Não consegui carregar o histórico. Tenta novamente.');
      setMessages([]); // Clear messages on error
    } finally {
      setLoadingHistory(false);
    }
  };
  */

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!inputMessage.trim() || loading) return;

    const userMessage = inputMessage;
    setInputMessage('');
    setLoading(true);

    try {
      const response = await axios.post(`${API}/chat`, {
        modo,
        message: userMessage
      });

      // Validate response
      if (!response.data || !response.data.response) {
        throw new Error('Resposta inválida da API');
      }

      // Add user message and AI response
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          role: 'user',
          content: userMessage,
          timestamp: new Date().toISOString()
        },
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: response.data.response,
          timestamp: new Date().toISOString()
        }
      ]);
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error(error.response?.data?.detail || 'Erro ao enviar mensagem', { duration: 3000 });
      setInputMessage(userMessage); // Restore message on error
    } finally {
      setLoading(false);
    }
  };

  const getModoIcon = (modoType) => {
    switch (modoType) {
      case 'MODO_NUTRICIONISTA':
        return <Apple className="w-5 h-5" strokeWidth={1.5} />;
      case 'MODO_TREINADOR':
        return <Dumbbell className="w-5 h-5" strokeWidth={1.5} />;
      case 'MODO_MOTIVADOR':
        return <Zap className="w-5 h-5" strokeWidth={1.5} />;
      default:
        return null;
    }
  };

  const getModoColor = (modoType) => {
    switch (modoType) {
      case 'MODO_NUTRICIONISTA':
        return 'bg-[#34C759]';
      case 'MODO_TREINADOR':
        return 'bg-[#007AFF]';
      case 'MODO_MOTIVADOR':
        return 'bg-[#FF3B30]';
      default:
        return 'bg-[#007AFF]';
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto page-content">
      {/* Mode Selector */}
      <div className="flex flex-col sm:flex-row gap-2 md:gap-3 mb-4 md:mb-6">
        <Button
          data-testid="modo-nutricionista-button"
          onClick={() => setModo('MODO_NUTRICIONISTA')}
          className={`flex-1 text-sm md:text-base ${modo === 'MODO_NUTRICIONISTA' ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white' : 'bg-white/5 text-gray-400 border border-white/10'} hover:opacity-90 transition-all duration-200`}
        >
          <Apple className="w-4 h-4 md:w-5 md:h-5 mr-2" strokeWidth={1.5} />
          <span className="hidden sm:inline">Nutricionista</span>
          <span className="sm:hidden">Nutrição</span>
        </Button>
        <Button
          data-testid="modo-treinador-button"
          onClick={() => setModo('MODO_TREINADOR')}
          className={`flex-1 text-sm md:text-base ${modo === 'MODO_TREINADOR' ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white' : 'bg-white/5 text-gray-400 border border-white/10'} hover:opacity-90 transition-all duration-200`}
        >
          <Dumbbell className="w-4 h-4 md:w-5 md:h-5 mr-2" strokeWidth={1.5} />
          Treinador
        </Button>
        <Button
          data-testid="modo-motivador-button"
          onClick={() => setModo('MODO_MOTIVADOR')}
          className={`flex-1 text-sm md:text-base ${modo === 'MODO_MOTIVADOR' ? 'bg-gradient-to-r from-purple-500 to-purple-600 text-white' : 'bg-white/5 text-gray-400 border border-white/10'} hover:opacity-90 transition-all duration-200`}
        >
          <Zap className="w-4 h-4 md:w-5 md:h-5 mr-2" strokeWidth={1.5} />
          Motivador
        </Button>
      </div>

      {/* Chat Messages */}
      <div className="glass-card rounded-xl p-3 md:p-6 mb-4" style={{ height: 'calc(100dvh - 280px)', maxHeight: '600px', overflowY: 'auto' }} data-testid="chat-messages-container">
        {loadingHistory ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="w-8 h-8 text-[#007AFF] animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className={`w-16 h-16 ${getModoColor(modo)} rounded-full flex items-center justify-center mb-4`}>
              {getModoIcon(modo)}
            </div>
            <h3 className="text-lg md:text-xl font-bold text-white font-poppins mb-2">
              Olá! Como posso ajudar?
            </h3>
            <p className="text-gray-400 text-xs md:text-sm">
              Faça sua primeira pergunta para começar
            </p>
          </div>
        ) : (
          <div className="space-y-4 md:space-y-6">
            {messages.map((msg) => {
              // Validate message data
              if (!msg || !msg.id || !msg.content || !msg.role) {
                return null;
              }
              
              return (
                <div
                  key={msg.id}
                  className={`flex gap-2 md:gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  data-testid={`message-${msg.role}`}
                >
                  {msg.role === 'assistant' && (
                    <Avatar className="w-7 h-7 md:w-8 md:h-8 flex-shrink-0">
                      <AvatarImage src="https://static.prod-images.emergentagent.com/jobs/d4ebad5c-9a60-465a-ba69-bdf09b8167c1/images/dd8d196497ee83b71f2247f34e04e43125057144edc306b579f3cd48ab57b6eb.png" />
                      <AvatarFallback className="bg-green-500 text-white">
                        {getModoIcon(modo)}
                      </AvatarFallback>
                    </Avatar>
                  )}
                  <div
                    className={`max-w-[85%] sm:max-w-[70%] p-3 md:p-4 rounded-xl ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white'
                        : 'glass-card text-white'
                    }`}
                  >
                    <p className="text-xs md:text-sm leading-relaxed whitespace-pre-wrap font-inter break-words">
                      {msg.content || 'Mensagem vazia'}
                    </p>
                  </div>
                  {msg.role === 'user' && (
                    <Avatar className="w-7 h-7 md:w-8 md:h-8 flex-shrink-0">
                      <AvatarFallback className="bg-white/10 text-white">U</AvatarFallback>
                    </Avatar>
                  )}
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Form */}
      <form onSubmit={sendMessage} className="flex gap-2 md:gap-3" data-testid="chat-input-form">
        <Input
          data-testid="chat-message-input"
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          placeholder="Digite sua mensagem..."
          className="flex-1 bg-white/5 border-white/10 text-white text-sm md:text-base"
          disabled={loading}
        />
        <Button
          data-testid="chat-send-button"
          type="submit"
          className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white px-4 md:px-6"
          disabled={loading || !inputMessage.trim()}
        >
          {loading ? <Loader2 className="w-4 h-4 md:w-5 md:h-5 animate-spin" /> : <Send className="w-4 h-4 md:w-5 md:h-5" strokeWidth={1.5} />}
        </Button>
      </form>
    </div>
  );
};

export default ChatPage;