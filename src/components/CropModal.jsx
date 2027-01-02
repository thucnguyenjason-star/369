import { useState, useCallback } from 'react';
import Cropper from 'react-easy-crop';
import { X } from 'lucide-react';
import CelestialGlyph from './CelestialGlyph';

// Helper function to extract the cropped image
const getCroppedImg = async (imageSrc, pixelCrop) => {
  const image = new Image();
  image.src = imageSrc;
  await new Promise((resolve) => { image.onload = resolve; });

  const canvas = document.createElement('canvas');
  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;
  const ctx = canvas.getContext('2d');

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Canvas is empty'));
        return;
      }
      resolve(blob);
    }, 'image/jpeg', 0.9); // Compress to 90% quality JPEG
  });
};

export default function CropModal({ imageSrc, onCancel, onCropComplete }) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [processing, setProcessing] = useState(false);

  // Dynamic aspect ratio to match the app container exactly
  const containerWidth = Math.min(window.innerWidth, 448); // max-w-md is 448px
  const containerHeight = window.innerHeight;
  const aspect = containerWidth / containerHeight;

  const onCropCompleteHandler = useCallback((croppedArea, croppedAreaPixels) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleSave = async () => {
    try {
      setProcessing(true);
      const croppedBlob = await getCroppedImg(imageSrc, croppedAreaPixels);
      onCropComplete(croppedBlob);
    } catch (e) {
      console.error(e);
      alert('Error cropping image');
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center">
      <div className="relative w-full h-[70vh]">
        <Cropper
          image={imageSrc}
          crop={crop}
          zoom={zoom}
          aspect={aspect}
          onCropChange={setCrop}
          onCropComplete={onCropCompleteHandler}
          onZoomChange={setZoom}
          showGrid={true}
        />
      </div>

      <div className="absolute bottom-10 left-0 right-0 px-6 flex flex-col items-center gap-6">
        <input
          type="range"
          value={zoom}
          min={1}
          max={3}
          step={0.1}
          aria-labelledby="Zoom"
          onChange={(e) => setZoom(e.target.value)}
          className="w-full max-w-xs h-1 bg-white/30 rounded-lg appearance-none cursor-pointer"
        />
        
        <div className="flex justify-between w-full max-w-xs">
          <button 
            onClick={onCancel}
            disabled={processing}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/20 text-white font-semibold"
          >
            <X size={18} /> Cancel
          </button>
          
          <button 
            onClick={handleSave}
            disabled={processing}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-blue-600 text-white font-semibold"
          >
            {processing ? '...' : <CelestialGlyph name="submit" size={18} />} Save
          </button>
        </div>
      </div>
    </div>
  );
}
