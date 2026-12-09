"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Coins,
  Sparkles,
} from "lucide-react";
import { HudSnapshot, PandaRunnerEngine } from "@/game/PandaRunnerEngine";
import { soundEngine } from "@/game/sound";

export default function PandaGame() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PandaRunnerEngine | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const [hud, setHud] = useState<HudSnapshot>({
    score: 0,
    highScore: 0,
    coins: 0,
    stage: 1,
    speedMultiplier: 1.0,
    distance: 0,
    state: "MENU",
  });

  const [soundOn, setSoundOn] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [stageBanner, setStageBanner] = useState<{
    id: number;
    stage: number;
    themeName: string;
  } | null>(null);

  // Initialize Three.js 3D Engine
  useEffect(() => {
    if (!containerRef.current) return;

    const engine = new PandaRunnerEngine(
      containerRef.current,
      (snap) => setHud(snap),
      (stage, themeName) => {
        setStageBanner({ id: Date.now(), stage, themeName });
      }
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Auto-hide stage banner after animation
  useEffect(() => {
    if (!stageBanner) return;
    const timer = setTimeout(() => setStageBanner(null), 2500);
    return () => clearTimeout(timer);
  }, [stageBanner]);

  // Keyboard Controls (Subway Surfers / Temple Run bindings)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;

      const key = e.key.toLowerCase();
      if (
        ["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)
      ) {
        e.preventDefault();
      }

      if (key === "arrowleft" || key === "a") {
        engine.moveLeft();
      } else if (key === "arrowright" || key === "d") {
        engine.moveRight();
      } else if (key === "arrowup" || key === "w" || key === " ") {
        engine.jump();
      } else if (key === "arrowdown" || key === "s") {
        engine.slide();
      } else if (key === "p" || key === "escape") {
        engine.togglePause();
      } else if (key === "enter" && engine.state !== "PLAYING") {
        engine.startGame();
      }
    };

    window.addEventListener("keydown", onKeyDown, { passive: false });
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Sync browser fullscreen state
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleSound = useCallback(() => {
    setSoundOn((prev) => {
      const next = !prev;
      soundEngine.enabled = next;
      return next;
    });
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Browser may block fullscreen if not triggered directly
    }
  }, []);

  // Touch / Swipe controls for trackpad or mobile play
  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current || !engineRef.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx > 0) engineRef.current.moveRight();
      else engineRef.current.moveLeft();
    } else {
      if (dy < 0) engineRef.current.jump();
      else engineRef.current.slide();
    }
  };

  const padScore = (n: number) => String(n).padStart(5, "0");

  return (
    <div
      className="fixed inset-0 h-screen w-screen overflow-hidden bg-[#10261c]"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Full-Screen 3D WebGL Canvas */}
      <div ref={containerRef} className="h-full w-full" />

      {/* TOP FLOATING HUD */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between p-4 sm:p-6">
        {/* Top Left: Stage, Speed & Coins */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-2xl border border-white/20 bg-black/40 px-4 py-2 backdrop-blur-md shadow-lg">
            <span className="rounded-lg bg-emerald-500/90 px-2 py-0.5 text-xs font-extrabold tracking-wider text-white">
              STAGE {hud.stage}
            </span>
            <span className="text-sm font-bold text-emerald-200">
              {hud.speedMultiplier.toFixed(2)}x
            </span>
          </div>

          <div className="flex items-center gap-2 rounded-2xl border border-amber-300/30 bg-black/40 px-4 py-2 backdrop-blur-md shadow-lg">
            <Coins className="h-4 w-4 text-amber-300" />
            <span className="font-mono text-base font-extrabold text-amber-200">
              {hud.coins}
            </span>
          </div>
        </div>

        {/* Top Right: Score, High Score & Action Buttons */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-4 rounded-2xl border border-white/20 bg-black/45 px-5 py-2 backdrop-blur-md shadow-lg">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-200/90">
              <Trophy className="h-3.5 w-3.5 text-amber-300" />
              <span>HI {padScore(hud.highScore)}</span>
            </div>
            <div className="h-4 w-px bg-white/20" />
            <div className="font-mono text-xl font-black tracking-wider text-white">
              {padScore(hud.score)}
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            {hud.state === "PLAYING" || hud.state === "PAUSED" ? (
              <button
                onClick={() => engineRef.current?.togglePause()}
                title={hud.state === "PAUSED" ? "Resume (P)" : "Pause (P)"}
                className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/20 bg-black/45 text-white backdrop-blur-md transition hover:scale-105 hover:bg-black/65 active:scale-95"
              >
                {hud.state === "PAUSED" ? (
                  <Play className="h-5 w-5 fill-white" />
                ) : (
                  <Pause className="h-5 w-5" />
                )}
              </button>
            ) : null}

            <button
              onClick={toggleSound}
              title={soundOn ? "Mute Sound" : "Enable Sound"}
              className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/20 bg-black/45 text-white backdrop-blur-md transition hover:scale-105 hover:bg-black/65 active:scale-95"
            >
              {soundOn ? (
                <Volume2 className="h-5 w-5 text-emerald-300" />
              ) : (
                <VolumeX className="h-5 w-5 text-rose-300" />
              )}
            </button>

            <button
              onClick={toggleFullscreen}
              title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
              className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/20 bg-black/45 text-white backdrop-blur-md transition hover:scale-105 hover:bg-black/65 active:scale-95"
            >
              {isFullscreen ? (
                <Minimize2 className="h-5 w-5 text-sky-300" />
              ) : (
                <Maximize2 className="h-5 w-5 text-sky-300" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* STAGE UP TOAST BANNER */}
      {stageBanner && (
        <div
          key={stageBanner.id}
          className="animate-stage-pop pointer-events-none fixed left-1/2 top-24 z-30 flex items-center gap-2.5 rounded-full border border-amber-300/40 bg-gradient-to-r from-emerald-900/90 via-teal-800/90 to-emerald-900/90 px-6 py-2.5 shadow-2xl backdrop-blur-md"
        >
          <Sparkles className="h-5 w-5 text-amber-300" />
          <span className="text-sm font-black tracking-widest text-white">
            STAGE {stageBanner.stage} — {stageBanner.themeName}
          </span>
        </div>
      )}

      {/* START MENU OVERLAY (floats cleanly over live 3D forest & ice-blue panda!) */}
      {hud.state === "MENU" && (
        <div className="fixed inset-0 z-20 flex flex-col items-center justify-between bg-gradient-to-b from-black/35 via-transparent to-black/65 p-6 pb-10 pt-24">
          <div className="animate-float-slow text-center">
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-sky-200/30 bg-sky-500/20 px-4 py-1 text-xs font-bold tracking-[0.2em] text-sky-100 backdrop-blur-md">
              3D ENDLESS FOREST RUNNER
            </div>
            <h1 className="bg-gradient-to-b from-white via-sky-100 to-emerald-200 bg-clip-text text-5xl font-black tracking-tight text-transparent drop-shadow-[0_6px_24px_rgba(0,0,0,0.65)] sm:text-7xl">
              PANDA FOREST RUN
            </h1>
          </div>

          <div className="flex flex-col items-center gap-5">
            <button
              onClick={() => engineRef.current?.startGame()}
              className="group relative flex items-center gap-3 rounded-full bg-gradient-to-r from-emerald-400 via-teal-400 to-sky-400 px-12 py-4 text-xl font-black tracking-wider text-slate-950 shadow-[0_0_40px_rgba(52,211,153,0.55)] transition hover:scale-105 hover:brightness-110 active:scale-95"
            >
              <Play className="h-6 w-6 fill-slate-950 transition-transform group-hover:translate-x-0.5" />
              PLAY NOW
            </button>

            {/* Compact Control Hints */}
            <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-white/15 bg-black/45 px-5 py-3 text-xs font-semibold text-white/90 backdrop-blur-md">
              <span className="flex items-center gap-1.5">
                <kbd className="rounded bg-white/15 px-2 py-0.5 font-mono text-sky-200">
                  A / D
                </kbd>
                <span>or</span>
                <kbd className="rounded bg-white/15 px-2 py-0.5 font-mono text-sky-200">
                  ← / →
                </kbd>
                <span className="text-white/70">Switch Lanes</span>
              </span>
              <span className="text-white/25">•</span>
              <span className="flex items-center gap-1.5">
                <kbd className="rounded bg-white/15 px-2 py-0.5 font-mono text-emerald-200">
                  Space / W / ↑
                </kbd>
                <span className="text-white/70">Jump</span>
              </span>
              <span className="text-white/25">•</span>
              <span className="flex items-center gap-1.5">
                <kbd className="rounded bg-white/15 px-2 py-0.5 font-mono text-amber-200">
                  S / ↓
                </kbd>
                <span className="text-white/70">Slide / Duck</span>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* PAUSE OVERLAY */}
      {hud.state === "PAUSED" && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/55 backdrop-blur-sm">
          <div className="flex w-full max-w-sm flex-col items-center gap-5 rounded-3xl border border-white/20 bg-slate-900/85 p-8 text-center shadow-2xl backdrop-blur-xl">
            <h2 className="text-3xl font-black tracking-wide text-white">
              PAUSED
            </h2>
            <div className="flex w-full flex-col gap-3">
              <button
                onClick={() => engineRef.current?.togglePause()}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-400 py-3.5 text-base font-black text-slate-950 transition hover:brightness-110 active:scale-95"
              >
                <Play className="h-5 w-5 fill-slate-950" />
                RESUME
              </button>
              <button
                onClick={() => engineRef.current?.startGame()}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/10 py-3 text-sm font-bold text-white transition hover:bg-white/20"
              >
                <RotateCcw className="h-4 w-4" />
                RESTART
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER OVERLAY */}
      {hud.state === "GAMEOVER" && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
          <div className="flex w-full max-w-md flex-col items-center gap-6 rounded-3xl border border-white/20 bg-slate-900/85 p-8 text-center shadow-2xl backdrop-blur-xl">
            <div>
              <p className="text-xs font-bold tracking-[0.22em] text-rose-300">
                RUN ENDED
              </p>
              <h2 className="mt-1 text-4xl font-black tracking-tight text-white">
                GAME OVER
              </h2>
            </div>

            <div className="grid w-full grid-cols-3 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-white/60">
                  Score
                </div>
                <div className="mt-1 font-mono text-2xl font-black text-white">
                  {hud.score}
                </div>
              </div>
              <div className="rounded-2xl border border-amber-300/20 bg-amber-500/10 p-3.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-200/80">
                  Coins
                </div>
                <div className="mt-1 font-mono text-2xl font-black text-amber-300">
                  {hud.coins}
                </div>
              </div>
              <div className="rounded-2xl border border-sky-300/20 bg-sky-500/10 p-3.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-200/80">
                  Best
                </div>
                <div className="mt-1 font-mono text-2xl font-black text-sky-200">
                  {hud.highScore}
                </div>
              </div>
            </div>

            <button
              onClick={() => engineRef.current?.startGame()}
              className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-400 to-sky-400 py-4 text-lg font-black tracking-wide text-slate-950 shadow-lg transition hover:scale-[1.02] hover:brightness-110 active:scale-95"
            >
              <RotateCcw className="h-5 w-5" />
              PLAY AGAIN
            </button>
            <p className="text-xs text-white/50">
              Press <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-white/80">Space</kbd> or <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-white/80">Enter</kbd> to run again
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
