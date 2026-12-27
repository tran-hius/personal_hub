import { useMutation, useQueryClient } from '@tanstack/react-query';
import { LogOut } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '../../components/confirm-dialog.tsx';
import { Button } from '../../components/ui/button.tsx';
import { session } from '../../services/session.ts';
import { localBackup } from '../editor/local-backup.ts';
import { unsavedWork } from './unsaved-work.ts';

export function SignOutButton() {
  const queryClient = useQueryClient();
  const signOut = useMutation({
    mutationFn: () => session.signOut(),
    // Người dùng máy này sau đó không xem được bài nháp còn trong bộ nhớ.
    onSuccess: () => {
      localBackup.clearAll();
      queryClient.clear();
    },
  });
  const [isAsking, setIsAsking] = useState(false);
  const label = signOut.isError ? "Couldn't sign out, try again" : 'Sign out';
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="justify-start"
        disabled={signOut.isPending}
        onClick={() => {
          if (unsavedWork.get() || localBackup.hasAny()) setIsAsking(true);
          else signOut.mutate();
        }}
      >
        <LogOut /> <span className="max-sm:sr-only">{label}</span>
      </Button>
      <ConfirmDialog
        open={isAsking}
        title="Sign out with unsaved work?"
        description="Signing out erases all unsaved work kept in this browser, so the next person on this computer can't read it. To keep it, select Cancel, open the post and save first."
        confirmLabel="Sign out"
        isPending={signOut.isPending}
        error={signOut.error}
        onConfirm={() => {
          signOut.mutate();
        }}
        onClose={() => {
          setIsAsking(false);
        }}
      />
    </>
  );
}
