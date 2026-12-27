/** Lúc đứng yên, trời trôi chậm: hơn hai phút mới hết một vòng. */
const DRIFT_PER_SECOND = 0.007;
/** Cuộn hết một màn hình thì bay qua chừng này bầu trời. */
const DEPTH_PER_SCREEN = 0.34;
const CATCH_UP_PER_SECOND = 7;
/** Chuyển trang thì trời lướt tới một quãng ngắn, chậm và êm hơn lúc cuộn. */
const GLIDE_DEPTH = 0.035;
const GLIDE_PER_SECOND = 3;

/** Phần đi được trong `seconds` giây của một chuyển động chậm dần. */
const eased = (seconds: number, rate: number) => 1 - Math.exp(-seconds * rate);

/** Vị trí của người xem trong bầu trời. Bay đuổi theo thanh cuộn nên vẫn êm khi lăn chuột từng nấc. */
export class SkyCamera {
  /** Chỉ trang chủ bay theo thanh cuộn. Trang bài viết thì không, để không rối mắt lúc đọc. */
  followsScroll = false;
  position = 0;
  #pending = 0;
  #glide = 0;
  #scrollY = 0;

  /** Bắt đầu tính từ chỗ đang cuộn tới. */
  startAt(scrollY: number): void {
    this.#scrollY = scrollY;
    this.#pending = 0;
  }

  glide(): void {
    this.#glide = GLIDE_DEPTH;
  }

  /** Trả về quãng vừa bay, chưa kể phần tự trôi. */
  advance(seconds: number, scrollY: number, screenHeight: number): number {
    const scrolled = (scrollY - this.#scrollY) / Math.max(screenHeight, 1);
    this.#scrollY = scrollY;
    this.#pending = this.followsScroll ? this.#pending + scrolled * DEPTH_PER_SCREEN : 0;
    const followed = this.#pending * eased(seconds, CATCH_UP_PER_SECOND);
    const glided = this.#glide * eased(seconds, GLIDE_PER_SECOND);
    this.#pending -= followed;
    this.#glide -= glided;
    const flown = followed + glided;
    this.position += flown + DRIFT_PER_SECOND * seconds;
    return flown;
  }
}
