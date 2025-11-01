import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { ArrowLeft, Calendar, Clock, Users, Video, Plus, Trash2, Save } from 'lucide-react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';
import CheckoutForm from '@/components/CheckoutForm';

const stripePromise = loadStripe('pk_test_51QRjwRBiIgdG1u1D7Z5rQQNJo9wF0PEo6ZYxqJhR9KWjZw3qPHPz8TG8vKXnY4eqNbJLQKjNfVHhJmLpQrStTnRt00wYxKjNfV');

interface Workshop {
  id: string;
  title: string;
  description: string;
  workshop_type: string;
  scheduled_at: string;
  duration_minutes: number;
  max_attendees: number;
  price: number;
  video_url: string;
  attendee_count: number;
}

export function WorkshopPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'browse' | 'create' | 'manage'>('browse');
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [myWorkshops, setMyWorkshops] = useState<Workshop[]>([]);
  const [loading, setLoading] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [clientSecret, setClientSecret] = useState<string>('');
  const [selectedWorkshop, setSelectedWorkshop] = useState<Workshop | null>(null);

  const [newWorkshop, setNewWorkshop] = useState({
    title: '',
    description: '',
    workshop_type: 'live-teaching',
    scheduled_at: '',
    duration_minutes: 60,
    max_attendees: 20,
    price: 0,
    video_url: '',
  });

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    loadWorkshops();
    loadMyWorkshops();
  }, [user]);

  const loadWorkshops = async () => {
    const { data } = await supabase
      .from('workshops')
      .select('*')
      .gte('scheduled_at', new Date().toISOString())
      .order('scheduled_at', { ascending: true });
    if (data) setWorkshops(data);
  };

  const loadMyWorkshops = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('workshops')
      .select('*')
      .eq('creator_id', user.id)
      .order('scheduled_at', { ascending: false});
    if (data) setMyWorkshops(data);
  };

  const createWorkshop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    setLoading(true);
    try {
      const { error } = await supabase
        .from('workshops')
        .insert({
          ...newWorkshop,
          creator_id: user.id,
        });

      if (error) throw error;

      alert('Workshop created successfully!');
      setNewWorkshop({
        title: '',
        description: '',
        workshop_type: 'live-teaching',
        scheduled_at: '',
        duration_minutes: 60,
        max_attendees: 20,
        price: 0,
        video_url: '',
      });
      loadWorkshops();
      loadMyWorkshops();
      setActiveTab('manage');
    } catch (error: any) {
      alert('Error creating workshop: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const deleteWorkshop = async (id: string) => {
    if (!confirm('Are you sure you want to delete this workshop?')) return;

    const { error } = await supabase
      .from('workshops')
      .delete()
      .eq('id', id);

    if (!error) {
      loadWorkshops();
      loadMyWorkshops();
      alert('Workshop deleted');
    }
  };

  const registerForWorkshop = async (workshop: Workshop) => {
    if (!user) {
      navigate('/auth');
      return;
    }

    // Free workshop - register directly
    if (workshop.price === 0) {
      const { error } = await supabase
        .from('workshop_attendees')
        .insert({
          workshop_id: workshop.id,
          user_id: user.id,
        });

      if (!error) {
        alert('Successfully registered for workshop!');
        loadWorkshops();
        // Award XP
        await supabase.rpc('award_xp', {
          user_uuid: user.id,
          xp_amount: 15,
        });
      } else if (error.code === '23505') {
        alert('You are already registered for this workshop');
      }
      return;
    }

    // Paid workshop - initiate payment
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
          courseId: workshop.id, // Using courseId parameter for both
          amount: workshop.price,
          currency: 'usd',
        }),
      });

      const result = await response.json();
      if (result.data?.clientSecret) {
        setClientSecret(result.data.clientSecret);
        setSelectedWorkshop(workshop);
        setShowPayment(true);
      }
    } catch (error) {
      console.error('Payment error:', error);
      alert('Failed to initiate payment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const completeWorkshopRegistration = async () => {
    if (!user || !selectedWorkshop) return;
    
    const { error } = await supabase
      .from('workshop_attendees')
      .insert({
        workshop_id: selectedWorkshop.id,
        user_id: user.id,
      });

    if (!error) {
      setShowPayment(false);
      setSelectedWorkshop(null);
      alert('Successfully registered for workshop!');
      loadWorkshops();
      // Award XP
      await supabase.rpc('award_xp', {
        user_uuid: user.id,
        xp_amount: 15,
      });
    }
  };

  // Show payment modal
  if (showPayment && clientSecret && selectedWorkshop) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl p-8 max-w-md w-full">
          <Elements stripe={stripePromise} options={{ clientSecret }}>
            <CheckoutForm
              onSuccess={completeWorkshopRegistration}
              onCancel={() => {
                setShowPayment(false);
                setSelectedWorkshop(null);
              }}
              itemName={selectedWorkshop.title}
            />
          </Elements>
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
          <h1 className="text-3xl font-bold text-white mb-6">Workshop Management</h1>

          {/* Tabs */}
          <div className="flex space-x-4 mb-6">
            {[
              { id: 'browse', label: 'Browse Workshops' },
              { id: 'create', label: 'Create Workshop' },
              { id: 'manage', label: 'My Workshops' },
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
              <h2 className="text-2xl font-bold text-white mb-4">Upcoming Workshops</h2>
              {workshops.length === 0 ? (
                <div className="text-center py-12 text-white/70">
                  <Video className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p>No upcoming workshops</p>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-6">
                  {workshops.map((workshop) => (
                    <div
                      key={workshop.id}
                      className="bg-white/5 rounded-xl p-6 border border-white/10"
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <h3 className="text-white font-semibold mb-2">{workshop.title}</h3>
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            workshop.workshop_type === 'live-teaching' ? 'bg-blue-500/20 text-blue-300' :
                            workshop.workshop_type === 'qa-session' ? 'bg-purple-500/20 text-purple-300' :
                            'bg-green-500/20 text-green-300'
                          }`}>
                            {workshop.workshop_type}
                          </span>
                        </div>
                      </div>

                      <p className="text-white/70 text-sm mb-4 line-clamp-2">{workshop.description}</p>

                      <div className="space-y-2 mb-4">
                        <div className="flex items-center space-x-2 text-white/70 text-sm">
                          <Calendar className="h-4 w-4" />
                          <span>{new Date(workshop.scheduled_at).toLocaleDateString()}</span>
                          <span>{new Date(workshop.scheduled_at).toLocaleTimeString()}</span>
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
                          onClick={() => registerForWorkshop(workshop)}
                          disabled={workshop.attendee_count >= workshop.max_attendees || loading}
                          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {workshop.attendee_count >= workshop.max_attendees ? 'Full' : 
                           loading ? 'Processing...' : 'Register'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Create Tab */}
          {activeTab === 'create' && (
            <form onSubmit={createWorkshop} className="space-y-6">
              <div>
                <label className="block text-white mb-2">Workshop Title</label>
                <input
                  type="text"
                  value={newWorkshop.title}
                  onChange={(e) => setNewWorkshop({ ...newWorkshop, title: e.target.value })}
                  required
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white"
                  placeholder="e.g., Introduction to 3D Modeling"
                />
              </div>

              <div>
                <label className="block text-white mb-2">Description</label>
                <textarea
                  value={newWorkshop.description}
                  onChange={(e) => setNewWorkshop({ ...newWorkshop, description: e.target.value })}
                  required
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white"
                  rows={4}
                  placeholder="Describe what participants will learn"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-white mb-2">Workshop Type</label>
                  <select
                    value={newWorkshop.workshop_type}
                    onChange={(e) => setNewWorkshop({ ...newWorkshop, workshop_type: e.target.value })}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white"
                  >
                    <option value="live-teaching">Live Teaching</option>
                    <option value="qa-session">Q&A Session</option>
                    <option value="collaborative">Collaborative</option>
                  </select>
                </div>

                <div>
                  <label className="block text-white mb-2">Duration (minutes)</label>
                  <input
                    type="number"
                    value={newWorkshop.duration_minutes}
                    onChange={(e) => setNewWorkshop({ ...newWorkshop, duration_minutes: parseInt(e.target.value) })}
                    required
                    min="15"
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-white mb-2">Scheduled Date & Time</label>
                  <input
                    type="datetime-local"
                    value={newWorkshop.scheduled_at}
                    onChange={(e) => setNewWorkshop({ ...newWorkshop, scheduled_at: e.target.value })}
                    required
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white"
                  />
                </div>

                <div>
                  <label className="block text-white mb-2">Max Attendees</label>
                  <input
                    type="number"
                    value={newWorkshop.max_attendees}
                    onChange={(e) => setNewWorkshop({ ...newWorkshop, max_attendees: parseInt(e.target.value) })}
                    required
                    min="1"
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-white mb-2">Price (USD)</label>
                  <input
                    type="number"
                    value={newWorkshop.price}
                    onChange={(e) => setNewWorkshop({ ...newWorkshop, price: parseFloat(e.target.value) })}
                    required
                    min="0"
                    step="0.01"
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white"
                  />
                </div>

                <div>
                  <label className="block text-white mb-2">Video/Meeting URL (optional)</label>
                  <input
                    type="url"
                    value={newWorkshop.video_url}
                    onChange={(e) => setNewWorkshop({ ...newWorkshop, video_url: e.target.value })}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white"
                    placeholder="https://zoom.us/j/..."
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-semibold disabled:opacity-50 flex items-center justify-center space-x-2"
              >
                <Save className="h-5 w-5" />
                <span>{loading ? 'Creating...' : 'Create Workshop'}</span>
              </button>
            </form>
          )}

          {/* Manage Tab */}
          {activeTab === 'manage' && (
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">My Workshops</h2>
              {myWorkshops.length === 0 ? (
                <div className="text-center py-12 text-white/70">
                  <Video className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p>You haven't created any workshops yet</p>
                  <button
                    onClick={() => setActiveTab('create')}
                    className="mt-4 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg inline-flex items-center space-x-2"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Create Your First Workshop</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {myWorkshops.map((workshop) => (
                    <div
                      key={workshop.id}
                      className="bg-white/5 rounded-xl p-6 border border-white/10"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="text-white font-semibold mb-2">{workshop.title}</h3>
                          <p className="text-white/70 text-sm mb-3">{workshop.description}</p>
                          
                          <div className="flex flex-wrap gap-4 text-sm text-white/70">
                            <div className="flex items-center space-x-1">
                              <Calendar className="h-4 w-4" />
                              <span>{new Date(workshop.scheduled_at).toLocaleString()}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <Clock className="h-4 w-4" />
                              <span>{workshop.duration_minutes} min</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <Users className="h-4 w-4" />
                              <span>{workshop.attendee_count} / {workshop.max_attendees}</span>
                            </div>
                            <span className="font-semibold">
                              {workshop.price === 0 ? 'Free' : `$${workshop.price}`}
                            </span>
                          </div>
                        </div>

                        <button
                          onClick={() => deleteWorkshop(workshop.id)}
                          className="text-red-400 hover:text-red-300 p-2"
                        >
                          <Trash2 className="h-5 w-5" />
                        </button>
                      </div>

                      {workshop.video_url && (
                        <div className="mt-4">
                          <a
                            href={workshop.video_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-400 hover:text-blue-300 text-sm flex items-center space-x-1"
                          >
                            <Video className="h-4 w-4" />
                            <span>Join Meeting</span>
                          </a>
                        </div>
                      )}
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
