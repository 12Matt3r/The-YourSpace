import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import {
  BookOpen, Video, Users, Trophy, Star, Clock,
  TrendingUp, Sparkles, User, LogOut, Plus, Calendar, Bot
} from 'lucide-react';
import AIAssistantChat from '@/components/AIAssistantChat';

interface Course {
  id: string;
  title: string;
  description: string;
  difficulty: string;
  category: string;
  duration_minutes: number;
  price: number;
  thumbnail_url: string;
  enrollment_count: number;
  rating: number;
  creator_id: string;
}

interface Workshop {
  id: string;
  title: string;
  description: string;
  workshop_type: string;
  scheduled_at: string;
  duration_minutes: number;
  price: number;
  max_attendees: number;
  attendee_count: number;
}

interface MentorListing {
  id: string;
  mentor_id: string;
  expertise_areas: string[];
  hourly_rate: number;
  bio: string;
  rating: number;
  is_accepting_students: boolean;
}

export function LearningHubPage() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('courses');
  const [courses, setCourses] = useState<Course[]>([]);
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [mentors, setMentors] = useState<MentorListing[]>([]);
  const [userXP, setUserXP] = useState({ total_xp: 0, level: 1 });
  const [showAIChat, setShowAIChat] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    loadCourses();
    loadWorkshops();
    loadMentors();
    loadUserXP();
  }, [user]);

  const loadCourses = async () => {
    const { data } = await supabase
      .from('courses')
      .select('*')
      .eq('is_published', true)
      .order('created_at', { ascending: false })
      .limit(12);
    if (data) setCourses(data);
  };

  const loadWorkshops = async () => {
    const { data } = await supabase
      .from('workshops')
      .select('*')
      .gte('scheduled_at', new Date().toISOString())
      .order('scheduled_at', { ascending: true })
      .limit(12);
    if (data) setWorkshops(data);
  };

  const loadMentors = async () => {
    const { data } = await supabase
      .from('mentorship_listings')
      .select('*')
      .eq('is_accepting_students', true)
      .order('rating', { ascending: false })
      .limit(12);
    if (data) setMentors(data);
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

  const enrollInCourse = async (courseId: string) => {
    if (!user) return;
    const { error } = await supabase
      .from('enrollments')
      .insert({
        user_id: user.id,
        course_id: courseId,
      });

    if (!error) {
      alert('Successfully enrolled in course!');
      navigate(`/course/${courseId}`);
    } else if (error.code === '23505') {
      alert('You are already enrolled in this course');
      navigate(`/course/${courseId}`);
    }
  };

  const registerForWorkshop = async (workshopId: string) => {
    if (!user) return;
    const { error } = await supabase
      .from('workshop_attendees')
      .insert({
        workshop_id: workshopId,
        user_id: user.id,
      });

    if (!error) {
      alert('Successfully registered for workshop!');
      loadWorkshops();
    } else if (error.code === '23505') {
      alert('You are already registered for this workshop');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-indigo-900 to-purple-900">
      {/* Header */}
      <header className="bg-black/30 backdrop-blur-md border-b border-white/10 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-6">
              <button onClick={() => navigate('/')} className="flex items-center space-x-2">
                <Sparkles className="h-6 w-6 text-blue-400" />
                <span className="text-xl font-bold text-white">YourSpace</span>
              </button>
              <nav className="flex space-x-4">
                <button
                  onClick={() => navigate('/creative-labs')}
                  className="text-blue-300 hover:text-white"
                >
                  Creative Labs
                </button>
                <button
                  onClick={() => navigate('/learning')}
                  className="text-white font-medium"
                >
                  Learning Hub
                </button>
              </nav>
            </div>
            <div className="flex items-center space-x-4">
              {/* XP Badge */}
              <div className="bg-white/10 px-4 py-2 rounded-lg">
                <div className="flex items-center space-x-2">
                  <Trophy className="h-4 w-4 text-yellow-400" />
                  <span className="text-white text-sm">
                    Level {userXP.level} | {userXP.total_xp} XP
                  </span>
                </div>
              </div>
              <button
                onClick={() => navigate('/profile')}
                className="text-white hover:text-blue-300"
              >
                <User className="h-5 w-5" />
              </button>
              <button
                onClick={() => signOut()}
                className="text-white hover:text-blue-300"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex space-x-4 mb-6">
          {[
            { id: 'courses', label: 'Courses', icon: BookOpen },
            { id: 'workshops', label: 'Workshops', icon: Video },
            { id: 'mentorship', label: 'Mentorship', icon: Users },
            { id: 'my-learning', label: 'My Learning', icon: TrendingUp },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center space-x-2 px-6 py-3 rounded-lg transition-all ${
                activeTab === tab.id
                  ? 'bg-white/20 text-white'
                  : 'text-white/70 hover:bg-white/10'
              }`}
            >
              <tab.icon className="h-5 w-5" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Courses Tab */}
        {activeTab === 'courses' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white">Explore Courses</h2>
              <button
                onClick={() => navigate('/course-builder')}
                className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg"
              >
                <Plus className="h-4 w-4" />
                <span>Create Course</span>
              </button>
            </div>

            {courses.length === 0 ? (
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-12 text-center">
                <BookOpen className="h-16 w-16 text-white/50 mx-auto mb-4" />
                <p className="text-white/70 mb-4">No courses available yet</p>
                <button
                  onClick={() => navigate('/course-builder')}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg"
                >
                  Create the first course
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {courses.map((course) => (
                  <div
                    key={course.id}
                    className="bg-white/10 backdrop-blur-md rounded-xl overflow-hidden hover:bg-white/15 transition-all"
                  >
                    <div className="aspect-video bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center">
                      {course.thumbnail_url ? (
                        <img src={course.thumbnail_url} alt={course.title} className="w-full h-full object-cover" />
                      ) : (
                        <BookOpen className="h-16 w-16 text-white/50" />
                      )}
                    </div>
                    <div className="p-6">
                      <div className="flex items-center justify-between mb-2">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          course.difficulty === 'beginner' ? 'bg-green-500/20 text-green-300' :
                          course.difficulty === 'intermediate' ? 'bg-yellow-500/20 text-yellow-300' :
                          'bg-red-500/20 text-red-300'
                        }`}>
                          {course.difficulty}
                        </span>
                        <span className="text-white/70 text-sm">{course.category}</span>
                      </div>
                      <h3 className="text-white font-semibold mb-2 line-clamp-2">{course.title}</h3>
                      <p className="text-white/70 text-sm mb-4 line-clamp-2">{course.description}</p>
                      
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center space-x-4 text-sm text-white/70">
                          <div className="flex items-center space-x-1">
                            <Clock className="h-4 w-4" />
                            <span>{course.duration_minutes}min</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Users className="h-4 w-4" />
                            <span>{course.enrollment_count}</span>
                          </div>
                        </div>
                        <div className="flex items-center space-x-1 text-yellow-400">
                          <Star className="h-4 w-4 fill-current" />
                          <span className="text-sm">{course.rating.toFixed(1)}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-white font-semibold">
                          {course.price === 0 ? 'Free' : `$${course.price}`}
                        </span>
                        <button
                          onClick={() => enrollInCourse(course.id)}
                          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm"
                        >
                          Enroll Now
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Workshops Tab */}
        {activeTab === 'workshops' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white">Upcoming Workshops</h2>
              <button
                onClick={() => navigate('/workshops')}
                className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg"
              >
                <Plus className="h-4 w-4" />
                <span>Create Workshop</span>
              </button>
            </div>

            {workshops.length === 0 ? (
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-12 text-center">
                <Video className="h-16 w-16 text-white/50 mx-auto mb-4" />
                <p className="text-white/70 mb-4">No upcoming workshops</p>
                <p className="text-white/50 text-sm">Check back later for live learning sessions</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {workshops.map((workshop) => (
                  <div
                    key={workshop.id}
                    className="bg-white/10 backdrop-blur-md rounded-xl p-6 hover:bg-white/15 transition-all"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="text-white font-semibold mb-2">{workshop.title}</h3>
                        <p className="text-white/70 text-sm mb-3 line-clamp-2">{workshop.description}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
                        workshop.workshop_type === 'live-teaching' ? 'bg-blue-500/20 text-blue-300' :
                        workshop.workshop_type === 'qa-session' ? 'bg-purple-500/20 text-purple-300' :
                        'bg-green-500/20 text-green-300'
                      }`}>
                        {workshop.workshop_type}
                      </span>
                    </div>

                    <div className="space-y-2 mb-4">
                      <div className="flex items-center space-x-2 text-white/70 text-sm">
                        <Calendar className="h-4 w-4" />
                        <span>{new Date(workshop.scheduled_at).toLocaleString()}</span>
                      </div>
                      <div className="flex items-center space-x-2 text-white/70 text-sm">
                        <Clock className="h-4 w-4" />
                        <span>{workshop.duration_minutes} minutes</span>
                      </div>
                      <div className="flex items-center space-x-2 text-white/70 text-sm">
                        <Users className="h-4 w-4" />
                        <span>{workshop.attendee_count} / {workshop.max_attendees} attendees</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-white font-semibold">
                        {workshop.price === 0 ? 'Free' : `$${workshop.price}`}
                      </span>
                      <button
                        onClick={() => registerForWorkshop(workshop.id)}
                        disabled={workshop.attendee_count >= workshop.max_attendees}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {workshop.attendee_count >= workshop.max_attendees ? 'Full' : 'Register'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Mentorship Tab */}
        {activeTab === 'mentorship' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white">Find a Mentor</h2>
              <button
                onClick={() => navigate('/mentorship')}
                className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg"
              >
                <Plus className="h-4 w-4" />
                <span>Become a Mentor</span>
              </button>
            </div>

            {mentors.length === 0 ? (
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-12 text-center">
                <Users className="h-16 w-16 text-white/50 mx-auto mb-4" />
                <p className="text-white/70 mb-4">No mentors available yet</p>
                <p className="text-white/50 text-sm">Be the first to offer mentorship</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {mentors.map((mentor) => (
                  <div
                    key={mentor.id}
                    className="bg-white/10 backdrop-blur-md rounded-xl p-6 hover:bg-white/15 transition-all"
                  >
                    <div className="flex items-center space-x-3 mb-4">
                      <div className="h-12 w-12 bg-gradient-to-br from-blue-600 to-purple-600 rounded-full flex items-center justify-center">
                        <User className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <div className="flex items-center space-x-1 mb-1">
                          <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                          <span className="text-white text-sm">{mentor.rating.toFixed(1)}</span>
                        </div>
                        <p className="text-white/70 text-sm">${mentor.hourly_rate}/hr</p>
                      </div>
                    </div>

                    <p className="text-white/70 text-sm mb-4 line-clamp-3">{mentor.bio}</p>

                    <div className="flex flex-wrap gap-2 mb-4">
                      {mentor.expertise_areas?.slice(0, 3).map((area, index) => (
                        <span
                          key={index}
                          className="px-3 py-1 bg-white/10 rounded-full text-xs text-white"
                        >
                          {area}
                        </span>
                      ))}
                    </div>

                    <button
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm"
                    >
                      Book Session
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* AI Assistant Floating Button */}
      {!showAIChat && (
        <button
          onClick={() => setShowAIChat(true)}
          className="fixed bottom-6 right-6 w-16 h-16 bg-gradient-to-br from-purple-600 to-blue-600 rounded-full shadow-2xl hover:scale-110 transition-transform flex items-center justify-center z-40"
        >
          <Bot className="h-8 w-8 text-white" />
        </button>
      )}

      {/* AI Assistant Chat */}
      {showAIChat && <AIAssistantChat onClose={() => setShowAIChat(false)} />}
    </div>
  );
}
