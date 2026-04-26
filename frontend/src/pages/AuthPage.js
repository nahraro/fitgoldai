import React, { useState } from 'react';
import { useContext } from 'react';
import { AuthContext, API } from '@/App';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Dumbbell, Sparkles } from 'lucide-react';
import { LogoIcon } from '@/components/Logo';

const AuthPage = () => {
  const { login } = useContext(AuthContext);
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);

  const [loginData, setLoginData] = useState({
    email: '',
    password: ''
  });

  const [registerData, setRegisterData] = useState({
    email: '',
    password: '',
    nome: '',
    altura: '',
    peso: '',
    idade: '',
    tipo_corpo: '',
    nivel_atividade: '',
    objetivo: '',
    restricoes: ''
  });

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await axios.post(`${API}/auth/login`, loginData);
      login(response.data.token, response.data.user_id);
      toast.success('Login realizado com sucesso!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao fazer login', { duration: 4000 });
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        ...registerData,
        altura: parseFloat(registerData.altura),
        peso: parseFloat(registerData.peso),
        idade: parseInt(registerData.idade)
      };
      const response = await axios.post(`${API}/auth/register`, payload);
      login(response.data.token, response.data.user_id);
      toast.success('Cadastro realizado com sucesso!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao cadastrar', { duration: 4000 });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] flex items-center justify-center p-4 bg-[#0B0F14] relative overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 opacity-20 md:opacity-30">
        <div className="absolute top-10 md:top-20 left-5 md:left-10 w-48 h-48 md:w-72 md:h-72 bg-green-500/20 rounded-full blur-3xl"></div>
        <div className="absolute bottom-10 md:bottom-20 right-5 md:right-10 w-64 h-64 md:w-96 md:h-96 bg-blue-500/20 rounded-full blur-3xl"></div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="text-center mb-6 md:mb-8">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
            className="flex items-center justify-center mb-4"
          >
            <div className="relative">
              <LogoIcon size={80} className="drop-shadow-[0_0_24px_rgba(34,208,112,0.35)]" />
              <Sparkles className="absolute -top-1 md:-top-2 -right-1 md:-right-2 w-5 h-5 md:w-6 md:h-6 text-yellow-400" />
            </div>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="font-black tracking-tight text-3xl md:text-5xl font-poppins mb-2"
            style={{ letterSpacing: '-0.02em' }}
          >
            <span
              style={{
                backgroundImage: 'linear-gradient(135deg, #22D070 0%, #34D082 60%, #ffffff 100%)',
                backgroundClip: 'text',
                WebkitBackgroundClip: 'text',
                color: 'transparent'
              }}
            >
              fitgold
            </span>
            <span
              className="ml-1"
              style={{
                backgroundImage: 'linear-gradient(135deg, #F7C24A 0%, #E0A82E 100%)',
                backgroundClip: 'text',
                WebkitBackgroundClip: 'text',
                color: 'transparent',
                fontSize: '0.7em',
                letterSpacing: '0.04em'
              }}
            >
              AI
            </span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-gray-400 text-xs md:text-sm font-inter"
          >
            Seu assistente inteligente de saúde
          </motion.p>
        </div>

        <div className="glass-card rounded-2xl p-4 md:p-6 backdrop-blur-xl">
          <div className="flex gap-2 mb-6">
            <Button
              data-testid="login-tab-button"
              onClick={() => setIsLogin(true)}
              className={`flex-1 transition-all duration-200 ${
                isLogin
                  ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white glow-green'
                  : 'bg-white/5 text-gray-400 hover:bg-white/10'
              }`}
            >
              Login
            </Button>
            <Button
              data-testid="register-tab-button"
              onClick={() => setIsLogin(false)}
              className={`flex-1 transition-all duration-200 ${
                !isLogin
                  ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white glow-green'
                  : 'bg-white/5 text-gray-400 hover:bg-white/10'
              }`}
            >
              Cadastro
            </Button>
          </div>

          {isLogin ? (
            <form onSubmit={handleLogin} className="space-y-4" data-testid="login-form">
              <div>
                <Label htmlFor="email" className="text-white text-sm font-medium">Email</Label>
                <Input
                  id="email"
                  type="email"
                  data-testid="login-email-input"
                  value={loginData.email}
                  onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                  className="bg-white/5 border-white/10 text-white mt-1 focus:border-green-500 focus:ring-green-500"
                  required
                />
              </div>
              <div>
                <Label htmlFor="password" className="text-white text-sm font-medium">Senha</Label>
                <Input
                  id="password"
                  type="password"
                  data-testid="login-password-input"
                  value={loginData.password}
                  onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                  className="bg-white/5 border-white/10 text-white mt-1 focus:border-green-500 focus:ring-green-500"
                  required
                />
              </div>
              <Button
                type="submit"
                data-testid="login-submit-button"
                className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-semibold"
                disabled={loading}
              >
                {loading ? 'Entrando...' : 'Entrar'}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4" data-testid="register-form">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <Label htmlFor="nome" className="text-white text-sm font-medium">Nome</Label>
                  <Input
                    id="nome"
                    data-testid="register-nome-input"
                    value={registerData.nome}
                    onChange={(e) => setRegisterData({ ...registerData, nome: e.target.value })}
                    className="bg-white/5 border-white/10 text-white mt-1 focus:border-green-500"
                    required
                  />
                </div>
                <div className="col-span-2">
                  <Label htmlFor="reg-email" className="text-white text-sm font-medium">Email</Label>
                  <Input
                    id="reg-email"
                    type="email"
                    data-testid="register-email-input"
                    value={registerData.email}
                    onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
                    className="bg-white/5 border-white/10 text-white mt-1 focus:border-green-500"
                    required
                  />
                </div>
                <div className="col-span-2">
                  <Label htmlFor="reg-password" className="text-white text-sm font-medium">Senha</Label>
                  <Input
                    id="reg-password"
                    type="password"
                    data-testid="register-password-input"
                    value={registerData.password}
                    onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                    className="bg-white/5 border-white/10 text-white mt-1 focus:border-green-500"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="altura" className="text-white text-sm font-medium">Altura (cm)</Label>
                  <Input
                    id="altura"
                    type="number"
                    data-testid="register-altura-input"
                    value={registerData.altura}
                    onChange={(e) => setRegisterData({ ...registerData, altura: e.target.value })}
                    className="bg-white/5 border-white/10 text-white mt-1 focus:border-green-500"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="peso" className="text-white text-sm font-medium">Peso (kg)</Label>
                  <Input
                    id="peso"
                    type="number"
                    step="0.1"
                    data-testid="register-peso-input"
                    value={registerData.peso}
                    onChange={(e) => setRegisterData({ ...registerData, peso: e.target.value })}
                    className="bg-white/5 border-white/10 text-white mt-1 focus:border-green-500"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="idade" className="text-white text-sm font-medium">Idade</Label>
                  <Input
                    id="idade"
                    type="number"
                    data-testid="register-idade-input"
                    value={registerData.idade}
                    onChange={(e) => setRegisterData({ ...registerData, idade: e.target.value })}
                    className="bg-white/5 border-white/10 text-white mt-1 focus:border-green-500"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="tipo_corpo" className="text-white text-sm font-medium">Tipo de Corpo</Label>
                  <Select
                    value={registerData.tipo_corpo}
                    onValueChange={(value) => setRegisterData({ ...registerData, tipo_corpo: value })}
                    required
                  >
                    <SelectTrigger data-testid="register-tipo-corpo-select" className="bg-white/5 border-white/10 text-white mt-1">
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#1a1f2e] border-white/10">
                      <SelectItem value="ectomorfo">Ectomorfo</SelectItem>
                      <SelectItem value="mesomorfo">Mesomorfo</SelectItem>
                      <SelectItem value="endomorfo">Endomorfo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="nivel_atividade" className="text-white text-sm font-medium">Nível Atividade</Label>
                  <Select
                    value={registerData.nivel_atividade}
                    onValueChange={(value) => setRegisterData({ ...registerData, nivel_atividade: value })}
                    required
                  >
                    <SelectTrigger data-testid="register-nivel-atividade-select" className="bg-white/5 border-white/10 text-white mt-1">
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#1a1f2e] border-white/10">
                      <SelectItem value="sedentario">Sedentário</SelectItem>
                      <SelectItem value="leve">Leve</SelectItem>
                      <SelectItem value="moderado">Moderado</SelectItem>
                      <SelectItem value="intenso">Intenso</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-2">
                  <Label htmlFor="objetivo" className="text-white text-sm font-medium">Objetivo</Label>
                  <Select
                    value={registerData.objetivo}
                    onValueChange={(value) => setRegisterData({ ...registerData, objetivo: value })}
                    required
                  >
                    <SelectTrigger data-testid="register-objetivo-select" className="bg-white/5 border-white/10 text-white mt-1">
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#1a1f2e] border-white/10">
                      <SelectItem value="perda_peso">Perda de Peso</SelectItem>
                      <SelectItem value="ganho_massa">Ganho de Massa</SelectItem>
                      <SelectItem value="manutencao">Manutenção</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-2">
                  <Label htmlFor="restricoes" className="text-white text-sm font-medium">Restrições (opcional)</Label>
                  <Textarea
                    id="restricoes"
                    data-testid="register-restricoes-input"
                    value={registerData.restricoes}
                    onChange={(e) => setRegisterData({ ...registerData, restricoes: e.target.value })}
                    className="bg-white/5 border-white/10 text-white mt-1 h-20 focus:border-green-500"
                    placeholder="Ex: alergia a lactose, vegetariano..."
                  />
                </div>
              </div>
              <Button
                type="submit"
                data-testid="register-submit-button"
                className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-semibold"
                disabled={loading}
              >
                {loading ? 'Cadastrando...' : 'Cadastrar'}
              </Button>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default AuthPage;