import { useEffect, useRef } from 'react';
import { Download, Share2, X } from 'lucide-react';

interface StreakShareModalProps {
  profileName: string;
  cityName: string;
  fajrStreak: number;
  todayCount: number;
  onClose: () => void;
}

export function StreakShareModal({
  profileName,
  cityName,
  fajrStreak,
  todayCount,
  onClose,
}: StreakShareModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 720;
    const h = 1280;
    canvas.width = w;
    canvas.height = h;

    // Pre-dawn gradient
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#020617');
    grad.addColorStop(0.55, '#062c24');
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle horizon glow
    const glow = ctx.createRadialGradient(w / 2, h * 0.36, 20, w / 2, h * 0.36, 340);
    glow.addColorStop(0, 'rgba(245, 158, 11, 0.25)');
    glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Header badge
    ctx.fillStyle = '#10b981';
    ctx.font = 'bold 24px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RIJAL AL-FAJR  •  MEN OF THE DAWN', w / 2, 140);

    // Crescent
    ctx.beginPath();
    ctx.arc(w / 2, 290, 56, 0, Math.PI * 2);
    ctx.fillStyle = '#f59e0b';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(w / 2 + 22, 276, 48, 0, Math.PI * 2);
    ctx.fillStyle = '#041d19';
    ctx.fill();

    // Big streak number
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 170px Inter, sans-serif';
    ctx.fillText(`${fajrStreak}`, w / 2, 560);

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 34px Inter, sans-serif';
    ctx.fillText(fajrStreak === 1 ? 'DAY FAJR STREAK' : 'DAYS FAJR STREAK', w / 2, 625);

    // Profile + City
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 32px Inter, sans-serif';
    ctx.fillText(`${profileName}  •  ${cityName}`, w / 2, 740);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 26px Inter, sans-serif';
    ctx.fillText(`Today's Prayers Logged: ${todayCount} / 5`, w / 2, 800);

    // Footer domain watermark
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(160, 1080);
    ctx.lineTo(w - 160, 1080);
    ctx.stroke();

    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 30px Inter, sans-serif';
    ctx.fillText('rajialalfajar.in', w / 2, 1145);
    ctx.fillStyle = '#64748b';
    ctx.font = '500 22px Inter, sans-serif';
    ctx.fillText('Track your Namaz. Lead your community.', w / 2, 1188);
  }, [profileName, cityName, fajrStreak, todayCount]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `rijal-al-fajr-streak-${fajrStreak}d.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
      <div className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-950 p-4 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Share2 className="h-4 w-4 text-amber-400" />
            <h3 className="text-sm font-semibold text-white">Instagram Story Card</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-900 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mx-auto aspect-[9/16] max-h-[420px] overflow-hidden rounded-xl border border-slate-800">
          <canvas ref={canvasRef} className="h-full w-full object-contain" />
        </div>

        <button
          type="button"
          onClick={handleDownload}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
        >
          <Download className="h-4 w-4" />
          Download PNG for Story
        </button>
      </div>
    </div>
  );
}
