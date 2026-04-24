import React, { useState, useEffect } from 'react';
import { API } from '@/App';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Scale, Target, TrendingDown, Activity } from 'lucide-react';
import { toast } from 'sonner';

const DashboardPage = () => {
  const [profile, setProfile] = useState(null);
  const [progressData, setProgressData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [profileRes, progressRes] = await Promise.all([
        axios.get(`${API}/profile`),
        axios.get(`${API}/progress`)
      ]);

      // Validate responses
      if (!profileRes.data) {
        throw new Error('Perfil não encontrado');
      }
      if (!progressRes.data) {
        throw new Error('Dados de progresso não encontrados');
      }

      setProfile(profileRes.data);
      
      // Format progress data for chart - group by day and use latest weight
      const dataByDay = {};
      (progressRes.data || []).forEach((log) => {
        if (!log || !log.data || !log.peso) return; // Skip invalid entries
        const date = new Date(log.data).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
        // Keep the latest weight for each day
        if (!dataByDay[date] || new Date(log.data) > new Date(dataByDay[date].timestamp)) {
          dataByDay[date] = { peso: log.peso, timestamp: log.data };
        }
      });
      
      // Convert to array and sort by timestamp
      const formattedData = Object.entries(dataByDay)
        .map(([date, data]) => ({ data: date, peso: data.peso, timestamp: data.timestamp }))
        .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
        .map(({ data, peso }) => ({ data, peso }));
      
      setProgressData(formattedData);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      toast.error('Erro ao carregar dados', { duration: 3000 });
      // Set empty data to avoid undefined errors
      if (!profile) setProfile({ nome: 'Usuário', peso: 0, altura: 0, idade: 0 });
      if (progressData.length === 0) setProgressData([]);
    } finally {
      setLoading(false);
    }
  };

  const calcularIMC = () => {
    if (!profile || !profile.altura || !profile.peso) return 0;
    const alturaM = profile.altura / 100;
    if (alturaM <= 0) return 0;
    const imc = profile.peso / (alturaM * alturaM);
    return imc.toFixed(1);
  };

  const calcularPesoIdeal = () => {
    if (!profile || !profile.altura) return 0;
    const alturaM = profile.altura / 100;
    if (alturaM <= 0) return 0;
    // IMC ideal: média entre 18.5 e 24.9 = 21.7
    const pesoIdeal = 21.7 * alturaM * alturaM;
    return pesoIdeal.toFixed(1);
  };

  const calcularVariacao = () => {
    if (!progressData || progressData.length === 0) return '0.0';
    if (progressData.length === 1) {
      // Comparar com peso atual do perfil
      if (!profile || !profile.peso) return '0.0';
      const variacao = profile.peso - progressData[0].peso;
      return variacao.toFixed(1);
    }
    const primeiro = progressData[0].peso;
    const ultimo = progressData[progressData.length - 1].peso;
    const variacao = ultimo - primeiro;
    return variacao.toFixed(1);
  };

  if (loading) {
    return (
      <div className="w-full max-w-7xl mx-auto flex items-center justify-center" style={{ minHeight: '400px' }}>
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-400">Carregando...</p>
        </div>
      </div>
    );
  }

  // Extra safety check after loading
  if (!profile) {
    return (
      <div className="w-full max-w-7xl mx-auto flex items-center justify-center" style={{ minHeight: '400px' }}>
        <div className="text-center">
          <p className="text-gray-400">Nenhum dado disponível</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto page-content" data-testid="dashboard-page">
      <h2 className="text-2xl md:text-3xl font-black uppercase tracking-tight text-white font-poppins mb-4 md:mb-6">
        Seu Progresso
      </h2>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-6 md:mb-8">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0 }}
        >
          <Card className="bg-[#141414] border-[#262626]" data-testid="peso-atual-card">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs uppercase tracking-widest text-[#A3A3A3] font-medium">
                  Peso Atual
                </CardTitle>
                <Scale className="w-5 h-5 text-[#007AFF]" strokeWidth={1.5} />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-3xl md:text-4xl font-black text-white font-poppins">{profile?.peso} <span className="text-lg md:text-xl">kg</span></p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.1 }}
        >
          <Card className="bg-[#141414] border-[#262626]" data-testid="imc-card">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs uppercase tracking-widest text-[#A3A3A3] font-medium">
                  IMC
                </CardTitle>
                <Activity className="w-5 h-5 text-[#34C759]" strokeWidth={1.5} />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-3xl md:text-4xl font-black text-white font-poppins">{calcularIMC()}</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.2 }}
        >
          <Card className="bg-[#141414] border-[#262626]" data-testid="peso-ideal-card">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs uppercase tracking-widest text-[#A3A3A3] font-medium">
                Peso Ideal
              </CardTitle>
              <Target className="w-5 h-5 text-[#FF3B30]" strokeWidth={1.5} />
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-3xl md:text-4xl font-black text-white font-poppins">{calcularPesoIdeal()} <span className="text-lg md:text-xl">kg</span></p>
          </CardContent>
        </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.3 }}
        >
          <Card className="bg-[#141414] border-[#262626]" data-testid="variacao-card">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs uppercase tracking-widest text-[#A3A3A3] font-medium">
                Variação
              </CardTitle>
              <TrendingDown className="w-5 h-5 text-[#007AFF]" strokeWidth={1.5} />
            </div>
          </CardHeader>
          <CardContent>
            <p className={`text-3xl md:text-4xl font-black font-poppins ${
              parseFloat(calcularVariacao()) < 0 ? 'text-[#34C759]' : parseFloat(calcularVariacao()) > 0 ? 'text-[#FF3B30]' : 'text-white'
            }`}>
              {parseFloat(calcularVariacao()) > 0 ? '+' : ''}{calcularVariacao()} <span className="text-lg md:text-xl">kg</span>
            </p>
          </CardContent>
        </Card>
        </motion.div>
      </div>

      {/* Progress Chart */}
      {progressData.length > 1 && (
        <Card className="bg-[#141414] border-[#262626] mb-8" data-testid="progress-chart-card">
          <CardHeader>
            <CardTitle className="text-xl font-bold uppercase tracking-tight text-white font-barlow">
              Evolução de Peso
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={progressData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#262626" opacity={0.3} />
                <XAxis dataKey="data" stroke="#A3A3A3" style={{ fontSize: '12px' }} />
                <YAxis stroke="#A3A3A3" style={{ fontSize: '12px' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#141414',
                    border: '1px solid #262626',
                    borderRadius: '6px',
                    color: '#FFFFFF'
                  }}
                />
                <Line type="monotone" dataKey="peso" stroke="#007AFF" strokeWidth={3} dot={{ fill: '#007AFF', r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* User Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-[#141414] border-[#262626]" data-testid="info-pessoal-card">
          <CardHeader>
            <CardTitle className="text-xl font-bold uppercase tracking-tight text-white font-barlow">
              Informações Pessoais
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between">
              <span className="text-[#A3A3A3] text-sm">Altura:</span>
              <span className="text-white font-medium">{profile?.altura} cm</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#A3A3A3] text-sm">Idade:</span>
              <span className="text-white font-medium">{profile?.idade} anos</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#A3A3A3] text-sm">Tipo de Corpo:</span>
              <span className="text-white font-medium capitalize">{profile?.tipo_corpo}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[#141414] border-[#262626]" data-testid="metas-card">
          <CardHeader>
            <CardTitle className="text-xl font-bold uppercase tracking-tight text-white font-barlow">
              Metas e Atividade
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between">
              <span className="text-[#A3A3A3] text-sm">Objetivo:</span>
              <span className="text-white font-medium capitalize">{profile?.objetivo?.replace('_', ' ')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#A3A3A3] text-sm">Nível de Atividade:</span>
              <span className="text-white font-medium capitalize">{profile?.nivel_atividade}</span>
            </div>
            {profile?.restricoes && (
              <div className="flex justify-between">
                <span className="text-[#A3A3A3] text-sm">Restrições:</span>
                <span className="text-white font-medium">{profile.restricoes}</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default DashboardPage;