'use client';
import Link from 'next/link';
import {useEffect, useRef} from 'react';

/** The header stays on screen between pages, so the menu has to close itself when a page is chosen. */
export function MobileMenu({links}: {links: string[][]}) {
  const menu = useRef<HTMLDetailsElement>(null);
  const close = () => menu.current?.removeAttribute('open');

  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (!menu.current?.contains(event.target as Node)) close();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    window.addEventListener('popstate', close);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
      window.removeEventListener('popstate', close);
    };
  }, []);

  return (
    <details className="mobile" ref={menu}>
      <summary aria-label="Navigation menu">Menu <span aria-hidden="true">☰</span></summary>
      <div className="mobile-panel">
        {links.map(([n, u]) => <Link key={u} href={u} onClick={close}>{n}</Link>)}
        <Link className="btn" href="/free-review" onClick={close}>Free Website Review ↗</Link>
      </div>
    </details>
  );
}
