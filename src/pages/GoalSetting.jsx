import { useState, useEffect, useRef } from 'react';
import { fetchLatestGoal, readGoal } from '../lib/goals';
import { supabase } from '../lib/supabase';
import { Check, X, ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function GoalSetting({ session }) {
  const navigate = useNavigate();
  const [goalId, setGoalId] = useState(null);
  const [content, setContent] = useState('');
  const [initialContent, setInitialContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const dialog = useRef(null);

  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal();
  }, []);
  
  // Keep legacy data format intact just in case
  const [legacySlides, setLegacySlides] = useState([{ url: null, text: '' }]);

  useEffect(() => {
    fetchGoal();
  }, []);

  const fetchGoal = async () => {
    try {
      const { data, error } = await fetchLatestGoal(session.user.id);
      if (error && error.code !== 'PGRST116') throw error;

      if (data) {
        const { text: loadedText, slides } = readGoal(data);
        setGoalId(data.id);
        setLegacySlides(slides);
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
      navigate('/');
      
    } catch (error) {
      console.error('Error saving goal:', error.message);
      alert('Failed to save goal.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog ref={dialog} className="steps-goal-dialog" aria-labelledby="quick-goal-heading" onCancel={(event) => {
      event.preventDefault();
      if (!saving && (content === initialContent || window.confirm('Discard unsaved changes?'))) navigate('/');
    }}>
    <div className="steps-editor">
      <div className="flex items-center space-x-2 shrink-0">
        <button 
          onClick={() => {
            if (content !== initialContent) {
              if (!window.confirm('You have unsaved changes. Are you sure you want to leave?')) return;
            }
            navigate('/');
          }} 
          className="p-2 -ml-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
        >
          <ChevronLeft size={24} strokeWidth={2.5} />
        </button>
        <h2 id="quick-goal-heading" className="text-2xl font-normal text-slate-900">Your Goal</h2>
      </div>

      {loading ? <p role="status">Loading goal…</p> : (
        <form onSubmit={handleSave} className="steps-writing-panel">
          <div className="steps-writing-field">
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
              aria-label="Your goal"
              required
              autoFocus
            />
          </div>

          <div className="steps-writing-footer">
            <button
              type="button"
              aria-label="Cancel editing"
              onClick={() => {
                setContent(initialContent);
                navigate('/');
              }}
              className="p-4 rounded-2xl bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors shrink-0 flex items-center justify-center"
            >
              <X size={24} />
            </button>
            <button
              type="submit"
              aria-label={saving ? "Saving goal" : "Save goal"}
              title="Save goal"
              disabled={saving || !content.trim() || content === initialContent}
              className="steps-writing-submit"
            >
              <Check size={20} aria-hidden="true" />
            </button>
          </div>
        </form>
      )}
    </div>
    </dialog>
  );
}
