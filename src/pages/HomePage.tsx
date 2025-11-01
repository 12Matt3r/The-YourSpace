import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Sparkles, GraduationCap, Users, Palette, Code, Music } from 'lucide-react';

export function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
      {/* Header */}
      <header className="bg-black/20 backdrop-blur-sm border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Sparkles className="h-8 w-8 text-purple-400" />
              <h1 className="text-2xl font-bold text-white">YourSpace</h1>
            </div>
            <nav className="flex items-center space-x-4">
              {user ? (
                <>
                  <button
                    onClick={() => navigate('/creative-labs')}
                    className="text-white hover:text-purple-300 transition-colors"
                  >
                    Creative Labs
                  </button>
                  <button
                    onClick={() => navigate('/learning')}
                    className="text-white hover:text-purple-300 transition-colors"
                  >
                    Learning Hub
                  </button>
                  <button
                    onClick={() => navigate('/profile')}
                    className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors"
                  >
                    Profile
                  </button>
                </>
              ) : (
                <button
                  onClick={() => navigate('/auth')}
                  className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 rounded-lg transition-colors"
                >
                  Get Started
                </button>
              )}
            </nav>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center mb-20">
          <h2 className="text-5xl md:text-6xl font-bold text-white mb-6">
            Your Creative Universe
          </h2>
          <p className="text-xl text-purple-200 mb-8 max-w-3xl mx-auto">
            A comprehensive ecosystem where creators build, share, learn, and grow together
          </p>
          <button
            onClick={() => navigate(user ? '/creative-labs' : '/auth')}
            className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-8 py-4 rounded-xl text-lg font-semibold transition-all transform hover:scale-105"
          >
            {user ? 'Enter Your Space' : 'Start Creating'}
          </button>
        </div>

        {/* Feature Grid */}
        <div className="grid md:grid-cols-2 gap-8 mb-20">
          {/* Creative Labs Card */}
          <div
            onClick={() => navigate(user ? '/creative-labs' : '/auth')}
            className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-8 hover:bg-white/15 transition-all cursor-pointer transform hover:scale-105"
          >
            <div className="flex items-center space-x-3 mb-4">
              <Palette className="h-8 w-8 text-purple-400" />
              <h3 className="text-2xl font-bold text-white">Creative Labs</h3>
            </div>
            <p className="text-purple-200 mb-6">
              Build your unique creator profile, share multi-format content, and monetize your creativity with themed galleries and vibe-based discovery
            </p>
            <div className="space-y-2">
              <div className="flex items-center space-x-2 text-sm text-purple-300">
                <div className="w-2 h-2 bg-purple-400 rounded-full" />
                <span>Customizable themed profiles</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-purple-300">
                <div className="w-2 h-2 bg-purple-400 rounded-full" />
                <span>Multi-format content upload</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-purple-300">
                <div className="w-2 h-2 bg-purple-400 rounded-full" />
                <span>Vibe-based discovery system</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-purple-300">
                <div className="w-2 h-2 bg-purple-400 rounded-full" />
                <span>Tips, subscriptions, and products</span>
              </div>
            </div>
          </div>

          {/* Learning Hub Card */}
          <div
            onClick={() => navigate(user ? '/learning' : '/auth')}
            className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-8 hover:bg-white/15 transition-all cursor-pointer transform hover:scale-105"
          >
            <div className="flex items-center space-x-3 mb-4">
              <GraduationCap className="h-8 w-8 text-blue-400" />
              <h3 className="text-2xl font-bold text-white">Learning Hub</h3>
            </div>
            <p className="text-blue-200 mb-6">
              Master new skills through courses, workshops, mentorship, and AI-powered guidance with gamification and achievement tracking
            </p>
            <div className="space-y-2">
              <div className="flex items-center space-x-2 text-sm text-blue-300">
                <div className="w-2 h-2 bg-blue-400 rounded-full" />
                <span>Self-paced courses and lessons</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-blue-300">
                <div className="w-2 h-2 bg-blue-400 rounded-full" />
                <span>Live workshops and Q&A sessions</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-blue-300">
                <div className="w-2 h-2 bg-blue-400 rounded-full" />
                <span>One-on-one mentorship</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-blue-300">
                <div className="w-2 h-2 bg-blue-400 rounded-full" />
                <span>AI learning assistant</span>
              </div>
            </div>
          </div>
        </div>

        {/* Categories */}
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-8">
          <h3 className="text-2xl font-bold text-white mb-6 text-center">
            Supported Creative Disciplines
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
            {[
              { icon: Palette, name: 'Art & Design', color: 'text-pink-400' },
              { icon: Music, name: 'Music & Audio', color: 'text-purple-400' },
              { icon: Code, name: 'Code & Tech', color: 'text-blue-400' },
              { icon: Users, name: 'Game Dev', color: 'text-green-400' },
              { icon: Sparkles, name: 'Writing', color: 'text-yellow-400' },
              { icon: GraduationCap, name: 'Film & Video', color: 'text-red-400' },
            ].map((category, index) => (
              <div key={index} className="text-center">
                <div className="bg-white/10 rounded-lg p-4 mb-2">
                  <category.icon className={`h-8 w-8 mx-auto ${category.color}`} />
                </div>
                <p className="text-sm text-white">{category.name}</p>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
