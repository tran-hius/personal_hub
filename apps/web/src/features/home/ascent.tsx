import { SITE_NAME } from '@personal-hub/shared';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useRef } from 'react';
import { Link } from 'react-router';
import { Button } from '../../components/ui/button.tsx';
import { sitePaths } from '../site/site-paths.ts';
import { AreasOfInterest } from './areas-of-interest.tsx';
import { Landscape } from './landscape.tsx';
import { useActProgress } from './use-act-progress.ts';

type AscentProps = {
  slogan: string;
  intro: string;
};

/** Mở đầu trang chủ: đứng dưới mặt đất nhìn lên, cuộn xuống thì rời mặt đất bay lên trời. */
export function Ascent({ slogan, intro }: AscentProps) {
  const ref = useRef<HTMLElement>(null);
  useActProgress(ref);
  return (
    <section ref={ref} className="act ascent">
      <div className="stage">
        <Landscape />
        <div className="stage-frame">
          <div className="ascent-copy grid justify-items-start gap-6">
            <h1 className="max-w-[15ch] text-[2.6rem] leading-[1.12] tracking-tight sm:text-6xl sm:leading-[1.1] lg:text-7xl lg:leading-[1.08]">
              {slogan || SITE_NAME}
            </h1>
            {intro && (
              <p className="max-w-[54ch] text-lg wrap-anywhere whitespace-pre-line text-muted-foreground sm:text-xl sm:leading-relaxed">
                {intro}
              </p>
            )}
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to={sitePaths.posts}>
                  Explore posts <ArrowUpRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to={sitePaths.about}>
                  About me <ArrowRight />
                </Link>
              </Button>
            </div>
            <AreasOfInterest />
          </div>
        </div>
      </div>
    </section>
  );
}
