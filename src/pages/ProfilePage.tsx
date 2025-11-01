import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { ArrowLeft, Trophy, BookOpen, Video } from 'lucide-react';

export function ProfilePage() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [userXP, setUserXP] = useState({ total_xp: 0, level: 1 });
  const [enrollments, setEnrollments] = useState([]);
  const [achievements, setAchievements] = useState([]);

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    loadProfile();
    loadUserXP();
    loadEnrollments();
    loadAchievements();
  }, [user]);

  const loadProfile = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('creator_profiles')
      .select('*')
      .eq('user_id', user.id)
      .single();
    
    if (data) {
      setProfile(data);
    } else {
      // Create profile if it doesn't exist
      await supabase
        .from('creator_profiles')
        .insert({ user_id: user.id });
    }
  };

  const loadUserXP = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('user_xp')
      .select('*')
      .eq('user_id', user.id)
      .single();
    if (data) setUserXP(data);
  };

  const loadEnrollments = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('enrollments')
      .select('*, courses(*)')
      .eq('user_id', user.id);
    if (data) setEnrollments(data);
  };

  const loadAchievements = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('user_achievements')
      .select('*')
      .eq('user_id', user.id)
      .order('earned_at', { ascending: false })
      .limit(10);
    if (data) setAchievements(data);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 to-indigo-900 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <button
          onClick={() => navigate('/')}
          className="flex items-center space-x-2 text-white/70 hover:text-white mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Home</span>
        </button>

        {/* Profile Header */}
        <div className="bg-white/10 backdrop-blur-md rounded-xl p-8 mb-6">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">
                {user?.email || 'Your Profile'}
              </h1>
              <p className="text-white/70">Joined {new Date().toLocaleDateString()}</p>
            </div>
            <button
              onClick={() => signOut().then(() => navigate('/'))}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg"
            >
              Sign Out
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {/* XP Stats */}
          <div className="bg-white/10 backdrop-blur-md rounded-xl p-6">
            <div className="flex items-center space-x-3 mb-4">
              <Trophy className="h-8 w-8 text-yellow-400" />
              <div>
                <h3 className="text-white font-semibold">Level {userXP.level}</h3>
                <p className="text-white/70 text-sm">{userXP.total_xp} XP</p>
              </div>
            </div>
            <div className="bg-white/5 rounded-full h-2 overflow-hidden">
              <div
                className="bg-yellow-400 h-full"
                style={{
                  width: `${(userXP.total_xp % 100)}%`,
                }}
              />
            </div>
            <p className="text-white/50 text-xs mt-2">
              {100 - (userXP.total_xp % 100)} XP to next level
            </p>
          </div>

          {/* Course Stats */}
          <div className="bg-white/10 backdrop-blur-md rounded-xl p-6">
            <div className="flex items-center space-x-3 mb-2">
              <BookOpen className="h-8 w-8 text-blue-400" />
              <div>
                <h3 className="text-white font-semibold">Courses</h3>
                <p className="text-white/70 text-sm">{enrollments.length} enrolled</p>
              </div>
            </div>
          </div>

          {/* Achievements */}
          <div className="bg-white/10 backdrop-blur-md rounded-xl p-6">
            <div className="flex items-center space-x-3 mb-2">
              <Trophy className="h-8 w-8 text-purple-400" />
              <div>
                <h3 className="text-white font-semibold">Achievements</h3>
                <p className="text-white/70 text-sm">{achievements.length} earned</p>
              </div>
            </div>
          </div>
        </div>

        {/* My Courses */}
        {enrollments.length > 0 && (
          <div className="mt-6 bg-white/10 backdrop-blur-md rounded-xl p-6">
            <h2 className="text-2xl font-bold text-white mb-4">My Courses</h2>
            <div className="grid md:grid-cols-2 gap-4">
              {enrollments.map((enrollment: any) => (
                <div
                  key={enrollment.id}
                  className="bg-white/5 rounded-lg p-4 hover:bg-white/10 transition-all cursor-pointer"
                  onClick={() => navigate(`/course/${enrollment.course_id}`)}
                >
                  <h3 className="text-white font-semibold mb-2">
                    {enrollment.courses?.title || 'Course'}
                  </h3>
                  <div className="bg-white/10 rounded-full h-2 overflow-hidden mb-2">
                    <div
                      className="bg-blue-400 h-full"
                      style={{ width: `${enrollment.progress_percentage}%` }}
                    />
                  </div>
                  <p className="text-white/70 text-sm">
                    {enrollment.progress_percentage}% complete
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
