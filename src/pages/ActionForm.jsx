import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { ChevronLeft, Target, Check } from 'lucide-react';

export default function ActionForm({ session }) {
  const navigate = useNavigate();
  
  const [content, setContent] = useState('');
  const [initialContent, setInitialContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    fetchTodayData();
  }, []);

  const fetchTodayData = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const { data, error } = await supabase
        .from('actions')
        .select('*')
        .eq('user_id', session.user.id)
        .eq('date', today)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') throw error;
      if (data) {
        setContent(data.content);
        setInitialContent(data.content);
      }
    } catch (error) {
      console.error('Error fetching action:', error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const isUnsaved = content !== initialContent && !showSuccess;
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
  }, [content, initialContent, showSuccess]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;

    setSaving(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const { error } = await supabase.from('actions').upsert({
        user_id: session.user.id,
        date: today,
        content: content,
      }, { onConflict: 'user_id,date' });

      if (error) throw error;
      
      setInitialContent(content);
      setShowSuccess(true);
      setTimeout(() => navigate('/'), 1500);
    } catch (error) {
      console.error('Error saving action:', error.message);
      alert('Failed to save. Please try again.');
      setSaving(false);
    }
  };

  const handleInput = (e) => {
    setContent(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${e.target.scrollHeight}px`;
  };

  if (loading) return <div className="p-4 text-center text-slate-500">Loading...</div>;

  if (showSuccess) {
    return (
      <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-slate-50/90 backdrop-blur-sm animate-in fade-in duration-300">
        <div className="bg-white p-8 rounded-3xl shadow-xl flex flex-col items-center gap-4 transform animate-in zoom-in-50 duration-500 border border-emerald-100">
          <div className="w-20 h-20 bg-emerald-100 text-emerald-500 rounded-full flex items-center justify-center shadow-inner">
            <Check size={40} strokeWidth={3} />
          </div>
          <h3 className="text-2xl font-bold text-slate-800">Tuyệt vời!</h3>
          <p className="text-slate-500 font-medium">Đã lưu hành động thành công</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pt-2">
      <div className="flex items-center space-x-2">
        <button 
          onClick={() => {
            if (content !== initialContent) {
              if (!window.confirm("Bạn đang chỉnh sửa chưa lưu. Bạn có chắc chắn muốn thoát không?")) return;
            }
            navigate(-1);
          }} 
          className="p-2 -ml-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
        >
          <ChevronLeft size={24} strokeWidth={2.5} />
        </button>
        <h2 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          Daily Action
          <Target size={20} className="text-emerald-500" />
        </h2>
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm">
          <textarea
            value={content}
            onChange={handleInput}
            placeholder="What actions will you take today to manifest your goal?&#10;1. &#10;2. &#10;3. "
            className="w-full bg-transparent text-slate-800 text-[15px] placeholder:text-slate-300 outline-none min-h-[160px] resize-none leading-relaxed overflow-hidden"
            required
          />
        </div>

        <button
          type="submit"
          disabled={saving || !content.trim()}
          className="w-full bg-emerald-500 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-emerald-600 transition-colors shadow-lg shadow-emerald-200 disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save Action'}
        </button>
      </form>
    </div>
  );
}
