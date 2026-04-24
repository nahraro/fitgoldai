import React, { useState } from 'react';
import { useContext } from 'react';
import { AuthContext, API } from '@/App';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Dumbbell } from 'lucide-react';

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
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#0A0A0A]">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <div className="w-16 h-16 bg-[#007AFF] rounded-full flex items-center justify-center">
              <Dumbbell className="w-8 h-8 text-white" strokeWidth={1.5} />
            </div>
          </div>
          <h1 className="text-4xl font-black uppercase tracking-tight text-white font-barlow mb-2">
            FIT AI COACH
          </h1>
          <p className="text-[#A3A3A3] text-sm font-inter">
            Seu treinador pessoal inteligente
          </p>
        </div>

        <div className="bg-[#141414] border border-[#262626] rounded-md p-6">
          <div className="flex gap-2 mb-6">
            <Button
              data-testid="login-tab-button"
              onClick={() => setIsLogin(true)}
              className={`flex-1 ${isLogin ? 'bg-[#007AFF] text-white' : 'bg-transparent text-[#A3A3A3] border border-[#262626]'}`}
            >
              Login
            </Button>
            <Button
              data-testid="register-tab-button"
              onClick={() => setIsLogin(false)}
              className={`flex-1 ${!isLogin ? 'bg-[#007AFF] text-white' : 'bg-transparent text-[#A3A3A3] border border-[#262626]'}`}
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
                  className="bg-[#0A0A0A] border-[#262626] text-white mt-1"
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
                  className="bg-[#0A0A0A] border-[#262626] text-white mt-1"
                  required
                />
              </div>
              <Button
                type="submit"
                data-testid="login-submit-button"
                className="w-full bg-[#007AFF] hover:bg-[#005BB5] text-white"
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
                    className="bg-[#0A0A0A] border-[#262626] text-white mt-1"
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
                    className="bg-[#0A0A0A] border-[#262626] text-white mt-1"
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
                    className="bg-[#0A0A0A] border-[#262626] text-white mt-1"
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
                    className="bg-[#0A0A0A] border-[#262626] text-white mt-1"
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
                    className="bg-[#0A0A0A] border-[#262626] text-white mt-1"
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
                    className="bg-[#0A0A0A] border-[#262626] text-white mt-1"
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
                    <SelectTrigger data-testid="register-tipo-corpo-select" className="bg-[#0A0A0A] border-[#262626] text-white mt-1">
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#141414] border-[#262626]">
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
                    <SelectTrigger data-testid="register-nivel-atividade-select" className="bg-[#0A0A0A] border-[#262626] text-white mt-1">
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#141414] border-[#262626]">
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
                    <SelectTrigger data-testid="register-objetivo-select" className="bg-[#0A0A0A] border-[#262626] text-white mt-1">
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#141414] border-[#262626]">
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
                    className="bg-[#0A0A0A] border-[#262626] text-white mt-1 h-20"
                    placeholder="Ex: alergia a lactose, vegetariano..."
                  />
                </div>
              </div>
              <Button
                type="submit"
                data-testid="register-submit-button"
                className="w-full bg-[#007AFF] hover:bg-[#005BB5] text-white"
                disabled={loading}
              >
                {loading ? 'Cadastrando...' : 'Cadastrar'}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthPage;