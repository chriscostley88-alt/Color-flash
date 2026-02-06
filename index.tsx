
import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { Sun, Camera, Zap, Power, Repeat, Maximize, Settings2, Sparkles } from 'lucide-react';

// Added #7B00FF for UV simulation
const COLORS = [
  '#FFFFFF', '#FF3B30', '#FF9500', '#FFCC00', 
  '#4CD964', '#5AC8FA', '#007AFF', '#5856D6', 
  '#AF52DE', '#7B00FF', '#FF2D55', '#E5E5EA'
];

const UV_COLOR = '#7B00FF';

const App = () => {
  const [selectedColor, setSelectedColor] = useState('#FFFFFF');
  const [isScreenFlashOn, setIsScreenFlashOn] = useState(false);
  const [isHardwareTorchOn, setIsHardwareTorchOn] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<'user' | 'environment'>('environment');
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [hasTorch, setHasTorch] = useState(false);
  const [brightness, setBrightness] = useState(100);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const trackRef = useRef<MediaStreamTrack | null>(null);

  const isUVMode = selectedColor === UV_COLOR;

  // Initialize Camera
  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, [cameraFacing]);

  const startCamera = async () => {
    try {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
      
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: cameraFacing }
      });
      
      setStream(newStream);
      if (videoRef.current) {
        videoRef.current.srcObject = newStream;
      }

      const videoTrack = newStream.getVideoTracks()[0];
      trackRef.current = videoTrack;

      // Check for torch capability
      const capabilities = videoTrack.getCapabilities() as any;
      setHasTorch(!!capabilities.torch);
      
    } catch (err) {
      console.error("Camera access error:", err);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
  };

  const toggleTorch = async () => {
    if (!trackRef.current || !hasTorch) return;
    
    try {
      const newState = !isHardwareTorchOn;
      await trackRef.current.applyConstraints({
        advanced: [{ torch: newState }]
      } as any);
      setIsHardwareTorchOn(newState);
    } catch (err) {
      console.error("Torch error:", err);
    }
  };

  const toggleScreenFlash = () => {
    setIsScreenFlashOn(!isScreenFlashOn);
    // On mobile, this helps maximize brightness impact
    if (!isScreenFlashOn && 'wakeLock' in navigator) {
      (navigator as any).wakeLock.request('screen').catch(() => {});
    }
  };

  const flipCamera = () => {
    setCameraFacing(prev => prev === 'user' ? 'environment' : 'user');
  };

  return (
    <div className="relative h-screen w-screen bg-black overflow-hidden select-none">
      {/* Camera Preview */}
      <div className="absolute inset-0 z-0">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`w-full h-full object-cover transition-opacity duration-500 ${isScreenFlashOn ? 'opacity-20' : 'opacity-100'}`}
        />
      </div>

      {/* Screen Flash Overlay */}
      {isScreenFlashOn && (
        <div 
          className="absolute inset-0 z-50 transition-all duration-300 flex flex-col items-center justify-center cursor-pointer"
          style={{ 
            backgroundColor: selectedColor,
            opacity: brightness / 100 
          }}
          onClick={toggleScreenFlash}
        >
          <div className={`text-black/20 font-black text-6xl rotate-45 select-none pointer-events-none uppercase ${isUVMode ? 'animate-pulse' : ''}`}>
            {isUVMode ? 'UV Active' : 'Flash Active'}
          </div>
          {isUVMode && (
            <p className="mt-8 text-black/40 font-bold tracking-widest uppercase text-sm">Simulated UV Blacklight</p>
          )}
          <button 
            className="absolute bottom-12 bg-black/40 text-white px-8 py-3 rounded-full font-bold backdrop-blur-md border border-white/20"
            onClick={(e) => {
                e.stopPropagation();
                toggleScreenFlash();
            }}
          >
            DISMISS
          </button>
        </div>
      )}

      {/* UI Controls */}
      {!isScreenFlashOn && (
        <div className="absolute inset-0 z-10 flex flex-col justify-between p-6 pointer-events-none">
          {/* Top Bar */}
          <div className="flex justify-between items-center pointer-events-auto">
            <h1 className="text-2xl font-bold tracking-tight text-white drop-shadow-md flex items-center gap-2">
              <Zap className="fill-yellow-400 text-yellow-400" size={24} />
              ChromaFlash
            </h1>
            <div className="flex gap-2">
               <button 
                onClick={flipCamera}
                className="p-3 glass rounded-full text-white hover:bg-white/20 transition-colors"
              >
                <Repeat size={20} />
              </button>
            </div>
          </div>

          {/* Bottom Control Panel */}
          <div className="flex flex-col gap-6 pointer-events-auto">
            {/* Color Grid */}
            <div className="glass rounded-3xl p-4 overflow-x-auto">
              <div className="flex gap-3 min-w-max px-2">
                {COLORS.map(color => (
                  <button
                    key={color}
                    onClick={() => setSelectedColor(color)}
                    className={`relative w-12 h-12 rounded-full transition-all duration-200 active:scale-90 ${selectedColor === color ? 'active-color scale-110 shadow-lg' : 'hover:scale-105 opacity-80 hover:opacity-100'}`}
                    style={{ backgroundColor: color }}
                  >
                    {color === UV_COLOR && (
                      <span className="absolute -top-1 -right-1 bg-white text-black text-[8px] font-black px-1 rounded-sm border border-black/10">UV</span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Main Action Buttons */}
            <div className="flex items-center justify-center gap-6">
              {/* Hardware Torch (White LED) */}
              <button 
                onClick={toggleTorch}
                disabled={!hasTorch}
                className={`flex flex-col items-center justify-center w-20 h-20 rounded-2xl glass transition-all ${!hasTorch ? 'opacity-30' : 'active:scale-95'} ${isHardwareTorchOn ? 'bg-yellow-400 text-black border-none ring-4 ring-yellow-400/30' : 'text-white'}`}
              >
                <Sun size={28} />
                <span className="text-[10px] mt-1 font-bold uppercase">Torch</span>
              </button>

              {/* Main Screen Color Flash */}
              <button 
                onClick={toggleScreenFlash}
                className={`relative flex flex-col items-center justify-center w-24 h-24 rounded-full bg-white text-black shadow-xl active:scale-90 transition-all duration-300 ${isUVMode ? 'ring-4 ring-[#7B00FF]/50 ring-offset-4 ring-offset-black' : ''}`}
              >
                {isUVMode && (
                   <Sparkles className="absolute top-2 right-2 text-[#7B00FF] animate-pulse" size={16} />
                )}
                <div 
                    className={`w-10 h-10 rounded-full mb-1 border-2 border-black/10 transition-colors duration-300 ${isUVMode ? 'animate-pulse shadow-[0_0_15px_rgba(123,0,255,0.6)]' : ''}`}
                    style={{ backgroundColor: selectedColor }}
                />
                <span className="text-[10px] font-black uppercase tracking-widest">
                    {isUVMode ? 'UV FLASH' : 'FLASH'}
                </span>
              </button>

              {/* Intensity/Brightness Control */}
              <div className="flex flex-col items-center justify-center w-20 h-20 rounded-2xl glass text-white">
                <input 
                    type="range"
                    min="10"
                    max="100"
                    value={brightness}
                    onChange={(e) => setBrightness(parseInt(e.target.value))}
                    className="w-14 accent-white h-1 bg-white/20 rounded-lg appearance-none cursor-pointer"
                />
                <span className="text-[10px] mt-2 font-bold uppercase">Intensity</span>
              </div>
            </div>

            {/* Hint */}
            <p className="text-center text-white/50 text-[10px] uppercase tracking-widest font-medium pb-2">
                {isUVMode 
                    ? "UV Mode simulates blacklight via screen spectrum." 
                    : "Hardware LED is white. Use Screen Flash for colors."}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
