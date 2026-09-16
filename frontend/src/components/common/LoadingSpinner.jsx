export default function LoadingSpinner({ fullscreen = false }) {
  return <div className={fullscreen ? "spinner fullscreen" : "spinner"}>Loading...</div>;
}
