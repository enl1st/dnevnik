'use client';

import { useEffect } from 'react';

/**
 * Локальные библиотеки из plugins/dist (без CDN).
 * Подключаем только то, что реально нужно интерфейсу: анимации появления,
 * мягкий скролл и Lucide для <i data-lucide>. Всё отключается при
 * prefers-reduced-motion и не мешает работе React.
 */
const BASE = `${process.env.NEXT_PUBLIC_BASE_PATH || ''}/plugins/dist/`;
const CSS = ['animate.min.css', 'aos.css'];
const JS = ['aos.js', 'gsap.min.js', 'scrolltrigger.min.js', 'lenis.min.js', 'lucide.min.js'];

function loadScript(src: string): Promise<void> {
  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[data-lib="${src}"]`);
    if (existing) {
      if (existing.dataset.loaded === '1') resolve();
      else existing.addEventListener('load', () => resolve(), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = `${BASE}${src}`;
    script.async = false;
    script.dataset.lib = src;
    script.onload = () => {
      script.dataset.loaded = '1';
      resolve();
    };
    script.onerror = () => resolve();
    document.head.appendChild(script);
  });
}

export function SiteEnhancements() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;

    for (const file of CSS) {
      if (document.querySelector(`link[data-lib="${file}"]`)) continue;
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = `${BASE}${file}`;
      link.dataset.lib = file;
      document.head.appendChild(link);
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    void (async () => {
      for (const file of JS) await loadScript(file);

      const w = window as unknown as {
        AOS?: { init: (options?: Record<string, unknown>) => void };
        gsap?: {
          from: (target: string | Element, vars: Record<string, unknown>) => void;
          registerPlugin?: (plugin: unknown) => void;
        };
        ScrollTrigger?: unknown;
        Lenis?: new (options?: Record<string, unknown>) => { raf: (time: number) => void };
        lucide?: { createIcons: () => void };
      };

      w.lucide?.createIcons?.();

      // Если движение не нужно или AOS не загрузился — убираем скрывающие атрибуты,
      // чтобы контент никогда не оставался невидимым.
      if (reduced || !w.AOS) {
        document.querySelectorAll('[data-aos]').forEach((el) => el.removeAttribute('data-aos'));
        return;
      }

      w.AOS.init({
        duration: 650,
        easing: 'ease-out-cubic',
        offset: 40,
        once: true,
      });

      if (w.Lenis) {
        const lenis = new w.Lenis({ duration: 1.05, smoothWheel: true, wheelMultiplier: 0.9 });
        const raf = (time: number) => {
          lenis.raf(time);
          requestAnimationFrame(raf);
        };
        requestAnimationFrame(raf);
      }

      if (w.gsap && w.ScrollTrigger) {
        w.gsap.registerPlugin?.(w.ScrollTrigger);
        const hero = document.querySelector('[data-hero]');
        if (hero) {
          w.gsap.from(hero, { y: 18, opacity: 0, duration: 0.65, ease: 'power2.out' });
        }
      }
    })();
  }, []);

  return null;
}
