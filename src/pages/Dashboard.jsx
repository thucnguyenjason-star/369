import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Sun, Sunset, Moon, Star, Pencil, ChevronRight, Heart, Target } from 'lucide-react';

export default function Dashboard({ session }) {
  const [goal, setGoal] = useState(null);
  const [progress, setProgress] = useState({ morning: 0, afternoon: 0, evening: 0 });
  const [gratitudeDone, setGratitudeDone] = useState(false);
  const [actionDone, setActionDone] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      // Run queries in parallel
      const [
        { data: goalData, error: goalError },
        { data: entries, error: entriesError },
        { data: gratitude, error: gratitudeError },
        { data: action, error: actionError }
      ] = await Promise.all([
        supabase.from('goals').select('*').eq('user_id', session.user.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
        supabase.from('entries').select('period, count').eq('user_id', session.user.id).eq('date', today),
        supabase.from('gratitudes').select('id').eq('user_id', session.user.id).eq('date', today).maybeSingle(),
        supabase.from('actions').select('id').eq('user_id', session.user.id).eq('date', today).maybeSingle()
      ]);

      if (goalError && goalError.code !== 'PGRST116') throw goalError;
      if (entriesError) throw entriesError;
      if (gratitudeError && gratitudeError.code !== 'PGRST116') throw gratitudeError;
      if (actionError && actionError.code !== 'PGRST116') throw actionError;

      setGoal(goalData);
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
  
  const getDayOfManifestation = () => {
    if (!goal) return 1;
    const diff = new Date().getTime() - new Date(goal.created_at).getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24)) + 1;
  };

  const periods = [
    { 
      id: 'morning', title: 'Morning', multiplier: '3x', target: 3, current: progress.morning, 
      icon: Sun, iconColor: 'text-amber-500', iconBg: 'bg-amber-50', 
      btnClass: 'bg-orange-50 text-orange-600', activeBtn: 'bg-orange-500 text-white',
      dotActive: 'bg-orange-200', dotInactive: 'bg-slate-100'
    },
    { 
      id: 'afternoon', title: 'Afternoon', multiplier: '6x', target: 6, current: progress.afternoon, 
      icon: Sunset, iconColor: 'text-orange-500', iconBg: 'bg-orange-50', 
      btnClass: 'bg-orange-50 text-orange-700', activeBtn: 'bg-orange-500 text-white',
      dotActive: 'bg-orange-200', dotInactive: 'bg-slate-100'
    },
    { 
      id: 'evening', title: 'Evening', multiplier: '9x', target: 9, current: progress.evening, 
      icon: Moon, iconColor: 'text-indigo-600', iconBg: 'bg-indigo-50', 
      btnClass: 'bg-blue-600 text-white', activeBtn: 'bg-blue-600 text-white',
      dotActive: 'bg-indigo-100', dotInactive: 'bg-slate-50'
    },
  ];

  return (
    <div className="space-y-6">
      {/* Goal Card */}
      <div className="bg-gradient-to-br from-indigo-600 to-purple-800 rounded-[28px] p-6 text-white shadow-xl shadow-indigo-200/50 relative overflow-hidden">
        <div className="flex justify-between items-start mb-4 relative z-10">
          <div className="bg-white/20 backdrop-blur-sm px-3 py-1.5 rounded-full flex items-center gap-1.5">
            <Star size={12} className="text-yellow-400 fill-yellow-400" />
            <span className="text-[10px] font-bold tracking-wider uppercase">Current Goal</span>
          </div>
          <Link to="/goal" className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <Pencil size={16} className="text-white/80" />
          </Link>
        </div>
        
        <div className="relative z-10 min-h-[60px]">
          {goal ? (
            <p className="text-[15px] font-medium leading-relaxed text-white/95">
              {goal.goal_text}
            </p>
          ) : (
            <Link to="/goal" className="inline-block mt-2 bg-white/20 px-4 py-2 rounded-lg text-sm hover:bg-white/30 transition-colors">
              Set your first goal
            </Link>
          )}
        </div>

        {goal && (
          <div className="mt-6 pt-5 border-t border-white/10 flex justify-between items-center relative z-10">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"></span>
              <span className="text-xs text-white/70">Active manifestation</span>
            </div>
            <span className="text-xs text-white/70">Day {getDayOfManifestation()} of 33</span>
          </div>
        )}
      </div>

      {/* Progress Header */}
      <div className="flex justify-between items-end pt-2">
        <div>
          <h3 className="font-extrabold text-slate-900 text-xl tracking-tight">Today's Progress</h3>
          <p className="text-xs text-slate-500 mt-1">3-6-9 affirmation method</p>
        </div>
        <div className="bg-slate-100 px-3 py-1.5 rounded-full">
          <span className="text-xs font-bold text-slate-600">
            <span className="text-blue-600">{totalWritten}</span> / 18 written
          </span>
        </div>
      </div>
      
      {/* Cards */}
      <div className="space-y-4">
        {periods.map((period) => {
          const isComplete = period.current >= period.target;
          return (
            <Link
              key={period.id}
              to={isComplete ? '#' : `/entry/${period.id}`}
              className={`block bg-white p-5 rounded-3xl border border-slate-100 shadow-sm transition-all ${
                isComplete ? 'opacity-60 cursor-default' : 'hover:border-blue-200 hover:shadow-md'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-start gap-4">
                  <div className={`p-3.5 rounded-2xl ${period.iconBg} ${period.iconColor}`}>
                    <period.icon size={22} strokeWidth={2.5} />
                  </div>
                  <div className="pt-0.5">
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-slate-900 text-[17px]">{period.title}</h4>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${period.iconBg} ${period.iconColor}`}>
                        {period.multiplier}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1 font-medium">
                      {period.current} / {period.target} written
                    </p>
                    <div className="flex gap-1 mt-2.5">
                      {Array.from({ length: period.target }).map((_, i) => (
                        <div 
                          key={i} 
                          className={`h-1 rounded-full ${i < period.current ? period.dotActive : period.dotInactive}`} 
                          style={{ width: period.target > 6 ? '10px' : '14px' }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
                {isComplete ? (
                  <span className="text-xs font-bold text-slate-400 mr-2">Done</span>
                ) : (
                  <div className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold ${period.btnClass}`}>
                    Start <ChevronRight size={14} strokeWidth={3} />
                  </div>
                )}
              </div>
            </Link>
          );
        })}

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
                <p className="text-xs text-slate-400 mt-1 font-medium">
                  {gratitudeDone ? "Completed" : "3 things you are grateful for"}
                </p>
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

      {/* Quote */}
      <div className="border border-dashed border-slate-200 rounded-3xl p-6 text-center mt-6">
        <p className="text-slate-500 italic text-sm font-medium">
          "The key to the universe lies in the numbers 3, 6, and 9."
        </p>
        <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest mt-3">
          — Nikola Tesla
        </p>
      </div>
    </div>
  );
}
