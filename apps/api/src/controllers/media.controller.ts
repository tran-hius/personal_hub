import type { ListMediaQuery, MediaSignatureInput } from '@personal-hub/shared';
import type { Response } from 'express';
import type { MediaLibraryService } from '../services/media-library.service.ts';
import type { MediaService } from '../services/media.service.ts';

export class MediaController {
  readonly #media: MediaService;
  readonly #library: MediaLibraryService;

  constructor(media: MediaService, library: MediaLibraryService) {
    this.#media = media;
    this.#library = library;
  }

  async list(query: ListMediaQuery, res: Response): Promise<void> {
    const { items, total } = await this.#library.list(query);
    res.json({ data: items, meta: { page: query.page, pageSize: query.pageSize, total } });
  }

  async sign(input: MediaSignatureInput, res: Response): Promise<void> {
    res.status(201).json({ data: await this.#media.permitUpload(input) });
  }

  async confirm(id: string, res: Response): Promise<void> {
    res.json({ data: await this.#media.confirm(id) });
  }
}
