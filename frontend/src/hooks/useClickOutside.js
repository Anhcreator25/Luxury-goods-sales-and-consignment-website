import { useEffect, useRef } from 'react';

// Run handler when user clicks outside the ref element
export function useClickOutside(handler) {
  const domRef = useRef(null);

  useEffect(() => {
    const checkClickOutside = (event) => {
      if (domRef.current && !domRef.current.contains(event.target)) {
        handler();
      }
    };

    document.addEventListener('mousedown', checkClickOutside);
    document.addEventListener('touchstart', checkClickOutside);

    return () => {
      document.removeEventListener('mousedown', checkClickOutside);
      document.removeEventListener('touchstart', checkClickOutside);
    };
  }, [handler]);

  return domRef;
}

