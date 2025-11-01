import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { BookOpen, CheckCircle, Clock, ArrowLeft, Play, Lock } from 'lucide-react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';
import CheckoutForm from '@/components/CheckoutForm';
import ReactPlayer from 'react-player';

const stripePromise = loadStripe('pk_test_51QRjwRBiIgdG1u1D7Z5rQQNJo9wF0PEo6ZYxqJhR9KWjZw3qPHPz8TG8vKXnY4eqNbJLQKjNfVHhJmLpQrStTnRt00wYxKjNfV');

interface Lesson {
  id: string;
  title: string;
  description: string;
  lesson_type: string;
  content: any;
  order_index: number;
  duration_minutes: number;
}

export function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [course, setCourse] = useState<any>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
  const [progress, setProgress] = useState<Record<string, boolean>>({});
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [clientSecret, setClientSecret] = useState<string>('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (id) {
      loadCourse();
      loadLessons();
      checkEnrollment();
      if (user) loadProgress();
    }
  }, [id, user]);

  const loadCourse = async () => {
    const { data } = await supabase
      .from('courses')
      .select('*')
      .eq('id', id)
      .single();
    if (data) setCourse(data);
  };

  const loadLessons = async () => {
    const { data } = await supabase
      .from('lessons')
      .select('*')
      .eq('course_id', id)
      .order('order_index');
    if (data) {
      setLessons(data);
      if (data.length > 0) setCurrentLesson(data[0]);
    }
  };

  const checkEnrollment = async () => {
    if (!user || !id) return;
    const { data } = await supabase
      .from('course_enrollments')
      .select('*')
      .eq('course_id', id)
      .eq('user_id', user.id)
      .single();
    setIsEnrolled(!!data);
  };

  const loadProgress = async () => {
    if (!user || !id) return;
    const { data } = await supabase
      .from('lesson_progress')
      .select('lesson_id, completed')
      .eq('user_id', user.id);
    
    if (data) {
      const progressMap: Record<string, boolean> = {};
      data.forEach((p: any) => {
        progressMap[p.lesson_id] = p.completed;
      });
      setProgress(progressMap);
    }
  };

  const handleEnrollClick = async () => {
    if (!user) {
      navigate('/auth');
      return;
    }

    if (course.price === 0) {
      // Free course - enroll directly
      await enrollUser();
      return;
    }

    // Paid course - initiate payment
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const response = await fetch(`https://yhzeqnnhywarixsovlsw.supabase.co/functions/v1/create-payment-intent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({
          courseId: id,
          amount: course.price,
          currency: 'usd',
        }),
      });

      const result = await response.json();
      if (result.data?.clientSecret) {
        setClientSecret(result.data.clientSecret);
        setShowPayment(true);
      }
    } catch (error) {
      console.error('Payment error:', error);
      alert('Failed to initiate payment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const enrollUser = async () => {
    if (!user || !id) return;
    const { error } = await supabase
      .from('course_enrollments')
      .insert({
        course_id: id,
        user_id: user.id,
      });

    if (!error) {
      setIsEnrolled(true);
      setShowPayment(false);
      // Award XP for enrollment
      await supabase.rpc('award_xp', {
        user_uuid: user.id,
        xp_amount: 50,
      });
    }
  };

  const markLessonComplete = async (lessonId: string) => {
    if (!user) return;
    
    const { error } = await supabase
      .from('lesson_progress')
      .upsert({
        user_id: user.id,
        lesson_id: lessonId,
        completed: true,
        completed_at: new Date().toISOString(),
      });

    if (!error) {
      setProgress({ ...progress, [lessonId]: true });
      
      // Award XP
      await supabase.rpc('award_xp', {
        user_uuid: user.id,
        xp_amount: 25,
      });
    }
  };

  if (!course) {
    return <div className="min-h-screen bg-gray-900 flex items-center justify-center">
      <p className="text-white">Loading...</p>
    </div>;
  }

  // Show payment modal
  if (showPayment && clientSecret) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl p-8 max-w-md w-full">
          <Elements stripe={stripePromise} options={{ clientSecret }}>
            <CheckoutForm
              onSuccess={enrollUser}
              onCancel={() => setShowPayment(false)}
              itemName={course.title}
            />
          </Elements>
        </div>
      </div>
    );
  }

  // Show enrollment required
  if (!isEnrolled) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 to-indigo-900">
        <div className="max-w-4xl mx-auto p-8">
          <button
            onClick={() => navigate('/learning')}
            className="flex items-center space-x-2 text-white/70 hover:text-white mb-6"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Learning Hub</span>
          </button>

          <div className="bg-white/10 backdrop-blur-md rounded-xl p-8">
            <div className="flex items-start space-x-4 mb-6">
              <Lock className="h-12 w-12 text-yellow-400" />
              <div>
                <h1 className="text-3xl font-bold text-white mb-2">{course.title}</h1>
                <p className="text-white/70 mb-4">{course.description}</p>
                <div className="flex items-center space-x-4 text-sm text-white/60">
                  <span>{course.difficulty}</span>
                  <span>•</span>
                  <span>{lessons.length} lessons</span>
                  <span>•</span>
                  <span>{course.category}</span>
                </div>
              </div>
            </div>

            <div className="bg-white/5 rounded-lg p-6 mb-6">
              <h3 className="text-xl font-semibold text-white mb-4">Course Content</h3>
              <div className="space-y-2">
                {lessons.map((lesson, index) => (
                  <div key={lesson.id} className="flex items-center space-x-3 text-white/70 text-sm">
                    <BookOpen className="h-4 w-4" />
                    <span>Lesson {index + 1}: {lesson.title}</span>
                    <span className="text-white/50">({lesson.duration_minutes}min)</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="text-3xl font-bold text-white">
                {course.price === 0 ? 'Free' : `$${course.price}`}
              </div>
              <button
                onClick={handleEnrollClick}
                disabled={loading}
                className="bg-purple-600 hover:bg-purple-700 text-white px-8 py-3 rounded-lg font-semibold disabled:opacity-50"
              >
                {loading ? 'Processing...' : course.price === 0 ? 'Enroll Now' : 'Purchase Course'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 to-indigo-900">
      <div className="flex h-screen">
        {/* Sidebar - Lesson List */}
        <div className="w-80 bg-black/30 backdrop-blur-md border-r border-white/10 overflow-y-auto">
          <div className="p-6">
            <button
              onClick={() => navigate('/learning')}
              className="flex items-center space-x-2 text-white/70 hover:text-white mb-6"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Learning Hub</span>
            </button>
            
            <h2 className="text-white font-bold mb-4">{course.title}</h2>
            
            <div className="space-y-2">
              {lessons.map((lesson, index) => (
                <button
                  key={lesson.id}
                  onClick={() => setCurrentLesson(lesson)}
                  className={`w-full text-left p-4 rounded-lg transition-all ${
                    currentLesson?.id === lesson.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-white/10 text-white/70 hover:bg-white/15'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold">Lesson {index + 1}</span>
                    {progress[lesson.id] && (
                      <CheckCircle className="h-4 w-4 text-green-400" />
                    )}
                  </div>
                  <p className="text-sm line-clamp-2">{lesson.title}</p>
                  <div className="flex items-center space-x-1 mt-2 text-xs opacity-70">
                    <Clock className="h-3 w-3" />
                    <span>{lesson.duration_minutes}min</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto">
          {currentLesson ? (
            <div className="p-8">
              <h1 className="text-3xl font-bold text-white mb-4">{currentLesson.title}</h1>
              <p className="text-white/70 mb-6">{currentLesson.description}</p>

              {/* Lesson Content */}
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 mb-6">
                {currentLesson.lesson_type === 'video' && (
                  <div className="aspect-video bg-black rounded-lg overflow-hidden">
                    {currentLesson.content?.videoUrl ? (
                      <ReactPlayer
                        url={currentLesson.content.videoUrl}
                        controls
                        width="100%"
                        height="100%"
                        config={{
                          file: {
                            attributes: {
                              controlsList: 'nodownload',
                            },
                          },
                        }}
                      />
                    ) : (
                      <div className="h-full flex items-center justify-center">
                        <Play className="h-16 w-16 text-white/50" />
                        <p className="text-white/70 ml-4">No video URL provided</p>
                      </div>
                    )}
                  </div>
                )}
                
                {currentLesson.lesson_type === 'text' && (
                  <div className="prose prose-invert max-w-none">
                    <p className="text-white">{currentLesson.content?.text || 'Lesson content here'}</p>
                  </div>
                )}

                {currentLesson.lesson_type === 'code' && (
                  <div className="bg-black/50 rounded-lg p-4">
                    <pre className="text-green-400 font-mono text-sm">
                      {currentLesson.content?.code || '// Code exercise here'}
                    </pre>
                  </div>
                )}
              </div>

              <button
                onClick={() => markLessonComplete(currentLesson.id)}
                disabled={progress[currentLesson.id]}
                className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {progress[currentLesson.id] ? 'Completed ✓' : 'Mark as Complete'}
              </button>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center">
              <div className="text-center">
                <BookOpen className="h-16 w-16 text-white/50 mx-auto mb-4" />
                <p className="text-white/70">Select a lesson to begin</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
