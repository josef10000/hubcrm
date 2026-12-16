import { useLayoutEffect, useRef } from 'react';

// The Hub scrolls inside its workspace. A sticky column gains space as the
// header scrolls away, and loses it when a notice wraps onto a second line.
export function useSidebarSpace<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const column = ref.current;
    if (!column) return;
    let frame = 0;
    function measure() {
      frame = 0;
      if (!column) return;
      const top = Math.ceil(column.getBoundingClientRect().top);
      column.style.setProperty('--ops-sidebar-top', top + 'px');
    }
    function schedule(event?: Event) {
      if (event && event.target instanceof Element && !event.target.contains(column)) return;
      if (!frame) frame = requestAnimationFrame(measure);
    }
    measure();
    const observer = new ResizeObserver(() => schedule());
    const center = column.closest('.ops-center');
    if (center) observer.observe(center);
    window.addEventListener('resize', schedule);
    document.addEventListener('scroll', schedule, true);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', schedule);
      document.removeEventListener('scroll', schedule, true);
    };
  }, []);
  return ref;
}
