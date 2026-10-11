import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Sun, Sunset, Moon, Star, Pencil, ChevronRight, ChevronLeft, Heart, Target, Clover } from 'lucide-react';

export default function Dashboard({ session }) {
  const [progress, setProgress] = useState({ morning: 0, afternoon: 0, evening: 0 });
  const [gratitudeDone, setGratitudeDone] = useState(false);
  const [actionDone, setActionDone] = useState(false);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('main');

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
      img: 'https://static.vecteezy.com/system/resources/previews/043/230/405/non_2x/illustration-of-painting-of-the-sun-rising-in-the-morning-used-for-hanging-on-a-room-wall-vector.jpg', iconColor: 'text-amber-500', iconBg: 'bg-amber-50', 
      btnClass: 'bg-orange-50 text-orange-600', activeBtn: 'bg-orange-500 text-white',
      dotActive: 'bg-orange-200', dotInactive: 'bg-slate-200'
    },
    { 
      id: 'afternoon', title: 'Afternoon', multiplier: '6x', target: 6, current: progress.afternoon, 
      img: 'https://img.magnific.com/free-vector/flat-colorful-spring-landscape_23-2148432766.jpg?semt=ais_hybrid&w=740&q=80', iconColor: 'text-orange-500', iconBg: 'bg-orange-50', 
      btnClass: 'bg-orange-50 text-orange-700', activeBtn: 'bg-orange-500 text-white',
      dotActive: 'bg-orange-200', dotInactive: 'bg-slate-200'
    },
    { 
      id: 'evening', title: 'Evening', multiplier: '9x', target: 9, current: progress.evening, 
      img: 'https://img.magnific.com/free-vector/flat-summer-night-illustration-with-beach-view_23-2149421110.jpg?semt=ais_hybrid&w=740&q=80', iconColor: 'text-indigo-600', iconBg: 'bg-indigo-50', 
      btnClass: 'bg-blue-600 text-white', activeBtn: 'bg-blue-600 text-white',
      dotActive: 'bg-indigo-200', dotInactive: 'bg-slate-200'
    },
  ];

  return (
    <div className="flex-1 flex flex-col">



      
      {/* Cards */}
      {view === 'periods' ? (
        <div className="flex-1 flex flex-col justify-center space-y-4 animate-in fade-in slide-in-from-right-4 duration-300 pb-16 relative">
          <div 
            className="absolute left-0 right-0 flex justify-center"
            style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 0.5rem)' }}
          >
            <button 
              onClick={() => setView('main')}
              className="p-3 text-slate-400 hover:text-slate-700 active:scale-95 transition-all"
            >
              <ChevronLeft size={28} strokeWidth={3} />
            </button>
          </div>
          
          {periods.map((period) => {
            const hour = new Date().getHours();
            let status = 'Start';
            const isComplete = period.current >= period.target;

            if (isComplete) {
              status = 'Done';
            } else {
              if (period.id === 'morning') {
                if (hour >= 12) status = 'Passed';
              } else if (period.id === 'afternoon') {
                if (hour < 12) status = 'Locked';
                else if (hour >= 18) status = 'Passed';
              } else if (period.id === 'evening') {
                if (hour < 18) status = 'Locked';
              }
            }

            const isClickable = status === 'Start';

            let bgClass = 'bg-white border-slate-100';
            if (status === 'Done') bgClass = 'bg-emerald-50 border-emerald-100';
            if (status === 'Passed') bgClass = 'bg-red-50 border-red-100';

            return (
              <Link
                key={period.id}
                to={isClickable ? `/entry/${period.id}` : '#'}
                className={`block p-5 rounded-3xl border shadow-sm transition-all ${bgClass} ${
                  !isClickable ? 'opacity-60 cursor-default' : 'hover:border-blue-200 hover:shadow-md'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`w-14 h-14 shrink-0 rounded-2xl overflow-hidden shadow-sm border border-slate-100 flex items-center justify-center ${period.iconBg}`}>
                      <img src={period.img} alt={period.title} className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-slate-900 text-[17px]">{period.title}</h4>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${period.iconBg} ${period.iconColor}`}>
                          {period.multiplier}
                        </span>
                      </div>
                      <div className="flex gap-1.5 mt-2">
                        {Array.from({ length: period.target }).map((_, i) => (
                          <div 
                            key={i} 
                            className={`h-1.5 rounded-full ${i < period.current ? period.dotActive : period.dotInactive}`} 
                            style={{ width: period.target > 6 ? '12px' : '16px' }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                  {status === 'Done' && <span className="text-xs font-bold text-slate-400 mr-2">Done</span>}
                  {status === 'Passed' && <span className="text-xs font-bold text-red-400 mr-2">Passed</span>}
                  {status === 'Locked' && <span className="text-xs font-bold text-slate-300 mr-2">Locked</span>}
                  {status === 'Start' && (
                    <div className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold ${period.btnClass}`}>
                      Start <ChevronRight size={14} strokeWidth={3} />
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
      <div className="flex-1 flex flex-col justify-center space-y-4 animate-in fade-in slide-in-from-left-4 duration-300 pb-16">
        
        {/* 369 Card */}
        <div className={`bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden transition-all ${totalWritten >= 18 ? 'opacity-60' : ''}`}>
          <button 
            onClick={() => { if (totalWritten < 18) setView('periods'); }}
            className={`w-full p-5 flex items-center justify-between transition-colors ${totalWritten >= 18 ? 'cursor-default' : 'hover:bg-slate-50'}`}
          >
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 shrink-0 rounded-2xl overflow-hidden shadow-sm border border-slate-100 flex items-center justify-center bg-blue-50">
                <img src="https://cdn.pixabay.com/photo/2022/03/10/13/46/muslim-7059888_1280.png" alt="369" className="w-full h-full object-cover" />
              </div>
              <div className="text-left flex items-center">
                <h4 className="font-bold text-slate-900 text-[17px]">369</h4>
              </div>
            </div>
            {(() => {
              const h = new Date().getHours();
              const mDone = progress.morning >= 3;
              const aDone = progress.afternoon >= 6;
              const eDone = progress.evening >= 9;
              
              const mMissed = !mDone && h >= 12;
              const aMissed = !aDone && h >= 18;

              const IconWrapper = ({ children, missed }) => (
                <div className="relative">
                  {children}
                  {missed && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-[120%] h-[2.5px] bg-slate-300 rotate-45 transform origin-center rounded-full"></div>
                    </div>
                  )}
                </div>
              );

              return (
                <div className="flex items-center gap-2.5 mr-2">
                  <IconWrapper missed={mMissed}>
                    <Sun size={20} className={mDone ? 'text-amber-500' : 'text-slate-200'} strokeWidth={2.5} />
                  </IconWrapper>
                  <IconWrapper missed={aMissed}>
                    <Sunset size={20} className={aDone ? 'text-orange-500' : 'text-slate-200'} strokeWidth={2.5} />
                  </IconWrapper>
                  <IconWrapper missed={false}>
                    <Moon size={20} className={eDone ? 'text-indigo-500' : 'text-slate-200'} strokeWidth={2.5} />
                  </IconWrapper>
                </div>
              );
            })()}
          </button>
        </div>
        <Link
          to={actionDone ? '#' : '/action'}
          className={`block bg-white p-5 rounded-3xl border border-slate-100 shadow-sm transition-all ${
            actionDone ? 'opacity-60 cursor-default' : 'hover:border-emerald-200 hover:shadow-md'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 shrink-0 rounded-2xl overflow-hidden shadow-sm border border-slate-100 flex items-center justify-center bg-emerald-50">
                <img src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRUfGiI8uLq0EJv1j7XVWKaxbTy5vi5LffuL-V-Zn6yb4wsNN5paX7k5z-f&s=10" alt="Action" className="w-full h-full object-cover" />
              </div>
              <div className="flex items-center">
                <h4 className="font-bold text-slate-900 text-[17px]">Action</h4>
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

        {/* Gratitude Card */}
        <Link
          to={gratitudeDone ? '#' : '/grateful'}
          className={`block bg-white p-5 rounded-3xl border border-slate-100 shadow-sm transition-all ${
            gratitudeDone ? 'opacity-60 cursor-default' : 'hover:border-pink-200 hover:shadow-md'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 shrink-0 rounded-2xl overflow-hidden shadow-sm border border-slate-100 flex items-center justify-center bg-pink-50">
                <img src="https://img.magnific.com/free-vector/hand-drawn-illustration-world-gratitude-day-celebration_23-2149576848.jpg?semt=ais_hybrid&w=740&q=80" alt="Gratitude" className={`w-full h-full object-cover ${gratitudeDone ? 'opacity-80' : ''}`} />
              </div>
              <div className="flex items-center">
                <h4 className="font-bold text-slate-900 text-[17px]">Gratitude</h4>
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
      </div>
      )}
    </div>
  );
}
