import {Box, Mat, rand} from '../../kit3d/core';

// Explainer models of how a railway works, each animated so the mechanism reads in motion. Drawn at the origin,
// about 2-3 m across, shown turning slowly on the explainer stage.

type M = React.FC<{frame: number}>;

// disc brake: the wheel turns, the calliper clamps every 2 s, sparks fly and the wheel slows
const rem: M = ({frame}) => {
  const cycle = (frame % 60) / 60, clamp = cycle > 0.4 ? 1 : 0;
  const spin = frame * (clamp ? 0.05 : 0.25);
  return (
    <group position={[0, 1.2, 0]}>
      <group rotation={[0, 0, -spin]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[1.0, 1.0, 0.18, 32]} /><Mat c="#8d929a" m={0.8} r={0.3} /></mesh>
        {[0, 1, 2, 3, 4, 5].map((i) => <Box key={i} p={[Math.cos(i) * 0.6, Math.sin(i) * 0.6, 0.1]} s={[0.12, 0.12, 0.05]} c="#555" />)}
      </group>
      <mesh position={[0, 0, 0.18]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.75, 0.75, 0.06, 32]} /><Mat c="#b0b4ba" m={0.9} r={0.2} /></mesh>
      <Box p={[0.75, 0, 0.18 + (clamp ? 0.06 : 0.18)]} s={[0.4, 0.5, 0.12]} c="#c1121f" />
      <Box p={[0.75, 0, 0.18 - (clamp ? 0.06 : 0.18)]} s={[0.4, 0.5, 0.12]} c="#c1121f" />
      {clamp > 0 && Array.from({length: 8}, (_, i) => (
        <mesh key={i} position={[0.95 + rand(frame + i) * 0.5, -0.1 - rand(frame + i + 3) * 0.6, 0.2]}><sphereGeometry args={[0.04, 5, 4]} />
          <meshBasicMaterial color="#ffc04a" toneMapped={false} /></mesh>
      ))}
    </group>
  );
};

// pantograph: rises to the contact wire, sliding along it with flickering arcs
const pantograf: M = ({frame}) => {
  const up = Math.min(frame / 30, 1), arc = rand(Math.floor(frame / 2)) > 0.7 && up >= 1;
  return (
    <group>
      <Box p={[0, 0.3, 0]} s={[2.6, 0.6, 1.8]} c="#d5dbe2" />
      <Box p={[0, 0.65, 0]} s={[1.6, 0.12, 1.2]} c="#3a3d42" />
      <group position={[0, 0.7, 0]} rotation={[0, 0, 0]}>
        <Box p={[-0.35, 0.2 + up * 0.55, 0]} s={[0.08, 0.4 + up * 1.1, 0.08]} c="#555" rot={[0, 0, 0.55 - up * 0.1]} />
        <Box p={[0.35, 0.2 + up * 0.55, 0]} s={[0.08, 0.4 + up * 1.1, 0.08]} c="#555" rot={[0, 0, -0.55 + up * 0.1]} />
        <Box p={[0, 0.45 + up * 1.15, 0]} s={[0.15, 0.06, 1.5]} c="#222" />
      </group>
      <Box p={[0, 2.38, 0]} s={[0.04, 0.04, 4]} c="#c08a30" m={0.8} rot={[0, Math.PI / 2, 0]} />
      <Box p={[(frame * 0.05) % 3 - 1.5, 2.38, 0]} s={[3, 0.03, 0.03]} c="#333" />
      {arc && <mesh position={[0, 2.35, 0]}><sphereGeometry args={[0.16, 10, 8]} /><meshBasicMaterial color="#bfe8ff" toneMapped={false} /></mesh>}
    </group>
  );
};

// wheel on rail, cut through: the coned tread and the flange that keeps it on, rocking side to side
const roda_rel: M = ({frame}) => {
  const sway = Math.sin(frame * 0.08) * 0.12;
  return (
    <group position={[0, 0.2, 0]}>
      {[-0.75, 0.75].map((z) => <Box key={z} p={[0, 0.15, z]} s={[2.4, 0.3, 0.12]} c="#c9ccd2" m={0.9} r={0.3} />)}
      <group position={[0, 0.85, sway]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.08, 0.08, 1.9, 12]} /><Mat c="#555" m={0.6} /></mesh>
        {[-0.75, 0.75].map((z) => (
          <group key={z} position={[0, 0, z]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.5, z > 0 ? 0.46 : 0.54, 0.16, 24]} /><Mat c="#8d929a" m={0.8} r={0.3} /></mesh>
            <mesh position={[0, 0, z > 0 ? -0.09 : 0.09]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.58, 0.58, 0.04, 24]} /><Mat c="#c1121f" m={0.5} /></mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

// signal: the aspect cycles green, yellow, red
const sinyal: M = ({frame}) => {
  const k = Math.floor(frame / 30) % 3;
  return (
    <group>
      <Box p={[0, 1.6, 0]} s={[0.18, 3.2, 0.18]} c="#555" m={0.5} />
      <Box p={[0, 3.3, 0]} s={[0.7, 1.7, 0.4]} c="#151515" />
      {['#20c060', '#ffb020', '#ff2020'].map((c, i) => (
        <mesh key={c} position={[0, 3.85 - i * 0.55, 0.22]}><sphereGeometry args={[0.18, 14, 10]} /><Mat c="#111" e={c} ei={k === i ? 8 : 0.1} /></mesh>
      ))}
    </group>
  );
};

// switch (turnout): the points slide across, sending the track one way or the other
const wesel: M = ({frame}) => {
  const u = (Math.sin(frame * 0.06) + 1) / 2;
  return (
    <group>
      {[-0.75, 0.75].map((z) => <Box key={z} p={[-1.5, 0.1, z]} s={[2, 0.12, 0.08]} c="#c9ccd2" m={0.9} />)}
      <Box p={[0.8, 0.1, -0.75 + u * 0.1]} s={[2.6, 0.12, 0.08]} c="#e0b32a" m={0.6} rot={[0, -0.06 - u * 0.12, 0]} />
      <Box p={[0.8, 0.1, 0.75 - (1 - u) * 0.1]} s={[2.6, 0.12, 0.08]} c="#e0b32a" m={0.6} rot={[0, 0.06 + (1 - u) * 0.12, 0]} />
      {[-0.75, 0.75].map((z) => <Box key={`s${z}`} p={[2.6, 0.1, z * 1.5]} s={[1.4, 0.12, 0.08]} c="#c9ccd2" m={0.9} rot={[0, z > 0 ? 0.2 : -0.2, 0]} />)}
      {Array.from({length: 9}, (_, i) => <Box key={i} p={[-2.2 + i * 0.6, 0.02, 0]} s={[0.2, 0.06, 2.2]} c="#6b6f75" />)}
      <Box p={[0.2, 0.2, -1.3]} s={[0.5, 0.4, 0.4]} c="#444" />
    </group>
  );
};

// coupler: two car ends close in and lock
const sambungan: M = ({frame}) => {
  const g = Math.max(0, 0.6 - ((frame % 90) / 45) * 0.6);
  return (
    <group position={[0, 1.2, 0]}>
      <Box p={[-1.3 - g, 0, 0]} s={[1.6, 1.8, 1.8]} c="#d5dbe2" />
      <Box p={[1.3 + g, 0, 0]} s={[1.6, 1.8, 1.8]} c="#d5dbe2" />
      <Box p={[-0.3 - g, -0.6, 0]} s={[0.5, 0.25, 0.3]} c="#333" m={0.6} />
      <Box p={[0.3 + g, -0.6, 0]} s={[0.5, 0.25, 0.3]} c="#333" m={0.6} />
      <Box p={[-0.05 - g, -0.6, 0.08]} s={[0.12, 0.3, 0.14]} c="#c1121f" />
      <Box p={[0.05 + g, -0.6, -0.08]} s={[0.12, 0.3, 0.14]} c="#c1121f" />
    </group>
  );
};

// diesel engine: pistons pumping, crankshaft turning
const mesin: M = ({frame}) => (
  <group position={[0, 0.6, 0]}>
    <Box p={[0, 0.4, 0]} s={[2.4, 0.8, 1.2]} c="#3a3d42" m={0.5} />
    {[0, 1, 2, 3].map((i) => {
      const y = Math.sin(frame * 0.4 + i * Math.PI / 2) * 0.18;
      return (
        <group key={i} position={[-0.9 + i * 0.6, 0, 0]}>
          <Box p={[0, 1.15, 0]} s={[0.45, 0.8, 0.45]} c="#9aa3ab" m={0.6} />
          <mesh position={[0, 1.15 + y, 0]}><cylinderGeometry args={[0.18, 0.18, 0.3, 14]} /><Mat c="#e0b32a" m={0.8} /></mesh>
        </group>
      );
    })}
    <mesh position={[0, 0.1, 0.65]} rotation={[0, 0, frame * 0.4]}><cylinderGeometry args={[0.25, 0.25, 0.1, 12]} /><Mat c="#c1121f" m={0.5} /></mesh>
  </group>
);

// maglev: the car floats above the guideway on magnets, bobbing slightly
const maglev: M = ({frame}) => {
  const h = 0.25 + Math.sin(frame * 0.1) * 0.03;
  return (
    <group>
      <Box p={[0, 0.5, 0]} s={[3, 1.0, 0.8]} c="#9aa3ab" />
      {[-1, 1].map((s) => <Box key={s} p={[0, 0.8, s * 0.55]} s={[3, 0.25, 0.3]} c="#2a6f97" e="#4fb3e8" ei={0.6} />)}
      <group position={[0, 1.0 + h, 0]}>
        <Box p={[0, 0.7, 0]} s={[2.8, 1.2, 1.9]} c="#f4f6f8" />
        {[-1, 1].map((s) => <Box key={s} p={[0, 0.0, s * 0.75]} s={[2.6, 0.2, 0.3]} c="#c1121f" e="#ff4040" ei={0.5} />)}
      </group>
    </group>
  );
};

export const SISTEM: Record<string, M> = {rem, pantograf, roda_rel, sinyal, wesel, sambungan, mesin, maglev};
// each model's largest extent in metres, so the stage can scale it without measuring (a measured scale arrives a frame late)
export const SIZE: Record<string, number> = {rem: 2.3, pantograf: 2.7, roda_rel: 2.5, sinyal: 4.3, wesel: 5.2, sambungan: 5.6, mesin: 2.5, maglev: 3.1};
