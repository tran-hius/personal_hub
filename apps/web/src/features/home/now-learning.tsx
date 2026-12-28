import { formatDay } from '../site/site-date.ts';
import { HomeSection } from './home-section.tsx';

type NowLearningProps = { text: string; updatedAt: string | null };

export const NowLearning = ({ text, updatedAt }: NowLearningProps) => (
  <HomeSection title="Now learning">
    <div className="grid gap-4 border-t pt-8">
      <p className="max-w-[48ch] font-serif text-xl leading-relaxed wrap-anywhere whitespace-pre-line sm:text-2xl sm:leading-relaxed">
        {text}
      </p>
      {updatedAt && (
        <p className="text-sm text-muted-foreground">
          <time dateTime={updatedAt}>Updated {formatDay(updatedAt)}</time>
        </p>
      )}
    </div>
  </HomeSection>
);
