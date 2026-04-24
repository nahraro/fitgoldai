import React from 'react';

export function LoadingState({ message = 'Carregando...' }) {
  return (
    <div className="w-full flex items-center justify-center" style={{ minHeight: '400px' }}>
      <div className="text-center">
        <div className="w-16 h-16 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-gray-400 text-sm">{message}</p>
      </div>
    </div>
  );
}

export function ErrorState({ message = 'Não consegui carregar agora. Tenta novamente.' }) {
  return (
    <div className="w-full flex items-center justify-center" style={{ minHeight: '400px' }}>
      <div className="text-center">
        <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <p className="text-gray-400 text-sm">{message}</p>
      </div>
    </div>
  );
}

export function EmptyState({ message = 'Nenhum dado disponível' }) {
  return (
    <div className="w-full flex items-center justify-center" style={{ minHeight: '400px' }}>
      <div className="text-center">
        <p className="text-gray-400 text-sm">{message}</p>
      </div>
    </div>
  );
}
