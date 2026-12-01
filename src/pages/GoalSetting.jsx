import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { Check, Pencil, X, ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function GoalSetting({ session }) {
  const navigate = useNavigate();
  const [goalId, setGoalId] = useState(null);
  const [content, setContent] = useState('');
  const [initialContent, setInitialContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  
  // Keep legacy data format intact just in case
  const [legacySlides, setLegacySlides] = useState([{ url: null, text: '' }]);

  useEffect(() => {
    fetchGoal();
  }, []);

  const fetchGoal = async () => {
    try {
      const { data, error } = await supabase
        .from('goals')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
        
      if (error && error.code !== 'PGRST116') throw error;
      
      if (data) {
        setGoalId(data.id);
        
        // Parse legacy slides
        let parsedSlides = [{ url: null, text: '' }];
        if (data.bg_image_url) {
          try {
            const parsed = JSON.parse(data.bg_image_url);
            if (Array.isArray(parsed)) {
              parsedSlides = parsed;
              setLegacySlides(parsed);
            }
          } catch (e) {
            console.error('Error parsing legacy slides', e);
          }
        }
        
        // Prefer goal_text, fallback to combining text from all legacy slides
        let loadedText = data.goal_text;
        if (!loadedText && Array.isArray(parsedSlides)) {
          loadedText = parsedSlides.map(s => s.text).filter(Boolean).join('\n\n');
        }
        
        setContent(loadedText || '');
        setInitialContent(loadedText || '');
      }
    } catch (error) {
      console.error('Error fetching goal:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleInput = (e) => {
    setContent(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${e.target.scrollHeight}px`;
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    if (!content.trim() || saving) return;
    
    setSaving(true);
    
    try {
      // Sync legacy slides format to prevent breaking old data
      const newSlides = [...legacySlides];
      if (!newSlides[0]) newSlides[0] = { url: null, text: '' };
      newSlides[0].text = content;
      
      const payload = {
        user_id: session.user.id,
        goal_text: content,
        bg_image_url: JSON.stringify(newSlides)
      };

      if (goalId) {
        const { error } = await supabase.from('goals').update(payload).eq('id', goalId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from('goals').insert([payload]).select().single();
        if (error) throw error;
        if (data) setGoalId(data.id);
      }

      setInitialContent(content);
      setIsEditing(false);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 2000);
      
    } catch (error) {
      console.error('Error saving goal:', error.message);
      alert('Failed to save goal.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-4 text-center text-slate-500">Loading...</div>;
  }

  if (showSuccess) {
    return (
      <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-slate-50/90 backdrop-blur-sm animate-in fade-in duration-300">
        <div className="bg-white p-8 rounded-3xl shadow-xl flex flex-col items-center gap-4 transform animate-in zoom-in-50 duration-500 border border-blue-100">
          <div className="w-20 h-20 bg-blue-100 text-blue-500 rounded-full flex items-center justify-center shadow-inner">
            <Check size={40} strokeWidth={3} />
          </div>
          <h3 className="text-2xl font-bold text-slate-800">Success!</h3>
          <p className="text-slate-500 font-medium">Goal saved successfully</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`pb-8 pt-2 relative ${isEditing ? 'h-full flex flex-col' : ''}`}>
      <div className="flex items-center space-x-2 mb-4 shrink-0">
        <button 
          onClick={() => {
            if (isEditing && content !== initialContent) {
              if (!window.confirm('You have unsaved changes. Are you sure you want to leave?')) return;
            }
            navigate('/');
          }} 
          className="p-2 -ml-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
        >
          <ChevronLeft size={24} strokeWidth={2.5} />
        </button>
        <h2 className="text-2xl font-extrabold text-slate-900">Your Goal</h2>
      </div>

      {isEditing ? (
        <form onSubmit={handleSave} className="flex flex-col h-full space-y-5 animate-in fade-in duration-300">
          <div className="steps-writing-field bg-white border border-slate-200 rounded-3xl p-5 shadow-sm flex-1 flex flex-col overflow-y-auto no-scrollbar">
            <textarea
              ref={(el) => {
                if (el && content === initialContent) {
                  el.style.height = 'auto';
                  el.style.height = `${el.scrollHeight}px`;
                }
              }}
              value={content}
              onChange={handleInput}
              placeholder="I am so happy and grateful now that..."
              className="w-full bg-transparent text-slate-800 text-[16px] placeholder:text-slate-300 outline-none flex-1 resize-none leading-relaxed overflow-hidden"
              required
              autoFocus
            />
          </div>

          <div className="flex gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setContent(initialContent);
                setIsEditing(false);
              }}
              className="p-4 rounded-2xl bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors shrink-0 flex items-center justify-center"
            >
              <X size={24} />
            </button>
            <button
              type="submit"
              disabled={saving || !content.trim() || content === initialContent}
              className="flex-1 bg-blue-600 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-blue-700 transition-colors shadow-lg shadow-blue-200 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Goal'} 
              {!saving && <Check size={20} strokeWidth={3} />}
            </button>
          </div>
        </form>
      ) : (
        <div className="animate-in fade-in duration-300">
          <div className="py-4 px-2">
            {content ? (
              <div className="text-slate-700 leading-relaxed font-medium text-[15px]">
                {content.split('\n').map((line, i) => {
                  if (!line.trim()) return <div key={i} className="h-3" />;
                  
                  const match = line.match(/^([-\*•]|\d+\.)\s+(.*)/);
                  if (match) {
                    return (
                      <div key={i} className="flex items-start gap-1.5 mb-1.5">
                        <span className="shrink-0">{match[1]}</span>
                        <span className="flex-1">{match[2]}</span>
                      </div>
                    );
                  }
                  
                  return <div key={i} className="mb-1.5 whitespace-pre-wrap">{line}</div>;
                })}
              </div>
            ) : (
              <div className="text-slate-400 italic text-center mt-10">
                No goals set yet. Click edit to add your goals!
              </div>
            )}
          </div>
          
          <div className="pt-8 pb-4">
            <button
              onClick={() => setIsEditing(true)}
              className="w-full py-3.5 bg-slate-100 text-slate-600 font-bold rounded-2xl flex items-center justify-center gap-2 hover:bg-slate-200 transition-colors"
            >
              <Pencil size={18} /> Edit Goals
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
