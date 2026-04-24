import React, { useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { MessageSquare, BarChart3, User, LogOut } from 'lucide-react';
import { useContext } from 'react';
import { AuthContext } from '@/App';
import { Button } from '@/components/ui/button';
import ChatPage from '@/pages/ChatPage';
import DashboardPage from '@/pages/DashboardPage';
import ProfilePage from '@/pages/ProfilePage';

const MainApp = () => {
  const { logout } = useContext(AuthContext);
  const [activeTab, setActiveTab] = useState('chat');

  return (
    <div className="min-h-screen bg-[#0A0A0A]">
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-[#0A0A0A]/80 border-b border-[#262626]">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-black uppercase tracking-tight text-white font-barlow">
            FIT AI COACH
          </h1>
          <Button
            data-testid="logout-button"
            onClick={logout}
            variant="ghost"
            className="text-[#A3A3A3] hover:text-white hover:bg-[#1F1F1F]"
          >
            <LogOut className="w-5 h-5 mr-2" strokeWidth={1.5} />
            Sair
          </Button>
        </div>
      </header>

      {/* Navigation */}
      <div className="border-b border-[#262626] bg-[#0A0A0A]">
        <div className="container mx-auto px-4">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="bg-transparent border-0 w-full justify-start h-auto p-0">
              <TabsTrigger
                data-testid="chat-tab"
                value="chat"
                className="data-[state=active]:bg-transparent data-[state=active]:text-[#007AFF] data-[state=active]:border-b-2 data-[state=active]:border-[#007AFF] rounded-none px-6 py-4 text-[#A3A3A3] font-medium"
              >
                <MessageSquare className="w-5 h-5 mr-2" strokeWidth={1.5} />
                Chat
              </TabsTrigger>
              <TabsTrigger
                data-testid="dashboard-tab"
                value="dashboard"
                className="data-[state=active]:bg-transparent data-[state=active]:text-[#007AFF] data-[state=active]:border-b-2 data-[state=active]:border-[#007AFF] rounded-none px-6 py-4 text-[#A3A3A3] font-medium"
              >
                <BarChart3 className="w-5 h-5 mr-2" strokeWidth={1.5} />
                Dashboard
              </TabsTrigger>
              <TabsTrigger
                data-testid="profile-tab"
                value="profile"
                className="data-[state=active]:bg-transparent data-[state=active]:text-[#007AFF] data-[state=active]:border-b-2 data-[state=active]:border-[#007AFF] rounded-none px-6 py-4 text-[#A3A3A3] font-medium"
              >
                <User className="w-5 h-5 mr-2" strokeWidth={1.5} />
                Perfil
              </TabsTrigger>
            </TabsList>

            <TabsContent value="chat" className="mt-0">
              <ChatPage />
            </TabsContent>
            <TabsContent value="dashboard" className="mt-0">
              <DashboardPage />
            </TabsContent>
            <TabsContent value="profile" className="mt-0">
              <ProfilePage />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
};

export default MainApp;