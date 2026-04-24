import React, { useState, useEffect, useRef, useCallback } from 'react';
import { API } from '@/App';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { toast } from 'sonner';
import { Send, Loader2, Apple, Dumbbell, Zap } from 'lucide-react';
import ChatSidebar from '@/components/ChatSidebar';
import ModeSelectorPill from '@/components/ModeSelectorPill';

const uid = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const ChatPage = () => {
  const [chats, setChats] = useState([]);
  const [chatsLoading, setChatsLoading] = useState(true);
  const [activeChatId, setActiveChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [modo, setModo] = useState('MODO_NUTRICIONISTA');
  const [inputMessage, setInputMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = useCallback(() => {
    try {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    } catch (_) {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Load chats list on mount
  const loadChats = useCallback(async () => {
    setChatsLoading(true);
    try {
      const response = await axios.get(`${API}/chats`);
      const list = Array.isArray(response.data) ? response.data : [];
      setChats(list);
      return list;
    } catch (_) {
      setChats([]);
      return [];
    } finally {
      setChatsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadChats();
  }, [loadChats]);

  const loadChatMessages = useCallback(async (chatId) => {
    if (!chatId) {
      setMessages([]);
      return;
    }
    setMessagesLoading(true);
    try {
      const response = await axios.get(`${API}/chats/${chatId}/messages`);
      const list = Array.isArray(response.data) ? response.data : [];
      // mantém estrutura e ordem
      setMessages(list);
      // Sincroniza modo com último modo usado nesse chat
      if (list.length > 0) {
        const lastMsg = list[list.length - 1];
        if (lastMsg?.modo) setModo(lastMsg.modo);
      }
    } catch (_) {
      setMessages([]);
      toast.error('Erro ao carregar conversa', { duration: 2500 });
    } finally {
      setMessagesLoading(false);
    }
  }, []);

  const handleSelectChat = (chatId) => {
    if (chatId === activeChatId) return;
    setActiveChatId(chatId);
    loadChatMessages(chatId);
  };

  const handleNewChat = () => {
    setActiveChatId(null);
    setMessages([]);
    setInputMessage('');
  };

  const handleDeleteChat = async (chatId) => {
    try {
      await axios.delete(`${API}/chats/${chatId}`);
      toast.success('Conversa apagada', { duration: 2000 });
      if (chatId === activeChatId) {
        setActiveChatId(null);
        setMessages([]);
      }
      await loadChats();
    } catch (_) {
      toast.error('Erro ao apagar conversa', { duration: 2500 });
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    const text = inputMessage.trim();
    if (!text || sending) return;

    setInputMessage('');
    setSending(true);

    // Optimistic render
    const optimisticId = uid();
    setMessages((prev) => [
      ...prev,
      {
        id: `optimistic-${optimisticId}`,
        role: 'user',
        content: text,
        modo,
        timestamp: new Date().toISOString()
      }
    ]);

    try {
      const response = await axios.post(`${API}/chat`, {
        modo,
        message: text,
        chat_id: activeChatId
      });

      if (!response.data || !response.data.response) {
        throw new Error('Resposta inválida');
      }

      const newChatId = response.data.chat_id;
      if (!activeChatId && newChatId) {
        setActiveChatId(newChatId);
      }

      // Add assistant msg
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${uid()}`,
          role: 'assistant',
          content: response.data.response,
          modo,
          timestamp: new Date().toISOString()
        }
      ]);

      // refresh chats list (new chat might have been created / updated_at bumped)
      loadChats();
    } catch (_) {
      // Rollback optimistic on error
      setMessages((prev) => prev.filter((m) => m.id !== `optimistic-${optimisticId}`));
      setInputMessage(text);
      toast.error('Erro ao enviar mensagem. Tenta de novo.', { duration: 3000 });
    } finally {
      setSending(false);
    }
  };

  const getModoIcon = (modoType) => {
    switch (modoType) {
      case 'MODO_NUTRICIONISTA':
        return <Apple className="w-4 h-4" strokeWidth={1.8} />;
      case 'MODO_TREINADOR':
        return <Dumbbell className="w-4 h-4" strokeWidth={1.8} />;
      case 'MODO_MOTIVADOR':
        return <Zap className="w-4 h-4" strokeWidth={1.8} />;
      default:
        return null;
    }
  };

  return (
    <div
      className="flex flex-row gap-0 w-full relative"
      style={{ height: '100%', minHeight: '520px' }}
      data-testid="chat-page"
    >
      <ChatSidebar
        chats={chats}
        activeChatId={activeChatId}
        onSelectChat={handleSelectChat}
        onNewChat={handleNewChat}
        onDeleteChat={handleDeleteChat}
        loading={chatsLoading}
        mobileOpen={mobileSidebarOpen}
        onOpenMobile={() => setMobileSidebarOpen(true)}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {/* Main chat area */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#0B0F14]">
        {/* Messages list */}
        <div
          className="flex-1 overflow-y-auto px-3 md:px-6 pt-12 md:pt-6 pb-4"
          data-testid="chat-messages-container"
        >
          {messagesLoading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="w-6 h-6 text-gray-500 animate-spin" />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-4">
              <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl flex items-center justify-center mb-4 glow-green">
                {getModoIcon(modo)}
              </div>
              <h3 className="text-lg md:text-xl font-bold text-white font-poppins mb-2">
                Como posso ajudar hoje?
              </h3>
              <p className="text-gray-400 text-xs md:text-sm max-w-sm">
                Manda uma mensagem. A IA adapta o tom ao modo escolhido e continua a conversa de onde você parar.
              </p>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto w-full space-y-4 md:space-y-6">
              {messages.map((msg) => {
                if (!msg || !msg.id || !msg.content || !msg.role) return null;
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex gap-2 md:gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                    data-testid={`message-${msg.role}`}
                  >
                    {!isUser ? (
                      <Avatar className="w-7 h-7 md:w-8 md:h-8 flex-shrink-0">
                        <AvatarFallback className="bg-gradient-to-br from-green-500 to-emerald-600 text-white">
                          {getModoIcon(msg.modo || modo)}
                        </AvatarFallback>
                      </Avatar>
                    ) : null}
                    <div
                      className={`max-w-[85%] sm:max-w-[75%] px-3.5 md:px-4 py-2.5 md:py-3 rounded-2xl ${
                        isUser
                          ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-br-sm'
                          : 'bg-[#141821] text-white border border-white/5 rounded-bl-sm'
                      }`}
                    >
                      {msg?.content ? (
                        <p className="text-[13px] md:text-sm leading-relaxed whitespace-pre-wrap font-inter break-words">
                          {msg.content}
                        </p>
                      ) : null}
                    </div>
                    {isUser ? (
                      <Avatar className="w-7 h-7 md:w-8 md:h-8 flex-shrink-0">
                        <AvatarFallback className="bg-white/10 text-white text-xs">U</AvatarFallback>
                      </Avatar>
                    ) : null}
                  </div>
                );
              })}
              {sending ? (
                <div className="flex gap-2 md:gap-3 justify-start" data-testid="assistant-typing">
                  <Avatar className="w-7 h-7 md:w-8 md:h-8 flex-shrink-0">
                    <AvatarFallback className="bg-gradient-to-br from-green-500 to-emerald-600 text-white">
                      {getModoIcon(modo)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="bg-[#141821] border border-white/5 rounded-2xl rounded-bl-sm px-4 py-3">
                    <div className="flex items-center gap-1">
                      <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" />
                      <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              ) : null}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input bar with integrated mode selector */}
        <div className="border-t border-white/5 bg-[#0B0F14] px-3 md:px-6 py-3">
          <form
            onSubmit={sendMessage}
            className="max-w-3xl mx-auto w-full"
            data-testid="chat-input-form"
          >
            <div className="bg-[#141821] border border-white/10 rounded-2xl p-2 focus-within:border-green-500/50 transition-all">
              <div className="flex items-end gap-2">
                <textarea
                  data-testid="chat-message-input"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage(e);
                    }
                  }}
                  placeholder="Manda uma mensagem..."
                  rows={1}
                  disabled={sending}
                  className="flex-1 bg-transparent text-white placeholder-gray-500 text-sm md:text-base px-2 py-1.5 resize-none outline-none max-h-32"
                  style={{ minHeight: '36px' }}
                />
                <Button
                  data-testid="chat-send-button"
                  type="submit"
                  disabled={sending || !inputMessage.trim()}
                  className="flex-shrink-0 w-9 h-9 p-0 rounded-xl bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white disabled:opacity-40"
                  aria-label="Enviar mensagem"
                >
                  {sending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" strokeWidth={2} />
                  )}
                </Button>
              </div>
              <div className="flex items-center justify-between mt-2 px-1">
                <ModeSelectorPill modo={modo} onChange={setModo} disabled={sending} />
                <span className="text-[10px] text-gray-500 hidden sm:block">
                  Enter pra enviar · Shift+Enter pra nova linha
                </span>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ChatPage;
