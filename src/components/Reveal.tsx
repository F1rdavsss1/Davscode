"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Плавное появление блоков при прокрутке (ТЗ 3.5): CSS + IntersectionObserver, без библиотек.
 *
 * - [data-reveal] — блок появляется целиком, когда доходит до экрана.
 * - [data-stagger] — его дочерние элементы появляются по очереди (индекс пишется в --i).
 *
 * Класс js-reveal включается только после успешной настройки наблюдателя.
 * Без JS или при ошибке все блоки остаются видимыми.
 */
export function Reveal() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;

    document.querySelectorAll<HTMLElement>("[data-stagger]").forEach((group) => {
      Array.from(group.children).forEach((child, i) => (child as HTMLElement).style.setProperty("--i", String(Math.min(i, 8))));
    });

    const items = document.querySelectorAll("[data-reveal]:not(.is-visible), [data-stagger]:not(.is-visible)");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-visible"));
      root.classList.remove("js-reveal");
      return;
    }

    let io: IntersectionObserver;
    try {
      io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (!e.isIntersecting) continue;
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        },
        // Нулевой порог надёжнее для высоких секций и быстрого скролла.
        { rootMargin: "0px 0px -5% 0px", threshold: 0 },
      );
    } catch {
      items.forEach((el) => el.classList.add("is-visible"));
      root.classList.remove("js-reveal");
      return;
    }

    root.classList.add("js-reveal");
    // Анимация никогда не должна оставлять содержимое скрытым, если браузер не прислал событие наблюдателя.
    const fallback = window.setTimeout(() => {
      items.forEach((el) => el.classList.add("is-visible"));
      // Failing open also reveals blocks added after the initial query and protects
      // against browsers where the observer never reports an intersection.
      root.classList.remove("js-reveal");
    }, 2500);
    // Наблюдаем со следующего кадра: блоки, уже стоящие на экране, тоже красиво проявятся.
    const raf = requestAnimationFrame(() => {
      try {
        items.forEach((el) => io.observe(el));
      } catch {
        items.forEach((el) => el.classList.add("is-visible"));
        root.classList.remove("js-reveal");
      }
    });
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(fallback);
      io.disconnect();
      // При смене страницы не оставляем новые элементы скрытыми между эффектами.
      items.forEach((el) => el.classList.add("is-visible"));
      root.classList.remove("js-reveal");
    };
  }, [pathname]);

  return null;
}
