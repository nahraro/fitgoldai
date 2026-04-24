import React, { useState, useEffect, useRef } from 'react';
import { API } from '@/App';
import axios from 'axios';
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
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    loadChatHistory();
  }, [modo]);

  const loadChatHistory = async () => {
    setLoadingHistory(true);
    try {
      const response = await axios.get(`${API}/chat/history`, {
        params: { modo }
      });
      setMessages(response.data);
    } catch (error) {
      toast.error('Erro ao carregar histórico', { duration: 3000 });
    } finally {
      setLoadingHistory(false);
    }
  };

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

      // Add user message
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
      toast.error('Erro ao enviar mensagem', { duration: 3000 });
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
    <div className="container mx-auto px-4 py-6 max-w-5xl">
      {/* Mode Selector */}
      <div className="flex gap-3 mb-6">
        <Button
          data-testid="modo-nutricionista-button"
          onClick={() => setModo('MODO_NUTRICIONISTA')}
          className={`flex-1 ${modo === 'MODO_NUTRICIONISTA' ? 'bg-[#34C759] text-white' : 'bg-[#141414] text-[#A3A3A3] border border-[#262626]'} hover:opacity-90 transition-all duration-200`}
        >
          <Apple className="w-5 h-5 mr-2" strokeWidth={1.5} />
          Nutricionista
        </Button>
        <Button
          data-testid="modo-treinador-button"
          onClick={() => setModo('MODO_TREINADOR')}
          className={`flex-1 ${modo === 'MODO_TREINADOR' ? 'bg-[#007AFF] text-white' : 'bg-[#141414] text-[#A3A3A3] border border-[#262626]'} hover:opacity-90 transition-all duration-200`}
        >
          <Dumbbell className="w-5 h-5 mr-2" strokeWidth={1.5} />
          Treinador
        </Button>
        <Button
          data-testid="modo-motivador-button"
          onClick={() => setModo('MODO_MOTIVADOR')}
          className={`flex-1 ${modo === 'MODO_MOTIVADOR' ? 'bg-[#FF3B30] text-white' : 'bg-[#141414] text-[#A3A3A3] border border-[#262626]'} hover:opacity-90 transition-all duration-200`}
        >
          <Zap className="w-5 h-5 mr-2" strokeWidth={1.5} />
          Motivador
        </Button>
      </div>

      {/* Chat Messages */}
      <div className="bg-[#141414] border border-[#262626] rounded-md p-6 mb-4" style={{ height: 'calc(100vh - 340px)', overflowY: 'auto' }} data-testid="chat-messages-container">
        {loadingHistory ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="w-8 h-8 text-[#007AFF] animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className={`w-16 h-16 ${getModoColor(modo)} rounded-full flex items-center justify-center mb-4`}>
              {getModoIcon(modo)}
            </div>
            <h3 className="text-xl font-bold text-white font-barlow mb-2">
              Olá! Como posso ajudar?
            </h3>
            <p className="text-[#A3A3A3] text-sm">
              Faça sua primeira pergunta para começar
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-slide-up`}
                data-testid={`message-${msg.role}`}
              >
                {msg.role === 'assistant' && (
                  <Avatar className="w-8 h-8">
                    <AvatarImage src="https://static.prod-images.emergentagent.com/jobs/d4ebad5c-9a60-465a-ba69-bdf09b8167c1/images/dd8d196497ee83b71f2247f34e04e43125057144edc306b579f3cd48ab57b6eb.png" />
                    <AvatarFallback className={`${getModoColor(modo)} text-white`}>
                      {getModoIcon(modo)}
                    </AvatarFallback>
                  </Avatar>
                )}
                <div
                  className={`max-w-[70%] p-4 rounded-md ${
                    msg.role === 'user'
                      ? 'bg-[#007AFF] text-white'
                      : 'bg-[#1F1F1F] border border-[#262626] text-white'
                  }`}
                >
                  <p className="text-sm leading-relaxed whitespace-pre-wrap font-inter">{msg.content}</p>
                </div>
                {msg.role === 'user' && (
                  <Avatar className="w-8 h-8">
                    <AvatarFallback className="bg-[#525252] text-white">U</AvatarFallback>
                  </Avatar>
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Form */}
      <form onSubmit={sendMessage} className="flex gap-3" data-testid="chat-input-form">
        <Input
          data-testid="chat-message-input"
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          placeholder="Digite sua mensagem..."
          className="flex-1 bg-[#141414] border-[#262626] text-white"
          disabled={loading}
        />
        <Button
          data-testid="chat-send-button"
          type="submit"
          className="bg-[#007AFF] hover:bg-[#005BB5] text-white px-6"
          disabled={loading || !inputMessage.trim()}
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" strokeWidth={1.5} />}
        </Button>
      </form>
    </div>
  );
};

export default ChatPage;