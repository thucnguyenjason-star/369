import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Sun, Sunset, Moon, Star, Pencil, ChevronRight, Heart, Target } from 'lucide-react';

export default function Dashboard({ session }) {
  const [progress, setProgress] = useState({ morning: 0, afternoon: 0, evening: 0 });
  const [gratitudeDone, setGratitudeDone] = useState(false);
  const [actionDone, setActionDone] = useState(false);
  const [loading, setLoading] = useState(true);
  const [is369Open, setIs369Open] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      // Run queries in parallel
      const [
        { data: entries, error: entriesError },
        { data: gratitude, error: gratitudeError },
        { data: action, error: actionError }
      ] = await Promise.all([
        supabase.from('entries').select('period, count').eq('user_id', session.user.id).eq('date', today),
        supabase.from('gratitudes').select('id').eq('user_id', session.user.id).eq('date', today).maybeSingle(),
        supabase.from('actions').select('id').eq('user_id', session.user.id).eq('date', today).maybeSingle()
      ]);

      if (entriesError) throw entriesError;
      if (gratitudeError && gratitudeError.code !== 'PGRST116') throw gratitudeError;
      if (actionError && actionError.code !== 'PGRST116') throw actionError;

      setGratitudeDone(!!gratitude);
      setActionDone(!!action);

      const newProgress = { morning: 0, afternoon: 0, evening: 0 };
      entries?.forEach((entry) => {
        newProgress[entry.period] = entry.count;
      });
      setProgress(newProgress);
    } catch (error) {
      console.error('Error fetching dashboard data:', error.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="p-4 text-center text-slate-500">Loading...</div>;

  const totalWritten = progress.morning + progress.afternoon + progress.evening;

  const periods = [
    { 
      id: 'morning', title: 'Morning', multiplier: '3x', target: 3, current: progress.morning, 
      icon: Sun, iconColor: 'text-amber-500', iconBg: 'bg-amber-50', 
      btnClass: 'bg-orange-50 text-orange-600', activeBtn: 'bg-orange-500 text-white',
      dotActive: 'bg-orange-200', dotInactive: 'bg-slate-200'
    },
    { 
      id: 'afternoon', title: 'Afternoon', multiplier: '6x', target: 6, current: progress.afternoon, 
      icon: Sunset, iconColor: 'text-orange-500', iconBg: 'bg-orange-50', 
      btnClass: 'bg-orange-50 text-orange-700', activeBtn: 'bg-orange-500 text-white',
      dotActive: 'bg-orange-200', dotInactive: 'bg-slate-200'
    },
    { 
      id: 'evening', title: 'Evening', multiplier: '9x', target: 9, current: progress.evening, 
      icon: Moon, iconColor: 'text-indigo-600', iconBg: 'bg-indigo-50', 
      btnClass: 'bg-blue-600 text-white', activeBtn: 'bg-blue-600 text-white',
      dotActive: 'bg-indigo-200', dotInactive: 'bg-slate-200'
    },
  ];

  return (
    <div className="space-y-6">



      
      {/* Cards */}
      <div className="space-y-4">
        
        {/* Expandable 369 Accordion */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden transition-all">
          <button 
            onClick={() => setIs369Open(!is369Open)}
            className="w-full p-5 flex items-center justify-between hover:bg-slate-50 transition-colors"
          >
            <div className="flex items-start gap-4">
              <div className="p-3.5 rounded-2xl bg-blue-50 text-blue-500">
                <Sun size={22} strokeWidth={2.5} />
              </div>
              <div className="text-left pt-1.5">
                <h4 className="font-bold text-slate-900 text-[17px]">369 Practice</h4>
                <p className="text-xs text-slate-400 mt-1 font-medium">{totalWritten} / 18 written today</p>
              </div>
            </div>
            <div className={`p-2 rounded-full bg-slate-50 text-slate-400 transition-transform ${is369Open ? 'rotate-90' : ''}`}>
              <ChevronRight size={18} strokeWidth={3} />
            </div>
          </button>
          
          {is369Open && (
            <div className="px-5 pb-5 space-y-3 border-t border-slate-50 pt-4 bg-slate-50/50">
              {periods.map((period) => {
                const isComplete = period.current >= period.target;
                return (
                  <Link
                    key={period.id}
                    to={isComplete ? '#' : `/entry/${period.id}`}
                    className={`block bg-white p-4 rounded-2xl border border-slate-200 shadow-sm transition-all ${
                      isComplete ? 'opacity-60 cursor-default' : 'hover:border-blue-300 hover:shadow-md'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`p-2.5 rounded-xl ${period.iconBg} ${period.iconColor}`}>
                          <period.icon size={18} strokeWidth={2.5} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-slate-900 text-[15px]">{period.title}</h4>
                            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md ${period.iconBg} ${period.iconColor}`}>
                              {period.multiplier}
                            </span>
                          </div>
                          <div className="flex gap-1 mt-1.5">
                            {Array.from({ length: period.target }).map((_, i) => (
                              <div 
                                key={i} 
                                className={`h-1 rounded-full ${i < period.current ? period.dotActive : period.dotInactive}`} 
                                style={{ width: period.target > 6 ? '8px' : '12px' }}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                      {isComplete ? (
                        <span className="text-[11px] font-bold text-slate-400">Done</span>
                      ) : (
                        <div className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${period.btnClass}`}>
                          Start <ChevronRight size={12} strokeWidth={3} />
                        </div>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Gratitude Card */}
        <Link
          to={gratitudeDone ? '#' : '/grateful'}
          className={`block bg-white p-5 rounded-3xl border border-slate-100 shadow-sm transition-all ${
            gratitudeDone ? 'opacity-60 cursor-default' : 'hover:border-pink-200 hover:shadow-md'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-start gap-4">
              <div className="p-3.5 rounded-2xl bg-pink-50 text-pink-500">
                <Heart size={22} strokeWidth={2.5} className={gratitudeDone ? "fill-pink-500" : ""} />
              </div>
              <div className="pt-1.5">
                <h4 className="font-bold text-slate-900 text-[17px]">Daily Gratitude</h4>
                {gratitudeDone && (
                  <p className="text-xs text-slate-400 mt-1 font-medium">Completed</p>
                )}
              </div>
            </div>
            {gratitudeDone ? (
              <span className="text-xs font-bold text-slate-400 mr-2">Done</span>
            ) : (
              <div className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold bg-pink-50 text-pink-600">
                Start <ChevronRight size={14} strokeWidth={3} />
              </div>
            )}
          </div>
        </Link>

        {/* Action Card */}
        <Link
          to={actionDone ? '#' : '/action'}
          className={`block bg-white p-5 rounded-3xl border border-slate-100 shadow-sm transition-all ${
            actionDone ? 'opacity-60 cursor-default' : 'hover:border-emerald-200 hover:shadow-md'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-start gap-4">
              <div className="p-3.5 rounded-2xl bg-emerald-50 text-emerald-500">
                <Target size={22} strokeWidth={2.5} />
              </div>
              <div className="pt-1.5">
                <h4 className="font-bold text-slate-900 text-[17px]">Daily Action</h4>
                <p className="text-xs text-slate-400 mt-1 font-medium">
                  {actionDone ? "Completed" : "Actions for your goal"}
                </p>
              </div>
            </div>
            {actionDone ? (
              <span className="text-xs font-bold text-slate-400 mr-2">Done</span>
            ) : (
              <div className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-600">
                Start <ChevronRight size={14} strokeWidth={3} />
              </div>
            )}
          </div>
        </Link>
      </div>
    </div>
  );
}
