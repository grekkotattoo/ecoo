import { ThreeCanvas } from "@remotion/three";
import { useCurrentFrame } from "remotion";
export const Test3D: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <ThreeCanvas width={1080} height={1920} style={{ background: "#222" }} camera={{ position: [0, 0, 5], fov: 50 }}>
      <ambientLight intensity={0.4} />
      <directionalLight position={[3, 4, 5]} intensity={2} castShadow />
      <mesh rotation={[f * 0.02, f * 0.03, 0]}>
        <torusKnotGeometry args={[1, 0.35, 200, 32]} />
        <meshPhysicalMaterial color="#38B000" roughness={0.3} clearcoat={1} />
      </mesh>
    </ThreeCanvas>
  );
};
