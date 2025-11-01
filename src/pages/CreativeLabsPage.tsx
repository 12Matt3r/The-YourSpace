import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { 
  Upload, Heart, Share2, Download, Search, Filter, 
  Palette, TrendingUp, Sparkles, Home, User, LogOut
} from 'lucide-react';

interface ContentItem {
  id: string;
  title: string;
  description: string;
  content_type: string;
  file_url: string;
  thumbnail_url: string;
  likes: number;
  views: number;
  created_at: string;
}

interface VibeTag {
  id: string;
  tag_name: string;
  tag_category: string;
  color: string;
  icon: string;
}

export function CreativeLabsPage() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('discover');
  const [content, setContent] = useState<ContentItem[]>([]);
  const [myContent, setMyContent] = useState<ContentItem[]>([]);
  const [vibeTags, setVibeTags] = useState<VibeTag[]>([]);
  const [selectedVibes, setSelectedVibes] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [uploading, setUploading] = useState(false);
  
  // Upload form state
  const [uploadForm, setUploadForm] = useState({
    title: '',
    description: '',
    content_type: 'image',
    file: null as File | null,
  });

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    loadContent();
    loadVibeTags();
    loadMyContent();
  }, [user, selectedVibes]);

  const loadContent = async () => {
    let query = supabase
      .from('content_items')
      .select('*')
      .eq('visibility', 'public')
      .order('created_at', { ascending: false })
      .limit(20);

    const { data } = await query;
    if (data) setContent(data);
  };

  const loadVibeTags = async () => {
    const { data } = await supabase
      .from('vibe_tags')
      .select('*')
      .order('tag_category, tag_name');
    if (data) setVibeTags(data);
  };

  const loadMyContent = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('content_items')
      .select('*')
      .eq('creator_id', user.id)
      .order('created_at', { ascending: false });
    if (data) setMyContent(data);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadForm.file || !user) return;

    setUploading(true);
    try {
      const fileExt = uploadForm.file.name.split('.').pop();
      const fileName = `${Date.now()}.${fileExt}`;
      const filePath = `${user.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('content-files')
        .upload(filePath, uploadForm.file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('content-files')
        .getPublicUrl(filePath);

      const { error: insertError } = await supabase
        .from('content_items')
        .insert({
          creator_id: user.id,
          title: uploadForm.title,
          description: uploadForm.description,
          content_type: uploadForm.content_type,
          file_url: publicUrl,
          thumbnail_url: publicUrl,
        });

      if (insertError) throw insertError;

      setUploadForm({ title: '', description: '', content_type: 'image', file: null });
      loadContent();
      loadMyContent();
      alert('Content uploaded successfully!');
    } catch (error: any) {
      alert('Upload failed: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleLike = async (contentId: string) => {
    if (!user) return;
    const { error } = await supabase
      .from('content_interactions')
      .insert({
        content_id: contentId,
        user_id: user.id,
        interaction_type: 'like',
      });

    if (!error) loadContent();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900">
      {/* Header */}
      <header className="bg-black/30 backdrop-blur-md border-b border-white/10 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-6">
              <button onClick={() => navigate('/')} className="flex items-center space-x-2">
                <Sparkles className="h-6 w-6 text-purple-400" />
                <span className="text-xl font-bold text-white">YourSpace</span>
              </button>
              <nav className="flex space-x-4">
                <button
                  onClick={() => navigate('/creative-labs')}
                  className="text-white font-medium"
                >
                  Creative Labs
                </button>
                <button
                  onClick={() => navigate('/learning')}
                  className="text-purple-300 hover:text-white"
                >
                  Learning Hub
                </button>
              </nav>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/profile')}
                className="text-white hover:text-purple-300"
              >
                <User className="h-5 w-5" />
              </button>
              <button
                onClick={() => signOut()}
                className="text-white hover:text-purple-300"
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
            { id: 'discover', label: 'Discover', icon: TrendingUp },
            { id: 'upload', label: 'Upload', icon: Upload },
            { id: 'my-content', label: 'My Content', icon: Palette },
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

        {/* Content based on active tab */}
        {activeTab === 'discover' && (
          <div>
            {/* Vibe Filter */}
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 mb-6">
              <h3 className="text-white font-semibold mb-4">Filter by Vibe</h3>
              <div className="flex flex-wrap gap-2">
                {vibeTags.map((tag) => (
                  <button
                    key={tag.id}
                    onClick={() => {
                      setSelectedVibes((prev) =>
                        prev.includes(tag.tag_name)
                          ? prev.filter((t) => t !== tag.tag_name)
                          : [...prev, tag.tag_name]
                      );
                    }}
                    className={`px-4 py-2 rounded-full text-sm transition-all ${
                      selectedVibes.includes(tag.tag_name)
                        ? 'bg-purple-600 text-white'
                        : 'bg-white/20 text-white hover:bg-white/30'
                    }`}
                    style={{
                      borderColor: tag.color,
                      borderWidth: selectedVibes.includes(tag.tag_name) ? '2px' : '0',
                    }}
                  >
                    {tag.tag_name}
                  </button>
                ))}
              </div>
            </div>

            {/* Content Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {content.map((item) => (
                <div
                  key={item.id}
                  className="bg-white/10 backdrop-blur-md rounded-xl overflow-hidden hover:bg-white/15 transition-all"
                >
                  <div className="aspect-video bg-black/20 relative">
                    {item.content_type === 'image' && item.file_url && (
                      <img
                        src={item.file_url}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    )}
                    {item.content_type === 'video' && (
                      <video src={item.file_url} className="w-full h-full object-cover" />
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="text-white font-semibold mb-2">{item.title}</h3>
                    <p className="text-white/70 text-sm mb-4 line-clamp-2">{item.description}</p>
                    <div className="flex items-center justify-between">
                      <button
                        onClick={() => handleLike(item.id)}
                        className="flex items-center space-x-1 text-white/70 hover:text-pink-400"
                      >
                        <Heart className="h-4 w-4" />
                        <span className="text-sm">{item.likes}</span>
                      </button>
                      <div className="flex items-center space-x-2">
                        <button className="text-white/70 hover:text-white">
                          <Share2 className="h-4 w-4" />
                        </button>
                        <button className="text-white/70 hover:text-white">
                          <Download className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'upload' && (
          <div className="max-w-2xl mx-auto">
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-8">
              <h2 className="text-2xl font-bold text-white mb-6">Upload Content</h2>
              <form onSubmit={handleUpload} className="space-y-6">
                <div>
                  <label className="block text-white mb-2">Title</label>
                  <input
                    type="text"
                    value={uploadForm.title}
                    onChange={(e) => setUploadForm({ ...uploadForm, title: e.target.value })}
                    required
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white"
                    placeholder="Enter title"
                  />
                </div>

                <div>
                  <label className="block text-white mb-2">Description</label>
                  <textarea
                    value={uploadForm.description}
                    onChange={(e) => setUploadForm({ ...uploadForm, description: e.target.value })}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white"
                    rows={4}
                    placeholder="Describe your creation"
                  />
                </div>

                <div>
                  <label className="block text-white mb-2">Content Type</label>
                  <select
                    value={uploadForm.content_type}
                    onChange={(e) => setUploadForm({ ...uploadForm, content_type: e.target.value })}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white"
                  >
                    <option value="image">Image</option>
                    <option value="video">Video</option>
                    <option value="audio">Audio</option>
                    <option value="document">Document</option>
                  </select>
                </div>

                <div>
                  <label className="block text-white mb-2">File</label>
                  <input
                    type="file"
                    onChange={(e) => setUploadForm({ ...uploadForm, file: e.target.files?.[0] || null })}
                    required
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={uploading}
                  className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-6 py-3 rounded-lg font-semibold disabled:opacity-50"
                >
                  {uploading ? 'Uploading...' : 'Upload Content'}
                </button>
              </form>
            </div>
          </div>
        )}

        {activeTab === 'my-content' && (
          <div>
            <h2 className="text-2xl font-bold text-white mb-6">My Content</h2>
            {myContent.length === 0 ? (
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-12 text-center">
                <Upload className="h-16 w-16 text-white/50 mx-auto mb-4" />
                <p className="text-white/70 mb-4">You haven't uploaded any content yet</p>
                <button
                  onClick={() => setActiveTab('upload')}
                  className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-6 py-3 rounded-lg font-semibold"
                >
                  Upload Your First Creation
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {myContent.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white/10 backdrop-blur-md rounded-xl overflow-hidden hover:bg-white/15 transition-all"
                  >
                    <div className="aspect-video bg-black/20 relative">
                      {item.content_type === 'image' && item.file_url && (
                        <img
                          src={item.file_url}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      )}
                      {item.content_type === 'video' && (
                        <video src={item.file_url} className="w-full h-full object-cover" controls />
                      )}
                      {item.content_type === 'audio' && (
                        <div className="flex items-center justify-center h-full">
                          <audio src={item.file_url} controls className="w-full px-4" />
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-white font-semibold">{item.title}</h3>
                        <span className={`px-2 py-1 rounded text-xs font-semibold ${
                          item.content_type === 'image' ? 'bg-blue-500/20 text-blue-300' :
                          item.content_type === 'video' ? 'bg-purple-500/20 text-purple-300' :
                          item.content_type === 'audio' ? 'bg-pink-500/20 text-pink-300' :
                          'bg-green-500/20 text-green-300'
                        }`}>
                          {item.content_type}
                        </span>
                      </div>
                      <p className="text-white/70 text-sm mb-4 line-clamp-2">{item.description}</p>
                      <div className="flex items-center justify-between text-white/70 text-sm">
                        <div className="flex items-center space-x-3">
                          <div className="flex items-center space-x-1">
                            <Heart className="h-4 w-4" />
                            <span>{item.likes}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <TrendingUp className="h-4 w-4" />
                            <span>{item.views}</span>
                          </div>
                        </div>
                        <span className="text-xs">
                          {new Date(item.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
