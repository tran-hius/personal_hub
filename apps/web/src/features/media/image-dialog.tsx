import type { Media } from '@personal-hub/shared';
import { Modal } from '../../components/modal.tsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs.tsx';
import { MediaPicker } from './media-picker.tsx';
import { UploadForm } from './upload-form.tsx';

type ImageDialogProps = { onClose: () => void; onChosen: (image: Media) => void };

/** Chọn một ảnh cho bài: tải lên ảnh mới, hoặc lấy lại ảnh trong kho. Mỗi lần mở là một biểu mẫu trống. */
export const ImageDialog = ({ onClose, onChosen }: ImageDialogProps) => (
  <Modal open onClose={onClose} title="Add image">
    <Tabs defaultValue="upload" className="grid gap-5">
      <TabsList aria-label="Image source">
        <TabsTrigger value="upload">Upload new</TabsTrigger>
        <TabsTrigger value="library">Choose existing</TabsTrigger>
      </TabsList>
      <TabsContent value="upload">
        <UploadForm onUploaded={onChosen} />
      </TabsContent>
      <TabsContent value="library">
        <MediaPicker onChosen={onChosen} />
      </TabsContent>
    </Tabs>
  </Modal>
);
