import React, { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  Camera,
  ImageUp,
  RefreshCw,
  ShieldAlert,
  X,
} from 'lucide-react';

interface QrCameraScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDetected: (code: string) => void;
}

export function extractWristbandCode(rawText: string): string {
  const cleaned = rawText.trim();
  if (!cleaned) return '';

  try {
    const parsed = new URL(cleaned);
    const qrParam = parsed.searchParams.get('qr');
    if (qrParam && qrParam.trim()) {
      return qrParam.trim().toUpperCase();
    }
  } catch {
    // Not a full URL; fall back to pattern checks below
  }

  const queryMatch = cleaned.match(/[?&]qr=([^&#]+)/i);
  if (queryMatch?.[1]) {
    try {
      return decodeURIComponent(queryMatch[1]).trim().toUpperCase();
    } catch {
      return queryMatch[1].trim().toUpperCase();
    }
  }

  const codeMatch = cleaned.match(/(HMN-[A-Z0-9-]+)/i);
  if (codeMatch?.[1]) {
    return codeMatch[1].trim().toUpperCase();
  }

  return cleaned.toUpperCase();
}

export const QrCameraScannerModal: React.FC<QrCameraScannerModalProps> = ({
  isOpen,
  onClose,
  onDetected,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastScanAtRef = useRef<number>(0);
  const detectedRef = useRef<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraState, setCameraState] = useState<'starting' | 'active' | 'error'>('starting');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const handleDecodedRaw = useCallback(
    (rawData: string) => {
      if (detectedRef.current) return;
      const code = extractWristbandCode(rawData);
      if (!code) return;
      detectedRef.current = true;
      stopCamera();
      onDetected(code);
    },
    [onDetected, stopCamera]
  );

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      detectedRef.current = false;
      return;
    }

    let cancelled = false;
    detectedRef.current = false;
    setCameraState('starting');
    setErrorMessage(null);

    const startCamera = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (!cancelled) {
          setCameraState('error');
          setErrorMessage(
            'Este navegador no permite acceso directo a la cámara. Puedes subir una foto del código QR o escribir el código manualmente.'
          );
        }
        return;
      }

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: facingMode } },
            audio: false,
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        const video = videoRef.current;
        if (!video) return;

        video.srcObject = stream;
        await video.play();

        if (!cancelled) {
          setCameraState('active');
        }

        const scanFrame = (timestamp: number) => {
          if (cancelled || detectedRef.current) return;
          const v = videoRef.current;
          const canvas = canvasRef.current;

          if (
            v &&
            canvas &&
            v.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
            v.videoWidth > 0 &&
            v.videoHeight > 0 &&
            timestamp - lastScanAtRef.current >= 100
          ) {
            lastScanAtRef.current = timestamp;
            canvas.width = v.videoWidth;
            canvas.height = v.videoHeight;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
              const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const result = jsQR(imageData.data, imageData.width, imageData.height, {
                inversionAttempts: 'attemptBoth',
              });
              if (result?.data) {
                handleDecodedRaw(result.data);
                return;
              }
            }
          }

          rafRef.current = requestAnimationFrame(scanFrame);
        };

        rafRef.current = requestAnimationFrame(scanFrame);
      } catch (err) {
        if (cancelled) return;
        setCameraState('error');
        const msg = err instanceof Error ? err.name : '';
        if (msg === 'NotAllowedError' || msg === 'PermissionDeniedError') {
          setErrorMessage(
            'Permiso de cámara denegado. Habilita el acceso a la cámara en tu navegador o sube una imagen del QR.'
          );
        } else if (msg === 'NotFoundError' || msg === 'DevicesNotFoundError') {
          setErrorMessage(
            'No se encontró ninguna cámara conectada en este dispositivo. Puedes subir una imagen del QR o ingresar el código manualmente.'
          );
        } else {
          setErrorMessage(
            'No se pudo iniciar la cámara en este dispositivo. Verifica permisos o sube una imagen del QR.'
          );
        }
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [isOpen, facingMode, handleDecodedRaw, stopCamera]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMessage(null);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current || document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, img.width, img.height);
        const imageData = ctx.getImageData(0, 0, img.width, img.height);
        const result = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        });
        if (result?.data) {
          handleDecodedRaw(result.data);
        } else {
          setErrorMessage(
            'No se detectó ningún código QR legible en la imagen seleccionada.'
          );
        }
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A2540]/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-camera-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white border border-[#DCE8FF] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 bg-[#0A2540] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#0057FF] flex items-center justify-center shrink-0">
              <Camera className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 id="qr-camera-title" className="text-sm font-extrabold">
                Escanear código QR
              </h2>
              <p className="text-[11px] text-[#9EB7D9]">
                Apunta la cámara al QR grabado en tu pulsera
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Cerrar escáner"
            className="w-8 h-8 rounded-lg text-[#9EB7D9] hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-[#0A2540] border border-[#DCE8FF] flex items-center justify-center">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className={`w-full h-full object-cover ${
                cameraState === 'active' ? 'opacity-100' : 'opacity-0'
              }`}
            />

            {cameraState === 'active' && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                <div className="w-56 h-56 relative">
                  <span className="absolute top-0 left-0 w-7 h-7 border-t-4 border-l-4 border-[#0057FF] rounded-tl-xl" />
                  <span className="absolute top-0 right-0 w-7 h-7 border-t-4 border-r-4 border-[#0057FF] rounded-tr-xl" />
                  <span className="absolute bottom-0 left-0 w-7 h-7 border-b-4 border-l-4 border-[#0057FF] rounded-bl-xl" />
                  <span className="absolute bottom-0 right-0 w-7 h-7 border-b-4 border-r-4 border-[#0057FF] rounded-br-xl" />
                </div>
              </div>
            )}

            {cameraState === 'starting' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center px-6 text-white">
                <Camera className="w-8 h-8 text-[#63A4FF]" />
                <p className="text-xs font-semibold text-[#CFE2FF]">
                  Iniciando cámara...
                </p>
              </div>
            )}

            {cameraState === 'error' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center px-6 bg-[#F4F8FF]">
                <div className="w-11 h-11 rounded-xl bg-[#E8F1FF] text-[#0057FF] flex items-center justify-center">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <p className="text-xs font-semibold text-[#0A2540] leading-relaxed">
                  {errorMessage || 'No fue posible abrir la cámara.'}
                </p>
              </div>
            )}

            <canvas ref={canvasRef} className="hidden" />
          </div>

          {errorMessage && cameraState === 'active' && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700">
              {errorMessage}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() =>
                setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#BFD6FF] bg-white hover:bg-[#F4F8FF] text-xs font-bold text-[#0A2540] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#0057FF]" />
              <span>Cambiar cámara</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#BFD6FF] bg-[#F4F8FF] hover:bg-[#E8F1FF] text-xs font-bold text-[#0057FF] cursor-pointer"
            >
              <ImageUp className="w-3.5 h-3.5" />
              <span>Subir foto del QR</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
