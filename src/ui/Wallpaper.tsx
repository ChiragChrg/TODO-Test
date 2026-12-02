/** Soft gradient blobs fixed behind everything; the glass surfaces blur them. */
export function Wallpaper() {
  return (
    <div className="wallpaper" aria-hidden="true">
      <span className="blob blob-a" />
      <span className="blob blob-b" />
      <span className="blob blob-c" />
    </div>
  )
}
