import type { Media, MediaSignatureInput, UploadTicket } from '@personal-hub/shared';
import { adminData } from './admin-request.ts';
import { ConnectionError } from './connection-error.ts';

/** Gửi file thẳng tới nơi lưu ảnh, không đi qua API. */
async function sendFile({ uploadUrl, fields }: UploadTicket, file: File): Promise<void> {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.append(name, value);
  form.append('file', file);
  const response = await fetch(uploadUrl, { method: 'POST', body: form }).catch(() => {
    throw new ConnectionError();
  });
  if (!response.ok) throw new Error('The image storage rejected this image. Please try again.');
}

export async function uploadImage(file: File, alt: string): Promise<Media> {
  const contentType = file.type as MediaSignatureInput['contentType'];
  const input: MediaSignatureInput = { contentType, bytes: file.size, alt };
  const ticket = await adminData<UploadTicket>('POST', '/media/signature', input);
  await sendFile(ticket, file);
  return adminData<Media>('POST', `/media/${ticket.mediaId}/confirm`);
}
