import React, { useState } from 'react';
import { Plus, MessageSquare, Trash2, Menu, X } from 'lucide-react';

/**
 * Sidebar de conversas (estilo ChatGPT)
 * - lista chats do usuário
 * - botão Novo chat
 * - apagar chat
 * - mobile: drawer colapsável controlado por prop `mobileOpen`
 */
export default function ChatSidebar({
  chats = [],
  activeChatId,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  loading,
  mobileOpen,
  onCloseMobile,
  onOpenMobile
}) {
  const safeChats = Array.isArray(chats) ? chats : [];
  const [deletingId, setDeletingId] = useState(null);

  const handleDelete = async (e, chatId) => {
    e.stopPropagation();
    e.preventDefault();
    if (!window.confirm('Apagar esta conversa?')) return;
    setDeletingId(chatId);
    try {
      await onDeleteChat(chatId);
    } finally {
      setDeletingId(null);
    }
  };

  const content = (
    <div className="h-full w-full flex flex-col bg-[#0F1318] border-r border-white/10">
      {/* Header */}
      <div className="p-3 border-b border-white/10 flex items-center gap-2 flex-shrink-0">
        <button
          type="button"
          data-testid="new-chat-button"
          onClick={() => {
            onNewChat();
            if (onCloseMobile) onCloseMobile();
          }}
          className="flex-1 min-w-0 flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white text-sm font-medium transition-all"
        >
          <Plus className="w-4 h-4 flex-shrink-0" strokeWidth={2} />
          <span className="truncate">Novo chat</span>
        </button>
        {onCloseMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            className="md:hidden flex-shrink-0 p-2 text-gray-400 hover:text-white rounded-lg"
            aria-label="Fechar"
            data-testid="chat-sidebar-close"
          >
            <X className="w-5 h-5" strokeWidth={2} />
          </button>
        ) : null}
      </div>

      {/* List */}
      <div
        className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-2"
        data-testid="chat-list"
      >
        {loading ? (
          <div className="text-center text-xs text-gray-500 py-6">Carregando conversas...</div>
        ) : safeChats.length === 0 ? (
          <div className="text-center text-xs text-gray-500 py-6 px-3">
            Nenhuma conversa ainda. Clique em &quot;Novo chat&quot; pra começar.
          </div>
        ) : (
          <ul className="space-y-1">
            {safeChats.map((chat) => {
              if (!chat || !chat.id) return null;
              const isActive = chat.id === activeChatId;
              return (
                <li key={chat.id}>
                  <div
                    data-testid={`chat-item-${chat.id}`}
                    onClick={() => {
                      onSelectChat(chat.id);
                      if (onCloseMobile) onCloseMobile();
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectChat(chat.id);
                        if (onCloseMobile) onCloseMobile();
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    className={`group relative w-full flex items-center gap-2 pl-3 pr-2 py-2.5 rounded-lg text-left transition-all cursor-pointer ${
                      isActive
                        ? 'bg-green-500/10 border border-green-500/30 text-white'
                        : 'text-gray-300 hover:bg-white/5 border border-transparent'
                    }`}
                  >
                    <MessageSquare
                      className="w-4 h-4 flex-shrink-0 text-gray-500"
                      strokeWidth={1.8}
                    />
                    <span className="flex-1 min-w-0 truncate text-sm">
                      {chat.title || 'Nova conversa'}
                    </span>
                    <button
                      type="button"
                      data-testid={`chat-delete-${chat.id}`}
                      onClick={(e) => handleDelete(e, chat.id)}
                      disabled={deletingId === chat.id}
                      className="flex-shrink-0 opacity-40 group-hover:opacity-100 p-1 text-gray-500 hover:text-red-400 transition-all disabled:opacity-30"
                      aria-label="Apagar conversa"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile toggle button - shown only when sidebar is closed */}
      {onOpenMobile && !mobileOpen ? (
        <button
          type="button"
          onClick={onOpenMobile}
          data-testid="chat-sidebar-open"
          className="md:hidden fixed top-[72px] left-3 z-30 p-2 bg-white/10 backdrop-blur border border-white/10 rounded-lg text-white shadow-lg"
          aria-label="Abrir lista de conversas"
        >
          <Menu className="w-5 h-5" strokeWidth={2} />
        </button>
      ) : null}

      {/* Desktop sidebar - parte do flex layout, sem sobrepor */}
      <aside
        className="hidden md:block w-72 flex-shrink-0 h-full"
        data-testid="chat-sidebar-desktop"
      >
        {content}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <>
          <div
            className="md:hidden fixed inset-0 bg-black/60 z-40"
            onClick={onCloseMobile}
            role="presentation"
          />
          <aside
            className="md:hidden fixed top-0 left-0 bottom-0 w-72 max-w-[85vw] z-50 shadow-2xl"
            data-testid="chat-sidebar-mobile"
          >
            {content}
          </aside>
        </>
      ) : null}
    </>
  );
}
