import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Upload, ArrowLeft, X } from 'lucide-react';
import { Button } from '../../components/shared/Button';
import { Input } from '../../components/shared/Input';
import { useGeolocation } from '../../hooks/useGeolocation';
import { useImageCapture } from '../../hooks/useImageCapture';
import { leakAPI } from '../../services/api';
import { useAuthStore } from '../../stores/authStore';

export const ReportLeak: React.FC = () => {
  const navigate = useNavigate();
  const { location, error: gpsError, loading: gpsLoading, getLocation } = useGeolocation();
  const { image, preview, captureImage, clearImage } = useImageCapture();

  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    address: '',
    landmark: '',
    severity: 'MODERATE',
    category: 'PIPE_BURST',
    flowRate: 'STREAM',
    description: '',
    estimatedDuration: 24
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showCamera, setShowCamera] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // ✅ NEW: Handle file upload
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      captureImage(file);
      setStep(2);
      getLocation();
    }
  };

  // ✅ NEW: Open camera
  const handleOpenCamera = async () => {
    setShowCamera(true);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { 
          facingMode: 'environment', // Use back camera on mobile
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        }
      });
      
      setStream(mediaStream);
      
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.play();
      }
    } catch (err: any) {
      console.error('Camera error:', err);
      setError('Failed to access camera. Please use "Upload Photo" instead.');
      setShowCamera(false);
    }
  };

  // ✅ NEW: Capture photo from camera
  const handleCapturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    const context = canvas.getContext('2d');
    if (context) {
      context.drawImage(video, 0, 0);
      
      canvas.toBlob((blob) => {
        if (blob) {
          const file = new File([blob], `leak-${Date.now()}.jpg`, { type: 'image/jpeg' });
          captureImage(file);
          handleCloseCamera();
          setStep(2);
          getLocation();
        }
      }, 'image/jpeg', 0.9);
    }
  };

  // ✅ NEW: Close camera
  const handleCloseCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setShowCamera(false);
  };

  const handleContinueToDetails = () => {
    if (!location) {
      setError('Please enable location access');
      return;
    }
    setStep(3);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!image || !location) return;

    setIsSubmitting(true);
    setError('');

    try {
      const data = new FormData();
      data.append('photo', image);
      data.append('latitude', location.latitude.toString());
      data.append('longitude', location.longitude.toString());
      data.append('address', formData.address);
      data.append('landmark', formData.landmark);
      data.append('severity', formData.severity);
      data.append('category', formData.category);
      data.append('flowRate', formData.flowRate);
      data.append('description', formData.description);
      data.append('estimatedDuration', formData.estimatedDuration.toString());

      const response = await leakAPI.createLeak(data);

      await useAuthStore.getState().refreshUser();

      navigate('/citizen/dashboard', {
        state: { 
          message: 'Leak reported successfully! +10 points',
          leak: response.data.leak,
          refreshData: true
        }
      });

    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to report leak');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-primary-500 text-white p-4">
        <div className="max-w-2xl mx-auto flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-primary-600 rounded-lg">
            <ArrowLeft size={24} />
          </button>
          <div>
            <h1 className="text-2xl font-bold">Report Water Leak</h1>
            <p className="text-primary-100 text-sm mt-1">Help save water in your community</p>
          </div>
        </div>
      </div>

      {/* Progress Steps */}
      <div className="max-w-2xl mx-auto mt-6 px-4">
        <div className="flex items-center justify-between mb-8">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center flex-1">
              <div className={`
                w-10 h-10 rounded-full flex items-center justify-center font-bold
                ${step >= s ? 'bg-primary-500 text-white' : 'bg-gray-300 text-gray-600'}
              `}>
                {s}
              </div>
              {s < 3 && (
                <div className={`h-1 flex-1 mx-2 ${step > s ? 'bg-primary-500' : 'bg-gray-300'}`} />
              )}
            </div>
          ))}
        </div>

        {/* STEP 1: Photo Capture/Upload */}
        {step === 1 && !showCamera && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-bold mb-4">📸 Add Leak Photo</h2>
            <p className="text-gray-600 mb-6">
              Take a photo or upload from your device. GPS must be enabled.
            </p>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                <p className="text-red-800 text-sm">{error}</p>
              </div>
            )}

            {!preview ? (
              <div className="space-y-4">
                {/* ✅ OPTION 1: CAPTURE WITH CAMERA */}
                <button
                  onClick={handleOpenCamera}
                  className="w-full bg-gradient-to-r from-primary-500 to-primary-600 text-white p-6 rounded-lg hover:from-primary-600 hover:to-primary-700 transition flex flex-col items-center gap-3 shadow-md"
                >
                  <Camera size={48} />
                  <div className="text-center">
                    <div className="font-bold text-lg">📷 Capture Photo</div>
                    <div className="text-sm text-primary-100 mt-1">Use device camera</div>
                  </div>
                </button>

                {/* ✅ OPTION 2: UPLOAD FROM DEVICE */}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full bg-white border-2 border-primary-500 text-primary-600 p-6 rounded-lg hover:bg-primary-50 transition flex flex-col items-center gap-3"
                >
                  <Upload size={48} />
                  <div className="text-center">
                    <div className="font-bold text-lg">📁 Upload Photo</div>
                    <div className="text-sm text-gray-600 mt-1">Choose from gallery</div>
                  </div>
                </button>

                {/* Hidden file inputs */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,image/heic,image/heif"
                  onChange={handleFileChange}
                  className="hidden"
                />

                {/* Tips */}
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm">
                  <p className="font-medium text-yellow-800 mb-2">📌 Tips for best results:</p>
                  <ul className="list-disc list-inside text-yellow-700 space-y-1">
                    <li>Enable GPS/Location on your device</li>
                    <li>Take photo at the leak location</li>
                    <li>Ensure good lighting</li>
                    <li>Capture the water flow clearly</li>
                    <li>Photo must be recent (within 24 hours)</li>
                  </ul>
                </div>
              </div>
            ) : (
              // Preview uploaded/captured image
              <div>
                <img src={preview} alt="Leak" className="w-full rounded-lg mb-4 max-h-96 object-cover" />
                <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
                  <p className="text-green-800 text-sm flex items-center gap-2">
                    <span className="text-xl">✅</span>
                    Photo loaded! Size: {((image?.size || 0) / 1024).toFixed(0)} KB
                  </p>
                </div>
                <div className="flex gap-3">
                  <Button onClick={clearImage} variant="secondary" className="flex-1">
                    <X size={16} className="mr-2" />
                    Remove
                  </Button>
                  <Button onClick={handleContinueToDetails} className="flex-1">
                    Continue →
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ✅ CAMERA VIEW */}
        {showCamera && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">📷 Camera</h2>
              <button 
                onClick={handleCloseCamera}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <X size={24} />
              </button>
            </div>

            <div className="relative bg-black rounded-lg overflow-hidden mb-4">
              <video 
                ref={videoRef}
                autoPlay 
                playsInline
                className="w-full h-auto"
                style={{ maxHeight: '60vh' }}
              />
              
              {/* Camera overlay guide */}
              <div className="absolute inset-0 pointer-events-none">
                <div className="absolute inset-4 border-2 border-white/50 rounded-lg"></div>
                <div className="absolute bottom-4 left-0 right-0 text-center">
                  <div className="bg-black/50 text-white px-4 py-2 rounded-lg inline-block text-sm">
                    Position leak within the frame
                  </div>
                </div>
              </div>
            </div>

            <canvas ref={canvasRef} className="hidden" />

            <div className="flex gap-3">
              <Button 
                onClick={handleCloseCamera} 
                variant="secondary" 
                className="flex-1"
              >
                Cancel
              </Button>
              <Button 
                onClick={handleCapturePhoto}
                className="flex-1 bg-green-500 hover:bg-green-600"
              >
                <Camera size={20} className="mr-2" />
                Capture Photo
              </Button>
            </div>

            <p className="text-xs text-gray-500 text-center mt-3">
              Make sure you're at the leak location for accurate GPS
            </p>
          </div>
        )}

        {/* STEP 2: GPS Location (same as before) */}
        {step === 2 && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-bold mb-4">📍 Confirm Location</h2>

            {gpsLoading && (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto mb-4"></div>
                <p className="text-gray-600">Getting your location...</p>
              </div>
            )}

            {gpsError && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                <p className="text-red-800">❌ {gpsError}</p>
                <Button onClick={getLocation} variant="secondary" className="mt-3">
                  Try Again
                </Button>
              </div>
            )}

            {location && (
              <div className="space-y-4">
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <p className="text-green-800 font-medium">✅ Location captured!</p>
                  <p className="text-sm text-green-700 mt-1">
                    Lat: {location.latitude.toFixed(6)}, Lng: {location.longitude.toFixed(6)}
                  </p>
                  <p className="text-xs text-green-600 mt-1">
                    Accuracy: ±{Math.round(location.accuracy)}m
                  </p>
                </div>

                <Button onClick={() => setStep(3)} className="w-full">
                  Continue to Details
                </Button>
              </div>
            )}
          </div>
        )}

        {/* STEP 3: Leak Details (keep as before) */}
        {step === 3 && (
          <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md p-6 space-y-6">
            <h2 className="text-xl font-bold">📝 Leak Details</h2>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-red-800">{error}</p>
              </div>
            )}

            <Input
              label="Address / Area"
              placeholder="e.g., MG Road, Sector 15"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              required
            />

            <Input
              label="Landmark (Optional)"
              placeholder="e.g., Near City Hospital"
              value={formData.landmark}
              onChange={(e) => setFormData({ ...formData, landmark: e.target.value })}
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Severity</label>
              <div className="grid grid-cols-4 gap-2">
                {['MINOR', 'MODERATE', 'SEVERE', 'CRITICAL'].map((sev) => (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => setFormData({ ...formData, severity: sev })}
                    className={`
                      p-3 rounded-lg text-sm font-medium transition
                      ${formData.severity === sev
                        ? 'bg-primary-500 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }
                    `}
                  >
                    {sev}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Leak Type</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="PIPE_BURST">Pipe Burst</option>
                <option value="TAP_LEAK">Tap Leak</option>
                <option value="UNDERGROUND">Underground Leak</option>
                <option value="VALVE_LEAK">Valve Leak</option>
                <option value="METER_LEAK">Meter Leak</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Flow Rate</label>
              <div className="grid grid-cols-4 gap-2">
                {['DRIP', 'STREAM', 'GUSH', 'FLOOD'].map((flow) => (
                  <button
                    key={flow}
                    type="button"
                    onClick={() => setFormData({ ...formData, flowRate: flow })}
                    className={`
                      p-3 rounded-lg text-sm font-medium transition
                      ${formData.flowRate === flow
                        ? 'bg-primary-500 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }
                    `}
                  >
                    {flow}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                How long has it been leaking?
              </label>
              <select
                value={formData.estimatedDuration}
                onChange={(e) => setFormData({ ...formData, estimatedDuration: parseInt(e.target.value) })}
                className="w-full p-3 border border-gray-300 rounded-lg"
              >
                <option value={1}>Less than 1 hour</option>
                <option value={6}>About 6 hours</option>
                <option value={12}>About 12 hours</option>
                <option value={24}>About 1 day</option>
                <option value={72}>2-3 days</option>
                <option value={168}>About a week</option>
                <option value={720}>More than a month</option>
              </select>
            </div>

            <Input
              label="Additional Notes (Optional)"
              placeholder="Any other details..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />

            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                onClick={() => setStep(2)}
                variant="secondary"
                className="flex-1"
              >
                Back
              </Button>
              <Button
                type="submit"
                className="flex-1"
                isLoading={isSubmitting}
              >
                Submit Report
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};