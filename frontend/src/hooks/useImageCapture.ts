import { useState } from 'react';

export const useImageCapture = () => {
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>('');

  const captureImage = (file: File) => {
    setImage(file);
    
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    setImage(null);
    setPreview('');
  };

  return { image, preview, captureImage, clearImage };
};