import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { Camera, Pencil, Check, X, ChevronLeft, ChevronRight, Trash2, MoreVertical, Link as LinkIcon, PlusCircle, ListOrdered, ChevronUp, ChevronDown } from 'lucide-react';
import CropModal from '../components/CropModal';

export default function GoalSetting({ session }) {
  const [goalId, setGoalId] = useState(null);
  const [slides, setSlides] = useState([{ url: null, text: '' }]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [showMenu, setShowMenu] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isReordering, setIsReordering] = useState(false);
  const [reorderSlides, setReorderSlides] = useState([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  
  const [rawImageSrc, setRawImageSrc] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchGoal();
  }, []);

  const fetchGoal = async () => {
    try {
      const { data, error } = await supabase
        .from('goals')
        .select('id, goal_text, bg_image_url')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      if (data) {
        setGoalId(data.id);
        
        let parsed = [];
        if (data.bg_image_url) {
          try {
            parsed = JSON.parse(data.bg_image_url);
            if (!Array.isArray(parsed)) {
              parsed = [{ url: data.bg_image_url, text: data.goal_text }];
            } else {
              parsed = parsed.map((item, index) => {
                if (typeof item === 'string') return { url: item, text: index === 0 ? data.goal_text : '' };
                return item;
              });
            }
          } catch(e) {
            parsed = [{ url: data.bg_image_url, text: data.goal_text }]; 
          }
        } else {
          parsed = [{ url: null, text: data.goal_text }];
        }
        setSlides(parsed);
      } else {
        setIsEditing(true);
      }
    } catch (error) {
      console.error('Error fetching goal:', error.message);
    } finally {
      setFetching(false);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.addEventListener('load', () => setRawImageSrc(reader.result));
    reader.readAsDataURL(file);
    e.target.value = ''; 
  };

  const uploadCroppedImage = async (croppedBlob) => {
    setRawImageSrc(null); 
    setUploadingImage(true);
    
    try {
      const fileName = `${session.user.id}-${Math.random()}.jpg`;
      const { error: uploadError } = await supabase.storage
        .from('backgrounds')
        .upload(fileName, croppedBlob, { contentType: 'image/jpeg' });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from('backgrounds')
        .getPublicUrl(fileName);

      const publicUrl = data.publicUrl;
      const newSlides = [...slides];
      newSlides[currentSlide] = { ...newSlides[currentSlide], url: publicUrl };
      setSlides(newSlides);

      if (goalId) {
        await supabase.from('goals').update({ bg_image_url: JSON.stringify(newSlides) }).eq('id', goalId);
      }

    } catch (error) {
      console.error(error);
      alert('Error uploading cropped image!');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleAddUrl = async () => {
    const url = window.prompt("Nhập đường dẫn hình ảnh mới thay thế cho trang này (URL):");
    if (url && url.trim()) {
      const newSlides = [...slides];
      newSlides[currentSlide] = { ...newSlides[currentSlide], url: url.trim() };
      setSlides(newSlides);
      if (goalId) {
        await supabase.from('goals').update({ bg_image_url: JSON.stringify(newSlides) }).eq('id', goalId);
      }
    }
  };

  const handleAddPage = async () => {
    const newSlides = [...slides, { url: null, text: '' }];
    setSlides(newSlides);
    setCurrentSlide(newSlides.length - 1);
    if (goalId) {
      await supabase.from('goals').update({ bg_image_url: JSON.stringify(newSlides) }).eq('id', goalId);
    }
  };

  const openReorderMode = () => {
    setReorderSlides([...slides]);
    setIsReordering(true);
  };

  const removeCurrentImage = async () => {
    if (slides.length <= 1) {
      if (!window.confirm("Bạn có chắc chắn muốn xóa bức ảnh này không?")) return;
      const newSlides = [{ ...slides[0], url: null }];
      setSlides(newSlides);
      if (goalId) await supabase.from('goals').update({ bg_image_url: JSON.stringify(newSlides) }).eq('id', goalId);
      return;
    }

    if (!window.confirm("Bạn có chắc chắn muốn xóa bức ảnh này không?")) return;
    
    const newSlides = slides.filter((_, i) => i !== currentSlide);
    setSlides(newSlides);
    setCurrentSlide(Math.max(0, currentSlide - 1));
    
    if (goalId) {
      await supabase.from('goals').update({ bg_image_url: JSON.stringify(newSlides) }).eq('id', goalId);
    }
  };

  const saveGoal = async () => {
    const currentText = slides[currentSlide]?.text || '';
    if (!currentText.trim()) return;
    
    setLoading(true);
    try {
      const mainGoalText = slides[0]?.text || currentText;
      if (goalId) {
        const { error } = await supabase.from('goals').update({ 
          goal_text: mainGoalText,
          bg_image_url: JSON.stringify(slides)
        }).eq('id', goalId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from('goals').insert([{ 
          user_id: session.user.id, 
          goal_text: mainGoalText,
          bg_image_url: JSON.stringify(slides)
        }]).select('id').single();
        if (error) throw error;
        setGoalId(data.id);
      }
      setIsEditing(false);
    } catch (error) {
      console.error('Error saving goal:', error.message);
      alert('Error saving goal: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Prevent navigation if unsaved changes exist
  useEffect(() => {
    if (!isEditing) return;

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
  }, [isEditing]);

  const autoResize = (e) => {
    e.target.style.height = 'auto';
    e.target.style.height = `${e.target.scrollHeight}px`;
  };

  if (fetching) return <div className="p-4 text-center text-slate-500">Loading...</div>;

  return (
    <div className="h-full w-full relative">
      <input 
        type="file" 
        ref={fileInputRef} 
        className="hidden" 
        accept="image/*" 
        onChange={handleFileSelect} 
      />

      {rawImageSrc && (
        <CropModal 
          imageSrc={rawImageSrc} 
          onCancel={() => setRawImageSrc(null)}
          onCropComplete={uploadCroppedImage}
        />
      )}

      <div className="absolute inset-0 w-full h-full overflow-hidden flex flex-col justify-center items-center bg-slate-900 transition-all">
        
        {/* Base Gradient Background (Always visible behind transparent/missing images) */}
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500 via-purple-600 to-blue-700 opacity-90 z-0" />

        {/* Background Layer with Carousel */}
        {slides.map((slide, i) => {
          if (!slide.url) return null;
          const effectType = i % 4;
          let activeClass = 'opacity-80 scale-100 translate-x-0 translate-y-0';
          let inactiveClass = 'opacity-0 pointer-events-none ';
          
          if (effectType === 0) inactiveClass += 'scale-105 translate-x-0 translate-y-0'; 
          else if (effectType === 1) inactiveClass += 'translate-x-8 scale-100 translate-y-0'; 
          else if (effectType === 2) inactiveClass += 'translate-y-8 scale-100 translate-x-0'; 
          else inactiveClass += '-translate-x-8 scale-100 translate-y-0'; 

          return (
            <img 
              key={i} 
              src={slide.url} 
              alt={`Goal ${i}`} 
              className={`absolute inset-0 w-full h-full object-cover transition-all duration-1000 ease-in-out z-[5] ${i === currentSlide ? activeClass : inactiveClass}`} 
            />
          );
        })}
        
        {/* Dark Gradient Overlay */}
        <div className="absolute inset-0 bg-black/30 bg-gradient-to-b from-transparent to-black/60 z-[10]" />

        {/* Content Layer */}
        <div 
          className="relative z-10 w-full px-6 pb-10 flex flex-col items-start text-left h-full justify-start pointer-events-none"
          style={{ paddingTop: 'calc(env(safe-area-inset-top) + 5rem)' }}
        >
          
          {isEditing ? (
            <div className="w-full bg-black/40 backdrop-blur-md p-6 rounded-3xl border border-white/10 mt-4 pointer-events-auto">
              <textarea
                value={slides[currentSlide]?.text || ''}
                onChange={(e) => {
                  const newSlides = [...slides];
                  if (!newSlides[currentSlide]) newSlides[currentSlide] = { url: null, text: '' };
                  newSlides[currentSlide].text = e.target.value;
                  setSlides(newSlides);
                  autoResize(e);
                }}
                placeholder="I am so happy and grateful now that..."
                className="w-full bg-transparent text-white text-base font-semibold placeholder:text-white/50 outline-none resize-none leading-relaxed text-left min-h-[100px]"
                autoFocus
              />
              <div className="mt-6 flex gap-3 justify-start">
                <button 
                  onClick={() => setIsEditing(false)} 
                  className="p-3 rounded-full bg-white/10 text-white hover:bg-white/20 transition"
                >
                  <X size={20} />
                </button>
                <button 
                  onClick={saveGoal}
                  disabled={loading || !(slides[currentSlide]?.text || '').trim()}
                  className="flex-1 max-w-[200px] bg-white text-slate-900 py-3 rounded-2xl font-bold flex justify-center items-center gap-2 hover:bg-slate-100 transition disabled:opacity-50"
                >
                  {loading ? 'Saving...' : 'Save'} <Check size={18} strokeWidth={3} />
                </button>
              </div>
            </div>
          ) : (
            <div className="w-full mt-4 pr-12">
              {(slides[currentSlide]?.text || '').trim() && (
                <h2 className="text-base font-semibold italic text-white/95 leading-relaxed drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                  "{slides[currentSlide]?.text || ''}"
                </h2>
              )}
            </div>
          )}

        </div>

        {/* Navigation Click Zones */}
        {!isEditing && slides.length > 1 && (
          <div className="absolute inset-0 z-[15] flex">
            <div 
              className="w-1/2 h-full cursor-pointer" 
              onClick={() => setCurrentSlide(c => (c > 0 ? c - 1 : slides.length - 1))}
            />
            <div 
              className="w-1/2 h-full cursor-pointer" 
              onClick={() => setCurrentSlide(c => (c < slides.length - 1 ? c + 1 : 0))}
            />
          </div>
        )}

        {/* Carousel Controls */}
        {slides.length > 1 && !isEditing && (
          <>
            {/* Dots */}
            <div className="absolute bottom-32 left-0 right-0 flex justify-center gap-1.5 z-20 pointer-events-none">
              {slides.map((_, i) => (
                <button 
                  key={i} 
                  onClick={() => setCurrentSlide(i)}
                  className={`h-1.5 rounded-full transition-all pointer-events-auto ${i === currentSlide ? 'w-4 bg-white shadow-md' : 'w-1.5 bg-white/50'}`} 
                />
              ))}
            </div>
          </>
        )}

        {/* Action Buttons (Right Side) */}
        {!isEditing && (
          <div className="absolute bottom-32 right-6 flex flex-col items-center gap-6 z-30 pointer-events-none">
            <button 
              onClick={() => setIsEditing(true)}
              className="text-white hover:text-white/70 transition drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] pointer-events-auto"
              title="Edit Text"
            >
              <Pencil size={24} />
            </button>
            
            <button 
              onClick={handleAddUrl}
              className="text-white hover:text-white/70 transition drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] pointer-events-auto"
              title="Change Image via URL"
            >
              <LinkIcon size={24} />
            </button>
            
            <button 
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingImage}
              className={`text-white hover:text-white/70 transition drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] pointer-events-auto ${uploadingImage ? 'opacity-50 animate-pulse' : ''}`}
              title="Change Image from Device"
            >
              <Camera size={24} />
            </button>
            
            {slides.length > 1 && (
              <button 
                onClick={openReorderMode}
                className="text-white hover:text-white/70 transition drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] pointer-events-auto"
                title="Sắp xếp trang"
              >
                <ListOrdered size={24} />
              </button>
            )}
            
            <button 
              onClick={handleAddPage}
              className="text-white hover:text-white/70 transition drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] pointer-events-auto"
              title="Add New Page"
            >
              <PlusCircle size={24} />
            </button>
            
            {slides.length > 1 && (
              <button 
                onClick={removeCurrentImage}
                className="text-white hover:text-white/70 transition drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] pointer-events-auto"
                title="Delete Page"
              >
                <Trash2 size={24} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Reorder Modal */}
      {isReordering && (
        <div className="absolute inset-0 z-[100] bg-slate-900 flex flex-col animate-in fade-in duration-300">
          <div className="px-6 py-5 flex justify-between items-center bg-slate-800 shrink-0 shadow-sm border-b border-slate-700/50">
            <h2 className="text-white text-lg font-bold">Sắp xếp thứ tự</h2>
            <button onClick={() => setIsReordering(false)} className="text-slate-400 hover:text-white transition-colors">
              <X size={24} />
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {reorderSlides.map((slide, i) => (
              <div key={i} className="flex items-center gap-4 bg-slate-800/80 p-3 rounded-xl border border-slate-700/50 shadow-sm">
                <div className="w-16 h-24 bg-slate-800 rounded-lg overflow-hidden shrink-0 border border-slate-600/50">
                  {slide.url ? (
                    <img src={slide.url} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-500 text-[10px] font-medium bg-slate-900/50">
                      <span>Trống</span>
                    </div>
                  )}
                </div>
                <div className="flex-1 text-sm text-slate-300 line-clamp-3 font-medium italic">
                  {slide.text ? `"${slide.text}"` : '(Trang chưa có caption)'}
                </div>
                <div className="flex flex-col gap-2 shrink-0">
                  <button 
                    disabled={i === 0}
                    onClick={() => {
                      const newS = [...reorderSlides];
                      [newS[i-1], newS[i]] = [newS[i], newS[i-1]];
                      setReorderSlides(newS);
                    }}
                    className={`p-2 rounded-full transition-colors ${i === 0 ? 'text-slate-700 cursor-not-allowed' : 'text-white bg-slate-700 hover:bg-slate-600 active:bg-slate-500 shadow-sm'}`}
                  >
                    <ChevronUp size={20} />
                  </button>
                  <button 
                    disabled={i === reorderSlides.length - 1}
                    onClick={() => {
                      const newS = [...reorderSlides];
                      [newS[i+1], newS[i]] = [newS[i], newS[i+1]];
                      setReorderSlides(newS);
                    }}
                    className={`p-2 rounded-full transition-colors ${i === reorderSlides.length - 1 ? 'text-slate-700 cursor-not-allowed' : 'text-white bg-slate-700 hover:bg-slate-600 active:bg-slate-500 shadow-sm'}`}
                  >
                    <ChevronDown size={20} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="p-6 bg-slate-900 shrink-0 border-t border-slate-800 pb-10">
            <button 
              onClick={async () => {
                setSlides(reorderSlides);
                setCurrentSlide(0); 
                setIsReordering(false);
                if (goalId) {
                  await supabase.from('goals').update({ bg_image_url: JSON.stringify(reorderSlides) }).eq('id', goalId);
                }
              }}
              className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold flex items-center justify-center hover:bg-blue-700 transition-colors shadow-lg shadow-blue-900/20"
            >
              Lưu thứ tự mới
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
