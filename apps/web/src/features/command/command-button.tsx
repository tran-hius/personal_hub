import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '../../components/ui/button.tsx';
import { CommandPalette } from './command-palette.tsx';

/** Nút mở bảng lệnh. Ctrl+K cũng mở, trừ khi đang có hộp thoại khác. */
export function CommandButton() {
  const [isOpen, setIsOpen] = useState(false);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k') return;
      event.preventDefault();
      if (!document.querySelector('[role=dialog]')) setIsOpen(true);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="justify-start font-normal text-muted-foreground"
        onClick={() => {
          setIsOpen(true);
        }}
      >
        <Search /> <span className="max-sm:sr-only">Quick open</span>
        <kbd className="ml-auto pl-2 font-mono text-xs max-lg:hidden">Ctrl K</kbd>
      </Button>
      {isOpen && (
        <CommandPalette
          onClose={() => {
            setIsOpen(false);
          }}
        />
      )}
    </>
  );
}
