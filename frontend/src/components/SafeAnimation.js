import { motion } from 'framer-motion';

/**
 * Componente de animação segura para elementos estáticos
 * Use APENAS em: cards, botões, páginas - NUNCA em chat ou listas dinâmicas
 */
export function SafeAnimation({ children, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay }}
    >
      {children}
    </motion.div>
  );
}

export default SafeAnimation;
