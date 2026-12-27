import { SITE_NAME } from '@personal-hub/shared';
import { Link } from 'react-router';
import logoMark from '../../brand/logo-mark.svg';
import { LoginForm } from './login-form.tsx';
import studyRoom from './study-room.svg';

/** Căn phòng học trong nhà gỗ. Chỉ để ngắm, nên trình đọc màn hình bỏ qua. Màn hình thấp thì nhường chỗ cho form. */
const StudyRoom = () => (
  <figure className="relative h-[30dvh] overflow-hidden bg-card lg:h-auto [@media(max-height:34rem)_and_(width<64rem)]:hidden">
    <img
      src={studyRoom}
      alt=""
      width={1000}
      height={900}
      className="absolute inset-0 size-full object-cover object-[50%_38%] lg:object-center"
    />
    <div className="absolute inset-0 bg-linear-to-t from-background via-transparent via-45% lg:via-30%" />
    <figcaption className="absolute bottom-10 left-10 hidden max-w-sm font-serif text-2xl leading-snug text-balance lg:block xl:left-14 xl:text-3xl">
      A quiet place to learn, think, and create.
    </figcaption>
  </figure>
);

export const LoginPage = () => (
  <main className="grid min-h-dvh grid-rows-[auto_1fr] lg:grid-cols-[55fr_45fr] lg:grid-rows-1">
    <StudyRoom />
    <div className="grid content-start justify-items-center px-6 pt-4 pb-8 sm:px-10 lg:content-center lg:py-10">
      <div className="grid w-full max-w-sm gap-6 lg:gap-10">
        <Link
          to="/"
          className="flex w-fit items-center gap-2.5 font-serif text-xl font-semibold lg:text-2xl"
        >
          <img src={logoMark} alt="" width={32} height={32} />
          {SITE_NAME}
        </Link>
        <div className="grid gap-2">
          <h1 className="text-3xl lg:text-5xl">Welcome back</h1>
          <p className="text-muted-foreground">Sign in to pick up where you left off.</p>
        </div>
        <LoginForm />
      </div>
    </div>
  </main>
);
