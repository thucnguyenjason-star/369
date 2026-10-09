import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { ChevronLeft, Check, ArrowDown, Pencil, Sun, Sunset, Moon } from 'lucide-react';

export default function EntryForm({ session }) {
  const { period } = useParams();
  const navigate = useNavigate();
  
  const [goal, setGoal] = useState(null);
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const targets = { morning: 3, afternoon: 6, evening: 9 };
  const target = targets[period] || 3;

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
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      
      let loadedText = '';
      if (data) {
        loadedText = data.goal_text;
        if (!loadedText && data.bg_image_url) {
          try {
            const parsed = JSON.parse(data.bg_image_url);
            if (Array.isArray(parsed)) {
              loadedText = parsed.map(s => s.text).filter(Boolean).join('\n\n');
            }
          } catch (e) {}
        }
      }
      
      setGoal(loadedText || '');
      setEntries(Array(target).fill(''));
    } catch (error) {
      console.error('Error fetching goal:', error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const isUnsaved = entries.some(e => e !== '') && !showSuccess;
    if (!isUnsaved) return;

    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };

    const handleLinkClick = (e) => {
      const link = e.target.closest('a');
      if (link && link.href) {
        if (!window.confirm("You have unsaved changes. Are you sure you want to leave?")) {
          e.preventDefault();
        }
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('click', handleLinkClick, { capture: true });

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('click', handleLinkClick, { capture: true });
    };
  }, [entries, showSuccess]);

  const handleEntryChange = (index, event) => {
    const newEntries = [...entries];
    newEntries[index] = event.target.value;
    setEntries(newEntries);

    event.target.style.height = 'auto';
    event.target.style.height = event.target.scrollHeight + 'px';
  };

  const handleImport = (index) => {
    const newEntries = [...entries];
    if (index === 0) {
      newEntries[index] = goal;
    } else {
      newEntries[index] = newEntries[index - 1];
    }
    setEntries(newEntries);
    
    setTimeout(() => {
      const el = document.getElementById('entry-' + index);
      if (el) {
        el.style.height = 'auto';
        el.style.height = el.scrollHeight + 'px';
        el.focus();
      }
    }, 0);
  };

  const handleSave = async () => {
    const completedCount = entries.filter((e) => e.trim().length > 0).length;
    if (completedCount < target) {
      alert("Please write your goal " + target + " times before saving.");
      return;
    }

    setSaving(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      
      const { error } = await supabase.from('entries').upsert({
        user_id: session.user.id,
        date: today,
        period: period,
        count: target,
      }, { onConflict: 'user_id,date,period' });

      if (error) throw error;
      
      setShowSuccess(true);
      setTimeout(() => navigate('/'), 1500);
    } catch (error) {
      console.error('Error saving entries:', error.message);
      alert('Failed to save entries. Please try again.');
      setSaving(false);
    }
  };

  if (loading) return <div className="p-4 text-center">Loading...</div>;

  if (showSuccess) {
    return (
      <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-slate-50/90 backdrop-blur-sm animate-in fade-in duration-300">
        <div className="bg-white p-8 rounded-3xl shadow-xl flex flex-col items-center gap-4 transform animate-in zoom-in-50 duration-500 border border-blue-100">
          <div className="w-20 h-20 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center shadow-inner">
            <Check size={40} strokeWidth={3} />
          </div>
          <h3 className="text-2xl font-bold text-slate-800">Success!</h3>
          <p className="text-slate-500 font-medium">You have completed the {period} session</p>
        </div>
      </div>
    );
  }

  if (!goal) {
    return (
      <div className="text-center mt-10 space-y-4">
        <p className="text-gray-600">You need to set a goal first!</p>
        <button
          onClick={() => navigate('/goal')}
          className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-medium"
        >
          Set a Goal
        </button>
      </div>
    );
  }

  const getPeriodIcon = () => {
    if (period === 'morning') return <Sun size={26} className="text-amber-500 mr-2 shrink-0" strokeWidth={2.5} />;
    if (period === 'afternoon') return <Sunset size={26} className="text-orange-500 mr-2 shrink-0" strokeWidth={2.5} />;
    if (period === 'evening') return <Moon size={26} className="text-indigo-500 mr-2 shrink-0" strokeWidth={2.5} />;
    return null;
  };

  return (
    <div className="space-y-6 pt-2 pb-8 h-full overflow-y-auto no-scrollbar">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-1">
          <button 
            onClick={() => {
              if (entries.some(e => e !== '')) {
                if (!window.confirm("You have unsaved changes. Are you sure you want to leave?")) return;
              }
              navigate(-1);
            }} 
            className="p-2 -ml-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors shrink-0"
          >
            <ChevronLeft size={24} strokeWidth={2.5} />
          </button>
          <div className="flex items-center">
            {getPeriodIcon()}
            <h2 className="text-2xl font-extrabold capitalize text-slate-900">{period} Session</h2>
          </div>
        </div>
        <button 
          onClick={() => navigate('/goal')}
          className="p-2 -mr-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-colors"
          title="Edit Goal"
        >
          <Pencil size={20} strokeWidth={2.5} />
        </button>
      </div>

      <div className="mb-6 mt-2 px-1">
        <div className="text-[15px] font-medium text-slate-700 whitespace-pre-wrap leading-relaxed">
          {goal}
        </div>
      </div>

      <div className="space-y-4">
        <div className="space-y-4">
          {entries.map((text, index) => (
            <div key={index} className="flex space-x-3 items-start">
              <span className="text-slate-300 font-bold w-6 text-right shrink-0 mt-3 text-sm">{index + 1}.</span>
              <div className="relative flex-1 group">
                <textarea
                  id={"entry-" + index}
                  value={text}
                  onChange={(e) => handleEntryChange(index, e)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const nextInput = document.getElementById("entry-" + (index + 1));
                      if (nextInput) {
                        nextInput.focus();
                        setTimeout(() => {
                          nextInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }, 100);
                      } else {
                        e.target.blur();
                      }
                    }
                  }}
                  enterKeyHint={index === entries.length - 1 ? "done" : "next"}
                  placeholder="Type your goal here..."
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none text-[15px] text-slate-800 placeholder:text-slate-300 shadow-sm overflow-hidden min-h-[48px]"
                />
                
                {(index > 0 ? (entries[index - 1].trim() && !text) : (!text && goal)) && (
                  <button
                    onClick={() => handleImport(index)}
                    className="absolute right-2 top-2 p-1.5 text-blue-400 bg-blue-50 hover:bg-blue-100 hover:text-blue-600 rounded-lg transition-all animate-in zoom-in duration-200 flex items-center justify-center"
                    title="Copy from above"
                  >
                    <ArrowDown size={18} strokeWidth={2.5} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold flex items-center justify-center hover:bg-blue-700 transition-colors shadow-lg shadow-blue-200 disabled:opacity-50 mt-8"
      >
        {saving ? 'Saving...' : 'Complete Session'}
      </button>
    </div>
  );
}
