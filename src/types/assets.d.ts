// Images imported with `?url` resolve to their URL (see next.config.ts).
declare module "*.avif?url" {
  const src: string;
  export default src;
}
