import React, { useState, useEffect, useContext } from 'react';
import { API, AuthContext } from '@/App';
import axios from 'axios';
import { LoadingState, ErrorState } from '@/components/LoadingState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { User, Save, RefreshCw } from 'lucide-react';

const ProfilePage = ({ onProfileUpdate }) => {
  const { logout } = useContext(AuthContext);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [formData, setFormData] = useState({
    nome: '',
    altura: '',
    peso: '',
    idade: '',
    tipo_corpo: '',
    nivel_atividade: '',
    objetivo: '',
    restricoes: ''
  });

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(`${API}/profile`);
      
      // Validate response
      if (!response.data) {
        throw new Error('Perfil não encontrado');
      }
      
      setProfile(response.data);
      setFormData({
        nome: response.data.nome || '',
        altura: (response.data.altura || '').toString(),
        peso: (response.data.peso || '').toString(),
        idade: (response.data.idade || '').toString(),
        tipo_corpo: response.data.tipo_corpo || '',
        nivel_atividade: response.data.nivel_atividade || '',
        objetivo: response.data.objetivo || '',
        restricoes: response.data.restricoes || ''
      });
    } catch (error) {
      console.error('Error loading profile:', error);
      setError('Não consegui carregar o perfil. Tenta novamente.');
      toast.error('Erro ao carregar perfil', { duration: 3000 });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        nome: formData.nome,
        altura: parseFloat(formData.altura),
        peso: parseFloat(formData.peso),
        idade: parseInt(formData.idade),
        tipo_corpo: formData.tipo_corpo,
        nivel_atividade: formData.nivel_atividade,
        objetivo: formData.objetivo,
        restricoes: formData.restricoes
      };
      await axios.put(`${API}/profile`, payload);
      toast.success('Perfil atualizado com sucesso!');
      loadProfile();
      if (onProfileUpdate) onProfileUpdate();
    } catch (error) {
      toast.error('Erro ao atualizar perfil', { duration: 3000 });
    } finally {
      setSaving(false);
    }
  };

  const handleResetApp = () => {
    if (window.confirm('Tem certeza que deseja resetar toda a aplicação? Isso vai limpar todos os dados e fazer logout.')) {
      // Limpar tudo
      localStorage.clear();
      sessionStorage.clear();
      toast.success('Aplicação resetada! Fazendo logout...', { duration: 2000 });
      setTimeout(() => {
        logout();
      }, 500);
    }
  };

  if (loading) {
    return <LoadingState message="Carregando perfil..." />;
  }

  if (error) {
    return <ErrorState message={error} />;
  }

  if (!profile) {
    return <ErrorState message="Não consegui carregar o perfil. Tenta novamente." />;
  }

  return (
    <div className="w-full max-w-4xl mx-auto page-content" data-testid="profile-page">
      <div className="flex items-center gap-4 mb-6">
        <div className="w-16 h-16 bg-[#007AFF] rounded-full flex items-center justify-center">
          <User className="w-8 h-8 text-white" strokeWidth={1.5} />
        </div>
        <div>
          <h2 className="text-3xl font-black uppercase tracking-tight text-white font-barlow">
            Meu Perfil
          </h2>
          <p className="text-[#A3A3A3] text-sm">{profile?.email}</p>
        </div>
      </div>

      <Card className="bg-[#141414] border-[#262626]">
        <CardHeader>
          <CardTitle className="text-xl font-bold uppercase tracking-tight text-white font-barlow">
            Informações Pessoais
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-6" data-testid="profile-form">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <Label htmlFor="nome" className="text-white text-sm font-medium">Nome</Label>
                <Input
                  id="nome"
                  data-testid="profile-nome-input"
                  value={formData.nome}
                  onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                  className="bg-[#0A0A0A] border-[#262626] text-white mt-1"
                  required
                />
              </div>

              <div>
                <Label htmlFor="idade" className="text-white text-sm font-medium">Idade</Label>
                <Input
                  id="idade"
                  type="number"
                  data-testid="profile-idade-input"
                  value={formData.idade}
                  onChange={(e) => setFormData({ ...formData, idade: e.target.value })}
                  className="bg-[#0A0A0A] border-[#262626] text-white mt-1"
                  required
                />
              </div>

              <div>
                <Label htmlFor="altura" className="text-white text-sm font-medium">Altura (cm)</Label>
                <Input
                  id="altura"
                  type="number"
                  data-testid="profile-altura-input"
                  value={formData.altura}
                  onChange={(e) => setFormData({ ...formData, altura: e.target.value })}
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
                  data-testid="profile-peso-input"
                  value={formData.peso}
                  onChange={(e) => setFormData({ ...formData, peso: e.target.value })}
                  className="bg-[#0A0A0A] border-[#262626] text-white mt-1"
                  required
                />
              </div>

              <div>
                <Label htmlFor="tipo_corpo" className="text-white text-sm font-medium">Tipo de Corpo</Label>
                <Select
                  value={formData.tipo_corpo}
                  onValueChange={(value) => setFormData({ ...formData, tipo_corpo: value })}
                  required
                >
                  <SelectTrigger data-testid="profile-tipo-corpo-select" className="bg-[#0A0A0A] border-[#262626] text-white mt-1">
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
                <Label htmlFor="nivel_atividade" className="text-white text-sm font-medium">Nível de Atividade</Label>
                <Select
                  value={formData.nivel_atividade}
                  onValueChange={(value) => setFormData({ ...formData, nivel_atividade: value })}
                  required
                >
                  <SelectTrigger data-testid="profile-nivel-atividade-select" className="bg-[#0A0A0A] border-[#262626] text-white mt-1">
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

              <div className="md:col-span-2">
                <Label htmlFor="objetivo" className="text-white text-sm font-medium">Objetivo</Label>
                <Select
                  value={formData.objetivo}
                  onValueChange={(value) => setFormData({ ...formData, objetivo: value })}
                  required
                >
                  <SelectTrigger data-testid="profile-objetivo-select" className="bg-[#0A0A0A] border-[#262626] text-white mt-1">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#141414] border-[#262626]">
                    <SelectItem value="perda_peso">Perda de Peso</SelectItem>
                    <SelectItem value="ganho_massa">Ganho de Massa</SelectItem>
                    <SelectItem value="manutencao">Manutenção</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="md:col-span-2">
                <Label htmlFor="restricoes" className="text-white text-sm font-medium">Restrições (opcional)</Label>
                <Textarea
                  id="restricoes"
                  data-testid="profile-restricoes-input"
                  value={formData.restricoes}
                  onChange={(e) => setFormData({ ...formData, restricoes: e.target.value })}
                  className="bg-[#0A0A0A] border-[#262626] text-white mt-1 h-24"
                  placeholder="Ex: alergia a lactose, vegetariano..."
                />
              </div>
            </div>

            <Button
              type="submit"
              data-testid="profile-save-button"
              className="w-full bg-[#007AFF] hover:bg-[#005BB5] text-white mb-4"
              disabled={saving}
            >
              <Save className="w-5 h-5 mr-2" strokeWidth={1.5} />
              {saving ? 'Salvando...' : 'Salvar Alterações'}
            </Button>

            {/* Botão de Reset - Fresh Start */}
            <Button
              type="button"
              onClick={handleResetApp}
              data-testid="reset-app-button"
              variant="outline"
              className="w-full border-red-500/30 text-red-500 hover:bg-red-500/10 hover:text-red-400"
            >
              <RefreshCw className="w-5 h-5 mr-2" strokeWidth={1.5} />
              Resetar Aplicação
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default ProfilePage;