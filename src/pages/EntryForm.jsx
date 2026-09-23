import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { ChevronLeft, Check } from 'lucide-react';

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
      setGoal(data);
      // Initialize empty strings for the required number of times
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
        if (!window.confirm("Bạn đang chỉnh sửa chưa lưu. Bạn có chắc chắn muốn thoát không?")) {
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

    // Auto-resize textarea
    event.target.style.height = 'auto';
    event.target.style.height = `${event.target.scrollHeight}px`;
  };

  const handleSave = async () => {
    // Basic validation
    const completedCount = entries.filter((e) => e.trim().length > 0).length;
    if (completedCount < target) {
      alert(`Please write your goal ${target} times before saving.`);
      return;
    }

    setSaving(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      
      // Upsert entry for today and this period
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
          <h3 className="text-2xl font-bold text-slate-800">Tuyệt vời!</h3>
          <p className="text-slate-500 font-medium">Bạn đã hoàn thành phiên {period}</p>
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

  return (
    <div className="space-y-6 pt-2">
      <div className="flex items-center space-x-2">
        <button 
          onClick={() => {
            if (entries.some(e => e !== '')) {
              if (!window.confirm("Bạn đang chỉnh sửa chưa lưu. Bạn có chắc chắn muốn thoát không?")) return;
            }
            navigate(-1);
          }} 
          className="p-2 -ml-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
        >
          <ChevronLeft size={24} strokeWidth={2.5} />
        </button>
        <h2 className="text-2xl font-extrabold capitalize text-slate-900">{period} Session</h2>
      </div>

      <div className="space-y-4">
        <p className="text-sm font-semibold text-slate-600">
          Write this goal {target} times:
        </p>
        <div className="space-y-3">
          {entries.map((text, index) => (
            <div key={index} className="flex space-x-3 items-start">
              <span className="text-slate-300 font-bold w-6 text-right shrink-0 mt-3 text-sm">{index + 1}.</span>
              <textarea
                id={`entry-${index}`}
                value={text}
                onChange={(e) => handleEntryChange(index, e)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const nextInput = document.getElementById(`entry-${index + 1}`);
                    if (nextInput) {
                      nextInput.focus();
                      // Timeout ensures smooth scrolling runs after keyboard adjusts/focus is set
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
                className="flex-1 px-4 py-3 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none text-[15px] text-slate-800 placeholder:text-slate-300 shadow-sm overflow-hidden min-h-[48px]"
              />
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
