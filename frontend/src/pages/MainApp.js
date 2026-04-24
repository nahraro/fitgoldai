import React, { useState, useEffect } from 'react';
import { useContext } from 'react';
import { AuthContext, API } from '@/App';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { LayoutDashboard, MessageSquare, Dumbbell, User, LogOut, Trophy, TrendingUp, Menu, X } from 'lucide-react';
import axios from 'axios';
import ChatPage from '@/pages/ChatPage';
import DashboardPage from '@/pages/DashboardPage';
import ProfilePage from '@/pages/ProfilePage';

const MainApp = () => {
  const { logout } = useContext(AuthContext);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [profile, setProfile] = useState(null);
  const [weeklyGoal, setWeeklyGoal] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    loadProfile();
    loadWeeklyGoal();
  }, []);

  const loadProfile = async () => {
    try {
      const response = await axios.get(`${API}/profile`);
      if (response.data) {
        setProfile(response.data);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
      // Don't show error toast here, let child components handle it
    }
  };

  const loadWeeklyGoal = async () => {
    try {
      const response = await axios.get(`${API}/goals/weekly/current`);
      if (response.data) {
        setWeeklyGoal(response.data);
      }
    } catch (error) {
      console.error('Error loading weekly goal:', error);
      // Silent fail - not critical for app functionality
    }
  };

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'chat', label: 'Chat IA', icon: MessageSquare },
    { id: 'profile', label: 'Perfil', icon: User },
  ];

  const handleNavClick = (tabId) => {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-[100dvh] bg-[#0B0F14] flex flex-col md:flex-row">
      {/* Mobile Header */}
      <div className="md:hidden bg-gradient-to-r from-[#0f1419] to-[#0B0F14] border-b border-white/10 p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center">
            <Dumbbell className="w-5 h-5 text-white" strokeWidth={2} />
          </div>
          <h1 className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-500 font-poppins">
            fitgoldAI
          </h1>
        </div>
        <Button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          variant="ghost"
          size="icon"
          className="text-white"
          data-testid="mobile-menu-button"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </Button>
      </div>

      {/* Sidebar - Desktop (hidden on mobile) */}
      <motion.aside
        initial={{ x: -300 }}
        animate={{ x: 0 }}
        className="hidden md:flex w-64 bg-gradient-to-b from-[#0f1419] to-[#0B0F14] border-r border-white/10 flex-col"
      >
        <div className="p-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center glow-green">
              <Dumbbell className="w-6 h-6 text-white" strokeWidth={2} />
            </div>
            <div>
              <h1 className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-500 font-poppins">
                fitgoldAI
              </h1>
              <p className="text-xs text-gray-500">Premium</p>
            </div>
          </div>
        </div>

        {profile && (
          <div className="p-4 border-b border-white/5">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 bg-gradient-to-br from-green-500/20 to-emerald-600/20 rounded-full flex items-center justify-center border border-green-500/30">
                <User className="w-6 h-6 text-green-400" />
              </div>
              <div>
                <p className="text-white font-semibold text-sm">{profile.nome}</p>
                <p className="text-gray-400 text-xs capitalize">{profile.objetivo?.replace('_', ' ')}</p>
              </div>
            </div>
            {weeklyGoal && weeklyGoal.treinos_meta > 0 && (
              <div className="bg-white/5 rounded-lg p-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-gray-400">Meta Semanal</span>
                  <Trophy className="w-3 h-3 text-yellow-500" />
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-green-500 to-emerald-600 transition-all"
                      style={{ width: `${Math.min(100, (weeklyGoal.treinos_completos / weeklyGoal.treinos_meta) * 100)}%` }}
                    ></div>
                  </div>
                  <span className="text-xs text-white font-semibold">
                    {weeklyGoal.treinos_completos}/{weeklyGoal.treinos_meta}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        <nav className="flex-1 p-4 space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <motion.button
                key={item.id}
                data-testid={`${item.id}-nav-button`}
                onClick={() => setActiveTab(item.id)}
                whileHover={{ x: 4 }}
                whileTap={{ scale: 0.98 }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  isActive
                    ? 'bg-green-500/10 border border-green-500/30 text-green-400'
                    : 'text-gray-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={1.5} />
                <span className="font-medium text-sm">{item.label}</span>
              </motion.button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10">
          <Button
            data-testid="logout-button"
            onClick={logout}
            variant="ghost"
            className="w-full justify-start text-gray-400 hover:text-white hover:bg-red-500/10"
          >
            <LogOut className="w-5 h-5 mr-2" strokeWidth={1.5} />
            Sair
          </Button>
        </div>
      </motion.aside>

      {/* Mobile Drawer Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="md:hidden fixed inset-0 bg-black/60 z-40"
            />
            <motion.div
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: "spring", damping: 25 }}
              className="md:hidden fixed left-0 top-0 bottom-0 w-64 bg-gradient-to-b from-[#0f1419] to-[#0B0F14] border-r border-white/10 z-50 flex flex-col"
            >
              <div className="p-6 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center glow-green">
                    <Dumbbell className="w-6 h-6 text-white" strokeWidth={2} />
                  </div>
                  <div>
                    <h1 className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-500 font-poppins">
                      fitgoldAI
                    </h1>
                    <p className="text-xs text-gray-500">Premium</p>
                  </div>
                </div>
              </div>

              {profile && (
                <div className="p-4 border-b border-white/5">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-green-500/20 to-emerald-600/20 rounded-full flex items-center justify-center border border-green-500/30">
                      <User className="w-6 h-6 text-green-400" />
                    </div>
                    <div>
                      <p className="text-white font-semibold text-sm">{profile.nome}</p>
                      <p className="text-gray-400 text-xs capitalize">{profile.objetivo?.replace('_', ' ')}</p>
                    </div>
                  </div>
                  {weeklyGoal && weeklyGoal.treinos_meta > 0 && (
                    <div className="bg-white/5 rounded-lg p-2">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-gray-400">Meta Semanal</span>
                        <Trophy className="w-3 h-3 text-yellow-500" />
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-green-500 to-emerald-600 transition-all"
                            style={{ width: `${Math.min(100, (weeklyGoal.treinos_completos / weeklyGoal.treinos_meta) * 100)}%` }}
                          ></div>
                        </div>
                        <span className="text-xs text-white font-semibold">
                          {weeklyGoal.treinos_completos}/{weeklyGoal.treinos_meta}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <nav className="flex-1 p-4 space-y-2">
                {menuItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleNavClick(item.id)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                        isActive
                          ? 'bg-green-500/10 border border-green-500/30 text-green-400'
                          : 'text-gray-400 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <Icon className="w-5 h-5" strokeWidth={1.5} />
                      <span className="font-medium text-sm">{item.label}</span>
                    </button>
                  );
                })}
              </nav>

              <div className="p-4 border-t border-white/10">
                <Button
                  onClick={logout}
                  variant="ghost"
                  className="w-full justify-start text-gray-400 hover:text-white hover:bg-red-500/10"
                >
                  <LogOut className="w-5 h-5 mr-2" strokeWidth={1.5} />
                  Sair
                </Button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header - Hidden on mobile (info shown in mobile menu) */}
        <header className="hidden md:block bg-gradient-to-r from-[#0f1419] to-[#0B0F14] border-b border-white/10 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-white font-poppins">
                {menuItems.find(item => item.id === activeTab)?.label}
              </h2>
              <p className="text-gray-400 text-xs md:text-sm mt-1">
                {activeTab === 'dashboard' && 'Acompanhe seu progresso'}
                {activeTab === 'chat' && 'Converse com seus assistentes especializados'}
                {activeTab === 'profile' && 'Gerencie suas informações'}
              </p>
            </div>
            <TrendingUp className="w-6 h-6 md:w-8 md:h-8 text-green-500" strokeWidth={1.5} />
          </div>
        </header>

        {/* Content Area - Responsive padding */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'dashboard' && <DashboardPage />}
              {activeTab === 'chat' && <ChatPage />}
              {activeTab === 'profile' && <ProfilePage onProfileUpdate={loadProfile} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
};

export default MainApp;
