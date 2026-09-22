import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { Camera, Pencil, Check, X, ChevronLeft, ChevronRight, Trash2, MoreVertical } from 'lucide-react';
import CropModal from '../components/CropModal';

export default function GoalSetting({ session }) {
  const [goalId, setGoalId] = useState(null);
  const [goalText, setGoalText] = useState('');
  const [bgImages, setBgImages] = useState([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [showMenu, setShowMenu] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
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
        setGoalText(data.goal_text);
        
        let parsed = [];
        if (data.bg_image_url) {
          try {
            parsed = JSON.parse(data.bg_image_url);
            if (!Array.isArray(parsed)) parsed = [data.bg_image_url];
          } catch(e) {
            parsed = [data.bg_image_url]; // legacy string format
          }
        }
        setBgImages(parsed);
      } else {
        setIsEditing(true);
      }
    } catch (error) {
      console.error('Error fetching goal:', error.message);
    } finally {
      setFetching(false);
    }
  };

  // Auto-play slideshow
  useEffect(() => {
    if (bgImages.length <= 1 || isEditing) return;
    
    const timer = setInterval(() => {
      setCurrentSlide(c => (c < bgImages.length - 1 ? c + 1 : 0));
    }, 5000);
    
    return () => clearInterval(timer);
  }, [bgImages.length, isEditing]);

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
      const newImages = [...bgImages, publicUrl];
      setBgImages(newImages);
      setCurrentSlide(newImages.length - 1); 

      if (goalId) {
        await supabase.from('goals').update({ bg_image_url: JSON.stringify(newImages) }).eq('id', goalId);
      }

    } catch (error) {
      console.error(error);
      alert('Error uploading cropped image!');
    } finally {
      setUploadingImage(false);
    }
  };

  const removeCurrentImage = async () => {
    if (bgImages.length === 0) return;
    if (!window.confirm("Bạn có chắc chắn muốn xóa bức ảnh này không?")) return;
    
    const newImages = bgImages.filter((_, i) => i !== currentSlide);
    setBgImages(newImages);
    setCurrentSlide(Math.max(0, currentSlide - 1));
    
    if (goalId) {
      await supabase.from('goals').update({ bg_image_url: JSON.stringify(newImages) }).eq('id', goalId);
    }
  };

  const saveGoal = async () => {
    if (!goalText.trim()) return;
    
    setLoading(true);
    try {
      if (goalId) {
        const { error } = await supabase.from('goals').update({ goal_text: goalText }).eq('id', goalId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('goals').insert([{ user_id: session.user.id, goal_text: goalText }]);
        if (error) throw error;
        fetchGoal(); 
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

  const currentBg = bgImages[currentSlide];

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
        
        {/* Background Layer with Carousel */}
        {bgImages.length > 0 ? (
          <>
            {bgImages.map((img, i) => {
              const effectType = i % 4;
              let activeClass = 'opacity-80 scale-100 translate-x-0 translate-y-0';
              let inactiveClass = 'opacity-0 pointer-events-none ';
              
              if (effectType === 0) inactiveClass += 'scale-105 translate-x-0 translate-y-0'; // Zoom out
              else if (effectType === 1) inactiveClass += 'translate-x-8 scale-100 translate-y-0'; // Slide from right
              else if (effectType === 2) inactiveClass += 'translate-y-8 scale-100 translate-x-0'; // Slide from bottom
              else inactiveClass += '-translate-x-8 scale-100 translate-y-0'; // Slide from left

              return (
                <img 
                  key={i} 
                  src={img} 
                  alt={`Goal ${i}`} 
                  className={`absolute inset-0 w-full h-full object-cover transition-all duration-1000 ease-in-out ${i === currentSlide ? activeClass : inactiveClass}`} 
                />
              );
            })}
          </>
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500 via-purple-600 to-blue-700 opacity-90" />
        )}
        
        {/* Dark Gradient Overlay */}
        <div className="absolute inset-0 bg-black/30 bg-gradient-to-b from-transparent to-black/60 z-0" />

        {/* Content Layer */}
        <div className="relative z-10 w-full px-6 pt-24 pb-10 flex flex-col items-start text-left h-full justify-start">
          
          {isEditing ? (
            <div className="w-full bg-black/40 backdrop-blur-md p-6 rounded-3xl border border-white/10 mt-4">
              <textarea
                value={goalText}
                onChange={(e) => {
                  setGoalText(e.target.value);
                  autoResize(e);
                }}
                placeholder="I am so happy and grateful now that..."
                className="w-full bg-transparent text-white text-base font-semibold placeholder:text-white/50 outline-none resize-none leading-relaxed text-left min-h-[100px]"
                autoFocus
              />
              <div className="mt-6 flex gap-3 justify-start">
                {goalId && (
                  <button 
                    onClick={() => setIsEditing(false)} 
                    className="p-3 rounded-full bg-white/10 text-white hover:bg-white/20 transition"
                  >
                    <X size={20} />
                  </button>
                )}
                <button 
                  onClick={saveGoal}
                  disabled={loading || !goalText.trim()}
                  className="flex-1 max-w-[200px] bg-white text-slate-900 py-3 rounded-2xl font-bold flex justify-center items-center gap-2 hover:bg-slate-100 transition disabled:opacity-50"
                >
                  {loading ? 'Saving...' : 'Save'} <Check size={18} strokeWidth={3} />
                </button>
              </div>
            </div>
          ) : (
            <div className="w-full mt-4 pr-12">
              <h2 className="text-base font-semibold italic text-white/95 leading-relaxed drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                "{goalText}"
              </h2>
            </div>
          )}

        </div>

        {/* Carousel Controls */}
        {bgImages.length > 1 && !isEditing && (
          <>
            {/* Dots */}
            <div className="absolute bottom-32 left-0 right-0 flex justify-center gap-1.5 z-20">
              {bgImages.map((_, i) => (
                <button 
                  key={i} 
                  onClick={() => setCurrentSlide(i)}
                  className={`h-1.5 rounded-full transition-all ${i === currentSlide ? 'w-4 bg-white shadow-md' : 'w-1.5 bg-white/50'}`} 
                />
              ))}
            </div>
          </>
        )}

        {/* Action Buttons (Right Side) */}
        {!isEditing && (
          <div className="absolute bottom-32 right-6 flex flex-col items-center gap-6 z-30">
            <button 
              onClick={() => setIsEditing(true)}
              className="text-white hover:text-white/70 transition drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]"
              title="Edit Text"
            >
              <Pencil size={24} />
            </button>
            
            <button 
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingImage}
              className={`text-white hover:text-white/70 transition drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] ${uploadingImage ? 'opacity-50 animate-pulse' : ''}`}
              title="Add Photo"
            >
              <Camera size={24} />
            </button>
            
            {bgImages.length > 0 && (
              <button 
                onClick={removeCurrentImage}
                className="text-white hover:text-white/70 transition drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]"
                title="Delete Photo"
              >
                <Trash2 size={24} />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
