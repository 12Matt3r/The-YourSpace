import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Plus, Trash2, ArrowLeft, Save } from 'lucide-react';

interface Lesson {
  id?: string;
  title: string;
  description: string;
  lesson_type: string;
  content: any;
  order_index: number;
  duration_minutes: number;
}

export function CourseBuilderPage() {
  const { id } = useParams<{ id?: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  
  const [courseData, setCourseData] = useState({
    title: '',
    description: '',
    difficulty: 'beginner',
    category: 'art',
    duration_minutes: 60,
    price: 0,
    is_published: false,
  });

  const [lessons, setLessons] = useState<Lesson[]>([]);

  useEffect(() => {
    if (id) {
      loadCourse();
    }
  }, [id]);

  const loadCourse = async () => {
    const { data: courseData } = await supabase
      .from('courses')
      .select('*')
      .eq('id', id)
      .single();
    if (courseData) setCourseData(courseData);

    const { data: lessonsData } = await supabase
      .from('lessons')
      .select('*')
      .eq('course_id', id)
      .order('order_index');
    if (lessonsData) setLessons(lessonsData);
  };

  const addLesson = () => {
    setLessons([
      ...lessons,
      {
        title: '',
        description: '',
        lesson_type: 'text',
        content: {},
        order_index: lessons.length,
        duration_minutes: 10,
      },
    ]);
  };

  const updateLesson = (index: number, field: string, value: any) => {
    const updated = [...lessons];
    updated[index] = { ...updated[index], [field]: value };
    setLessons(updated);
  };

  const removeLesson = (index: number) => {
    setLessons(lessons.filter((_, i) => i !== index));
  };

  const saveCourse = async () => {
    if (!user) return;
    setSaving(true);

    try {
      let courseId = id;

      if (courseId) {
        // Update existing course
        await supabase
          .from('courses')
          .update(courseData)
          .eq('id', courseId);
      } else {
        // Create new course
        const { data, error } = await supabase
          .from('courses')
          .insert({ ...courseData, creator_id: user.id })
          .select()
          .single();

        if (error) throw error;
        courseId = data.id;
      }

      // Save lessons
      for (const lesson of lessons) {
        if (lesson.id) {
          await supabase
            .from('lessons')
            .update(lesson)
            .eq('id', lesson.id);
        } else {
          await supabase
            .from('lessons')
            .insert({ ...lesson, course_id: courseId });
        }
      }

      alert('Course saved successfully!');
      navigate('/learning');
    } catch (error: any) {
      alert('Error saving course: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 to-indigo-900 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <button
          onClick={() => navigate('/learning')}
          className="flex items-center space-x-2 text-white/70 hover:text-white mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Learning Hub</span>
        </button>

        <div className="bg-white/10 backdrop-blur-md rounded-xl p-8">
          <h1 className="text-3xl font-bold text-white mb-6">
            {id ? 'Edit Course' : 'Create New Course'}
          </h1>

          {/* Course Details */}
          <div className="space-y-6 mb-8">
            <div>
              <label className="block text-white mb-2">Course Title</label>
              <input
                type="text"
                value={courseData.title}
                onChange={(e) => setCourseData({ ...courseData, title: e.target.value })}
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white"
                placeholder="e.g., Introduction to Digital Art"
              />
            </div>

            <div>
              <label className="block text-white mb-2">Description</label>
              <textarea
                value={courseData.description}
                onChange={(e) => setCourseData({ ...courseData, description: e.target.value })}
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white"
                rows={4}
                placeholder="Describe what students will learn"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-white mb-2">Difficulty</label>
                <select
                  value={courseData.difficulty}
                  onChange={(e) => setCourseData({ ...courseData, difficulty: e.target.value })}
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>

              <div>
                <label className="block text-white mb-2">Category</label>
                <select
                  value={courseData.category}
                  onChange={(e) => setCourseData({ ...courseData, category: e.target.value })}
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white"
                >
                  <option value="art">Art & Design</option>
                  <option value="music">Music & Audio</option>
                  <option value="code">Code & Tech</option>
                  <option value="design">Design</option>
                  <option value="writing">Writing</option>
                  <option value="game-dev">Game Development</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-white mb-2">Price (USD)</label>
              <input
                type="number"
                value={courseData.price}
                onChange={(e) => setCourseData({ ...courseData, price: parseFloat(e.target.value) })}
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white"
                min="0"
                step="0.01"
              />
            </div>

            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="published"
                checked={courseData.is_published}
                onChange={(e) => setCourseData({ ...courseData, is_published: e.target.checked })}
                className="w-4 h-4"
              />
              <label htmlFor="published" className="text-white">
                Publish course (make visible to students)
              </label>
            </div>
          </div>

          {/* Lessons */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-white">Lessons</h2>
              <button
                onClick={addLesson}
                className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg"
              >
                <Plus className="h-4 w-4" />
                <span>Add Lesson</span>
              </button>
            </div>

            <div className="space-y-4">
              {lessons.map((lesson, index) => (
                <div key={index} className="bg-white/5 rounded-lg p-4 border border-white/10">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-white font-semibold">Lesson {index + 1}</span>
                    <button
                      onClick={() => removeLesson(index)}
                      className="text-red-400 hover:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="space-y-3">
                    <input
                      type="text"
                      value={lesson.title}
                      onChange={(e) => updateLesson(index, 'title', e.target.value)}
                      className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded text-white text-sm"
                      placeholder="Lesson title"
                    />

                    <textarea
                      value={lesson.description}
                      onChange={(e) => updateLesson(index, 'description', e.target.value)}
                      className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded text-white text-sm"
                      rows={2}
                      placeholder="Lesson description"
                    />

                    <div className="grid grid-cols-2 gap-3">
                      <select
                        value={lesson.lesson_type}
                        onChange={(e) => updateLesson(index, 'lesson_type', e.target.value)}
                        className="px-3 py-2 bg-white/10 border border-white/20 rounded text-white text-sm"
                      >
                        <option value="video">Video</option>
                        <option value="text">Text</option>
                        <option value="code">Code</option>
                        <option value="quiz">Quiz</option>
                      </select>

                      <input
                        type="number"
                        value={lesson.duration_minutes}
                        onChange={(e) => updateLesson(index, 'duration_minutes', parseInt(e.target.value))}
                        className="px-3 py-2 bg-white/10 border border-white/20 rounded text-white text-sm"
                        placeholder="Duration (min)"
                        min="1"
                      />
                    </div>
                  </div>
                </div>
              ))}

              {lessons.length === 0 && (
                <div className="text-center py-8 text-white/50">
                  No lessons yet. Click "Add Lesson" to get started.
                </div>
              )}
            </div>
          </div>

          {/* Save Button */}
          <button
            onClick={saveCourse}
            disabled={saving || !courseData.title}
            className="w-full bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
          >
            <Save className="h-5 w-5" />
            <span>{saving ? 'Saving...' : 'Save Course'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
