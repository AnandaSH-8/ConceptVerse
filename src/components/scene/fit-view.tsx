import { useFrame } from "@react-three/fiber";

// OrbitControls zooms by changing camera distance. Keep the framing
// responsive independently of user movement, including after reset.
export function FitView({ aspect, maxZoom = 1 }: { aspect: number; maxZoom?: number }) {
  useFrame(({ camera, size }) => {
    const zoom = Math.min(maxZoom, size.width / size.height / aspect);
    if (zoom !== camera.zoom) {
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
    }
  });
  return null;
}
