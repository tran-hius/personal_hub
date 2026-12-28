import { useRef } from 'react';
import { Link } from 'react-router';
import { Button } from '../../components/ui/button.tsx';
import { sitePaths } from '../site/site-paths.ts';
import { Landscape } from './landscape.tsx';
import { useActProgress } from './use-act-progress.ts';

/** Kết trang: trở lại ngọn đồi lúc đầu. */
export function Homecoming() {
  const ref = useRef<HTMLElement>(null);
  useActProgress(ref, 'entering');
  return (
    <section ref={ref} className="homecoming">
      <div className="homecoming-copy">
        <h2 className="max-w-[18ch] text-4xl leading-tight sm:text-6xl sm:leading-[1.1]">
          There is still plenty of sky to fill.
        </h2>
        <Button asChild size="lg">
          <Link to={sitePaths.posts}>Explore posts</Link>
        </Button>
      </div>
      <Landscape isRepeat />
    </section>
  );
}
