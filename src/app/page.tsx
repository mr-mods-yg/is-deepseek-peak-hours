"use client";

import { useEffect, useRef, useState, useCallback } from "react";

interface StatusInfo {
  isPeak: boolean;
  activeWindowIndex: 1 | 2 | null;
  activeWindowName: string | null;
  nextEventName: string;
  remainingSeconds: number;
  hours: number;
  minutes: number;
  seconds: number;
  utcTimeStr: string;
  localTimeStr: string;
  localTimezone: string;
  dayProgressPercent: number;
}

function calculateStatus(date: Date): StatusInfo {
  const utcHours = date.getUTCHours();
  const utcMinutes = date.getUTCMinutes();
  const utcSeconds = date.getUTCSeconds();

  const currentSeconds = utcHours * 3600 + utcMinutes * 60 + utcSeconds;
  const dayProgressPercent = (currentSeconds / 86400) * 100;

  // Peak 1: 01:00 - 04:00 UTC (3600s - 14400s)
  // Peak 2: 06:00 - 10:00 UTC (21600s - 36000s)
  const peak1Start = 1 * 3600; // 01:00
  const peak1End = 4 * 3600; // 04:00
  const peak2Start = 6 * 3600; // 06:00
  const peak2End = 10 * 3600; // 10:00
  const totalDaySeconds = 24 * 3600;

  let isPeak = false;
  let activeWindowIndex: 1 | 2 | null = null;
  let remainingSeconds = 0;
  let activeWindowName: string | null = null;
  let nextEventName = "";

  if (currentSeconds < peak1Start) {
    // 00:00 -> 01:00 (Off-peak)
    isPeak = false;
    activeWindowIndex = null;
    remainingSeconds = peak1Start - currentSeconds;
    nextEventName = "Peak window (01:00 UTC)";
  } else if (currentSeconds >= peak1Start && currentSeconds < peak1End) {
    // 01:00 -> 04:00 (Peak 1)
    isPeak = true;
    activeWindowIndex = 1;
    remainingSeconds = peak1End - currentSeconds;
    activeWindowName = "Window 1 (01:00 - 04:00 UTC)";
    nextEventName = "Off-peak window (04:00 UTC)";
  } else if (currentSeconds >= peak1End && currentSeconds < peak2Start) {
    // 04:00 -> 06:00 (Off-peak)
    isPeak = false;
    activeWindowIndex = null;
    remainingSeconds = peak2Start - currentSeconds;
    nextEventName = "Peak window (06:00 UTC)";
  } else if (currentSeconds >= peak2Start && currentSeconds < peak2End) {
    // 06:00 -> 10:00 (Peak 2)
    isPeak = true;
    activeWindowIndex = 2;
    remainingSeconds = peak2End - currentSeconds;
    activeWindowName = "Window 2 (06:00 - 10:00 UTC)";
    nextEventName = "Off-peak window (10:00 UTC)";
  } else {
    // 10:00 -> 24:00 (Off-peak)
    isPeak = false;
    activeWindowIndex = null;
    remainingSeconds = totalDaySeconds - currentSeconds + peak1Start;
    nextEventName = "Peak window (01:00 UTC tomorrow)";
  }

  const hours = Math.floor(remainingSeconds / 3600);
  const minutes = Math.floor((remainingSeconds % 3600) / 60);
  const seconds = remainingSeconds % 60;

  const pad = (n: number) => n.toString().padStart(2, "0");
  const utcTimeStr = `${pad(utcHours)}:${pad(utcMinutes)}:${pad(utcSeconds)} UTC`;

  const localHours = date.getHours();
  const localMinutes = date.getMinutes();
  const localSeconds = date.getSeconds();
  const localTimeStr = `${pad(localHours)}:${pad(localMinutes)}:${pad(localSeconds)}`;

  let localTimezone = "Local Time";
  try {
    localTimezone =
      Intl.DateTimeFormat().resolvedOptions().timeZone || "Local";
  } catch {
    // fallback
  }

  return {
    isPeak,
    activeWindowIndex,
    activeWindowName,
    nextEventName,
    remainingSeconds,
    hours,
    minutes,
    seconds,
    utcTimeStr,
    localTimeStr,
    localTimezone,
    dayProgressPercent,
  };
}

function formatLocalWindow(startUtcHour: number, endUtcHour: number): string {
  if (typeof window === "undefined") {
    return `${startUtcHour.toString().padStart(2, "0")}:00 – ${endUtcHour.toString().padStart(2, "0")}:00 UTC`;
  }

  const now = new Date();
  const startDate = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      startUtcHour,
      0,
      0
    )
  );
  const endDate = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      endUtcHour,
      0,
      0
    )
  );

  const formatOptions: Intl.DateTimeFormatOptions = {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  };

  const startStr = new Intl.DateTimeFormat(undefined, formatOptions).format(
    startDate
  );
  const endStr = new Intl.DateTimeFormat(undefined, formatOptions).format(
    endDate
  );

  return `${startStr} – ${endStr} local`;
}

function renderCardToCanvas(
  canvas: HTMLCanvasElement,
  status: StatusInfo,
  siteName: string = "is-deepseek-peak-hours.vercel.app",
  localWindow1: string = "01:00 – 04:00 UTC",
  localWindow2: string = "06:00 – 10:00 UTC"
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const width = 860;
  const height = 630;
  canvas.width = width * 2; // 2x retina sharpness
  canvas.height = height * 2;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  ctx.scale(2, 2);

  // Background
  ctx.fillStyle = "#09090b";
  ctx.fillRect(0, 0, width, height);

  // Soft Ambient Glow from Top Center
  const glow = ctx.createRadialGradient(
    width / 2,
    160,
    30,
    width / 2,
    160,
    340
  );
  if (status.isPeak) {
    glow.addColorStop(0, "rgba(251, 191, 36, 0.16)");
    glow.addColorStop(1, "rgba(9, 9, 11, 0)");
  } else {
    glow.addColorStop(0, "rgba(52, 211, 153, 0.16)");
    glow.addColorStop(1, "rgba(9, 9, 11, 0)");
  }
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Outer Border Container
  ctx.strokeStyle = "#27272a";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(20, 20, width - 40, height - 40);

  // Header Left: Dot + Tracker Title
  ctx.fillStyle = status.isPeak ? "#fbbf24" : "#34d399";
  ctx.beginPath();
  ctx.arc(46, 48, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#a1a1aa";
  ctx.font = "600 12px ui-monospace, monospace";
  ctx.textAlign = "left";
  ctx.fillText("DEEPSEEK PEAK STATUS", 58, 52);

  // Header Right: Website Name Placeholder
  ctx.fillStyle = "#e4e4e7";
  ctx.font = "600 13px ui-monospace, monospace";
  ctx.textAlign = "right";
  ctx.fillText(siteName, width - 46, 52);

  // Divider Line
  ctx.strokeStyle = "#27272a";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(36, 68);
  ctx.lineTo(width - 36, 68);
  ctx.stroke();

  // Question Title
  ctx.fillStyle = "#a1a1aa";
  ctx.font = "500 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Is DeepSeek in peak hours right now?", width / 2, 98);

  // Massive Status Text (YES / NO)
  ctx.fillStyle = status.isPeak ? "#fbbf24" : "#34d399";
  ctx.font = "900 68px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  ctx.fillText(status.isPeak ? "YES" : "NO", width / 2, 160);

  const pad = (n: number) => n.toString().padStart(2, "0");
  const timerStr = `${pad(status.hours)}:${pad(status.minutes)}:${pad(status.seconds)}`;
  const hoursMins = `${pad(status.hours)}:${pad(status.minutes)} hrs`;

  // Countdown Box
  const prefixText = status.isPeak ? "ending in" : "starting in";
  const boxWidth = 370;
  const boxHeight = 40;
  const boxX = (width - boxWidth) / 2;
  const boxY = 184;

  ctx.fillStyle = "#18181b";
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxWidth, boxHeight, 8);
  ctx.fill();
  ctx.strokeStyle = "#27272a";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.font = "500 14px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillStyle = "#d4d4d8";
  ctx.textAlign = "left";
  ctx.fillText(prefixText, boxX + 16, boxY + 25);

  ctx.font = "700 19px ui-monospace, monospace";
  ctx.fillStyle = status.isPeak ? "#fbbf24" : "#34d399";
  ctx.fillText(timerStr, boxX + 96, boxY + 26);

  ctx.font = "500 12px ui-monospace, monospace";
  ctx.fillStyle = "#71717a";
  ctx.fillText(`(${hoursMins})`, boxX + 222, boxY + 25);

  // Subtext: Current / Next window
  ctx.font = "500 12px ui-monospace, monospace";
  ctx.fillStyle = "#a1a1aa";
  ctx.textAlign = "center";
  const windowSubtext = status.isPeak
    ? `Current window: ${status.activeWindowName}`
    : `Next: ${status.nextEventName}`;
  ctx.fillText(windowSubtext, width / 2, 248);

  // 24h UTC Day Map Box
  const mapW = width - 92;
  const mapX = 46;
  const mapBoxY = 270;
  const mapBoxH = 74;

  ctx.fillStyle = "rgba(24, 24, 27, 0.85)";
  ctx.beginPath();
  ctx.roundRect(mapX, mapBoxY, mapW, mapBoxH, 12);
  ctx.fill();
  ctx.strokeStyle = "#27272a";
  ctx.lineWidth = 1;
  ctx.stroke();

  // Map Title & Legend
  ctx.font = "600 12px ui-monospace, monospace";
  ctx.fillStyle = "#e4e4e7";
  ctx.textAlign = "left";
  ctx.fillText("24h UTC Day Map", mapX + 16, mapBoxY + 22);

  // Legend
  ctx.textAlign = "right";
  ctx.fillStyle = "#fbbf24";
  ctx.fillRect(mapX + mapW - 142, mapBoxY + 14, 8, 8);
  ctx.fillStyle = "#a1a1aa";
  ctx.font = "500 11px ui-monospace, monospace";
  ctx.fillText("Peak", mapX + mapW - 102, mapBoxY + 21);

  ctx.fillStyle = "#27272a";
  ctx.fillRect(mapX + mapW - 86, mapBoxY + 14, 8, 8);
  ctx.fillStyle = "#a1a1aa";
  ctx.fillText("Off-Peak", mapX + mapW - 16, mapBoxY + 21);

  // Progress Bar Track
  const barInnerX = mapX + 16;
  const barInnerW = mapW - 32;
  const barY = mapBoxY + 34;
  const barHeight = 22;

  ctx.fillStyle = "#09090b";
  ctx.beginPath();
  ctx.roundRect(barInnerX, barY, barInnerW, barHeight, 6);
  ctx.fill();
  ctx.strokeStyle = "#27272a";
  ctx.stroke();

  // Peak 1: 01:00 -> 04:00 (1/24 to 4/24)
  const p1Left = barInnerX + (1 / 24) * barInnerW;
  const p1Width = (3 / 24) * barInnerW;
  ctx.fillStyle = "rgba(251, 191, 36, 0.35)";
  ctx.fillRect(p1Left, barY, p1Width, barHeight);
  ctx.strokeStyle = "rgba(251, 191, 36, 0.7)";
  ctx.strokeRect(p1Left, barY, p1Width, barHeight);

  // Peak 2: 06:00 -> 10:00 (6/24 to 10/24)
  const p2Left = barInnerX + (6 / 24) * barInnerW;
  const p2Width = (4 / 24) * barInnerW;
  ctx.fillStyle = "rgba(251, 191, 36, 0.35)";
  ctx.fillRect(p2Left, barY, p2Width, barHeight);
  ctx.strokeStyle = "rgba(251, 191, 36, 0.7)";
  ctx.strokeRect(p2Left, barY, p2Width, barHeight);

  // Current Time Needle
  const needleX = barInnerX + (status.dayProgressPercent / 100) * barInnerW;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(needleX, barY - 2);
  ctx.lineTo(needleX, barY + barHeight + 2);
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(needleX, barY - 3, 3, 0, Math.PI * 2);
  ctx.fill();

  // Two Peak Windows Cards Below Day Map (Left to Right)
  const cardY = mapBoxY + mapBoxH + 14;
  const cardGap = 14;
  const cardWidth = (mapW - cardGap) / 2;
  const cardHeight = 84;

  // Window 1 Card (Left)
  const w1X = mapX;
  const isW1Active = status.activeWindowIndex === 1;
  ctx.fillStyle = isW1Active ? "rgba(251, 191, 36, 0.08)" : "#131316";
  ctx.beginPath();
  ctx.roundRect(w1X, cardY, cardWidth, cardHeight, 10);
  ctx.fill();
  ctx.strokeStyle = isW1Active ? "rgba(251, 191, 36, 0.6)" : "#27272a";
  ctx.lineWidth = isW1Active ? 1.5 : 1;
  ctx.stroke();

  ctx.font = "600 11px ui-monospace, monospace";
  ctx.fillStyle = "#a1a1aa";
  ctx.textAlign = "left";
  ctx.fillText("Peak Window 1", w1X + 16, cardY + 22);

  if (isW1Active) {
    ctx.font = "700 9px ui-monospace, monospace";
    ctx.fillStyle = "#fbbf24";
    ctx.textAlign = "right";
    ctx.fillText("● ACTIVE", w1X + cardWidth - 16, cardY + 22);
  }

  ctx.font = "700 16px ui-monospace, monospace";
  ctx.fillStyle = "#f4f4f5";
  ctx.textAlign = "left";
  ctx.fillText("01:00 – 04:00 UTC", w1X + 16, cardY + 46);

  ctx.font = "500 11px ui-monospace, monospace";
  ctx.fillStyle = "#71717a";
  ctx.fillText(localWindow1, w1X + 16, cardY + 68);

  // Window 2 Card (Right)
  const w2X = mapX + cardWidth + cardGap;
  const isW2Active = status.activeWindowIndex === 2;
  ctx.fillStyle = isW2Active ? "rgba(251, 191, 36, 0.08)" : "#131316";
  ctx.beginPath();
  ctx.roundRect(w2X, cardY, cardWidth, cardHeight, 10);
  ctx.fill();
  ctx.strokeStyle = isW2Active ? "rgba(251, 191, 36, 0.6)" : "#27272a";
  ctx.lineWidth = isW2Active ? 1.5 : 1;
  ctx.stroke();

  ctx.font = "600 11px ui-monospace, monospace";
  ctx.fillStyle = "#a1a1aa";
  ctx.textAlign = "left";
  ctx.fillText("Peak Window 2", w2X + 16, cardY + 22);

  if (isW2Active) {
    ctx.font = "700 9px ui-monospace, monospace";
    ctx.fillStyle = "#fbbf24";
    ctx.textAlign = "right";
    ctx.fillText("● ACTIVE", w2X + cardWidth - 16, cardY + 22);
  }

  ctx.font = "700 16px ui-monospace, monospace";
  ctx.fillStyle = "#f4f4f5";
  ctx.textAlign = "left";
  ctx.fillText("06:00 – 10:00 UTC", w2X + 16, cardY + 46);

  ctx.font = "500 11px ui-monospace, monospace";
  ctx.fillStyle = "#71717a";
  ctx.fillText(localWindow2, w2X + 16, cardY + 68);

  // Live Reference Clocks Bar
  const clockY = cardY + cardHeight + 14;
  const clockH = 42;
  ctx.fillStyle = "rgba(24, 24, 27, 0.5)";
  ctx.beginPath();
  ctx.roundRect(mapX, clockY, mapW, clockH, 10);
  ctx.fill();
  ctx.strokeStyle = "#27272a";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.font = "500 12px ui-monospace, monospace";
  ctx.fillStyle = "#a1a1aa";
  ctx.textAlign = "center";
  ctx.fillText(
    `UTC Clock: ${status.utcTimeStr}    •    ${status.localTimezone}: ${status.localTimeStr}`,
    width / 2,
    clockY + 26
  );
}

export default function Home() {
  const [status, setStatus] = useState<StatusInfo | null>(null);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const websiteName = "is-deepseek-peak-hours.vercel.app";
  const [localWindow1, setLocalWindow1] = useState<string>("01:00 – 04:00 UTC");
  const [localWindow2, setLocalWindow2] = useState<string>("06:00 – 10:00 UTC");

  const hiddenCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const updateCard = useCallback(
    (currentStatus: StatusInfo) => {
      if (hiddenCanvasRef.current) {
        renderCardToCanvas(
          hiddenCanvasRef.current,
          currentStatus,
          websiteName,
          localWindow1,
          localWindow2
        );
      }
    },
    [websiteName, localWindow1, localWindow2]
  );

  useEffect(() => {
    const update = () => {
      const now = new Date();
      const newStatus = calculateStatus(now);
      setStatus(newStatus);
      updateCard(newStatus);
    };

    update();
    setLocalWindow1(formatLocalWindow(1, 4));
    setLocalWindow2(formatLocalWindow(6, 10));

    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [updateCard]);

  const handleDownloadImage = () => {
    let canvas = hiddenCanvasRef.current;
    if (!canvas && status) {
      canvas = document.createElement("canvas");
      renderCardToCanvas(
        canvas,
        status,
        websiteName,
        localWindow1,
        localWindow2
      );
    } else if (canvas && status) {
      renderCardToCanvas(
        canvas,
        status,
        websiteName,
        localWindow1,
        localWindow2
      );
    }

    if (canvas) {
      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.download = `deepseek-peak-status-${new Date().toISOString().slice(0, 19).replace(/:/g, "-")}.png`;
      link.href = dataUrl;
      link.click();
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 2000);
    }
  };

  if (!status) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center bg-zinc-950 text-zinc-100 p-6 relative overflow-hidden font-sans">
        {/* Background glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-zinc-800/20 rounded-full blur-3xl pointer-events-none" />

        {/* Futuristic Multi-Ring Spinner */}
        <div className="relative flex flex-col items-center justify-center gap-6 z-10">
          <div className="relative w-20 h-20 flex items-center justify-center">
            {/* Outer smooth gradient rotating ring */}
            <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-amber-400 border-r-emerald-400 animate-spin-slow opacity-90 shadow-[0_0_20px_rgba(251,191,36,0.2)]" />

            {/* Inner counter-rotating dashed ring */}
            <div className="absolute inset-2 rounded-full border-2 border-dashed border-zinc-700 border-b-zinc-200 animate-spin-reverse opacity-75" />

            {/* Center pulsing core beacon */}
            <div className="w-4 h-4 rounded-full bg-gradient-to-tr from-amber-400 to-emerald-400 animate-beacon shadow-[0_0_15px_rgba(52,211,153,0.6)]" />
          </div>

          {/* Minimalist Loading Label */}
          <div className="flex flex-col items-center gap-1.5 text-center">
            <span className="text-xs font-mono font-semibold tracking-widest uppercase text-zinc-300">
              Syncing Schedule...
            </span>
          </div>
        </div>
      </main>
    );
  }

  const pad = (n: number) => n.toString().padStart(2, "0");
  const formattedCountdown = `${pad(status.hours)}:${pad(status.minutes)}:${pad(status.seconds)}`;
  const hoursMinsText = `${pad(status.hours)}:${pad(status.minutes)}`;

  return (
    <div className="min-h-screen flex flex-col justify-between bg-zinc-950 text-zinc-100 selection:bg-zinc-800 relative overflow-hidden font-sans">
      {/* Hidden canvas for direct background rendering */}
      <canvas ref={hiddenCanvasRef} className="hidden" />

      {/* Subtle background glow depending on status */}
      <div
        className={`pointer-events-none absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] rounded-full blur-[140px] opacity-20 transition-all duration-1000 ${
          status.isPeak ? "bg-amber-500" : "bg-emerald-500"
        }`}
      />

      {/* Header */}
      <header className="w-full max-w-4xl mx-auto px-6 pt-8 pb-4 flex items-center justify-between z-10">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-2.5 h-2.5 rounded-full transition-colors duration-500 ${
              status.isPeak
                ? "bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.6)]"
                : "bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.6)]"
            }`}
          />
          <span className="text-xs font-mono tracking-wider uppercase text-zinc-400">
            DeepSeek Peak Status
          </span>
        </div>

        {/* Right Corner: Website Name Placeholder & Download PNG Button */}
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline-block text-xs font-mono text-zinc-400 border border-zinc-800 bg-zinc-900/50 px-2.5 py-1.5 rounded-md">
            {websiteName}
          </span>

          {/* Download PNG Button */}
          <button
            onClick={handleDownloadImage}
            className="text-xs font-mono px-4 py-2 rounded-full border border-zinc-700 bg-zinc-100 hover:bg-white text-zinc-950 transition-all duration-150 flex items-center gap-2 cursor-pointer active:scale-95 shadow-sm font-semibold"
            title="Download status image (.png)"
          >
            {downloadSuccess ? (
              <>
                <svg
                  className="w-3.5 h-3.5 text-emerald-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="3"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
                <span>Downloaded!</span>
              </>
            ) : (
              <>
                <svg
                  className="w-3.5 h-3.5 text-zinc-900"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2.4"
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                  />
                </svg>
                <span>Download PNG</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-12 max-w-3xl mx-auto w-full z-10 text-center">
        {/* Main Question Label */}
        <p className="text-sm md:text-base font-mono tracking-wide text-zinc-400 mb-2">
          Is DeepSeek in peak hours right now?
        </p>

        {/* Hero YES / NO */}
        <div className="relative my-4">
          <h1
            className={`text-8xl md:text-9xl font-black tracking-tighter select-none transition-colors duration-700 ${
              status.isPeak
                ? "text-amber-400 drop-shadow-[0_0_35px_rgba(251,191,36,0.25)]"
                : "text-emerald-400 drop-shadow-[0_0_35px_rgba(52,211,153,0.25)]"
            }`}
          >
            {status.isPeak ? "YES" : "NO"}
          </h1>
        </div>

        {/* Primary Subtext Prompt Result */}
        <div className="mt-2 mb-8 flex flex-col items-center gap-2">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-900/80 border border-zinc-800/80 shadow-inner">
            <span className="text-base md:text-lg text-zinc-300 font-medium">
              {status.isPeak ? "ending in" : "starting in"}
            </span>
            <span
              className={`font-mono text-xl md:text-2xl font-bold tracking-tight ${
                status.isPeak ? "text-amber-400" : "text-emerald-400"
              }`}
            >
              {formattedCountdown}
            </span>
            <span className="text-xs font-mono text-zinc-500 self-end pb-0.5">
              ({hoursMinsText} hrs)
            </span>
          </div>

          <p className="text-xs text-zinc-400 font-mono mt-1">
            {status.isPeak
              ? `Current window: ${status.activeWindowName}`
              : `Next: ${status.nextEventName}`}
          </p>
        </div>

        {/* 24-Hour Visual Timeline Bar */}
        <div className="w-full bg-zinc-900/90 border border-zinc-800/80 rounded-2xl p-5 mb-8 backdrop-blur-sm">
          <div className="flex items-center justify-between text-xs font-mono text-zinc-400 mb-3">
            <div className="flex items-center gap-1.5">
              <span className="text-zinc-300 font-medium">24h UTC Day Map</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-xs bg-amber-400/80"></span>
                <span>Peak</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-xs bg-zinc-800"></span>
                <span>Off-Peak</span>
              </span>
            </div>
          </div>

          {/* Timeline Bar */}
          <div className="relative h-6 w-full bg-zinc-950 rounded-lg overflow-hidden border border-zinc-800 flex items-center">
            {/* Peak 1: 01:00 - 04:00 (1/24 to 4/24 -> 4.16% to 16.66%) */}
            <div
              className="absolute top-0 bottom-0 bg-amber-500/30 border-x border-amber-500/50"
              style={{ left: `${(1 / 24) * 100}%`, width: `${(3 / 24) * 100}%` }}
              title="Peak 1: 01:00 - 04:00 UTC"
            />

            {/* Peak 2: 06:00 - 10:00 (6/24 to 10/24 -> 25% to 41.66%) */}
            <div
              className="absolute top-0 bottom-0 bg-amber-500/30 border-x border-amber-500/50"
              style={{ left: `${(6 / 24) * 100}%`, width: `${(4 / 24) * 100}%` }}
              title="Peak 2: 06:00 - 10:00 UTC"
            />

            {/* Current Time Needle */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-white z-20 shadow-[0_0_8px_#ffffff]"
              style={{ left: `${status.dayProgressPercent}%` }}
            >
              <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-white rounded-full"></div>
            </div>
          </div>
        </div>

        {/* Schedule & Info Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full text-left">
          {/* Peak Window 1 Card */}
          <div
            className={`p-4 rounded-xl border transition-colors ${
              status.activeWindowIndex === 1
                ? "bg-amber-950/20 border-amber-500/40 ring-1 ring-amber-500/20"
                : "bg-zinc-900/60 border-zinc-800/80"
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-mono text-zinc-400">Peak Window 1</span>
              {status.activeWindowIndex === 1 && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-400/10 text-amber-400 border border-amber-400/20">
                  Active
                </span>
              )}
            </div>
            <div className="text-base font-mono font-semibold text-zinc-100">
              01:00 – 04:00 <span className="text-xs font-normal text-zinc-400">UTC</span>
            </div>
            <div className="text-xs text-zinc-400 mt-1 font-mono">{localWindow1}</div>
          </div>

          {/* Peak Window 2 Card */}
          <div
            className={`p-4 rounded-xl border transition-colors ${
              status.activeWindowIndex === 2
                ? "bg-amber-950/20 border-amber-500/40 ring-1 ring-amber-500/20"
                : "bg-zinc-900/60 border-zinc-800/80"
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-mono text-zinc-400">Peak Window 2</span>
              {status.activeWindowIndex === 2 && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-400/10 text-amber-400 border border-amber-400/20">
                  Active
                </span>
              )}
            </div>
            <div className="text-base font-mono font-semibold text-zinc-100">
              06:00 – 10:00 <span className="text-xs font-normal text-zinc-400">UTC</span>
            </div>
            <div className="text-xs text-zinc-400 mt-1 font-mono">{localWindow2}</div>
          </div>
        </div>

        {/* Live Reference Clocks */}
        <div className="mt-4 p-3.5 rounded-xl bg-zinc-900/40 border border-zinc-800/60 w-full flex flex-wrap items-center justify-around gap-4 text-xs font-mono text-zinc-400">
          <div>
            <span className="text-zinc-400">UTC Clock: </span>
            <span className="text-zinc-200 font-semibold">{status.utcTimeStr}</span>
          </div>
          <div className="hidden sm:block text-zinc-700">•</div>
          <div>
            <span className="text-zinc-400">{status.localTimezone}: </span>
            <span className="text-zinc-200 font-semibold">{status.localTimeStr}</span>
          </div>
        </div>
      </main>

      {/* Minimal Footer */}
      <footer className="w-full max-w-4xl mx-auto px-6 py-6 text-xs text-zinc-400 font-mono border-t border-zinc-900 flex flex-col sm:flex-row items-center justify-between gap-3 z-10">
        <div className="flex items-center justify-center sm:justify-start gap-1.5">
          <span>Made by</span>
          <a
            href="https://mrmods.vercel.app"
            target="_blank"
            rel="noopener noreferrer"
            className="text-zinc-200 hover:text-white underline underline-offset-4 decoration-zinc-700 hover:decoration-zinc-400 font-medium transition-colors"
          >
            Yash Garg
          </a>
        </div>
        <div className="text-zinc-400 text-center sm:text-right">
          DeepSeek API offers up to 50%–75% discounts during off-peak hours.
        </div>
      </footer>
    </div>
  );
}
