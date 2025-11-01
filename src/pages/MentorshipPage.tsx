import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { ArrowLeft, Star, Clock, DollarSign, Calendar, Video, User, Plus, Save } from 'lucide-react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';
import CheckoutForm from '@/components/CheckoutForm';

const stripePromise = loadStripe('pk_test_51QRjwRBiIgdG1u1D7Z5rQQNJo9wF0PEo6ZYxqJhR9KWjZw3qPHPz8TG8vKXnY4eqNbJLQKjNfVHhJmLpQrStTnRt00wYxKjNfV');

interface Mentor {
  id: string;
  user_id: string;
  expertise: string[];
  bio: string;
  hourly_rate: number;
  availability: string;
  total_sessions: number;
  rating: number;
}

interface MentorshipSession {
  id: string;
  mentor_id: string;
  mentee_id: string;
  scheduled_at: string;
  duration_minutes: number;
  status: string;
  meeting_url: string;
}

export function MentorshipPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'browse' | 'become' | 'sessions'>('browse');
  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [mySessions, setMySessions] = useState<MentorshipSession[]>([]);
  const [myMentorProfile, setMyMentorProfile] = useState<Mentor | null>(null);
  const [loading, setLoading] = useState(false);
  const [showBooking, setShowBooking] = useState(false);
  const [selectedMentor, setSelectedMentor] = useState<Mentor | null>(null);
  const [showPayment, setShowPayment] = useState(false);
  const [clientSecret, setClientSecret] = useState<string>('');

  const [newMentorProfile, setNewMentorProfile] = useState({
    expertise: '',
    bio: '',
    hourly_rate: 50,
    availability: '',
  });

  const [bookingData, setBookingData] = useState({
    scheduled_at: '',
    duration_minutes: 60,
    meeting_url: '',
  });

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    loadMentors();
    loadMySessions();
    loadMyMentorProfile();
  }, [user]);

  const loadMentors = async () => {
    const { data } = await supabase
      .from('mentorship_listings')
      .select('*')
      .order('rating', { ascending: false });
    if (data) setMentors(data);
  };

  const loadMySessions = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('mentorship_sessions')
      .select('*')
      .or(`mentor_id.eq.${user.id},mentee_id.eq.${user.id}`)
      .order('scheduled_at', { ascending: false });
    if (data) setMySessions(data);
  };

  const loadMyMentorProfile = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('mentorship_listings')
      .select('*')
      .eq('user_id', user.id)
      .single();
    if (data) setMyMentorProfile(data);
  };

  const createMentorProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('mentorship_listings')
        .insert({
          user_id: user.id,
          expertise: newMentorProfile.expertise.split(',').map(e => e.trim()),
          bio: newMentorProfile.bio,
          hourly_rate: newMentorProfile.hourly_rate,
          availability: newMentorProfile.availability,
        });

      if (error) throw error;

      alert('Mentor profile created successfully!');
      loadMyMentorProfile();
      loadMentors();
      setActiveTab('browse');
    } catch (error: any) {
      alert('Error creating profile: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleBookSession = (mentor: Mentor) => {
    setSelectedMentor(mentor);
    setShowBooking(true);
  };

  const initiateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMentor || !user) return;

    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const totalCost = (selectedMentor.hourly_rate * bookingData.duration_minutes) / 60;

      const response = await fetch(`https://yhzeqnnhywarixsovlsw.supabase.co/functions/v1/create-payment-intent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({
          courseId: selectedMentor.id, // Using courseId parameter
          amount: totalCost,
          currency: 'usd',
        }),
      });

      const result = await response.json();
      if (result.data?.clientSecret) {
        setClientSecret(result.data.clientSecret);
        setShowPayment(true);
        setShowBooking(false);
      }
    } catch (error) {
      console.error('Booking error:', error);
      alert('Failed to initiate booking. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const completeBooking = async () => {
    if (!user || !selectedMentor) return;

    const { error } = await supabase
      .from('mentorship_sessions')
      .insert({
        mentor_id: selectedMentor.user_id,
        mentee_id: user.id,
        scheduled_at: bookingData.scheduled_at,
        duration_minutes: bookingData.duration_minutes,
        status: 'scheduled',
        meeting_url: bookingData.meeting_url || '',
      });

    if (!error) {
      setShowPayment(false);
      setSelectedMentor(null);
      setBookingData({ scheduled_at: '', duration_minutes: 60, meeting_url: '' });
      alert('Session booked successfully!');
      loadMySessions();
      // Award XP
      await supabase.rpc('award_xp', {
        user_uuid: user.id,
        xp_amount: 30,
      });
    }
  };

  // Show payment modal
  if (showPayment && clientSecret && selectedMentor) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl p-8 max-w-md w-full">
          <Elements stripe={stripePromise} options={{ clientSecret }}>
            <CheckoutForm
              onSuccess={completeBooking}
              onCancel={() => {
                setShowPayment(false);
                setSelectedMentor(null);
              }}
              itemName={`Mentorship Session with ${selectedMentor.expertise.join(', ')} Expert`}
            />
          </Elements>
        </div>
      </div>
    );
  }

  // Show booking modal
  if (showBooking && selectedMentor) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl p-8 max-w-md w-full">
          <h2 className="text-2xl font-bold mb-4">Book Session</h2>
          <p className="text-gray-600 mb-6">
            Book a mentorship session with an expert in {selectedMentor.expertise.join(', ')}
          </p>
          
          <form onSubmit={initiateBooking} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-2">Date & Time</label>
              <input
                type="datetime-local"
                value={bookingData.scheduled_at}
                onChange={(e) => setBookingData({ ...bookingData, scheduled_at: e.target.value })}
                required
                className="w-full px-4 py-2 border rounded-lg"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">Duration (minutes)</label>
              <select
                value={bookingData.duration_minutes}
                onChange={(e) => setBookingData({ ...bookingData, duration_minutes: parseInt(e.target.value) })}
                className="w-full px-4 py-2 border rounded-lg"
              >
                <option value={30}>30 minutes</option>
                <option value={60}>60 minutes</option>
                <option value={90}>90 minutes</option>
                <option value={120}>120 minutes</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">Meeting URL (optional)</label>
              <input
                type="url"
                value={bookingData.meeting_url}
                onChange={(e) => setBookingData({ ...bookingData, meeting_url: e.target.value })}
                placeholder="https://zoom.us/j/..."
                className="w-full px-4 py-2 border rounded-lg"
              />
            </div>

            <div className="bg-blue-50 rounded-lg p-4">
              <div className="flex justify-between mb-2">
                <span>Hourly Rate:</span>
                <span className="font-semibold">${selectedMentor.hourly_rate}/hr</span>
              </div>
              <div className="flex justify-between text-lg font-bold">
                <span>Total:</span>
                <span>${((selectedMentor.hourly_rate * bookingData.duration_minutes) / 60).toFixed(2)}</span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowBooking(false);
                  setSelectedMentor(null);
                }}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
              >
                {loading ? 'Processing...' : 'Continue to Payment'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 to-indigo-900 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <button
          onClick={() => navigate('/learning')}
          className="flex items-center space-x-2 text-white/70 hover:text-white mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Learning Hub</span>
        </button>

        <div className="bg-white/10 backdrop-blur-md rounded-xl p-8">
          <h1 className="text-3xl font-bold text-white mb-6">Mentorship Marketplace</h1>

          {/* Tabs */}
          <div className="flex space-x-4 mb-6">
            {[
              { id: 'browse', label: 'Find Mentors' },
              { id: 'become', label: 'Become a Mentor' },
              { id: 'sessions', label: 'My Sessions' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-6 py-3 rounded-lg transition-all ${
                  activeTab === tab.id
                    ? 'bg-white/20 text-white'
                    : 'text-white/70 hover:bg-white/10'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Browse Tab */}
          {activeTab === 'browse' && (
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">Available Mentors</h2>
              {mentors.length === 0 ? (
                <div className="text-center py-12 text-white/70">
                  <User className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p>No mentors available yet</p>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-6">
                  {mentors.map((mentor) => (
                    <div
                      key={mentor.id}
                      className="bg-white/5 rounded-xl p-6 border border-white/10"
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                            <User className="h-6 w-6 text-white" />
                          </div>
                          <div>
                            <div className="flex flex-wrap gap-2 mb-2">
                              {mentor.expertise.map((skill, idx) => (
                                <span
                                  key={idx}
                                  className="px-2 py-1 bg-purple-500/20 text-purple-300 rounded text-xs font-semibold"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                            <div className="flex items-center space-x-2 text-sm text-white/70">
                              <Star className="h-4 w-4 text-yellow-400 fill-yellow-400" />
                              <span>{mentor.rating.toFixed(1)}</span>
                              <span>•</span>
                              <span>{mentor.total_sessions} sessions</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <p className="text-white/70 text-sm mb-4">{mentor.bio}</p>

                      <div className="space-y-2 mb-4">
                        <div className="flex items-center space-x-2 text-white/70 text-sm">
                          <DollarSign className="h-4 w-4" />
                          <span>${mentor.hourly_rate}/hour</span>
                        </div>
                        <div className="flex items-center space-x-2 text-white/70 text-sm">
                          <Clock className="h-4 w-4" />
                          <span>{mentor.availability}</span>
                        </div>
                      </div>

                      <button
                        onClick={() => handleBookSession(mentor)}
                        className="w-full bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg font-semibold"
                      >
                        Book Session
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Become Mentor Tab */}
          {activeTab === 'become' && (
            <div>
              {myMentorProfile ? (
                <div className="text-center py-12">
                  <User className="h-16 w-16 mx-auto mb-4 text-green-400" />
                  <h3 className="text-2xl font-bold text-white mb-2">You're Already a Mentor!</h3>
                  <p className="text-white/70 mb-4">Your profile is live in the marketplace</p>
                  <div className="bg-white/5 rounded-lg p-6 max-w-md mx-auto">
                    <div className="space-y-2 text-left">
                      <p className="text-white"><span className="font-semibold">Expertise:</span> {myMentorProfile.expertise.join(', ')}</p>
                      <p className="text-white"><span className="font-semibold">Rate:</span> ${myMentorProfile.hourly_rate}/hr</p>
                      <p className="text-white"><span className="font-semibold">Sessions:</span> {myMentorProfile.total_sessions}</p>
                    </div>
                  </div>
                </div>
              ) : (
                <form onSubmit={createMentorProfile} className="space-y-6 max-w-2xl mx-auto">
                  <div>
                    <label className="block text-white mb-2">Expertise (comma-separated)</label>
                    <input
                      type="text"
                      value={newMentorProfile.expertise}
                      onChange={(e) => setNewMentorProfile({ ...newMentorProfile, expertise: e.target.value })}
                      required
                      className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white"
                      placeholder="e.g., 3D Modeling, Animation, Game Design"
                    />
                  </div>

                  <div>
                    <label className="block text-white mb-2">Bio</label>
                    <textarea
                      value={newMentorProfile.bio}
                      onChange={(e) => setNewMentorProfile({ ...newMentorProfile, bio: e.target.value })}
                      required
                      className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white"
                      rows={4}
                      placeholder="Tell students about your experience and what you can teach them"
                    />
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-white mb-2">Hourly Rate (USD)</label>
                      <input
                        type="number"
                        value={newMentorProfile.hourly_rate}
                        onChange={(e) => setNewMentorProfile({ ...newMentorProfile, hourly_rate: parseFloat(e.target.value) })}
                        required
                        min="10"
                        step="5"
                        className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-white mb-2">Availability</label>
                      <input
                        type="text"
                        value={newMentorProfile.availability}
                        onChange={(e) => setNewMentorProfile({ ...newMentorProfile, availability: e.target.value })}
                        required
                        className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white"
                        placeholder="e.g., Weekdays 9am-5pm EST"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-semibold disabled:opacity-50 flex items-center justify-center space-x-2"
                  >
                    <Save className="h-5 w-5" />
                    <span>{loading ? 'Creating...' : 'Create Mentor Profile'}</span>
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Sessions Tab */}
          {activeTab === 'sessions' && (
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">My Sessions</h2>
              {mySessions.length === 0 ? (
                <div className="text-center py-12 text-white/70">
                  <Calendar className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p>No sessions booked yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {mySessions.map((session) => (
                    <div
                      key={session.id}
                      className="bg-white/5 rounded-xl p-6 border border-white/10"
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <div className="flex items-center space-x-2 mb-2">
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                              session.status === 'scheduled' ? 'bg-green-500/20 text-green-300' :
                              session.status === 'completed' ? 'bg-blue-500/20 text-blue-300' :
                              'bg-gray-500/20 text-gray-300'
                            }`}>
                              {session.status}
                            </span>
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                              session.mentor_id === user?.id ? 'bg-purple-500/20 text-purple-300' : 'bg-pink-500/20 text-pink-300'
                            }`}>
                              {session.mentor_id === user?.id ? 'As Mentor' : 'As Mentee'}
                            </span>
                          </div>
                          
                          <div className="flex items-center space-x-4 text-white/70 text-sm mt-2">
                            <div className="flex items-center space-x-1">
                              <Calendar className="h-4 w-4" />
                              <span>{new Date(session.scheduled_at).toLocaleString()}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <Clock className="h-4 w-4" />
                              <span>{session.duration_minutes} min</span>
                            </div>
                          </div>
                        </div>

                        {session.meeting_url && (
                          <a
                            href={session.meeting_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm flex items-center space-x-2"
                          >
                            <Video className="h-4 w-4" />
                            <span>Join</span>
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
