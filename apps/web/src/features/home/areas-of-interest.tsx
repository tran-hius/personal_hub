const AREAS = ['Technology', 'Creative Work', 'Ideas', 'Experiments'];

/** Những mảng chủ trang quan tâm, đứng dưới hai nút ở đầu trang chủ. */
export function AreasOfInterest() {
  return (
    <div className="grid gap-2">
      <h2 className="font-sans text-xs font-medium tracking-widest text-muted-foreground uppercase">
        Areas of interest
      </h2>
      <ul className="grid grid-cols-[auto_auto] justify-start gap-x-6 gap-y-1 sm:flex sm:gap-x-7 sm:text-lg">
        {AREAS.map((area) => (
          <li key={area}>{area}</li>
        ))}
      </ul>
    </div>
  );
}
