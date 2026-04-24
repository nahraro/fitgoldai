/**
 * Função de fetch segura com tratamento de erros
 * Retorna null em caso de erro ao invés de quebrar a aplicação
 */
export async function safeFetch(url, options = {}) {
  try {
    const response = await fetch(url, options);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Fetch error:', error);
    return null;
  }
}

export default safeFetch;
