/*
  A spot the 3D bee flies to. Its width is the bee's length on screen; give it
  a place with no text under it. yaw: 0 faces the visitor, negative looks left.
*/
export default function BeePerch({ className = "", yaw = 0, rest = false }: Readonly<{ className?: string; yaw?: number; rest?: boolean }>) {
  return <span aria-hidden="true" data-perch="" data-yaw={yaw} data-rest={rest ? 1 : 0} className={`pointer-events-none block aspect-square ${className}`} />;
}
